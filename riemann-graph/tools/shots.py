#!/usr/bin/env python3
"""重新生成 screenshots/ 里的整页截图。

用法：python3 tools/shots.py
需要本机装有 Google Chrome。先用探针量出每个视图的真实高度，再按该高度截图，
避免固定窗口高度留下大片空白。
"""
import os
import re
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = os.path.join(ROOT, "index.html")
OUT = os.path.join(ROOT, "screenshots")
CHROME = os.environ.get(
    "CHROME", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")

# 视图 -> (文件名, 视口宽)
VIEWS = [
    ("graph", "v-graph.png", 1440),
    ("path", "v-path.png", 1440),
    ("dict", "v-dict.png", 1440),
    ("facts", "v-facts.png", 1440),
    ("graph", "m-graph.png", 500),
]

MEASURE = """
<script>
window.addEventListener('load', function(){
  setTimeout(function(){
    var v = document.querySelector('.view:not([hidden])');
    document.title = 'H=' + document.documentElement.scrollHeight;
  }, 300);
});
</script>
"""


def run(args):
    return subprocess.run(args, capture_output=True, text=True)


def height_for(view, width):
    tmp = tempfile.mkdtemp(prefix="riemann-shot-")
    probe = os.path.join(tmp, "probe.html")
    page = open(PAGE, encoding="utf-8").read()
    open(probe, "w", encoding="utf-8").write(page + MEASURE)
    out = run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars",
               "--virtual-time-budget=3000",
               "--window-size=%d,1200" % width,
               "--dump-dom", "file://" + probe + "#" + view]).stdout
    m = re.search(r"H=(\d+)", out)
    return int(m.group(1)) if m else 1200


def main():
    if not os.path.exists(CHROME):
        print("找不到 Chrome:", CHROME)
        return 2
    os.makedirs(OUT, exist_ok=True)
    for view, name, width in VIEWS:
        h = height_for(view, width)
        target = os.path.join(OUT, name)
        run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars",
             "--virtual-time-budget=4000",
             "--window-size=%d,%d" % (width, h),
             "--screenshot=" + target, "file://" + PAGE + "#" + view])
        size = os.path.getsize(target) if os.path.exists(target) else 0
        print("%-14s %5dx%-5d %6.1f KB" % (name, width, h, size / 1024.0))
    return 0


if __name__ == "__main__":
    sys.exit(main())
