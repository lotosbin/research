# -*- coding: utf-8 -*-
"""把报告里的机制图与要点做成小红书竖版图（1080×1440）。

用法：
    python3 build_cards.py          # 生成 publish/cards/*.png

依赖：macOS 的 Google Chrome（headless）。图里的 SVG 直接取自报告页面，
因此与线上页面完全一致；改报告后重跑本脚本即可。
"""
import re
import shutil
import subprocess
import sys
from pathlib import Path

BASE = Path(__file__).resolve().parent          # publish/
PAGE = BASE.parent / "index.html"               # 报告页面
OUT = BASE / "cards"
TMP = BASE / ".cardtmp"
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
W, H = 1080, 1440
TOTAL = 9

# ---------------------------------------------------------------- 抽取报告素材
html = PAGE.read_text(encoding="utf-8")

root_vars = re.search(r":root\s*\{(.*?)\}", html, re.S).group(1).strip()
fig_css = "\n".join(
    sel.strip().replace(".mechfig", ".fig") + "{" + body.strip() + "}"
    for sel, body in re.findall(r"([^{}]*\.mechfig[^{}]*)\{([^}]*)\}", html)
    if "figcaption" not in sel
)
figs = re.findall(r'<figure class="mechfig">(.*?)</figure>', html, re.S)
layers = re.findall(r'\{"n":\s*(\d+),\s*"name":\s*"([^"]+)"', html)


def svg_of(block: str) -> str:
    return re.search(r"(<svg.*?</svg>)", block, re.S).group(1)


def caption_of(block: str) -> str:
    m = re.search(r"<figcaption>(.*?)</figcaption>", block, re.S)
    return re.sub(r"<[^>]+>", "", m.group(1)).strip()


BASE_CSS = f"""
:root{{{root_vars}}}
*{{box-sizing:border-box}}
body{{margin:0;width:{W}px;height:{H}px;overflow:hidden;background:var(--bg);
  font-family:"PingFang SC","Hiragino Sans GB","Noto Sans SC",system-ui,-apple-system,sans-serif;
  color:var(--fg);-webkit-font-smoothing:antialiased}}
{fig_css}
body{{display:flex;align-items:stretch}}
.pad{{padding:72px 68px;flex:1;display:flex;flex-direction:column;justify-content:center}}
.eyebrow{{font-size:25px;letter-spacing:.14em;color:var(--accent);font-weight:700}}
h1{{font-size:74px;line-height:1.22;font-weight:800;margin:24px 0 0;letter-spacing:-.01em}}
h1 em{{font-style:normal;color:var(--accent)}}
h2{{font-size:54px;line-height:1.3;font-weight:800;margin:20px 0 0}}
.lead{{font-size:30px;line-height:1.62;color:var(--muted);margin:24px 0 0}}
.rule{{height:6px;width:92px;background:var(--accent);margin:30px 0 0;border-radius:3px}}
.card{{background:var(--surface);border:1px solid var(--line-soft);border-radius:26px;
  padding:40px 42px;box-shadow:var(--shadow)}}
.fig{{margin-top:30px;background:var(--surface);border:1px solid var(--line-soft);
  border-radius:22px;padding:30px 28px}}
.fig svg{{display:block;width:100%;height:auto}}
.cap{{font-size:25px;line-height:1.7;color:var(--muted);margin-top:24px}}
.foot{{position:absolute;left:68px;right:68px;bottom:52px;display:flex;
  justify-content:space-between;align-items:center;font-size:23px;color:var(--muted)}}
.foot b{{color:var(--accent)}}
.kpis{{display:flex;gap:20px;margin-top:30px}}
.kpi{{flex:1;background:var(--surface);border:1px solid var(--line-soft);border-radius:22px;padding:26px 22px}}
.kpi .v{{font-size:54px;font-weight:800;color:var(--accent);line-height:1.1}}
.kpi .v small{{font-size:26px;font-weight:600}}
.kpi .k{{font-size:23px;color:var(--muted);margin-top:8px;line-height:1.4}}
ul.ticks{{list-style:none;padding:0;margin:28px 0 0}}
ul.ticks li{{font-size:29px;line-height:1.55;margin:0 0 22px;padding-left:42px;position:relative}}
ul.ticks li::before{{content:"";position:absolute;left:0;top:12px;width:18px;height:18px;
  border-radius:6px;background:var(--accent)}}
ul.ticks li.bad::before{{background:var(--risk)}}
ul.ticks li b{{color:var(--accent)}}
ul.ticks li.bad b{{color:var(--risk)}}
/* 三道关 */
.gates{{display:flex;gap:18px;margin-top:30px}}
.gate{{flex:1;background:var(--surface);border:1px solid var(--line-soft);border-radius:22px;
  padding:24px 20px;border-top:6px solid var(--accent)}}
.gate.no{{border-top-color:var(--risk)}}
.gate .g{{font-size:22px;color:var(--muted)}}
.gate .s{{font-size:34px;font-weight:800;margin-top:6px;color:var(--accent)}}
.gate.no .s{{color:var(--risk)}}
.gate .d{{font-size:21px;color:var(--muted);margin-top:8px;line-height:1.4}}
/* 主线链路 */
.spine{{margin-top:26px}}
.layer{{display:flex;align-items:center;gap:20px;background:var(--surface);
  border:1px solid var(--line-soft);border-radius:16px;padding:16px 22px}}
.layer .no{{font-family:var(--font-mono);font-size:22px;color:var(--accent);width:38px;flex:0 0 auto}}
.layer .nm{{font-size:28px;font-weight:600}}
.layer.end{{background:var(--accent-soft);border-color:var(--accent)}}
.chev{{text-align:center;font-size:22px;color:var(--muted);line-height:1;height:22px}}
"""


def page(body: str) -> str:
    return f"""<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8"><title>card</title>
<style>{BASE_CSS}</style></head><body>{body}</body></html>"""


def foot(n: int, label: str = "黎曼猜想概念依赖图") -> str:
    return (
        f'<div class="foot"><span><b>{label}</b></span>'
        f'<span>{n} / {TOTAL}</span></div>'
    )


# ---------------------------------------------------------------- 卡片内容
CARDS = []

# 1 封面：结论先行
CARDS.append(
    (
        "01-cover",
        page(
            f"""<div class="pad">
<div class="eyebrow">事实核查 · 2026 年 11 月</div>
<h1>AI <em>没有</em>证明<br>黎曼猜想</h1>
<div class="rule"></div>
<p class="lead">公布的是一份 <b>1737 万行 Lean 代码</b>，不是一篇论文。
它到底证明了什么？又有谁验证过？我把它拆成 69 个概念画成一张依赖图。</p>
<div class="kpis">
<div class="kpi"><div class="v">1737<small> 万行</small></div><div class="k">Lean 4 代码</div></div>
<div class="kpi"><div class="v">175<small> 187</small></div><div class="k">源文件</div></div>
<div class="kpi"><div class="v">41<small> 天</small></div><div class="k">形式化开发期</div></div>
</div>
<div class="gates">
<div class="gate"><div class="g">内核层</div><div class="s">已达成</div><div class="d">机器能逐行核验</div></div>
<div class="gate no"><div class="g">语义层</div><div class="s">未达成</div><div class="d">人能不能读懂</div></div>
<div class="gate no"><div class="g">社会层</div><div class="s">未达成</div><div class="d">学界是否接受</div></div>
</div>
</div>"""
            + foot(1)
        ),
    )
)

# 2 事件时间线
CARDS.append(
    (
        "02-timeline",
        page(
            f"""<div class="pad">
<div class="eyebrow">事件线</div>
<h2>11 天里发生了什么</h2>
<div class="rule"></div>
<div class="card" style="margin-top:34px">
<ul class="ticks">
<li><b>11-20</b> 黎曼诞辰 200 周年研讨会：Alpöge 与 Claude 的成果公布，只有四页 Remark，没有论文</li>
<li><b>11-21</b> Lean FRO 与 Mathlib Initiative 联合声明四条判据通过</li>
<li><b>11-22</b> 第三方独立编译：仅依赖三条公理、无 sorry，独立内核复核 148 万条声明</li>
<li><b>至今</b> Clay 数学研究所官网仍标注：黎曼猜想未解决</li>
</ul>
</div>
</div>"""
            + foot(2)
        ),
    )
)

# 3 三层接受模型（图 5）
CARDS.append(
    (
        "03-three-layers",
        page(
            f"""<div class="pad">
<div class="eyebrow">核心判断</div>
<h2>一个证明被接受<br>要过三道关</h2>
<div class="fig" style="margin-top:30px">{svg_of(figs[4])}</div>
<p class="cap">{caption_of(figs[4])}</p>
</div>"""
            + foot(3)
        ),
    )
)

# 4 主线链路：十层怎么串起来
spine = []
for i, (n, name) in enumerate(layers):
    cls = "layer end" if n == int(layers[-1][0]) else "layer"
    spine.append(f'<div class="{cls}"><span class="no">L{n}</span><span class="nm">{name}</span></div>')
    if i < len(layers) - 1:
        spine.append('<div class="chev">↓</div>')
CARDS.append(
    (
        "04-spine",
        page(
            f"""<div class="pad">
<div class="eyebrow">概念依赖图</div>
<h2>69 个概念，串成一条线</h2>
<p class="lead">每一层都建立在前一层之上，箭头由前置指向后继。</p>
<div class="spine">{''.join(spine)}</div>
</div>"""
            + foot(4)
        ),
    )
)

# 5–8 四张机制图
for idx, (num, title, lead) in enumerate(
    [
        (5, "Euler 乘积", "整数的倒数和 = 素数的无穷乘积。这是 ζ 函数的起点。"),
        (6, "解析延拓与临界带", "原始级数只在实部 > 1 有定义，延拓铺满整个复平面。"),
        (7, "2/3 壁垒", "旧方法止步于 2/3，黎曼猜想要求把零点推到 1/2。"),
        (8, "theta 提升与矩阵复合", "复合提升就是矩阵相乘，重数逐级累积。"),
    ]
):
    CARDS.append(
        (
            f"{num:02d}-fig{idx + 1}",
            page(
                f"""<div class="pad">
<div class="eyebrow">机制图 {idx + 1}</div>
<h2>{title}</h2>
<p class="lead" style="margin-top:16px">{lead}</p>
<div class="fig">{svg_of(figs[idx])}</div>
<p class="cap">{caption_of(figs[idx])}</p>
</div>"""
                + foot(num)
            ),
        )
    )

# 9 结尾：怎么自己看
CARDS.append(
    (
        "09-howto",
        page(
            f"""<div class="pad">
<div class="eyebrow">自己看</div>
<h2>完整依赖图<br>在这里</h2>
<div class="rule"></div>
<div class="card" style="margin-top:34px">
<ul class="ticks">
<li>69 个概念，逐个点开看「定义 + 在证明里做什么」</li>
<li>9 步导读：从预备知识走到 Lean 内核</li>
<li>5 张机制图：每一步的机器怎么转</li>
<li class="bad"><b>虚线框</b> = 只见过二手报道，未见原始证明稿</li>
</ul>
</div>
</div>"""
            + foot(9)
        ),
    )
)

# ---------------------------------------------------------------- 渲染
OUT.mkdir(parents=True, exist_ok=True)
TMP.mkdir(parents=True, exist_ok=True)


def shoot(html_file: Path, png: Path, width=W, height=H) -> None:
    subprocess.run(
        [
            CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars",
            f"--virtual-time-budget=2500", f"--window-size={width},{height}",
            f"--screenshot={png}", f"file://{html_file}",
        ],
        check=True, capture_output=True,
    )


def graph_shot() -> Path:
    """把报告里的依赖图截出来（图是 JS 画的，必须跑起来才有）。"""
    probe = PAGE.read_text(encoding="utf-8").replace(
        "</body>",
        """<script>
window.addEventListener('load', function(){
  var el = document.getElementById('gsvg');
  var r = el.getBoundingClientRect();
  document.title = Math.round(r.width) + 'x' + Math.round(r.height) + '@'
    + Math.round(r.left + window.scrollX) + ',' + Math.round(r.top + window.scrollY);
});
</script></body>""",
    )
    pf = TMP / "probe_graph.html"
    pf.write_text(probe, encoding="utf-8")
    # 探测与截图必须用同一个窗口宽度，否则布局不同、裁剪框会错位
    win_w = 1440
    out = subprocess.run(
        [CHROME, "--headless=new", "--disable-gpu", "--virtual-time-budget=4000",
         f"--window-size={win_w},2400", "--dump-dom", f"file://{pf}"],
        capture_output=True, text=True,
    ).stdout
    m = re.search(r"<title>([^<]*)</title>", out)
    if not m or "@" not in m.group(1):
        print("!! 依赖图尺寸探测失败：", m.group(1) if m else "no title")
        sys.exit(1)
    size, pos = m.group(1).split("@")
    gw, gh = (int(x) for x in size.split("x"))
    gx, gy = (int(x) for x in pos.split(","))
    print(f"依赖图渲染尺寸 {gw}×{gh}，位置 ({gx},{gy})")

    png = TMP / "graph_full.png"
    subprocess.run(
        [CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars",
         "--virtual-time-budget=4000", f"--window-size={win_w},{gy + gh + 60}",
         f"--screenshot={png}", f"file://{pf}"],
        check=True, capture_output=True,
    )
    from PIL import Image

    im = Image.open(png)
    print("截图尺寸", im.size, "→ 裁剪框", (gx, gy, gx + gw, gy + gh))
    im.crop((gx, gy, gx + gw, gy + gh)).save(OUT / "graph-full.png")
    return OUT / "graph-full.png"


def main() -> None:
    if not Path(CHROME).exists():
        print("找不到 Chrome：", CHROME)
        sys.exit(1)
    graph_shot()
    for name, content in CARDS:
        f = TMP / f"{name}.html"
        f.write_text(content, encoding="utf-8")
        shoot(f, OUT / f"{name}.png")
        print("✓", name, (OUT / f"{name}.png").stat().st_size, "B")
    cover_card()
    print("输出目录:", OUT)


def cover_card() -> None:
    # 公众号封面（2.35:1，900x383），沿用卡片排版用 Chrome 截图
    COVER_W, COVER_H = 900, 383
    html = f"""<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8">
<style>
  :root {{ --ink:#131A17; --mute:#66706A; --accent:#1C6B55; --line:#DCE3DE; --bg:#EEF1EF; }}
  body {{ margin:0; background:var(--bg); color:var(--ink);
         font-family:"Plex Sans",-apple-system,"PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif; }}
  .wrap {{ width:{COVER_W}px; height:{COVER_H}px; box-sizing:border-box; padding:52px 64px;
          display:flex; flex-direction:column; position:relative; }}
  .bar {{ position:absolute; left:0; top:0; bottom:0; width:9px; background:var(--accent); }}
  h1 {{ margin:0; font-family:"Plex Serif","Noto Serif SC",serif; font-size:52px; line-height:1.1; letter-spacing:-0.5px; }}
  .sub {{ margin-top:20px; font-size:19px; color:var(--mute); line-height:1.5; }}
  .rule {{ margin-top:22px; border-top:1px solid var(--line); }}
  .rows {{ margin-top:20px; display:flex; flex-direction:column; gap:14px; }}
  .r {{ display:flex; align-items:baseline; gap:16px; }}
  .r b {{ font-size:17px; color:var(--accent); font-weight:600; }}
  .r span {{ font-size:17px; color:var(--mute); }}
  .foot {{ margin-top:auto; display:flex; justify-content:space-between; align-items:baseline;
          font-size:14px; color:var(--mute); }}
  .foot b {{ color:var(--ink); font-family:"Plex Mono",monospace; font-size:14px; }}
</style></head><body><div class="wrap"><div class="bar"></div>
  <h1>AI 没有证明黎曼猜想</h1>
  <div class="sub">一份 1737 万行的 Lean 形式化证明，要过三道关才算被证明</div>
  <div class="rule"></div>
  <div class="rows">
    <div class="r"><b>三道关</b><span>内核已过 · 语义未过 · 社会未过</span></div>
    <div class="r"><b>我做的事</b><span>69 个概念依赖图 · 9 步导读 · 5 张机制图</span></div>
  </div>
  <div class="foot"><b>riemann-graph</b><span>黎曼猜想概念依赖图</span></div>
</div></body></html>"""
    f = TMP / "mp-cover.html"
    f.write_text(html, encoding="utf-8")
    shoot(f, OUT / "mp-cover.png", COVER_W, COVER_H)
    print("✓ mp-cover", (OUT / "mp-cover.png").stat().st_size, "B")


main()
