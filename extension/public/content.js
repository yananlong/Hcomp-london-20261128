// Glance page overlay. Draws what the side panel tells it to: the calibration dot, the gaze grid
// (one glass tile per suggested action), the live gaze point, and the agent's cursor and status.
// Everything is pointer-events: none, so the page (and the agent's clicks) work underneath.
(() => {
  if (window.__glanceOverlay) return;
  window.__glanceOverlay = true;

  const host = document.createElement("glance-overlay");
  host.style.cssText = "all:initial;position:fixed;inset:0;z-index:2147483647;pointer-events:none;";
  const root = host.attachShadow({ mode: "closed" });
  root.innerHTML = `
<style>
:host{all:initial}
*{box-sizing:border-box;font-family:ui-rounded,"SF Pro Rounded",system-ui,-apple-system,"Segoe UI",sans-serif}
.layer{position:fixed;inset:0;pointer-events:none}
.hidden{display:none !important}
.glass{
  background:#F8F6F1;border:1px solid rgba(20,20,20,.14);color:#141414;
  box-shadow:0 1px 2px rgba(20,20,20,.05),0 10px 30px -12px rgba(20,20,20,.25);
}
#dim{background:rgba(242,239,232,.88);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);transition:opacity .4s}
#route{position:fixed;inset:0;width:100%;height:100%}
#route line{stroke:rgba(20,20,20,.3);stroke-width:3;stroke-linecap:round;stroke-dasharray:6 10}
#dot{position:fixed;left:50%;top:50%;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;
  background:#141414;box-shadow:0 0 0 6px rgba(20,20,20,.14);transition:left .45s cubic-bezier(.4,0,.2,1),top .45s cubic-bezier(.4,0,.2,1)}
#dot.validate{background:#fff;box-shadow:inset 0 0 0 4px #141414,0 0 0 6px rgba(20,20,20,.14)}
#dot::after{content:"";position:absolute;left:50%;top:50%;width:6px;height:6px;margin:-3px;border-radius:50%;background:#F2EFE8}
#dot.validate::after{background:#141414}
#dot.capture{animation:shrink var(--cap,900ms) linear forwards}
#dot.pulse{animation:pulse 1.2s ease-in-out infinite}
@keyframes shrink{from{transform:scale(1)}to{transform:scale(.35)}}
@keyframes pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.25)}}
#caption{position:fixed;left:50%;bottom:7vh;transform:translateX(-50%);padding:14px 26px;border-radius:16px;font-size:20px;font-weight:500;letter-spacing:-.01em;max-width:80vw;text-align:center;color:#141414}
#grid{display:grid;gap:14px;padding:14px}
.cell{position:relative;border-radius:18px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;text-align:center;padding:16px;
  opacity:0;transition:opacity .25s,box-shadow .2s,background .2s;border:0}
#grid.show .cell{opacity:1;background:linear-gradient(155deg,rgba(255,255,255,.80),rgba(248,246,241,.66) 55%,rgba(240,236,228,.70));
  -webkit-backdrop-filter:blur(14px) saturate(1.5);backdrop-filter:blur(14px) saturate(1.5);
  box-shadow:inset 0 0 0 1px rgba(20,20,20,.28),inset 0 1.5px 0 rgba(255,255,255,.85),inset 0 -10px 24px -14px rgba(255,255,255,.55),0 8px 24px -14px rgba(20,20,20,.35)}
#grid.show .cell.on{background:linear-gradient(155deg,rgba(255,255,255,.92),rgba(255,255,255,.80));box-shadow:inset 0 0 0 2px #141414,inset 0 1.5px 0 rgba(255,255,255,.9),0 8px 22px -8px rgba(20,20,20,.35)}
.cell .corner{position:absolute;width:20px;height:20px;border:0 solid rgba(20,20,20,.5);border-radius:3px;transition:border-color .2s,transform .2s}
.cell .corner.tl{top:10px;left:10px;border-top-width:3px;border-left-width:3px;border-top-left-radius:8px}
.cell .corner.tr{top:10px;right:10px;border-top-width:3px;border-right-width:3px;border-top-right-radius:8px}
.cell .corner.bl{bottom:10px;left:10px;border-bottom-width:3px;border-left-width:3px;border-bottom-left-radius:8px}
.cell .corner.br{bottom:10px;right:10px;border-bottom-width:3px;border-right-width:3px;border-bottom-right-radius:8px}
.cell.on .corner{border-color:#141414;transform:scale(1.18)}
#grid.show .cell.picked{background:linear-gradient(160deg,oklch(96.5% .03 155),oklch(86% .105 155));box-shadow:inset 0 0 0 3px #3DB46E}
#grid.show .cell.armed{background:linear-gradient(160deg,oklch(97% .015 85),oklch(88.5% .045 85));box-shadow:inset 0 0 0 3px #141414}
#grid.confirm .cell.yes{background:linear-gradient(160deg,oklch(99.4% .004 150) 15%,oklch(94.5% .045 155))}
#grid.confirm .cell.no{background:linear-gradient(160deg,oklch(99.4% .004 30) 15%,oklch(94.5% .04 28))}
#grid.confirm .cell.yes.on{background:linear-gradient(160deg,oklch(96.5% .03 155),oklch(86% .105 155));box-shadow:inset 0 0 0 2px #3DB46E}
#grid.confirm .cell.no.on{background:linear-gradient(160deg,oklch(96.5% .025 28),oklch(86% .09 28));box-shadow:inset 0 0 0 2px #EC5D4F}
.cell .emo{font-size:clamp(28px,5vmin,64px);line-height:1}
.cell .t{font-size:clamp(15px,2.3vmin,30px);font-weight:500;letter-spacing:-.02em;color:#141414}
.cell .d{font-size:clamp(12px,1.5vmin,18px);color:#3F3C38;max-width:28ch}
.cell .ring{position:absolute;top:34px;right:34px;width:34px;height:34px}
.cell .ring circle{fill:none;stroke-width:4}
#gazept{position:fixed;width:30px;height:30px;margin:-15px;border-radius:50%;left:-100px;top:-100px;
  background:radial-gradient(circle,rgba(246,168,206,.7),rgba(188,166,242,.5) 55%,transparent 72%);transition:left .08s linear,top .08s linear}
#cursor{position:fixed;left:-60px;top:-60px;width:28px;height:28px;transition:left .45s cubic-bezier(.3,.7,.2,1),top .45s cubic-bezier(.3,.7,.2,1);filter:drop-shadow(0 2px 6px rgba(20,20,20,.35))}
#ripple{position:fixed;width:60px;height:60px;margin:-30px;border-radius:50%;border:3px solid #141414;opacity:0;pointer-events:none}
#ripple.go{animation:ripple .6s ease-out}
@keyframes ripple{from{transform:scale(.2);opacity:1}to{transform:scale(1.4);opacity:0}}
#cursorlabel{position:fixed;padding:5px 11px;border-radius:8px;font-size:12px;font-weight:500;white-space:nowrap;max-width:320px;overflow:hidden;text-overflow:ellipsis;transition:left .45s cubic-bezier(.3,.7,.2,1),top .45s cubic-bezier(.3,.7,.2,1)}
#status{position:fixed;top:14px;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:10px;padding:9px 18px 9px 12px;border-radius:12px;font-size:14px;font-weight:500;max-width:70vw}
#status .spin{width:16px;height:16px;border-radius:50%;border:2.5px solid rgba(20,20,20,.18);border-top-color:#141414;animation:spin .8s linear infinite}
#status.done .spin{animation:none;border-color:#3DB46E;background:#3DB46E}
#status.error .spin{animation:none;border-color:#EC5D4F;background:#EC5D4F}
#status span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#edge{position:fixed;inset:0;box-shadow:inset 0 0 0 3px #141414;opacity:.8}
@keyframes spin{to{transform:rotate(360deg)}}
#tuner{position:fixed;left:16px;bottom:16px;width:236px;padding:10px 14px 12px;border-radius:16px;color:#141414;transition:opacity .3s}
#tuner .top{display:flex;align-items:baseline;justify-content:space-between;gap:8px}
#tuner .lbl{font-size:15px;font-weight:600;letter-spacing:.01em;transition:color .2s}
#tuner .hint{font-size:11px;font-weight:500;color:#5E5A54;white-space:nowrap}
#tuner .bar{position:relative;height:12px;margin:9px 0 5px;border-radius:999px;
  background:linear-gradient(90deg,#EC5D4F 0%,#F2A08F 16%,#E8DFCB 32%,#7CCB9A 42%,#3DB46E 50%,#7CCB9A 58%,#E8DFCB 68%,#F2A08F 84%,#EC5D4F 100%);
  box-shadow:inset 0 0 0 1px rgba(20,20,20,.18)}
#tuner .tick{position:absolute;top:-3px;bottom:-3px;width:1px;background:rgba(20,20,20,.35)}
#tuner .tick.mid{top:-6px;bottom:-6px;width:2px;margin-left:-1px;background:#141414}
#tuner .needle{position:absolute;top:-6px;bottom:-6px;width:6px;margin-left:-3px;border-radius:3px;background:#fff;
  border:2px solid #141414;box-shadow:0 0 0 2px var(--nc,#fff),0 1px 4px rgba(0,0,0,.35);transition:left .18s ease-out,border-color .2s,box-shadow .2s}
#tuner .ends{display:flex;justify-content:space-between;font-size:10px;font-weight:500;letter-spacing:.04em;text-transform:uppercase;color:#5E5A54}
#tuner.nofac .needle{opacity:.25}
#tuner.ok{box-shadow:0 0 0 2px #3DB46E,0 10px 30px -12px rgba(20,20,20,.25)}
#voice{position:fixed;left:50%;bottom:calc(7vh + 70px);transform:translateX(-50%);display:flex;align-items:center;gap:12px;padding:12px 22px 12px 16px;border-radius:16px;
  font-size:17px;font-weight:500;max-width:78vw;color:#141414}
#voice .bars{display:flex;align-items:center;gap:3px;height:22px}
#voice .bars i{width:4px;border-radius:2px;background:#141414;height:4px;transition:height .08s linear}
#voice span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#voice.think .bars i{animation:blinkled 1s infinite}
#voice.think .bars i:nth-child(2){animation-delay:.15s}#voice.think .bars i:nth-child(3){animation-delay:.3s}#voice.think .bars i:nth-child(4){animation-delay:.45s}#voice.think .bars i:nth-child(5){animation-delay:.6s}
@keyframes blinkled{50%{opacity:.3}}
#tb{position:fixed;left:50%;bottom:calc(7vh + 20px);transform:translateX(-50%);display:flex;gap:10px;padding:8px 14px;border-radius:12px}
#tb i{width:14px;height:14px;border-radius:50%;background:transparent;border:2px solid #141414;transition:background .1s,transform .1s}
#tb i.on{background:#141414;transform:scale(1.2)}
@media (prefers-reduced-motion: reduce){*{animation-duration:1ms !important;transition-duration:1ms !important}}
</style>
<div id="dim" class="layer hidden"></div>
<svg id="route" class="hidden"><line id="rline" x1="0" y1="0" x2="0" y2="0"/></svg>
<div id="grid" class="layer"></div>
<div id="gazept" class="hidden"></div>
<div id="dot" class="hidden"></div>
<div id="caption" class="glass hidden"></div>
<div id="edge" class="hidden"></div>
<div id="ripple"></div>
<svg id="cursor" class="hidden" viewBox="0 0 28 28"><path d="M4 2 L4 22 L9.5 17 L13 25 L16.5 23.5 L13 15.5 L21 15.5 Z" fill="#fff" stroke="#141414" stroke-width="2" stroke-linejoin="round"/></svg>
<div id="cursorlabel" class="glass hidden"></div>
<div id="tuner" class="glass hidden" role="meter" aria-label="Distance from the screen">
  <div class="top"><span class="lbl">Just right</span><span class="hint"></span></div>
  <div class="bar"><i class="tick" style="left:0"></i><i class="tick" style="left:25%"></i><i class="tick mid" style="left:50%"></i><i class="tick" style="left:75%"></i><i class="tick" style="left:100%"></i><i class="needle"></i></div>
  <div class="ends"><span>Too close</span><span>Too far</span></div>
</div>
<div id="tb" class="glass hidden"><i></i><i></i><i></i></div>
<div id="voice" class="glass hidden"><div class="bars"><i></i><i></i><i></i><i></i><i></i></div><span></span></div>
<div id="status" class="glass hidden"><div class="spin"></div><span></span></div>`;
  (document.documentElement || document.body).appendChild(host);

  const $ = (id) => root.getElementById(id);
  const dim = $("dim"), dot = $("dot"), caption = $("caption"), grid = $("grid"), gazept = $("gazept");
  const route = $("route"), rline = $("rline"), cursor = $("cursor"), clabel = $("cursorlabel"), ripple = $("ripple");
  const status = $("status"), edge = $("edge");
  const show = (el, on) => el.classList.toggle("hidden", !on);
  const pct = (v) => `${v * 100}%`;

  // ---- calibration dot --------------------------------------------------------------------------
  function calShow({ target, phase, info }) {
    if (!target) { show(dot, false); show(route, false); return; }
    show(dim, true); show(dot, true);
    const validate = phase.startsWith("validate");
    dot.className = validate ? "validate" : "";
    const place = (p, ms, ease) => {
      dot.style.transition = ms ? `left ${ms}ms ${ease},top ${ms}ms ${ease}` : "none";
      dot.style.left = pct(p.x); dot.style.top = pct(p.y);
    };
    if ((phase === "trace" || phase === "travel") && info?.to) {
      place(target, 0);
      void dot.offsetWidth; // commit the start position before gliding
      place(info.to, info.ms || 450, phase === "trace" ? "linear" : "cubic-bezier(.4,0,.2,1)");
      if (phase === "trace") {
        show(route, true);
        rline.setAttribute("x1", pct(target.x)); rline.setAttribute("y1", pct(target.y));
        rline.setAttribute("x2", pct(info.to.x)); rline.setAttribute("y2", pct(info.to.y));
      }
    } else {
      place(target, 250, "ease-out");
      show(route, false);
      if (phase === "capture" || phase === "validate-capture") {
        dot.style.setProperty("--cap", phase === "capture" ? "900ms" : "450ms");
        dot.classList.add("capture");
      } else dot.classList.add("pulse");
    }
  }
  function calEnd() { show(dim, false); show(dot, false); show(route, false); show(caption, false); }

  // ---- gaze grid --------------------------------------------------------------------------------
  let gridState = { visible: false, grid: 2, labels: [], mode: "test" };
  let cells = [];
  function renderGrid(s) {
    gridState = { ...gridState, ...s };
    const { grid: n, labels, visible, mode } = gridState;
    grid.style.gridTemplateColumns = `repeat(${n},1fr)`;
    grid.style.gridTemplateRows = `repeat(${n},1fr)`;
    grid.classList.toggle("show", !!visible); grid.classList.toggle("confirm", mode === "confirm");
    grid.innerHTML = "";
    cells = [];
    for (let i = 0; i < n * n; i++) {
      const c = document.createElement("div");
      c.className = "cell glass";
      let l = labels[i] || {};
      if (mode === "confirm") {
        const col = i % n;
        c.classList.add(col === 0 ? "yes" : col === n - 1 ? "no" : "mid");
        l = col === 0 ? { emoji: "✅", title: "Yes", detail: gridState.confirmText || "Go ahead" }
          : col === n - 1 ? { emoji: "✋", title: "No", detail: "Stop here" } : { emoji: "", title: "", detail: "" };
      }
      c.innerHTML = `<i class="corner tl"></i><i class="corner tr"></i><i class="corner bl"></i><i class="corner br"></i><div class="emo"></div><div class="t"></div><div class="d"></div>
        <svg class="ring" viewBox="0 0 34 34"><circle cx="17" cy="17" r="14" stroke="rgba(20,20,20,.15)"/><circle class="p" cx="17" cy="17" r="14" stroke="#141414" stroke-dasharray="88" stroke-dashoffset="88" transform="rotate(-90 17 17)"/></svg>`;
      c.querySelector(".emo").textContent = l.emoji || "";
      c.querySelector(".t").textContent = l.title || (mode === "test" ? `Cell ${i + 1}` : "");
      c.querySelector(".d").textContent = l.detail || "";
      grid.appendChild(c);
      cells.push(c);
    }
  }
  function gaze({ x, y, cell, blink }) {
    if (x == null) { show(gazept, false); return; }
    show(gazept, gridState.visible);
    gazept.style.left = pct(Math.min(1, Math.max(0, x))); gazept.style.top = pct(Math.min(1, Math.max(0, y)));
    cells.forEach((c, i) => {
      c.classList.toggle("on", i === cell);
      const p = c.querySelector(".p");
      if (p) p.setAttribute("stroke-dashoffset", String(88 * (1 - (i === cell ? blink || 0 : 0))));
    });
  }
  function select({ cell, armed }) {
    const c = cells[cell];
    if (!c) return;
    cells.forEach((x) => x.classList.remove("armed", "picked"));
    c.classList.add(armed ? "armed" : "picked");
    if (!armed) setTimeout(() => c.classList.remove("picked"), 1200);
  }

  // ---- agent cursor + status --------------------------------------------------------------------
  function agentCursor({ x, y, label, kind }) {
    show(cursor, true); show(clabel, !!label);
    cursor.style.left = `${x - 4}px`; cursor.style.top = `${y - 2}px`;
    clabel.textContent = label || "";
    clabel.style.left = `${Math.min(innerWidth - 330, x + 22)}px`; clabel.style.top = `${y + 18}px`;
    if (kind === "click" || kind === "type" || kind === "drag") {
      setTimeout(() => {
        ripple.style.left = `${x}px`; ripple.style.top = `${y}px`;
        ripple.classList.remove("go"); void ripple.offsetWidth; ripple.classList.add("go");
      }, 420);
    }
  }
  function agentStatus({ text, state }) {
    if (!state) { show(status, false); show(edge, false); show(cursor, false); show(clabel, false); return; }
    show(status, true); show(edge, state === "running");
    status.className = `glass ${state}`;
    status.querySelector("span").textContent = text || "";
    if (state !== "running") setTimeout(() => { show(cursor, false); show(clabel, false); }, 1500);
  }

  // ---- page summary for the action suggester ----------------------------------------------------
  // Text in the viewport only, so the model reads what the user sees, not the whole page.
  function visibleText(max) {
    const out = []; let len = 0;
    const w = document.createTreeWalker(document.body || document.documentElement, NodeFilter.SHOW_TEXT);
    for (let nd = w.nextNode(); nd && len < max; nd = w.nextNode()) {
      const t = nd.textContent.replace(/\s+/g, " ").trim();
      if (t.length < 2 || !nd.parentElement || host.contains(nd.parentElement)) continue;
      const r = nd.parentElement.getBoundingClientRect();
      if (r.width === 0 || r.bottom < 0 || r.top > innerHeight) continue;
      const st = getComputedStyle(nd.parentElement);
      if (st.visibility === "hidden" || st.display === "none") continue;
      out.push(t); len += t.length + 1;
    }
    return out.join(" ").slice(0, max);
  }
  function describe() {
    const vis = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight; };
    const pick = (sel, n) => [...document.querySelectorAll(sel)].filter(vis).map((e) => (e.innerText || e.value || e.placeholder || e.getAttribute("aria-label") || "").trim().replace(/\s+/g, " ")).filter(Boolean).slice(0, n);
    return {
      title: document.title, url: location.href, w: innerWidth, h: innerHeight,
      headings: pick("h1,h2,h3", 12),
      controls: pick("button,a[role=button],[role=tab],[role=menuitem],input[type=submit],input[type=button],select", 30),
      fields: [...document.querySelectorAll("input:not([type=hidden]):not([type=submit]):not([type=button]),textarea,select")].filter(vis)
        .map((e) => (e.labels?.[0]?.innerText || e.getAttribute("aria-label") || e.placeholder || e.name || "").trim().replace(/\s+/g, " ")).filter(Boolean).slice(0, 15),
      text: visibleText(1500),
    };
  }


  // ---- distance tuner (guitar-tuner style: too close / just right / too far) -----------------------
  const tuner = $("tuner"), tneedle = tuner.querySelector(".needle"), tlbl = tuner.querySelector(".lbl"), thint = tuner.querySelector(".hint");
  const TUNE_SPAN = 0.45, TUNE_TOL = 0.15; // gauge covers ratio 1 ± 0.45; the green band is 1 ± 0.15
  const STOPS = [[0, [236, 93, 79]], [0.16, [242, 160, 143]], [0.32, [232, 223, 203]], [0.42, [124, 203, 154]], [0.5, [61, 180, 110]]];
  function tunerColor(pos) { // same gradient as the bar, mirrored around the middle
    const u = pos <= 0.5 ? pos : 1 - pos;
    for (let i = 1; i < STOPS.length; i++) if (u <= STOPS[i][0]) {
      const [a, ca] = STOPS[i - 1], [b, cb] = STOPS[i], k = (u - a) / (b - a);
      return `rgb(${ca.map((v, j) => Math.round(v + (cb[j] - v) * k)).join(",")})`;
    }
    return "rgb(34,197,94)";
  }
  function tune({ visible, status, ratio }) {
    show(tuner, !!visible);
    if (!visible) return;
    const none = status === "no-face" || !(ratio > 0);
    const pos = none ? 0.5 : Math.min(1, Math.max(0, 0.5 + (ratio - 1) / (2 * TUNE_SPAN)));
    const col = none ? "rgb(148,163,184)" : tunerColor(pos);
    const inRange = !none && Math.abs(ratio - 1) <= TUNE_TOL;
    tneedle.style.left = pct(pos); tneedle.style.setProperty("--nc", col);
    
    tlbl.textContent = none ? "Looking for you…" : inRange ? "Just right" : ratio < 1 ? "Too close" : "Too far";
    thint.textContent = none ? "" : inRange ? "Hold still" : ratio < 1 ? "Lean back" : "Lean in";
    tuner.classList.toggle("ok", inRange); tuner.classList.toggle("nofac", none);
    tuner.setAttribute("aria-valuetext", tlbl.textContent);
  }

  // ---- triple-blink progress + voice prompt -----------------------------------------------------
  const tb = $("tb"), tbDots = [...tb.querySelectorAll("i")], voice = $("voice"), vbars = [...voice.querySelectorAll(".bars i")], vtext = voice.querySelector("span");
  let tbTimer = 0;
  function blinks({ n }) {
    clearTimeout(tbTimer);
    show(tb, n > 0 && voice.classList.contains("hidden"));
    tbDots.forEach((d, i) => d.classList.toggle("on", i < n));
    if (n > 0) tbTimer = setTimeout(() => show(tb, false), 1200);
  }
  function voiceShow({ state, text, level }) {
    if (!state) { show(voice, false); return; }
    show(tb, false); show(voice, true);
    voice.classList.toggle("think", state === "think");
    vtext.textContent = text || (state === "listen" ? "Listening… say your task" : state === "think" ? "Transcribing…" : "");
    const l = Math.min(1, (level || 0) * 9);
    vbars.forEach((b, i) => { b.style.height = state === "listen" ? `${4 + Math.round(l * 18 * (0.45 + 0.55 * Math.sin((i + 1) * 1.7 + Date.now() / 90) ** 2))}px` : "8px"; });
  }

  // ---- messages from the side panel -------------------------------------------------------------
  chrome.runtime.onMessage.addListener((m, _s, reply) => {
    if (!m || !m.glance) return;
    switch (m.type) {
      case "ping": reply({ ok: true, w: innerWidth, h: innerHeight }); break;
      case "cal:show": calShow(m); break;
      case "cal:caption": show(caption, !!m.text); caption.textContent = m.text || ""; break;
      case "cal:begin": show(dim, true); break;
      case "cal:end": calEnd(); break;
      case "grid": renderGrid(m); break;
      case "gaze": gaze(m); break;
      case "select": select(m); break;
      case "tuner": tune(m); break;
      case "blinks": blinks(m); break;
      case "voice": voiceShow(m); break;
      case "agent:cursor": agentCursor(m); break;
      case "agent:status": agentStatus(m); break;
      case "hide":
        host.style.visibility = m.hidden ? "hidden" : "visible";
        requestAnimationFrame(() => requestAnimationFrame(() => reply({ ok: true })));
        return true;
      case "describe": reply(describe()); break;
    }
  });
  // The side panel holds a port open; when it closes, clear everything off the page.
  chrome.runtime.onConnect.addListener((port) => {
    if (port.name !== "glance-panel") return;
    port.onDisconnect.addListener(() => {
      calEnd(); renderGrid({ visible: false }); gaze({ x: null }); agentStatus({ state: null }); tune({ visible: false }); voiceShow({ state: null }); blinks({ n: 0 });
    });
  });
  chrome.runtime.sendMessage({ glance: true, type: "hello" }).catch(() => {});
})();
