/* 迷你 TeX 渲染器：$...$ / $$...$$
   约定：不依赖任何 CDN、不使用 KaTeX/MathJax，输出纯 HTML + CSS，颜色全部 currentColor。
   支持：\frac \sqrt \mathbb \mathrm \text ^ _ greek/symbol 映射 {} 分组 */
(function () {
  "use strict";

  var SYM = {
    alpha:"α",beta:"β",gamma:"γ",delta:"δ",epsilon:"ε",varepsilon:"ϵ",zeta:"ζ",eta:"η",
    theta:"θ",vartheta:"ϑ",iota:"ι",kappa:"κ",lambda:"λ",mu:"μ",nu:"ν",xi:"ξ",
    pi:"π",varpi:"ϖ",rho:"ρ",varrho:"ϱ",sigma:"σ",varsigma:"ς",tau:"τ",upsilon:"υ",
    phi:"φ",varphi:"ϕ",chi:"χ",psi:"ψ",omega:"ω",
    Gamma:"Γ",Delta:"Δ",Theta:"Θ",Lambda:"Λ",Xi:"Ξ",Pi:"Π",Sigma:"Σ",Upsilon:"Υ",
    Phi:"Φ",Psi:"Ψ",Omega:"Ω",
    le:"≤",leq:"≤",ge:"≥",geq:"≥",neq:"≠",ne:"≠",equiv:"≡",approx:"≈",sim:"∼",
    subset:"⊂",subseteq:"⊆",supset:"⊃",supseteq:"⊇",subsetneq:"⊊",
    in:"∈",notin:"∉",ni:"∋",propto:"∝",parallel:"∥",
    to:"→",rightarrow:"→",Rightarrow:"⇒",leftarrow:"←",Leftarrow:"⇐",
    leftrightarrow:"↔",Leftrightarrow:"⇔",mapsto:"↦",implies:"⇒",iff:"⇔",
    times:"×",cdot:"·",div:"÷",pm:"±",mp:"∓",oplus:"⊕",ominus:"⊖",otimes:"⊗",
    perp:"⊥",angle:"∠",circ:"∘",star:"⋆",ast:"∗",bullet:"•",
    infty:"∞",partial:"∂",nabla:"∇",forall:"∀",exists:"∃",neg:"¬",lnot:"¬",
    land:"∧",wedge:"∧",lor:"∨",vee:"∨",oplus2:"⊕",
    ldots:"…",dots:"…",cdots:"⋯",vdots:"⋮",ddots:"⋱",
    lceil:"⌈",rceil:"⌉",lfloor:"⌊",rfloor:"⌋",
    emptyset:"∅",varnothing:"∅",aleph:"ℵ",hbar:"ℏ",Re:"ℜ",Im:"ℑ",
    prime:"′",deg:"°",top:"⊤",bot:"⊥",cup:"∪",cap:"∩",setminus:"∖",
    ll:"≪",gg:"≫",asymp:"≍",doteq:"≐",models:"⊧",vdash:"⊢",dashv:"⊣",
    lor2:"∨",land2:"∧",prec:"≺",succ:"≻",preceq:"⪯",succeq:"⪰",
    nmid:"∤",nsubseteq:"⊄",nsubset:"⊄",nsim:"≁",cong:"≅",
    longleftarrow:"⟵",longrightarrow:"⟶",longleftrightarrow:"⟷",
    injlim:"inj lim",varinjlim:"varinjlim",
    ell:"ℓ",sum:"∑",prod:"∏",int:"∫",iint:"∬",oint:"∮",
    bowtie:"⋈",sqsubseteq:"⊑",sqsupseteq:"⊒",odot:"⊙"
  };

  var BBLACK = {
    R:"ℝ", N:"ℕ", Z:"ℤ", C:"ℂ", Q:"ℚ", F:"𝔽", P:"ℙ", E:"𝔼", H:"ℍ",
    A:"𝔸", B:"𝔹", D:"𝔻", G:"𝔾", H:"ℍ", I:"𝕀", J:"𝕁", K:"𝕂", L:"𝕃",
    M:"𝕄", O:"𝕆", S:"𝕊", T:"𝕋", U:"𝕌", V:"𝕍", W:"𝕎", X:"𝕏", Y:"𝕐"
  };

  // Upright multi-letter function names.
  var FUNCS = {
    min: "min", max: "max", log: "log", ln: "ln", exp: "exp", sup: "sup", inf: "inf",
    lim: "lim", det: "det", dim: "dim", rank: "rank", deg: "deg", gcd: "gcd",
    sin: "sin", cos: "cos", tan: "tan", Pr: "Pr", poly: "poly", tr: "tr",
    ker: "ker", ran: "ran", span: "span", arg: "arg", Hom: "Hom", id: "id",
    loglog: "log log"
  };

  function esc(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  /* ---- tokenizer ---- */
  function tokenize(src) {
    var out = [], i = 0, n = src.length;
    function readGroup() {
      // assumes src[i] === '{'
      var depth = 0, start = i, body = "";
      for (; i < n; i++) {
        var c = src[i];
        if (c === "{") { depth++; if (depth === 1) { start = i + 1; continue; } }
        else if (c === "}") { depth--; if (depth === 0) { body = src.slice(start, i); i++; return body; } }
        else if (c === "\\") {
          // escaped char inside group: copy verbatim
          body += c;
          if (i + 1 < n) { body += src[i + 1]; i++; }
          continue;
        }
        body += c;
      }
      return body;
    }
    while (i < n) {
      var c = src[i];
      if (c === "\\") {
        var m = /^\\([A-Za-z]+|.)/.exec(src.slice(i));
        if (!m) { i++; continue; }
        var cmd = m[1], raw = m[0];
        i += raw.length;
        if (cmd === "frac" || cmd === "dfrac" || cmd === "tfrac") {
          var a = readGroup(), b = readGroup();
          out.push({ t: "frac", a: a, b: b });
        } else if (cmd === "sqrt") {
          // optional index
          var idx = "";
          if (src[i] === "[") {
            var j = src.indexOf("]", i);
            if (j > 0) { idx = src.slice(i + 1, j); i = j + 1; }
          }
          out.push({ t: "sqrt", a: readGroup(), i: idx });
        } else if (cmd === "mathbb" || cmd === "mathcal" || cmd === "mathbf" || cmd === "mathscr") {
          var g = readGroup();
          out.push({ t: "bb", a: g, style: cmd });
        } else if (cmd === "mathrm" || cmd === "operatorname" || cmd === "mathsf" || cmd === "textbf" || cmd === "textit") {
          out.push({ t: "rm", a: readGroup() });
        } else if (FUNCS[cmd] !== undefined) {
          out.push({ t: "txt", a: FUNCS[cmd] });
        } else if (cmd === "text" || cmd === "mbox" || cmd === "operatorname") {
          out.push({ t: "txt", a: readGroup() });
        } else if (cmd === "left" || cmd === "right" || cmd === "big" || cmd === "Big" ||
                   cmd === "bigl" || cmd === "bigr" || cmd === "Bigl" || cmd === "Bigr" ||
                   cmd === "middle") {
          if (src[i] === "\\") { continue; } // \Big\lfloor: let the next command parse
          i++; // skip the delimiter char
        } else if (cmd === "pmod") {
          out.push({ t: "txt", a: "(mod " + readGroup() + ")" });
        } else if (cmd === "overline" || cmd === "widehat" || cmd === "tilde" ||
                   cmd === "hat" || cmd === "bar" || cmd === "vec") {
          var argov = (src[i] === "{") ? readGroup() : (src[i] || "");
          if (src[i] !== "{") i += argov.length;
          out.push({ t: "ov", a: argov, style: cmd });
        } else if (cmd === "begin" || cmd === "end") {
          var env = readGroup();
          out.push({ t: "env", a: env });
        } else if (cmd === "quad") { out.push({ t: "sp", a: "1em" }); }
        else if (cmd === "qquad") { out.push({ t: "sp", a: "2em" }); }
        else if (cmd === ",") { out.push({ t: "sp", a: "0.16em" }); }
        else if (cmd === ";") { out.push({ t: "sp", a: "0.28em" }); }
        else if (cmd === ":") { out.push({ t: "sp", a: "0.22em" }); }
        else if (cmd === "!") { out.push({ t: "sp", a: "-0.16em" }); }
        else if (cmd === "\\") { out.push({ t: "br" }); }
        else if (cmd === "|") { out.push({ t: "ch", v: "‖" }); }
        else if (cmd === "{") { out.push({ t: "ch", v: "{" }); }
        else if (cmd === "}") { out.push({ t: "ch", v: "}" }); }
        else if (cmd === "&") { out.push({ t: "ch", v: "&" }); }
        else if (cmd === "%") { out.push({ t: "ch", v: "%" }); }
        else if (cmd === "$") { out.push({ t: "ch", v: "$" }); }
        else if (SYM[cmd] !== undefined) { out.push({ t: "ch", v: SYM[cmd] }); }
        else { out.push({ t: "ch", v: cmd }); }
      } else if (c === "^" || c === "_") {
        i++;
        var arg;
        if (src[i] === "{") { arg = readGroup(); }
        else if (src[i] === "\\") {
          var mm = /^\\([A-Za-z]+|.)/.exec(src.slice(i));
          arg = mm ? mm[1] : "";
          i += mm ? mm[0].length : 0;
        } else { arg = src[i]; i++; }
        out.push({ t: c === "^" ? "sup" : "sub", a: arg });
      } else if (c === "{") {
        out.push({ t: "grp", a: readGroup() });
      } else {
        out.push({ t: "ch", v: c });
        i++;
      }
    }
    return out;
  }

  function render(src) {
    var toks = tokenize(src), html = "";
    for (var k = 0; k < toks.length; k++) {
      var t = toks[k];
      switch (t.t) {
        case "frac":
          html += '<span class="frac"><span class="num">' + render(t.a) +
                  '</span><span class="den">' + render(t.b) + "</span></span>";
          break;
        case "sqrt":
          html += '<span class="rad">' + render(t.a) + "</span>";
          break;
        case "sup":
          html += "<sup>" + render(t.a) + "</sup>";
          break;
        case "sub":
          html += "<sub>" + render(t.a) + "</sub>";
          break;
        case "bb":
          var s = "";
          for (var q = 0; q < t.a.length; q++) {
            var ch = t.a[q];
            s += (t.style === "mathbb" && BBLACK[ch]) ? BBLACK[ch] :
                 (t.style === "mathcal" ? "ℬ" : ch);
          }
          html += '<span class="op">' + s + "</span>";
          break;
        case "rm":
          html += '<span class="op">' + esc(t.a) + "</span>";
          break;
        case "txt":
          html += '<span class="op txt">' + esc(t.a) + "</span>";
          break;
        case "ov":
          html += '<span class="ov">' + render(t.a) + "</span>";
          break;
        case "grp":
          html += render(t.a);
          break;
        case "sp":
          html += '<span style="display:inline-block;width:' + t.a + '"></span>';
          break;
        case "br":
          html += "<br>";
          break;
        case "env":
          html += "";
          break;
        default:
          html += esc(t.v);
      }
    }
    return html;
  }

  function process(root) {
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        var p = node.parentNode;
        while (p && p !== root) {
          var tag = p.nodeName;
          if (tag === "CODE" || tag === "PRE" || tag === "SCRIPT" || tag === "STYLE") {
            return NodeFilter.FILTER_REJECT;
          }
          p = p.parentNode;
        }
        return node.nodeValue.indexOf("$") >= 0 ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    });
    var targets = [], node;
    while ((node = walker.nextNode())) targets.push(node);
    for (var i = 0; i < targets.length; i++) {
      var txt = targets[i].nodeValue;
      if (txt.indexOf("$") < 0) continue;
      var frag = document.createDocumentFragment();
      var re = /\$\$([\s\S]+?)\$\$|\$([^$]+?)\$/g, m, last = 0;
      while ((m = re.exec(txt)) !== null) {
        if (m.index > last) frag.appendChild(document.createTextNode(txt.slice(last, m.index)));
        if (m[1] !== undefined) {
          var d = document.createElement("span");
          d.className = "display";
          d.innerHTML = render(m[1]);
          frag.appendChild(d);
        } else {
          var s = document.createElement("span");
          s.className = "math";
          s.innerHTML = render(m[2]);
          frag.appendChild(s);
        }
        last = re.lastIndex;
      }
      if (last < txt.length) frag.appendChild(document.createTextNode(txt.slice(last)));
      targets[i].parentNode.replaceChild(frag, targets[i]);
    }
  }

  function boot() {
    // Hand-authored <div class="display"> blocks may hold raw TeX (no $
    // delimiters); render those too, then run the normal $ scan.
    var raw = document.querySelectorAll(".math, .display");
    for (var r = 0; r < raw.length; r++) {
      var el = raw[r];
      if (el.children.length) continue; // already rendered or contains markup
      var src = el.textContent.replace(/\$\$/g, "").replace(/^\s*\$|\$\s*$/g, "");
      if (src.indexOf("\\") < 0 && src.indexOf("^") < 0 && src.indexOf("_") < 0) continue;
      el.innerHTML = render(src);
    }
    process(document.body);
    document.documentElement.setAttribute("data-math", "done");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
