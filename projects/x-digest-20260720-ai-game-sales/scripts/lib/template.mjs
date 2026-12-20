import { TERMS } from "./terms.mjs";

const esc = (s) => String(s);

export function render(cfg) {
  const { id, title, subtitle, kicker, meta, sections, footNote } = cfg;
  const toc = sections.map((s, i) =>
    '<a class="toc-item" href="#' + s.id + '"><span class="toc-num">' + String(i + 1).padStart(2, "0") + '</span><span class="toc-t">' + s.title + '</span></a>'
  ).join("\n");

  const body = sections.map((s, i) =>
    '<section id="' + s.id + '">' +
      '<div class="sec-head"><span class="sec-num">' + String(i + 1).padStart(2, "0") + '</span>' +
      '<h2>' + s.title + '</h2></div>' + s.html + '</section>'
  ).join("\n");

  const dict = JSON.stringify(TERMS);

  return '<!doctype html>\n<html lang="zh-CN">\n<head>\n<meta charset="utf-8">\n' +
    '<meta name="viewport" content="width=device-width,initial-scale=1">\n' +
    '<title>' + title + '</title>\n<style>' + CSS + '</style>\n</head>\n<body>\n' +
    '<button id="tone" class="tone" aria-label="开启音效">静</button>\n' +
    '<aside id="side">' +
      '<div class="brand"><span class="seal">景</span><span class="brand-t">远景科技 · 研究</span></div>' +
      '<nav id="toc">' + toc + '</nav>' +
      '<div class="side-foot">' + (meta || "") + '</div>' +
    '</aside>' +
    '<main>' +
      '<header class="hero">' +
        (kicker ? '<div class="kicker">' + kicker + '</div>' : "") +
        '<h1>' + title + '</h1>' +
        (subtitle ? '<p class="sub">' + subtitle + '</p>' : "") +
        '<div class="rule"></div>' +
        (meta ? '<p class="hero-meta">' + meta + '</p>' : "") +
      '</header>' +
      body +
      (footNote ? '<footer>' + footNote + '</footer>' : "") +
    '</main>' +
    '<div id="card" class="card" role="dialog" aria-hidden="true">' +
      '<button id="cardClose" class="card-x" aria-label="关闭">×</button>' +
      '<div class="card-k">术语</div>' +
      '<h3 id="cardT"></h3><p id="cardD"></p>' +
    '</div>' +
    '<script>' +
      'var DICT=' + dict + ';' +
      PAGE_JS +
    '</script>\n</body>\n</html>';
}

const PAGE_JS = `
(function(){
  var card=document.getElementById('card'),cardT=document.getElementById('cardT'),cardD=document.getElementById('cardD');
  function openTerm(k){
    var t=DICT[k]; if(!t){return;}
    cardT.textContent=t.t; cardD.textContent=t.d;
    card.classList.add('on'); card.setAttribute('aria-hidden','false');
    var r=document.querySelector('.term[data-term="'+k+'"]');
    if(r){document.querySelectorAll('.term.active').forEach(function(e){e.classList.remove('active');});r.classList.add('active');}
  }
  function closeTerm(){card.classList.remove('on');card.setAttribute('aria-hidden','true');document.querySelectorAll('.term.active').forEach(function(e){e.classList.remove('active');});}
  document.addEventListener('click',function(e){
    var el=e.target.closest?e.target.closest('.term'):null;
    if(el){e.preventDefault();openTerm(el.getAttribute('data-term'));return;}
    if(e.target.closest && (e.target.closest('#card')||e.target.closest('#cardClose'))){return;}
    if(card.classList.contains('on')){closeTerm();}
  });
  document.getElementById('cardClose').addEventListener('click',closeTerm);
  document.addEventListener('keydown',function(e){if(e.key==='Escape'){closeTerm();}});

  // 滚动高亮
  var items=[].slice.call(document.querySelectorAll('.toc-item'));
  var secs=[].slice.call(document.querySelectorAll('main section'));
  function mark(){
    var y=window.scrollY+140,cur=0;
    for(var i=0;i<secs.length;i++){ if(secs[i].offsetTop<=y){cur=i;} }
    items.forEach(function(a,i){a.classList.toggle('on',i===cur);});
  }
  window.addEventListener('scroll',mark,{passive:true}); mark();

  // 古琴泛音式音效：纯正弦整数倍泛音，软起音，指数长余韵
  var ac=null,on=false;
  function ctx(){ if(!ac){ ac=new (window.AudioContext||window.webkitAudioContext)(); } return ac; }
  function pluck(freq,dur){
    if(!on){return;}
    var a=ctx(), t=a.currentTime;
    var master=a.createGain();
    master.gain.setValueAtTime(0.0001,t);
    master.gain.exponentialRampToValueAtTime(0.55,t+0.012);
    master.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    master.connect(a.destination);
    var amps=[1,0.42,0.24,0.12,0.06];
    for(var i=0;i<amps.length;i++){
      var o=a.createOscillator(), g=a.createGain();
      o.type='sine'; o.frequency.value=freq*(i+1);
      g.gain.value=amps[i]/2.2;
      o.connect(g); g.connect(master);
      o.start(t); o.stop(t+dur+0.05);
    }
  }
  document.getElementById('tone').addEventListener('click',function(){
    on=!on; this.textContent=on?'音':'静';
    if(on){ if(ac&&ac.state==='suspended'){ac.resume();} pluck(523.25,1.6); }
  });
  document.addEventListener('click',function(e){
    if(!on){return;}
    if(e.target.closest && e.target.closest('.term')){pluck(659.25,1.4);return;}
    if(e.target.closest && e.target.closest('.toc-item')){pluck(392.0,1.5);return;}
    if(e.target.closest && e.target.closest('a')){pluck(440.0,1.2);}
  });

  // 自检：音效参数 + 结构
  window.__check=function(){
    return new Promise(function(res){
      var ac2=new (window.OfflineAudioContext||window.webkitOfflineAudioContext)(1,44100*2,44100);
      var dur=1.6,t=0;
      var master=ac2.createGain();
      master.gain.setValueAtTime(0.0001,t);
      master.gain.exponentialRampToValueAtTime(0.55,t+0.012);
      master.gain.exponentialRampToValueAtTime(0.0001,t+dur);
      master.connect(ac2.destination);
      var amps=[1,0.42,0.24,0.12,0.06];
      for(var i=0;i<amps.length;i++){
        var o=ac2.createOscillator(), g=ac2.createGain();
        o.type='sine'; o.frequency.value=523.25*(i+1); g.gain.value=amps[i]/2.2;
        o.connect(g); g.connect(master); o.start(0); o.stop(dur+0.05);
      }
      ac2.startRendering().then(function(buf){
        var d=buf.getChannelData(0),peak=0,zc=0;
        for(var i=1;i<d.length;i++){ var v=Math.abs(d[i]); if(v>peak){peak=v;} if((d[i-1]<0&&d[i]>=0)||(d[i-1]>0&&d[i]<=0)){zc++;} }
        res({
          sections:document.querySelectorAll('main section').length,
          toc:document.querySelectorAll('.toc-item').length,
          terms:document.querySelectorAll('.term').length,
          termsDefined:Object.keys(DICT).length,
          peak:Math.round(peak*1000)/1000,
          zcr:Math.round(zc/(d.length/44100)),
          audioOk: (peak<=0.62 && zc/(d.length/44100)<=2600)
        });
      });
    });
  };
})();
`;

const CSS = `
:root{
  --mibai:#F7F3E8; --tianqing:#7EC5D0; --yuqing:#5ed6c0; --zhusha:#E43F2D;
  --liujin:#E6B422; --zhuqing:#789262; --dailan:#425066; --xiangse:#F0CE85;
  --ink:#2a2a28; --ink2:#5b5b54; --line:rgba(66,80,102,.14);
}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{
  margin:0;background:var(--mibai);color:var(--ink);
  font-family:"Songti SC","Source Han Serif SC","Noto Serif SC",Georgia,serif;
  font-size:16.5px;line-height:1.95;letter-spacing:.01em;
  background-image:radial-gradient(circle at 18% 12%,rgba(126,197,208,.10),transparent 42%),
                   radial-gradient(circle at 82% 78%,rgba(240,206,133,.13),transparent 46%);
  background-attachment:fixed;
}
aside#side{
  position:fixed;left:0;top:0;width:250px;height:100vh;padding:34px 22px 24px;
  border-right:1px solid var(--line);background:rgba(247,243,232,.86);
  backdrop-filter:blur(6px);display:flex;flex-direction:column;gap:22px;z-index:20;
}
.brand{display:flex;align-items:center;gap:10px;font-size:13px;color:var(--ink2);letter-spacing:.14em}
.seal{
  display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;
  background:var(--zhusha);color:#FBF7EE;font-size:15px;border-radius:2px;
  box-shadow:0 1px 0 rgba(0,0,0,.08);transform:rotate(-2deg);
}
nav#toc{display:flex;flex-direction:column;gap:2px;overflow:auto;flex:1}
.toc-item{
  display:flex;gap:10px;align-items:baseline;text-decoration:none;color:var(--ink2);
  font-size:13.5px;line-height:1.5;padding:7px 8px 7px 6px;border-left:2px solid transparent;
  transition:color .2s,border-color .2s,background .2s;
}
.toc-item .toc-num{font-family:ui-monospace,Menlo,monospace;font-size:11px;color:rgba(66,80,102,.45)}
.toc-item:hover{color:var(--dailan);background:rgba(126,197,208,.10)}
.toc-item.on{color:var(--dailan);border-left-color:var(--zhusha);background:rgba(126,197,208,.13);font-weight:600}
.side-foot{font-size:11.5px;color:rgba(66,80,102,.55);line-height:1.7;border-top:1px solid var(--line);padding-top:14px}

main{margin-left:250px;padding:0 6vw 140px;max-width:900px}
.hero{padding:110px 0 64px;position:relative}
.kicker{font-size:12px;letter-spacing:.32em;color:var(--zhuqing);margin-bottom:26px}
h1{font-size:clamp(30px,3.6vw,46px);line-height:1.32;margin:0 0 22px;font-weight:600;letter-spacing:.02em}
.sub{font-size:17px;color:var(--ink2);margin:0 0 26px;max-width:36em;line-height:1.9}
.rule{width:64px;height:3px;background:var(--zhusha);margin:0 0 22px;border-radius:2px}
.hero-meta{font-size:12.5px;color:rgba(66,80,102,.62);letter-spacing:.06em;margin:0;font-family:ui-monospace,Menlo,monospace}

section{padding:54px 0 10px;border-top:1px solid var(--line);margin-top:52px}
.sec-head{display:flex;align-items:baseline;gap:16px;margin-bottom:26px}
.sec-num{font-family:ui-monospace,Menlo,monospace;font-size:12px;color:var(--tianqing);letter-spacing:.1em;padding-top:6px}
h2{font-size:clamp(21px,2.2vw,27px);margin:0;font-weight:600;letter-spacing:.02em;line-height:1.5}
h3{font-size:17.5px;margin:34px 0 12px;color:var(--dailan);font-weight:600}
h3:before{content:"";display:inline-block;width:7px;height:7px;background:var(--liujin);margin-right:9px;transform:rotate(45deg) translateY(-2px)}
p{margin:0 0 18px;max-width:38em}
ul,ol{margin:0 0 20px;padding-left:1.3em;max-width:38em}
li{margin-bottom:9px}
strong{color:var(--dailan);font-weight:600}
em{font-style:normal;background:linear-gradient(transparent 62%,rgba(240,206,133,.55) 0);padding:0 1px}
blockquote{
  margin:26px 0;padding:20px 26px;border-left:2px solid var(--tianqing);
  background:rgba(255,255,255,.5);color:var(--ink2);font-size:15.5px;
}
blockquote p:last-child{margin-bottom:0}
code{font-family:ui-monospace,Menlo,monospace;font-size:13.5px;background:rgba(66,80,102,.07);padding:2px 6px;border-radius:3px}
pre{background:rgba(66,80,102,.055);border:1px solid var(--line);padding:18px 20px;overflow:auto;font-size:13px;line-height:1.75;border-radius:3px}
pre code{background:none;padding:0}
table{width:100%;border-collapse:collapse;margin:24px 0 28px;font-size:14.5px}
th,td{text-align:left;padding:11px 12px;border-bottom:1px solid var(--line);vertical-align:top;line-height:1.7}
th{font-weight:600;color:var(--dailan);background:rgba(126,197,208,.10);font-size:13.5px;letter-spacing:.04em;white-space:nowrap}
td:first-child,th:first-child{min-width:6.5em}
tbody tr:hover{background:rgba(255,255,255,.45)}
a{color:var(--dailan);text-decoration:none;border-bottom:1px solid rgba(66,80,102,.28)}
a:hover{border-bottom-color:var(--zhusha);color:var(--zhusha)}

.term{
  border-bottom:1px dashed var(--zhuqing);cursor:help;padding:0 1px;
  transition:background .18s,border-color .18s;
}
.term:hover{background:rgba(126,197,208,.22);border-bottom-color:var(--dailan)}
.term.active{background:rgba(240,206,133,.55);border-bottom-color:var(--zhusha)}

.card{
  position:fixed;right:30px;top:50%;transform:translateY(-50%) translateX(16px);
  width:330px;max-height:70vh;overflow:auto;background:#FFFDF6;border:1px solid var(--line);
  box-shadow:0 18px 44px rgba(66,80,102,.16);padding:26px 26px 24px;border-radius:3px;
  opacity:0;pointer-events:none;transition:opacity .26s,transform .26s;z-index:60;
}
.card.on{opacity:1;pointer-events:auto;transform:translateY(-50%) translateX(0)}
.card-x{position:absolute;right:10px;top:8px;border:0;background:none;font-size:20px;color:rgba(66,80,102,.5);cursor:pointer;line-height:1}
.card-k{font-size:10.5px;letter-spacing:.3em;color:var(--zhuqing);margin-bottom:10px}
.card h3{margin:0 0 10px;font-size:16px;color:var(--dailan)}
.card h3:before{display:none}
.card p{margin:0;font-size:14px;line-height:1.85;color:var(--ink2);max-width:none}

.tone{
  position:fixed;right:26px;top:22px;z-index:50;width:38px;height:38px;border-radius:50%;
  border:1px solid var(--line);background:rgba(255,253,246,.9);color:var(--ink2);
  font-family:inherit;font-size:14px;cursor:pointer;transition:all .2s;
}
.tone:hover{border-color:var(--zhuqing);color:var(--zhusha)}

.note{
  font-size:13.5px;color:rgba(66,80,102,.7);background:rgba(255,255,255,.55);
  border:1px solid var(--line);padding:16px 20px;margin:22px 0;line-height:1.8;
}
.kpi{display:flex;flex-wrap:wrap;gap:18px 20px;margin:28px 0 34px}
.kpi div{min-width:104px}
.kpi b{display:block;font-size:26px;color:var(--zhuqing);font-family:ui-monospace,Menlo,monospace;letter-spacing:-.01em}
.kpi span{font-size:12.5px;color:var(--ink2);letter-spacing:.05em}
footer{border-top:1px solid var(--line);margin-top:70px;padding-top:26px;font-size:12.5px;color:rgba(66,80,102,.6);line-height:1.9;max-width:38em}

@media (max-width:980px){
  aside#side{position:static;width:auto;height:auto;border-right:0;border-bottom:1px solid var(--line)}
  nav#toc{max-height:none}
  main{margin-left:0;padding:0 22px 90px}
  .hero{padding:56px 0 40px}
  .card{right:12px;left:12px;width:auto;top:auto;bottom:16px;transform:translateY(16px)}
  .card.on{transform:translateY(0)}
  .tone{top:auto;bottom:18px;right:18px}
}
`;

export { CSS };
