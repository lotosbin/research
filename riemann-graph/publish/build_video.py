#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""build_video.py —— 把 png 卡片 + 中文解说做成竖版推广视频（1080×1440）。

流程：
  1. macOS `say` 逐段合成解说，转 44.1k 单声道 wav，用 ffprobe 量时长。
  2. 每张卡片生成一段带缓慢推拉的片段，长度 = 该段解说时长 + 0.45s 呼吸。
  3. 逐段拼接成一条 MP4（H.264 + AAC，faststart）。

用法：
    python3 publish/build_video.py                # 生成 publish/video/promo.mp4
    python3 publish/build_video.py --keep-clips    # 保留中间片段，便于排查
"""
import argparse
import json
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
CARDS = ROOT / "cards"
WORK = ROOT / "video" / "_work"
OUT = ROOT / "video" / "promo.mp4"

VOICE = "Tingting"     # macOS zh_CN 内置语音；Eddy/Flo/Reed 在本机合成异常（只出 0.67s）
RATE = 215             # 语速；默认 175 太慢，215 约 5.4 字/秒
FPS = 30
W, H = 1080, 1440
LEAD, TAIL = 0.5, 0.7   # 片头片尾留白
PAD = 0.45              # 每段解说后的呼吸

SEGMENTS = [
    ("01-cover.png", "AI 真的证明了黎曼猜想吗？结论是：没有。"),
    ("02-timeline.png",
     "2026 年 11 月 20 日，数学家阿尔波格公布了一份证明：没有论文，只有一千七百多万行 Lean 代码。"),
    ("03-three-layers.png",
     "证明要立住，得过三道关：机器检查，过了；人能读懂，没有；同行认账，也没有。"),
    ("04-spine.png",
     "主线是这样：欧拉乘积把素数和 ζ 函数绑在一起，解析延拓铺满整个复平面，显式公式把零点的位置翻译成素数的分布。"),
    ("05-fig1.png",
     "欧拉乘积说的很朴素：整数倒数的和，等于素数乘起来。"),
    ("06-fig2.png",
     "延拓之后，非平凡零点全被关进一条带子里。黎曼猜想说，它们都在正中间那条线上。"),
    ("07-fig3.png",
     "老办法只能把密度压到三分之二，Guth 和 Maynard 推到十三分之二十五。黎曼猜想要一半。"),
    ("08-fig4.png",
     "最后一步是 theta 提升：把格上的求和写成矩阵，矩阵相乘一次，整除性就乘一次。"),
    ("09-howto.png",
     "我把整条链拆成六十九个概念，画成一张可以点的依赖图。链接放在评论区。"),
]


def sh(cmd, **kw):
    r = subprocess.run(cmd, capture_output=True, text=True, **kw)
    if r.returncode != 0:
        sys.exit(f"[失败] {' '.join(map(str, cmd))}\n{r.stderr[-1500:]}")
    return r.stdout


def duration(path: Path) -> float:
    out = sh(["ffprobe", "-v", "error", "-show_entries", "format=duration",
              "-of", "csv=p=0", str(path)]).strip()
    return float(out)


def synth(text: str, out_wav: Path) -> float:
    aiff = out_wav.with_suffix(".aiff")
    sh(["say", "-v", VOICE, "-r", str(RATE), "-o", str(aiff), text])
    sh(["ffmpeg", "-y", "-v", "error", "-i", str(aiff),
        "-ar", "44100", "-ac", "1", str(out_wav)])
    aiff.unlink(missing_ok=True)
    d = duration(out_wav)
    if d < max(1.2, len(text) / 12.0):
        sys.exit(f"[失败] 语音合成结果异常（{d:.2f}s / {len(text)} 字），换一个 -v 语音再试：{text[:20]}")
    return d


def clip(card: Path, wav: Path, dur: float, out: Path, zoom_in: bool):
    """单张卡片的片段：1.1 倍画布 + 缓慢推拉，避免放大后发虚。"""
    frames = max(2, int(dur * FPS))
    if zoom_in:
        z = f"min(1.0+{0.06/frames:.6f}*on,1.06)"
    else:
        z = f"max(1.06-{0.06/frames:.6f}*on,1.0)"
    vf = (
        f"scale={int(W*1.1)}:{int(H*1.1)}:flags=lanczos,"
        f"zoompan=z='{z}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':"
        f"d=1:s={W}x{H}:fps={FPS},"
        f"fade=t=in:st=0:d=0.25,fade=t=out:st={dur-0.3:.3f}:d=0.3,"
        f"format=yuv420p"
    )
    sh(["ffmpeg", "-y", "-v", "error",
        "-loop", "1", "-framerate", str(FPS), "-t", f"{dur:.3f}", "-i", str(card),
        "-i", str(wav),
        "-filter_complex", f"[0:v]{vf}[v]",
        "-map", "[v]", "-map", "1:a",
        "-c:v", "libx264", "-preset", "medium", "-crf", "20",
        "-c:a", "aac", "-b:a", "128k", "-ar", "44100",
        "-t", f"{dur:.3f}", str(out)])


def silence(sec: float, out: Path):
    sh(["ffmpeg", "-y", "-v", "error", "-f", "lavfi",
        "-i", f"anullsrc=r=44100:cl=mono", "-t", f"{sec:.3f}",
        "-c:a", "aac", "-b:a", "128k", str(out)])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--keep-clips", action="store_true")
    args = ap.parse_args()

    if shutil.which("say") is None or shutil.which("ffmpeg") is None:
        sys.exit("[失败] 需要 macOS 的 say 与 ffmpeg")

    shutil.rmtree(WORK, ignore_errors=True)
    WORK.mkdir(parents=True)
    OUT.parent.mkdir(parents=True, exist_ok=True)

    parts, timings, t = [], [], 0.0
    for i, (name, text) in enumerate(SEGMENTS):
        card = CARDS / name
        if not card.exists():
            sys.exit(f"[失败] 缺卡片：{card}")
        wav = WORK / f"seg{i:02d}.wav"
        d = synth(text, wav)
        seg_dur = d + (LEAD if i == 0 else 0) + PAD
        if i == 0:
            head = WORK / "sil0.wav"
            silence(LEAD, head)
            body = WORK / f"clip{i:02d}.mp4"
            clip(card, wav, d + 0.2, body, True)
            # 片头静音单独成段，保证第一句不会被淡入压掉
            pre = WORK / "clip-pre.mp4"
            sh(["ffmpeg", "-y", "-v", "error", "-loop", "1", "-framerate", str(FPS),
                "-t", f"{LEAD:.3f}", "-i", str(card),
                "-i", str(head), "-filter_complex",
                f"[0:v]scale={W}:{H},fade=t=in:st=0:d=0.3,format=yuv420p[v]",
                "-map", "[v]", "-map", "1:a", "-c:v", "libx264", "-preset", "medium",
                "-crf", "20", "-c:a", "aac", "-b:a", "128k", "-ar", "44100",
                "-t", f"{LEAD:.3f}", str(pre)])
            parts += [pre, body]
            timings.append(("(片头)", LEAD))
            timings.append((name, d + 0.2))
            t += LEAD + d + 0.2
            # 呼吸段
            breath = WORK / f"clip{i:02d}b.mp4"
            silence(PAD, WORK / "br.wav")
            sh(["ffmpeg", "-y", "-v", "error", "-loop", "1", "-framerate", str(FPS),
                "-t", f"{PAD:.3f}", "-i", str(card), "-i", str(WORK / "br.wav"),
                "-filter_complex", f"[0:v]scale={W}:{H},format=yuv420p[v]",
                "-map", "[v]", "-map", "1:a", "-c:v", "libx264", "-preset", "medium",
                "-crf", "20", "-c:a", "aac", "-b:a", "128k", "-ar", "44100",
                "-t", f"{PAD:.3f}", str(breath)])
            parts.append(breath)
            t += PAD
            continue

        body = WORK / f"clip{i:02d}.mp4"
        clip(card, wav, d, body, i % 2 == 1)
        parts.append(body)
        timings.append((name, d))
        t += d
        breath = WORK / f"clip{i:02d}b.mp4"
        silence(PAD, WORK / "br.wav")
        sh(["ffmpeg", "-y", "-v", "error", "-loop", "1", "-framerate", str(FPS),
            "-t", f"{PAD:.3f}", "-i", str(card), "-i", str(WORK / "br.wav"),
            "-filter_complex", f"[0:v]scale={W}:{H},format=yuv420p[v]",
            "-map", "[v]", "-map", "1:a", "-c:v", "libx264", "-preset", "medium",
            "-crf", "20", "-c:a", "aac", "-b:a", "128k", "-ar", "44100",
            "-t", f"{PAD:.3f}", str(breath)])
        parts.append(breath)
        t += PAD

    # 片尾静音
    last_card = CARDS / SEGMENTS[-1][0]
    silence(TAIL, WORK / "tail.wav")
    tailv = WORK / "clip-tail.mp4"
    sh(["ffmpeg", "-y", "-v", "error", "-loop", "1", "-framerate", str(FPS),
        "-t", f"{TAIL:.3f}", "-i", str(last_card), "-i", str(WORK / "tail.wav"),
        "-filter_complex", f"[0:v]scale={W}:{H},fade=t=out:st={TAIL-0.55:.3f}:d=0.55,format=yuv420p[v]",
        "-map", "[v]", "-map", "1:a", "-c:v", "libx264", "-preset", "medium",
        "-crf", "20", "-c:a", "aac", "-b:a", "128k", "-ar", "44100",
        "-t", f"{TAIL:.3f}", str(tailv)])
    parts.append(tailv)
    t += TAIL

    lst = WORK / "concat.txt"
    lst.write_text("".join(f"file '{p.resolve()}'\n" for p in parts), encoding="utf-8")
    sh(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", str(lst),
        "-c", "copy", "-movflags", "+faststart", str(OUT)])

    real = duration(OUT)
    print(f"OK {OUT}  {real:.1f}s  {OUT.stat().st_size/1048576:.1f}MB")
    print(json.dumps({n: round(d, 2) for n, d in timings}, ensure_ascii=False))
    if not args.keep_clips:
        shutil.rmtree(WORK, ignore_errors=True)


if __name__ == "__main__":
    main()
