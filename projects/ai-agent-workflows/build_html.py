#!/usr/bin/env python3
"""build_html.py — 把 agent-workflows Skill 的 references/*.md 生成为单文件可浏览 HTML。

用法：
    python3 build_html.py                 # 生成 report.html（与本脚本同目录）
    python3 build_html.py -o /tmp/x.html  # 指定输出
    AGENT_WORKFLOWS_SKILL=/path python3 build_html.py

特点：
- 零第三方依赖，纯标准库；复用 Skill 里的 wf.py 解析逻辑，保证与 CLI 完全一致。
- 输出单文件，CSS/JS 内联，双击即可离线打开。
- 支持全文检索、类别筛选、深色/浅色切换、锚点分享。
"""
from __future__ import annotations

import argparse
import html
import importlib.util
import json
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
DEFAULT_SKILL = Path.home() / ".agents/skills/agent-workflows"

# 类别 → 颜色键（用于左侧色条与标签）
CATEGORY_ORDER = [
    "基础模式", "上下文工程", "编码工作流", "多 agent 编排",
    "调研检索", "工具设计", "技能封装", "安全", "质量门禁",
]

# 参考文件 → 中文短名（用于导航与卡片角标）
FILE_LABEL = {
    "01-foundations.md": "01 基础模式",
    "02-coding-agents.md": "02 编码工作流",
    "03-multi-agent.md": "03 多 agent 编排",
    "04-research-retrieval.md": "04 调研检索",
    "05-tools-and-skills.md": "05 工具与技能",
}


# ---------------------------------------------------------------- 载入 wf.py
def load_wf(skill_dir: Path):
    spec = importlib.util.spec_from_file_location("wf", skill_dir / "scripts" / "wf.py")
    if spec is None or spec.loader is None:
        raise SystemExit(f"找不到 {skill_dir}/scripts/wf.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


# ---------------------------------------------------------------- 行内渲染
INLINE_CODE = re.compile(r"`([^`]+)`")
BOLD = re.compile(r"\*\*(.+?)\*\*")
LINK = re.compile(r"\[([^\]]+)\]\((https?://[^)\s]+)\)")
BARE_URL = re.compile(r"(?<![\"'>=\]])(https?://[^\s<>\u4e00-\u9fff，。；、）】\"']+)")


def inline(text: str) -> str:
    """行内 markdown → HTML。先转义，再按占位符替换，避免嵌套破坏。"""
    slots: list[str] = []

    def stash(fragment: str) -> str:
        slots.append(fragment)
        return f"\x00{len(slots) - 1}\x00"

    # 代码先摘出来，内部不再做任何处理
    text = INLINE_CODE.sub(lambda m: stash(f"<code>{html.escape(m.group(1))}</code>"), text)
    text = html.escape(text, quote=False)
    # 链接（转义后 URL 中的 & 变成 &amp;，还原成可直接用的 href）
    def link_repl(m: re.Match) -> str:
        label, url = m.group(1), m.group(2).replace("&amp;", "&")
        return stash(
            f'<a href="{html.escape(url, quote=True)}" target="_blank" rel="noopener">{label}</a>'
        )
    text = LINK.sub(link_repl, text)
    text = BOLD.sub(r"<strong>\1</strong>", text)

    def bare_repl(m: re.Match) -> str:
        url = m.group(1).replace("&amp;", "&").rstrip(".,;:")
        return stash(
            f'<a href="{html.escape(url, quote=True)}" target="_blank" rel="noopener">{html.escape(url, quote=False)}</a>'
        )
    text = BARE_URL.sub(bare_repl, text)

    for i, frag in enumerate(slots):
        text = text.replace(f"\x00{i}\x00", frag)
    return text


# ---------------------------------------------------------------- 块级渲染
def render_blocks(lines: list[str]) -> str:
    """把一段 markdown 行渲染成 HTML 块：有序/无序列表、嵌套、表格、引用、段落。"""
    out: list[str] = []
    i, n = 0, len(lines)

    def is_ul(s: str) -> bool:
        return bool(re.match(r"^\s{0,3}[-*+]\s+", s))

    def is_ol(s: str) -> bool:
        return bool(re.match(r"^\s{0,3}\d+[.)]\s+", s))

    def is_fence(s: str) -> bool:
        return s.lstrip().startswith("```")

    def take_fence(start: int) -> tuple[str, int]:
        """从 start（围栏起始行）吃到闭合围栏，返回 (<pre><code>…</code></pre>, 下一行下标)。"""
        fence_line = lines[start].strip()
        lang = fence_line[3:].strip().split()[0] if len(fence_line) > 3 else ""
        buf: list[str] = []
        j = start + 1
        while j < n and not is_fence(lines[j]):
            buf.append(lines[j])
            j += 1
        j += 1  # 跳过闭合围栏
        # 去掉所有行共同的缩进（围栏在列表里会整体缩进 2 空格）
        indents = [len(b) - len(b.lstrip()) for b in buf if b.strip()]
        cut = min(indents) if indents else 0
        body = "\n".join(b[cut:] if len(b) >= cut else b for b in buf)
        cls = f' class="lang-{html.escape(lang, quote=True)}"' if lang else ""
        return f"<pre><code{cls}>{html.escape(body, quote=False)}</code></pre>", j

    while i < n:
        raw = lines[i]
        line = raw.rstrip()
        if not line.strip():
            i += 1
            continue

        # 围栏代码块
        if is_fence(line):
            block, i = take_fence(i)
            out.append(block)
            continue

        # 表格
        if line.lstrip().startswith("|") and i + 1 < n and re.match(r"^\s*\|?[\s:|-]+\|[\s:|-]*$", lines[i + 1]):
            head = [c.strip() for c in line.strip().strip("|").split("|")]
            i += 2
            rows = []
            while i < n and lines[i].lstrip().startswith("|"):
                rows.append([c.strip() for c in lines[i].strip().strip("|").split("|")])
                i += 1
            t = ['<div class="tw"><table><thead><tr>']
            t += [f"<th>{inline(c)}</th>" for c in head]
            t.append("</tr></thead><tbody>")
            for r in rows:
                t.append("<tr>" + "".join(f"<td>{inline(c)}</td>" for c in r) + "</tr>")
            t.append("</tbody></table></div>")
            out.append("".join(t))
            continue

        # 引用
        if line.lstrip().startswith(">"):
            buf = []
            while i < n and lines[i].lstrip().startswith(">"):
                buf.append(lines[i].lstrip()[1:].strip())
                i += 1
            out.append(f'<blockquote>{inline(" ".join(buf))}</blockquote>')
            continue

        # 有序列表
        if is_ol(line):
            items = []
            while i < n and is_ol(lines[i]):
                head_txt = re.sub(r"^\s{0,3}\d+[.)]\s+", "", lines[i].rstrip())
                i += 1
                parts = [inline(head_txt)]
                while i < n and (lines[i].strip() or is_fence(lines[i])):
                    if is_fence(lines[i]):
                        block, i = take_fence(i)
                        parts.append(block)
                        continue
                    if is_ol(lines[i]) or is_ul(lines[i]) or lines[i].lstrip().startswith(("|", ">")):
                        break
                    parts.append(inline(lines[i].strip()))
                    i += 1
                items.append("<li>" + "\n".join(parts) + "</li>")
            out.append('<ol class="steps">' + "".join(items) + "</ol>")
            continue

        # 无序列表（支持一层嵌套 + 条目内围栏代码块）
        if is_ul(line):
            items: list[str] = []
            cur: list[str] = []
            nested: list[str] = []
            base_indent = None
            while i < n:
                s = lines[i].rstrip()
                if not s.strip():
                    i += 1
                    if i < n and is_ul(lines[i]) and (base_indent is None or len(lines[i]) - len(lines[i].lstrip()) > base_indent):
                        continue
                    break
                if is_fence(s):
                    block, i = take_fence(i)
                    cur.append(block)
                    continue
                if not (is_ul(s) or is_ol(s)) and not s.startswith(" "):
                    break
                m = re.match(r"^(\s*)[-*+]\s+(.*)$", s)
                if m:
                    ind = len(m.group(1))
                    if base_indent is None:
                        base_indent = ind
                    if ind > base_indent:
                        nested.append(f"<li>{inline(m.group(2))}</li>")
                        i += 1
                        continue
                    if nested:
                        cur.append("<ul>" + "".join(nested) + "</ul>")
                        nested = []
                    if cur:
                        items.append("<li>" + " ".join(cur) + "</li>")
                    cur = [inline(m.group(2))]
                    i += 1
                    continue
                # 续行
                cur.append(inline(s.strip()))
                i += 1
            if nested:
                cur.append("<ul>" + "".join(nested) + "</ul>")
            if cur:
                items.append("<li>" + " ".join(cur) + "</li>")
            out.append('<ul class="pts">' + "".join(items) + "</ul>")
            continue

        # 段落（合并到空行为止）
        buf = [line.strip()]
        i += 1
        while i < n and lines[i].strip() and not (
            is_ul(lines[i]) or is_ol(lines[i]) or is_fence(lines[i])
            or lines[i].lstrip().startswith(("|", ">"))
        ):
            buf.append(lines[i].strip())
            i += 1
        out.append(f"<p>{inline(' '.join(buf))}</p>")

    return "\n".join(out)


def split_field_body(body: str, key: str) -> str:
    """取出 `**key**：` 之后到下一个 `**other**：` 或结尾的内容。"""
    pat = re.compile(
        r"^\*\*" + re.escape(key) + r"\*\*[：:][ \t]*(.*?)(?=^\*\*[^*\n]+?\*\*[：:]|\Z)",
        re.M | re.S,
    )
    m = pat.search(body)
    return m.group(1).strip() if m else ""


def collect_links(text: str) -> list[str]:
    urls = re.findall(r"https?://[^\s)）\"'`]+", text)
    seen, out = set(), []
    for u in urls:
        u = u.rstrip(".,;:")
        if u not in seen:
            seen.add(u)
            out.append(u)
    return out


# ---------------------------------------------------------------- 页面骨架
def esc(s: str) -> str:
    return html.escape(s, quote=True)


def render_entry(e: dict) -> str:
    body = e["body"]
    cat = e["category"] or "未分类"
    # 用固定顺序的下标做颜色键，避免中文类别名被正则清空后全部落到 misc
    cat_key = f"k{CATEGORY_ORDER.index(cat)}" if cat in CATEGORY_ORDER else "kmisc"
    en = f'<span class="en">{esc(e["en_name"])}</span>' if e["en_name"] else ""

    # 各字段
    suitable = render_blocks(split_field_body(body, "适用").splitlines())
    not_suitable = render_blocks(split_field_body(body, "不适用").splitlines())
    steps = render_blocks(split_field_body(body, "执行步骤").splitlines())
    notes = render_blocks(split_field_body(body, "关键实现要点").splitlines())
    refs = collect_links(split_field_body(body, "参考"))

    kw_raw = e["keywords"]
    kws = [k.strip() for k in re.split(r"[\s,，、]+", kw_raw) if k.strip()][:10]
    kw_html = "".join(f'<span class="kw">{esc(k)}</span>' for k in kws)

    ref_html = ""
    if refs:
        ref_html = '<div class="refs"><span class="refs-l">来源</span>' + "".join(
            f'<a href="{esc(u)}" target="_blank" rel="noopener">{esc(short_url(u))}</a>' for u in refs
        ) + "</div>"

    # 检索用纯文本（小写）
    hay = " ".join([
        e["id"], e["name"], e["en_name"], cat, e["summary"], e["keywords"],
        re.sub(r"[#*`>|-]", " ", body),
    ]).lower()

    return f"""
<article class="card" id="e{e['id']}" data-cat="{esc(cat)}" data-id="{esc(e['id'])}" data-search="{esc(hay)}">
  <div class="card-h">
    <span class="num">{esc(e['id'])}</span>
    <h3>{esc(e['name'])} {en}</h3>
    <span class="tag c-{cat_key}">{esc(cat)}</span>
  </div>
  <p class="lead">{inline(e['summary'])}</p>
  <div class="kws">{kw_html}</div>
  <div class="grid">
    <section class="fit"><h4>适用</h4>{suitable or '<p class="nil">—</p>'}</section>
    <section class="nofit"><h4>不适用</h4>{not_suitable or '<p class="nil">—</p>'}</section>
  </div>
  <section class="steps"><h4>执行步骤</h4>{steps or '<p class="nil">—</p>'}</section>
  <section class="notes"><h4>关键实现要点</h4>{notes or '<p class="nil">—</p>'}</section>
  {ref_html}
  <div class="card-f">
    <button class="copy" data-cmd="python3 ~/.agents/skills/agent-workflows/scripts/wf.py show {esc(e['id'])}">复制 CLI 命令</button>
    <a class="file" href="#{esc(e['file'].replace('.md',''))}">{esc(FILE_LABEL.get(e['file'], e['file']))}</a>
  </div>
</article>"""


def short_url(u: str) -> str:
    s = re.sub(r"^https?://", "", u)
    s = re.sub(r"^www\.", "", s)
    return s.rstrip("/")


CSS = """
*,*::before,*::after{box-sizing:border-box}
:root{
  --bg:#08080f; --bg2:#0d0d18; --panel:rgba(255,255,255,.04); --panel2:rgba(255,255,255,.075);
  --brd:rgba(255,255,255,.10); --brd2:rgba(255,255,255,.20);
  --text:#eceef7; --muted:#9b9db2; --muted2:#6d6f85;
  --accent:#5ee7ff; --accent2:#a78bfa; --accent3:#f472b6; --good:#4ade80; --warn:#fbbf24;
  --c0:#5ee7ff; --c1:#a78bfa; --c2:#4ade80; --c3:#f472b6; --c4:#fbbf24;
  --c5:#79b8ff; --c6:#fb923c; --c7:#f87171; --c8:#34d399;
  --radius:16px; --maxw:1080px;
}
[data-theme="light"]{
  --bg:#f5f6fb; --bg2:#fff; --panel:rgba(15,20,45,.035); --panel2:rgba(15,20,45,.065);
  --brd:rgba(15,20,45,.12); --brd2:rgba(15,20,45,.22);
  --text:#141522; --muted:#54566b; --muted2:#83859a;
  --accent:#0a8fa8; --accent2:#7c4ddb; --accent3:#d6357f; --good:#128a4b; --warn:#a06a00;
  --c0:#0a8fa8; --c1:#7c4ddb; --c2:#128a4b; --c3:#d6357f; --c4:#a06a00;
  --c5:#2563c9; --c6:#c2410c; --c7:#b91c1c; --c8:#047857;
}
html{scroll-behavior:smooth}
body{
  margin:0; background:var(--bg); color:var(--text);
  font:15px/1.65 -apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif;
  -webkit-font-smoothing:antialiased;
}
body::before{
  content:""; position:fixed; inset:0; pointer-events:none; z-index:0;
  background:radial-gradient(900px 500px at 15% -10%,rgba(94,231,255,.10),transparent 60%),
             radial-gradient(800px 460px at 85% 0%,rgba(167,139,250,.10),transparent 60%);
}
[data-theme="light"] body::before{opacity:.45}
.wrap{position:relative;z-index:1;max-width:var(--maxw);margin:0 auto;padding:0 20px 80px}

/* ---------- header ---------- */
header.top{padding:56px 0 24px}
.badge{display:inline-flex;align-items:center;gap:8px;font-size:12px;letter-spacing:.08em;
  text-transform:uppercase;color:var(--accent);border:1px solid var(--brd2);
  border-radius:999px;padding:5px 12px;margin-bottom:18px}
.badge i{width:6px;height:6px;border-radius:50%;background:var(--accent);display:block}
h1{font-size:clamp(28px,4.6vw,44px);line-height:1.18;margin:0 0 14px;letter-spacing:-.02em}
h1 em{font-style:normal;background:linear-gradient(100deg,var(--accent),var(--accent2) 55%,var(--accent3));
  -webkit-background-clip:text;background-clip:text;color:transparent}
.sub{color:var(--muted);max-width:62ch;margin:0 0 26px;font-size:16px}
.stats{display:flex;flex-wrap:wrap;gap:10px;margin-bottom:8px}
.stat{background:var(--panel);border:1px solid var(--brd);border-radius:12px;padding:10px 16px;min-width:104px}
.stat b{display:block;font-size:22px;line-height:1.2;font-variant-numeric:tabular-nums}
.stat span{font-size:12px;color:var(--muted2)}

/* ---------- how to use ---------- */
.how{margin:34px 0 10px;background:var(--panel);border:1px solid var(--brd);border-radius:var(--radius);padding:20px 22px}
.how h2{font-size:15px;margin:0 0 12px;color:var(--muted);font-weight:600;letter-spacing:.02em}
.how ol{margin:0;padding-left:20px;color:var(--muted)}
.how li{margin:6px 0}
.how-note{margin:12px 0 0;padding-top:10px;border-top:1px dashed var(--brd);
  font-size:12.5px;color:var(--muted2);line-height:1.7}
.how-note code{font-size:12px}
.how code{background:var(--panel2);border:1px solid var(--brd);border-radius:6px;
  padding:2px 7px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12.5px;color:var(--text)}

/* ---------- toolbar ---------- */
.toolbar{position:sticky;top:0;z-index:20;margin:26px -20px 8px;padding:12px 20px;
  background:color-mix(in srgb,var(--bg) 86%,transparent);backdrop-filter:blur(14px);
  border-bottom:1px solid var(--brd)}
.tb-row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.search{position:relative;flex:1 1 300px;min-width:220px}
.search input{width:100%;background:var(--panel);border:1px solid var(--brd2);border-radius:10px;
  color:var(--text);padding:10px 40px 10px 38px;font-size:14px;outline:none;transition:.15s}
.search input:focus{border-color:var(--accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--accent) 18%,transparent)}
.search svg{position:absolute;left:12px;top:50%;transform:translateY(-50%);width:15px;height:15px;
  stroke:var(--muted2);fill:none;stroke-width:2}
.search kbd{position:absolute;right:10px;top:50%;transform:translateY(-50%);font-size:11px;
  color:var(--muted2);border:1px solid var(--brd);border-radius:5px;padding:1px 6px;font-family:inherit}
.btn{background:var(--panel);border:1px solid var(--brd2);color:var(--muted);border-radius:10px;
  padding:9px 14px;font-size:13px;cursor:pointer;transition:.15s;white-space:nowrap}
.btn:hover{color:var(--text);border-color:var(--accent)}
.chips{display:flex;gap:7px;flex-wrap:wrap;margin-top:10px}
.chip{background:transparent;border:1px solid var(--brd);color:var(--muted);border-radius:999px;
  padding:5px 13px;font-size:12.5px;cursor:pointer;transition:.15s}
.chip:hover{border-color:var(--brd2);color:var(--text)}
.chip.on{background:var(--panel2);border-color:var(--accent);color:var(--text)}
.chip .n{color:var(--muted2);font-size:11px;margin-left:5px;font-variant-numeric:tabular-nums}
.hint{font-size:12.5px;color:var(--muted2);margin:10px 0 0}

/* ---------- cards ---------- */
main{margin-top:22px;display:flex;flex-direction:column;gap:16px}
.card{background:var(--panel);border:1px solid var(--brd);border-radius:var(--radius);
  padding:22px 24px;scroll-margin-top:150px;transition:border-color .15s,background .15s}
.card:hover{border-color:var(--brd2)}
.card:target{border-color:var(--accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--accent) 14%,transparent)}
.card-h{display:flex;align-items:baseline;gap:11px;flex-wrap:wrap;margin-bottom:10px}
.num{font-variant-numeric:tabular-nums;font-size:12px;font-weight:700;color:var(--bg);
  background:var(--accent);border-radius:6px;padding:2px 8px;flex:0 0 auto}
.card-h h3{margin:0;font-size:18.5px;letter-spacing:-.01em;line-height:1.35}
.card-h .en{font-size:12.5px;color:var(--muted2);font-weight:400}
.tag{font-size:11.5px;border-radius:999px;padding:2px 10px;border:1px solid currentColor;opacity:.9}
.c-k0{color:var(--c0)} .c-k1{color:var(--c1)} .c-k2{color:var(--c2)} .c-k3{color:var(--c3)}
.c-k4{color:var(--c4)} .c-k5{color:var(--c5)} .c-k6{color:var(--c6)} .c-k7{color:var(--c7)}
.c-k8{color:var(--c8)} .c-kmisc{color:var(--muted)}
.lead{margin:0 0 12px;font-size:15.5px;color:var(--text)}
.kws{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:16px}
.kw{font-size:11.5px;color:var(--muted);background:var(--panel2);border-radius:5px;padding:2px 8px}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:6px}
section h4{font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted2);
  margin:16px 0 8px;font-weight:600}
.fit h4{color:var(--good)} .nofit h4{color:var(--warn)}
.pts,.steps{margin:0;padding-left:20px;color:var(--text)}
.pts li,.steps li{margin:5px 0}
.pts li::marker{color:var(--muted2)}
.steps li::marker{color:var(--accent);font-weight:700}
.pts ul{margin:5px 0;padding-left:18px}
.nil{color:var(--muted2);margin:0}
.tw{overflow-x:auto;margin:10px 0}
table{border-collapse:collapse;width:100%;font-size:13px}
th,td{border:1px solid var(--brd);padding:7px 10px;text-align:left;vertical-align:top}
th{background:var(--panel2);font-weight:600;color:var(--muted)}
blockquote{margin:10px 0;padding:8px 14px;border-left:3px solid var(--accent2);
  background:var(--panel2);border-radius:0 8px 8px 0;color:var(--muted)}
code{background:var(--panel2);border:1px solid var(--brd);border-radius:5px;padding:1px 6px;
  font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12.5px}
pre{margin:10px 0;background:var(--bg2);border:1px solid var(--brd);border-radius:10px;
  padding:12px 14px;overflow-x:auto;line-height:1.55}
pre code{background:none;border:0;padding:0;font-size:12.5px;white-space:pre;
  font-family:ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--text)}
li pre{margin:8px 0}
.refs{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:16px;
  padding-top:14px;border-top:1px dashed var(--brd)}
.refs-l{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted2)}
.refs a{font-size:12px;color:var(--accent);text-decoration:none;border-bottom:1px solid transparent;
  font-family:ui-monospace,SFMono-Regular,Menlo,monospace}
.refs a:hover{border-bottom-color:var(--accent)}
.card-f{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:14px;flex-wrap:wrap}
.copy{background:transparent;border:1px solid var(--brd);color:var(--muted2);border-radius:8px;
  padding:5px 11px;font-size:11.5px;cursor:pointer;transition:.15s;font-family:inherit}
.copy:hover{color:var(--accent);border-color:var(--accent)}
.copy.done{color:var(--good);border-color:var(--good)}
.file{font-size:11.5px;color:var(--muted2);text-decoration:none}
.file:hover{color:var(--text)}
mark{background:color-mix(in srgb,var(--accent) 30%,transparent);color:inherit;border-radius:3px;padding:0 2px}
.empty{text-align:center;color:var(--muted2);padding:60px 20px;border:1px dashed var(--brd);border-radius:var(--radius)}
footer{margin-top:52px;padding-top:22px;border-top:1px solid var(--brd);color:var(--muted2);font-size:12.5px}
footer a{color:var(--muted)}
.up{position:fixed;right:20px;bottom:20px;z-index:30;width:42px;height:42px;border-radius:50%;
  background:var(--panel2);border:1px solid var(--brd2);color:var(--muted);cursor:pointer;
  display:none;place-items:center;backdrop-filter:blur(10px)}
.up.show{display:grid}
@media (max-width:720px){
  .grid{grid-template-columns:1fr}
  header.top{padding-top:36px}
  .card{padding:18px 16px}
  .toolbar{margin-left:-16px;margin-right:-16px;padding-left:16px;padding-right:16px}
  .wrap{padding-left:16px;padding-right:16px}
}
@media print{
  .toolbar,.up,.copy{display:none!important}
  body{background:#fff;color:#000}
  .card{break-inside:avoid;border-color:#ccc}
}
"""

JS = r"""
(function(){
  var root=document.documentElement;
  var KEY='aw-theme';
  function setTheme(t){root.dataset.theme=t;localStorage.setItem(KEY,t);
    document.getElementById('theme').textContent = t==='dark' ? '☀ 浅色' : '☾ 深色';}
  setTheme(localStorage.getItem(KEY)||'dark');
  document.getElementById('theme').onclick=function(){
    setTheme(root.dataset.theme==='dark'?'light':'dark');};

  var cards=[].slice.call(document.querySelectorAll('.card'));
  var input=document.getElementById('q');
  var chips=[].slice.call(document.querySelectorAll('.chip'));
  var count=document.getElementById('count');
  var empty=document.getElementById('empty');
  var cat='全部';

  // 每个 chip 的计数
  var counts={};
  cards.forEach(function(c){var k=c.dataset.cat;counts[k]=(counts[k]||0)+1;});

  function esc(s){return s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');}
  function highlight(el,toks){
    // 只对「一句话」做高亮，避免破坏内部 HTML 结构
    var lead=el.querySelector('.lead');
    if(!lead)return;
    if(!lead.dataset.raw)lead.dataset.raw=lead.innerHTML;
    if(!toks.length){lead.innerHTML=lead.dataset.raw;return;}
    var txt=lead.textContent;
    var re=new RegExp('('+toks.map(esc).join('|')+')','gi');
    lead.innerHTML=txt.replace(re,'<mark>$1</mark>');
  }

  function apply(){
    var raw=input.value.trim().toLowerCase();
    // 空格分词，逐词 AND：输「多 agent 沙箱」= 两个词都要命中
    var toks=raw.split(/\s+/).filter(function(t){return t;});
    var shown=0;
    cards.forEach(function(c){
      var okCat = (cat==='全部') || (c.dataset.cat===cat);
      var hay = c.dataset.search;
      var okQ = toks.every(function(t){return hay.indexOf(t)>=0;});
      var show = okCat && okQ;
      c.style.display = show ? '' : 'none';
      if(show){shown++;highlight(c,toks);}else{highlight(c,[]);}
    });
    empty.style.display = shown ? 'none' : 'block';
    count.textContent = (toks.length||cat!=='全部')
      ? ('筛选出 '+shown+' / '+cards.length+' 条')
      : (cards.length+' 条工作流');
  }

  input.addEventListener('input',apply);
  chips.forEach(function(ch){
    ch.onclick=function(){
      chips.forEach(function(x){x.classList.remove('on');});
      ch.classList.add('on');
      cat=ch.dataset.cat;
      apply();
    };
  });

  document.addEventListener('keydown',function(e){
    if(e.key==='/'&&document.activeElement!==input){e.preventDefault();input.focus();}
    if(e.key==='Escape'){input.value='';apply();input.blur();}
  });

  // 复制 CLI 命令
  document.querySelectorAll('.copy').forEach(function(b){
    b.onclick=function(){
      var t=b.dataset.cmd;
      var done=function(){b.textContent='已复制';b.classList.add('done');
        setTimeout(function(){b.textContent='复制 CLI 命令';b.classList.remove('done');},1600);};
      if(navigator.clipboard&&navigator.clipboard.writeText){
        navigator.clipboard.writeText(t).then(done,function(){fallback(t,done);});
      }else{fallback(t,done);}
    };
  });
  function fallback(t,cb){
    var ta=document.createElement('textarea');ta.value=t;ta.style.position='fixed';
    ta.style.opacity='0';document.body.appendChild(ta);ta.select();
    try{document.execCommand('copy');cb();}catch(e){}
    document.body.removeChild(ta);
  }

  // 回到顶部
  var up=document.getElementById('up');
  window.addEventListener('scroll',function(){
    up.classList.toggle('show',window.scrollY>700);});
  up.onclick=function(){window.scrollTo({top:0,behavior:'smooth'});};

  apply();
})();
"""


def build(skill_dir: Path, out: Path) -> None:
    wf = load_wf(skill_dir)
    entries = wf.parse_entries()
    if not entries:
        raise SystemExit(f"references/ 为空：{skill_dir}/references")

    # 统计
    cats: dict[str, int] = {}
    files: dict[str, int] = {}
    for e in entries:
        cats[e["category"] or "未分类"] = cats.get(e["category"] or "未分类", 0) + 1
        files[e["file"]] = files.get(e["file"], 0) + 1
    total_links = len({u for e in entries for u in collect_links(split_field_body(e["body"], "参考"))})

    # 类别 chips 按固定顺序
    ordered = [c for c in CATEGORY_ORDER if c in cats] + [c for c in cats if c not in CATEGORY_ORDER]
    chips = ['<button class="chip on" data-cat="全部">全部<span class="n">%d</span></button>' % len(entries)]
    for c in ordered:
        chips.append(f'<button class="chip" data-cat="{esc(c)}">{esc(c)}<span class="n">{cats[c]}</span></button>')

    cards = "\n".join(render_entry(e) for e in entries)

    nav_links = "".join(
        f'<a href="#e{e["id"]}">{esc(e["id"])} {esc(e["name"])}</a>' for e in entries
    )

    doc = f"""<!DOCTYPE html>
<html lang="zh-CN" data-theme="dark">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>AI Agent 工作流速查库 · {len(entries)} 条可直接套用的模式</title>
<meta name="description" content="从 Anthropic、Claude Code、Codex、MCP/A2A/ACP 等一手文档整理出的 {len(entries)} 条 AI Agent 工作流，含适用/不适用、执行步骤与关键实现要点。">
<style>{CSS}</style>
</head>
<body>
<div class="wrap">

<header class="top">
  <span class="badge"><i></i>AI Agent Workflows · Cheat Sheet</span>
  <h1>AI Agent 工作流<em>速查库</em></h1>
  <p class="sub">把散落在官方文档、工程博客与协议规范里的 agent 工作流，收敛成 {len(entries)} 条可判断、可执行、可引用的条目。
  每条都写明<strong>什么时候该用、什么时候不该用、具体怎么做</strong>，并附一手来源。</p>
  <div class="stats">
    <div class="stat"><b>{len(entries)}</b><span>条工作流</span></div>
    <div class="stat"><b>{len(ordered)}</b><span>个类别</span></div>
    <div class="stat"><b>{len(files)}</b><span>份参考文件</span></div>
    <div class="stat"><b>{total_links}</b><span>条一手来源</span></div>
  </div>
</header>

<div class="how">
  <h2>在 Agent 里怎么用</h2>
  <ol>
    <li>让 agent 读 Skill：<code>~/.agents/skills/agent-workflows/SKILL.md</code></li>
    <li>按任务描述取推荐：<code>wf.py recommend "我要做的任务"</code></li>
    <li>展开某一条：<code>wf.py show 33</code>　列全部：<code>wf.py list</code></li>
  </ol>
  <p class="how-note">命令在 <code>~/.agents/skills/agent-workflows/</code> 下运行，或直接用全路径
  <code>python3 ~/.agents/skills/agent-workflows/scripts/wf.py</code>。</p>
</div>

<div class="toolbar">
  <div class="tb-row">
    <div class="search">
      <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4.3-4.3"/></svg>
      <input id="q" type="search" placeholder="搜任务、场景或关键词，如「多 agent」「沙箱」「引用」" autocomplete="off">
      <kbd>/</kbd>
    </div>
    <button class="btn" id="theme">☀ 浅色</button>
  </div>
  <div class="chips">{''.join(chips)}</div>
  <p class="hint" id="count">{len(entries)} 条工作流</p>
</div>

<main>
{cards}
<div class="empty" id="empty">没有匹配的条目。换个说法，或点「全部」看完整清单。</div>
</main>

<footer>
  <p>数据来源：Anthropic 官方研究与工程博客、Claude Code 官方文档、Codex 文档、MCP / A2A / ACP 规范、agentskills.io、OpenAI《A practical guide to building agents》、12-Factor Agents、LangGraph 文档。
  全部链接于 2026-12-08 校验可达。</p>
  <p>由 <code>build_html.py</code> 从 <code>references/*.md</code> 生成 —— 改条目后重跑即可更新本页。条目锚点形如 <code>#e33</code>，可直接分享。</p>
</footer>

</div>
<button class="up" id="up" title="回到顶部">↑</button>
<script>{JS}</script>
</body>
</html>
"""
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(doc, encoding="utf-8")
    size = out.stat().st_size
    print(f"✓ 生成 {out}")
    print(f"  {len(entries)} 条 / {len(ordered)} 类 / {len(files)} 文件 / {total_links} 条来源链接 / {size/1024:.0f} KB")


def main() -> int:
    ap = argparse.ArgumentParser(description="生成 agent-workflows 浏览页")
    ap.add_argument("-o", "--out", default=str(HERE / "report.html"))
    ap.add_argument("--skill", default=str(DEFAULT_SKILL))
    args = ap.parse_args()
    build(Path(args.skill).expanduser(), Path(args.out))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
