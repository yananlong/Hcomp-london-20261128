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
*{box-sizing:border-box;font-family:"Inclusive Sans",system-ui,-apple-system,sans-serif;-webkit-font-smoothing:antialiased}
.layer{position:fixed;inset:0;pointer-events:none}
.hidden{display:none !important}
/* Calm utility language: near-white panels, no borders, white cards that lift. Colour is a tiny accent. */
.glass{background:rgba(250,249,247,.92);-webkit-backdrop-filter:blur(20px) saturate(1.6);backdrop-filter:blur(20px) saturate(1.6);color:#2B2926;
  box-shadow:0 0 0 1px rgba(20,20,20,.06),0 12px 32px -12px rgba(20,20,20,.22),0 2px 6px rgba(20,20,20,.05)}
#dim{background:rgba(237,235,230,.78);-webkit-backdrop-filter:blur(24px) saturate(1.5);backdrop-filter:blur(24px) saturate(1.5);transition:opacity .3s cubic-bezier(.2,.8,.2,1)}
#route{position:fixed;inset:0;width:100%;height:100%}
#route line{stroke:rgba(20,20,20,.18);stroke-width:1.5;stroke-linecap:round;stroke-dasharray:2 8}
#dot{position:fixed;left:50%;top:50%;width:40px;height:40px;margin:-20px 0 0 -20px;border-radius:50%;background:#fff;
  box-shadow:0 0 0 1px rgba(20,20,20,.08),0 8px 20px -6px rgba(20,20,20,.3);transition:left .5s cubic-bezier(.2,.8,.2,1),top .5s cubic-bezier(.2,.8,.2,1)}
#dot::after{content:"";position:absolute;left:50%;top:50%;width:10px;height:10px;margin:-5px;border-radius:50%;background:#141414}
#dot.validate{background:#141414}#dot.validate::after{background:#fff}
#dot.capture{animation:shrink var(--cap,900ms) cubic-bezier(.4,0,.2,1) forwards}
#dot.pulse{animation:pulse 1.4s ease-in-out infinite}
@keyframes shrink{from{transform:scale(1)}to{transform:scale(.55)}}
@keyframes pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.15)}}
#caption{position:fixed;left:50%;bottom:7vh;transform:translateX(-50%);padding:12px 20px;border-radius:14px;font-size:17px;max-width:70vw;text-align:center;color:#2B2926;animation:rise .3s cubic-bezier(.2,.8,.2,1)}
@keyframes rise{from{opacity:0;transform:translate(-50%,6px)}}
/* The grid: blurred page behind, grey cells; the cell you look at becomes a white lifted card. */
#grid{display:grid;gap:10px;padding:12px;transition:background .25s}
#grid.show{background:rgba(237,235,230,.18)}
.cell{position:relative;border-radius:22px;display:flex;flex-direction:column;align-items:flex-start;justify-content:flex-end;gap:6px;text-align:left;padding:24px;
  opacity:0;transform:scale(.98);transition:opacity .22s cubic-bezier(.2,.8,.2,1),transform .25s cubic-bezier(.2,.8,.2,1),box-shadow .22s,background .22s}
/* Liquid glass: slightly see-through, blurred, with a bright top rim. */
#grid.show .cell{opacity:1;transform:none;background:linear-gradient(155deg,rgba(255,255,255,.74),rgba(244,242,237,.60) 60%,rgba(238,235,228,.66));
  -webkit-backdrop-filter:blur(16px) saturate(1.5);backdrop-filter:blur(16px) saturate(1.5);
  box-shadow:0 0 0 1px rgba(20,20,20,.07),inset 0 1.5px 0 rgba(255,255,255,.85),inset 0 -12px 24px -16px rgba(255,255,255,.6),0 10px 26px -16px rgba(20,20,20,.3)}
#grid.show .cell.on{background:linear-gradient(155deg,rgba(255,255,255,.93),rgba(255,255,255,.82));transform:translateY(-2px);box-shadow:0 0 0 1px rgba(20,20,20,.1),inset 0 1.5px 0 #fff,0 18px 40px -16px rgba(20,20,20,.35),0 2px 6px rgba(20,20,20,.06)}
/* Corner marks: where to look. They tighten and darken on the tile you are looking at. */
.cell .corner{position:absolute;width:18px;height:18px;border:0 solid rgba(20,20,20,.38);transition:border-color .2s,transform .2s,width .2s,height .2s}
.cell .corner.tl{top:12px;left:12px;border-top-width:2.5px;border-left-width:2.5px;border-top-left-radius:7px}
.cell .corner.tr{top:12px;right:12px;border-top-width:2.5px;border-right-width:2.5px;border-top-right-radius:7px}
.cell .corner.bl{bottom:12px;left:12px;border-bottom-width:2.5px;border-left-width:2.5px;border-bottom-left-radius:7px}
.cell .corner.br{bottom:12px;right:12px;border-bottom-width:2.5px;border-right-width:2.5px;border-bottom-right-radius:7px}
.cell.on .corner{border-color:#141414;width:24px;height:24px}
#grid.show .cell.armed{background:#fff;box-shadow:inset 4px 0 0 oklch(62% .05 75),0 18px 40px -16px rgba(20,20,20,.3)}
#grid.show .cell.picked{background:#fff;box-shadow:inset 4px 0 0 oklch(62% .13 155),0 18px 40px -16px rgba(20,20,20,.3)}
#grid.confirm .cell.yes::before,#grid.confirm .cell.no::before{content:"";position:absolute;top:24px;left:24px;width:10px;height:10px;border-radius:50%;background:oklch(62% .13 155)}
#grid.confirm .cell.no::before{background:oklch(61% .16 27)}
#grid.confirm .cell.yes.on{box-shadow:inset 4px 0 0 oklch(62% .13 155),0 18px 40px -16px rgba(20,20,20,.3)}
#grid.confirm .cell.no.on{box-shadow:inset 4px 0 0 oklch(61% .16 27),0 18px 40px -16px rgba(20,20,20,.3)}
.cell .emo{font-size:clamp(22px,3.4vmin,40px);line-height:1;margin-bottom:auto}
.cell{padding:30px}
.cell .t{font-size:clamp(16px,2.4vmin,28px);font-weight:500;letter-spacing:-.02em;color:#141414;line-height:1.15}
.cell .d{font-size:clamp(12px,1.4vmin,16px);color:#9A958D;max-width:32ch;line-height:1.3}
.cell .ring{position:absolute;top:36px;right:36px;width:28px;height:28px}
.cell .ring circle{fill:none;stroke-width:3}
#gazept{position:fixed;width:10px;height:10px;margin:-5px;border-radius:50%;left:-100px;top:-100px;background:#141414;box-shadow:0 0 0 4px rgba(255,255,255,.8);opacity:.5;transition:left .08s linear,top .08s linear}
#cursor{position:fixed;left:-60px;top:-60px;width:26px;height:26px;transition:left .45s cubic-bezier(.2,.8,.2,1),top .45s cubic-bezier(.2,.8,.2,1);filter:drop-shadow(0 3px 8px rgba(20,20,20,.3))}
#ripple{position:fixed;width:48px;height:48px;margin:-24px;border-radius:50%;border:1.5px solid #141414;opacity:0;pointer-events:none}
#ripple.go{animation:ripple .55s cubic-bezier(.2,.8,.2,1)}
@keyframes ripple{from{transform:scale(.3);opacity:.9}to{transform:scale(1.3);opacity:0}}
#cursorlabel{position:fixed;padding:6px 10px;border-radius:8px;font-size:12px;white-space:nowrap;max-width:320px;overflow:hidden;text-overflow:ellipsis;background:#141414;color:#fff;box-shadow:0 6px 16px -6px rgba(20,20,20,.4);transition:left .45s cubic-bezier(.2,.8,.2,1),top .45s cubic-bezier(.2,.8,.2,1)}
#status{position:fixed;top:14px;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:10px;padding:10px 16px 10px 12px;border-radius:12px;font-size:14px;max-width:70vw;color:#2B2926}
#status .spin{width:14px;height:14px;border-radius:50%;border:1.5px solid rgba(20,20,20,.15);border-top-color:#141414;animation:spin .8s linear infinite;flex:none}
#status.done .spin{animation:none;border:0;background:oklch(62% .13 155)}
#status.error .spin{animation:none;border:0;background:oklch(61% .16 27)}
#status span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#edge{position:fixed;inset:0;box-shadow:inset 0 0 0 2px rgba(20,20,20,.5)}
@keyframes spin{to{transform:rotate(360deg)}}
#tuner{position:fixed;left:16px;bottom:16px;width:240px;padding:12px 14px 12px;border-radius:16px;transition:opacity .25s}
#tuner .top{display:flex;align-items:baseline;justify-content:space-between;gap:8px}
#tuner .lbl{font-size:14px;font-weight:500;color:#141414}
#tuner .hint{font-size:11px;color:#9A958D;white-space:nowrap}
#tuner .bar{position:relative;height:6px;margin:12px 0 8px;border-radius:999px;background:linear-gradient(90deg,#E9E7E2 0 38%,oklch(92% .05 155) 38% 62%,#E9E7E2 62%)}
#tuner .tick{display:none}
#tuner .tick.mid{display:block;position:absolute;top:-3px;bottom:-3px;width:1px;margin-left:-.5px;background:rgba(20,20,20,.25)}
#tuner .needle{position:absolute;top:-6px;bottom:-6px;width:4px;margin-left:-2px;border-radius:2px;background:#141414;box-shadow:0 0 0 2px #FAF9F7;transition:left .18s cubic-bezier(.2,.8,.2,1)}
#tuner .ends{display:flex;justify-content:space-between;font-size:10.5px;letter-spacing:.06em;text-transform:uppercase;color:#9A958D}
#tuner.nofac .needle{opacity:.25}
#tuner.ok .lbl{color:oklch(52% .13 155)}
#voice{position:fixed;left:50%;bottom:calc(7vh + 64px);transform:translateX(-50%);display:flex;align-items:center;gap:12px;padding:11px 18px 11px 14px;border-radius:14px;font-size:16px;max-width:70vw;color:#2B2926}
#voice .bars{display:flex;align-items:center;gap:2.5px;height:20px}
#voice .bars i{width:3px;border-radius:2px;background:#141414;height:4px;transition:height .08s linear}
#voice span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#voice.think .bars i{animation:blinkled 1s infinite}
#voice.think .bars i:nth-child(2){animation-delay:.15s}#voice.think .bars i:nth-child(3){animation-delay:.3s}#voice.think .bars i:nth-child(4){animation-delay:.45s}#voice.think .bars i:nth-child(5){animation-delay:.6s}
@keyframes blinkled{50%{opacity:.3}}
#tb{position:fixed;left:50%;bottom:calc(7vh + 16px);transform:translateX(-50%);display:flex;gap:8px;padding:9px 12px;border-radius:12px}
#tb i{width:10px;height:10px;border-radius:50%;background:#E9E7E2;transition:background .15s,transform .15s}
#tb i.on{background:#141414;transform:scale(1.15)}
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
  // Inclusive Sans for the overlay (@font-face can't load inside a shadow root, so add it to the page once).
  if (!document.getElementById("glance-font")) {
    const l = document.createElement("link"); l.id = "glance-font"; l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=Inclusive+Sans:wght@400;500&display=swap";
    (document.head || document.documentElement).appendChild(l);
  }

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
