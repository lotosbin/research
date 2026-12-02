#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
黎曼猜想依赖图 —— 一键自检。

用法:
    python3 tools/verify.py                 # 用默认 Chrome 校验
    CHROME="/path/to/chrome" python3 tools/verify.py

检查项:
    1. index.html 里的 script 能通过 node --check
    2. 四个视图（图谱/逐步/词典/事实）都能显示
    3. 数据规模：节点 / 步骤 / 词典卡 / 机制图
    4. 公式排版：可见文本里没有残留的 $ 定界符或 \\命令
    5. 机制图几何：文字不越出 viewBox、标签两两不重叠
    6. 节点点击：底部面板能打开并列出前后依赖
    7. 移动端 390px：没有横向溢出

因为 headless 截图在本机无法肉眼判读，几何检查用包围盒计算代替。
"""
import os
import re
import shutil
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = os.path.join(ROOT, "index.html")
CHROME = os.environ.get("CHROME") or "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

PROBE = r"""
<script>
window.addEventListener('load', function(){
  var A = [], o = [];
  function vis(sel){ var e=document.querySelector(sel); return !!(e && e.offsetParent !== null); }
  function count(sel){ return document.querySelectorAll(sel).length; }

  // 视图
  ['graph','path','dict','facts'].forEach(function(v){
    showView(v, false);
    A.push('view.'+v+'='+(vis('#view-'+v)?'ok':'FAIL'));
  });

  // 规模
  A.push('nodes='+count('#gsvg .node'));
  A.push('steps='+count('.step'));
  A.push('dictcards='+count('.dcard'));
  A.push('figs='+count('.mechfig svg'));

  // 公式
  var txt = document.body.innerText || '';
  A.push('dollars='+(txt.match(/\$/g)||[]).length);
  A.push('cmds='+(txt.match(/\\[a-zA-Z]+/g)||[]).length);
  A.push('mj='+count('.mj'));
  A.push('frac='+count('.mj .frac'));
  A.push('sqrt='+count('.mj .sqrt'));
  A.push('sup='+count('.mj sup'));

  // 机制图几何：越界 + 重叠
  var figBad = 0, figDetail = [];
  document.querySelectorAll('.mechfig').forEach(function(f, fi){
    var svg = f.querySelector('svg'), vb = svg.viewBox.baseVal, sr = svg.getBoundingClientRect();
    var sc = sr.width / vb.width, items = [];
    svg.querySelectorAll('text').forEach(function(t){
      var r = t.getBoundingClientRect();
      items.push({t:(t.textContent||'').replace(/[^\x00-\x7F]/g,'?'),
                  x:(r.left-sr.left)/sc, y:(r.top-sr.top)/sc, w:r.width/sc, h:r.height/sc});
    });
    var oob = items.filter(function(i){
      return i.x < -1 || i.y < -1 || i.x+i.w > vb.width+1 || i.y+i.h > vb.height+1; });
    var ov = 0;
    for (var i=0;i<items.length;i++) for (var j=i+1;j<items.length;j++){
      var a=items[i], b=items[j];
      var ix = Math.max(0, Math.min(a.x+a.w, b.x+b.w) - Math.max(a.x, b.x));
      var iy = Math.max(0, Math.min(a.y+a.h, b.y+b.h) - Math.max(a.y, b.y));
      if (ix*iy > 0.30*Math.min(a.w*a.h, b.w*b.h)) ov++;
    }
    if (oob.length || ov) { figBad++; figDetail.push('fig'+fi+' oob='+oob.length+' ov='+ov); }
  });
  A.push('figbad='+figBad);
  if (figDetail.length) A.push('figdetail='+figDetail.join(';'));

  // 节点点击
  showView('graph', false);
  var n = document.querySelector('#gsvg .node');
  n.dispatchEvent(new MouseEvent('click', {bubbles:true}));
  A.push('panel='+(document.getElementById('panel').className.indexOf('open')>=0?'ok':'FAIL'));
  A.push('chips='+count('#panel .chip'));

  document.title = A.join(' | ');
});
</script>
"""

MOBILE = r"""
<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0">
<iframe id="f" src="__PAGE__" style="width:390px;height:1200px;border:0"></iframe>
<script>
document.getElementById('f').addEventListener('load', function(){
  var d = this.contentDocument, w = this.contentWindow;
  document.title = 'inner=' + w.innerWidth + ' | scroll=' + d.documentElement.scrollWidth +
                   ' | figs=' + d.querySelectorAll('.mechfig').length;
});
</script></body></html>
"""

checks = []


def ok(name, cond, detail=""):
    checks.append((name, bool(cond), detail))
    print("%-4s %-26s %s" % ("PASS" if cond else "FAIL", name, detail))


def chrome(args):
    return subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars",
                           "--allow-file-access-from-files", "--virtual-time-budget=5000"] + args,
                          capture_output=True, text=True, timeout=120)


def title_of(dump):
    m = re.search(r"<title>(.*?)</title>", dump, re.S)
    return m.group(1) if m else ""


def main():
    if not os.path.exists(PAGE):
        print("找不到 index.html:", PAGE)
        return 2
    if not os.path.exists(CHROME):
        print("找不到 Chrome:", CHROME, "（可用 CHROME=... 覆盖）")
        return 2

    # 1. JS 语法
    page = open(PAGE, encoding="utf-8").read()
    blocks = re.findall(r"<script>(.*?)</script>", page, re.S)
    tmp = tempfile.mkdtemp(prefix="riemann-verify-")
    js_ok = True
    for i, b in enumerate(blocks):
        p = os.path.join(tmp, "chk%d.js" % i)
        open(p, "w", encoding="utf-8").write(b)
        r = subprocess.run(["node", "--check", p], capture_output=True, text=True)
        if r.returncode != 0:
            js_ok = False
            print(r.stderr[:800])
    ok("js-syntax", js_ok, "%d 个 script 块" % len(blocks))

    # 1b. 编码声明（本地打开时没有 charset 会被系统 locale 解成乱码）
    head = page[:200].lower()
    ok("charset-declared", "<meta charset" in head, page[:60].split("\n")[0])

    # 2~6. 功能与几何
    probe = os.path.join(tmp, "probe.html")
    open(probe, "w", encoding="utf-8").write(page + PROBE)
    dump = chrome(["--window-size=1440,2000", "--dump-dom", "file://" + probe]).stdout
    kv = dict(p.split("=", 1) for p in title_of(dump).split(" | ") if "=" in p)

    # 2c. 解码正确性：浏览器读到的中文必须与源码一致
    ok("encoding-ok", "黎曼猜想" in dump and "关键机制图解" in dump,
       "浏览器按 UTF-8 解码" if "关键机制图解" in dump else "疑似乱码")

    for v in ("graph", "path", "dict", "facts"):
        ok("view-" + v, kv.get("view." + v) == "ok", kv.get("view." + v, "missing"))

    ok("node-count", kv.get("nodes") == "69", "节点 " + kv.get("nodes", "?"))
    ok("step-count", kv.get("steps") == "9", "步骤 " + kv.get("steps", "?"))
    ok("dict-count", kv.get("dictcards") == "69", "词典卡 " + kv.get("dictcards", "?"))
    ok("figure-count", kv.get("figs") == "5", "机制图 " + kv.get("figs", "?"))

    ok("formula-dollars", kv.get("dollars") == "0", "可见 $ " + kv.get("dollars", "?"))
    ok("formula-cmds", kv.get("cmds") == "0", "遗留 \\命令 " + kv.get("cmds", "?"))
    ok("formula-rendered", kv.get("mj", "0") != "0",
       "mj=%s frac=%s sqrt=%s sup=%s" % (kv.get("mj"), kv.get("frac"), kv.get("sqrt"), kv.get("sup")))

    ok("figure-geometry", kv.get("figbad") == "0",
       kv.get("figdetail", "全部在框内且不重叠"))

    ok("panel-open", kv.get("panel") == "ok", "chips=" + kv.get("chips", "?"))

    # 7. 移动端
    mpath = os.path.join(tmp, "mobile.html")
    open(mpath, "w", encoding="utf-8").write(MOBILE.replace("__PAGE__", PAGE))
    mt = title_of(chrome(["--window-size=520,1200", "--dump-dom", "file://" + mpath]).stdout)
    mv = dict(p.split("=", 1) for p in mt.split(" | ") if "=" in p)
    ok("mobile-no-overflow", mv.get("scroll", "999") <= "390",
       "inner=%s scroll=%s figs=%s" % (mv.get("inner"), mv.get("scroll"), mv.get("figs")))

    shutil.rmtree(tmp, ignore_errors=True)
    bad = [n for n, c, _ in checks if not c]
    print("\n%d/%d 通过" % (len(checks) - len(bad), len(checks)))
    if bad:
        print("失败:", ", ".join(bad))
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
