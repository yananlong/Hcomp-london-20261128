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
  background:linear-gradient(135deg,rgba(255,255,255,.42),rgba(255,255,255,.14));
  -webkit-backdrop-filter:blur(22px) saturate(180%);backdrop-filter:blur(22px) saturate(180%);
  border:1px solid rgba(255,255,255,.55);
  box-shadow:inset 0 1px 0 rgba(255,255,255,.8),inset 0 -1px 0 rgba(255,255,255,.15),0 10px 40px rgba(20,16,60,.25);
  color:#0f0c29;
}
#dim{background:radial-gradient(120% 120% at 50% 40%,rgba(30,20,80,.55),rgba(8,6,24,.82));-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);transition:opacity .4s}
#route{position:fixed;inset:0;width:100%;height:100%}
#route line{stroke:rgba(255,255,255,.35);stroke-width:3;stroke-linecap:round;stroke-dasharray:6 10}
#dot{position:fixed;left:50%;top:50%;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;
  background:radial-gradient(circle at 35% 30%,#fff 0 18%,#5dfc9a 30%,#19c46a 70%);
  box-shadow:0 0 0 6px rgba(93,252,154,.25),0 0 30px rgba(93,252,154,.8);transition:left .45s cubic-bezier(.4,0,.2,1),top .45s cubic-bezier(.4,0,.2,1)}
#dot.validate{background:radial-gradient(circle at 35% 30%,#fff 0 18%,#7dd3fc 30%,#0284c7 70%);box-shadow:0 0 0 6px rgba(125,211,252,.25),0 0 30px rgba(56,189,248,.8)}
#dot::after{content:"";position:absolute;left:50%;top:50%;width:6px;height:6px;margin:-3px;border-radius:50%;background:#062}
#dot.capture{animation:shrink var(--cap,900ms) linear forwards}
#dot.pulse{animation:pulse 1.2s ease-in-out infinite}
@keyframes shrink{from{transform:scale(1)}to{transform:scale(.35)}}
@keyframes pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.25)}}
#caption{position:fixed;left:50%;bottom:7vh;transform:translateX(-50%);padding:14px 26px;border-radius:999px;font-size:20px;font-weight:600;letter-spacing:.01em;max-width:80vw;text-align:center;color:#fff;
  background:linear-gradient(135deg,rgba(255,255,255,.22),rgba(255,255,255,.06));border-color:rgba(255,255,255,.35)}
#grid{display:grid;gap:14px;padding:14px}
.cell{position:relative;border-radius:28px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;text-align:center;padding:16px;
  opacity:.0;transition:opacity .25s,transform .25s,box-shadow .25s,background .25s}
#grid.show .cell{opacity:.78;background:linear-gradient(135deg,rgba(255,255,255,.55),rgba(196,184,255,.30));border-color:rgba(124,92,255,.35)}
#grid.show .cell.on{opacity:1;transform:scale(1.015);
  background:linear-gradient(135deg,rgba(255,255,255,.62),rgba(200,190,255,.28));
  box-shadow:inset 0 1px 0 #fff,0 0 0 3px rgba(124,92,255,.65),0 18px 60px rgba(60,40,160,.35)}
#grid.show .cell.picked{background:linear-gradient(135deg,rgba(150,255,200,.75),rgba(93,252,154,.35));box-shadow:inset 0 1px 0 #fff,0 0 0 4px #19c46a,0 18px 60px rgba(25,196,106,.45)}
#grid.show .cell.armed{box-shadow:inset 0 1px 0 #fff,0 0 0 4px #f59e0b,0 18px 60px rgba(245,158,11,.45)}
.cell .emo{font-size:clamp(28px,5vmin,64px);line-height:1;filter:drop-shadow(0 4px 10px rgba(0,0,0,.18))}
.cell .t{font-size:clamp(15px,2.3vmin,30px);font-weight:700;color:#120d33}
.cell .d{font-size:clamp(12px,1.5vmin,18px);color:#3b3566;max-width:28ch}
.cell .ring{position:absolute;top:14px;right:14px;width:34px;height:34px}
.cell .ring circle{fill:none;stroke-width:4}
#gazept{position:fixed;width:26px;height:26px;margin:-13px;border-radius:50%;left:-100px;top:-100px;
  background:radial-gradient(circle,rgba(255,255,255,.95) 0 20%,rgba(124,92,255,.55) 45%,rgba(124,92,255,0) 70%);transition:left .08s linear,top .08s linear}
#cursor{position:fixed;left:-60px;top:-60px;width:28px;height:28px;transition:left .45s cubic-bezier(.3,.7,.2,1),top .45s cubic-bezier(.3,.7,.2,1);filter:drop-shadow(0 4px 10px rgba(60,40,160,.45))}
#ripple{position:fixed;width:60px;height:60px;margin:-30px;border-radius:50%;border:3px solid #7c5cff;opacity:0;pointer-events:none}
#ripple.go{animation:ripple .6s ease-out}
@keyframes ripple{from{transform:scale(.2);opacity:1}to{transform:scale(1.4);opacity:0}}
#cursorlabel{position:fixed;padding:5px 11px;border-radius:12px;font-size:12px;font-weight:600;white-space:nowrap;max-width:320px;overflow:hidden;text-overflow:ellipsis;transition:left .45s cubic-bezier(.3,.7,.2,1),top .45s cubic-bezier(.3,.7,.2,1)}
#status{position:fixed;top:14px;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:10px;padding:9px 18px 9px 12px;border-radius:999px;font-size:14px;font-weight:600;max-width:70vw}
#status .spin{width:16px;height:16px;border-radius:50%;border:2.5px solid rgba(124,92,255,.25);border-top-color:#7c5cff;animation:spin .8s linear infinite}
#status.done .spin{animation:none;border-color:#19c46a;background:#19c46a}
#status.error .spin{animation:none;border-color:#ef4444;background:#ef4444}
#status span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#edge{position:fixed;inset:0;border-radius:0;box-shadow:inset 0 0 0 3px rgba(124,92,255,.75),inset 0 0 60px rgba(124,92,255,.35);animation:breathe 2.4s ease-in-out infinite}
@keyframes breathe{50%{box-shadow:inset 0 0 0 3px rgba(20,184,196,.75),inset 0 0 80px rgba(20,184,196,.3)}}
@keyframes spin{to{transform:rotate(360deg)}}
#tuner{position:fixed;left:16px;bottom:16px;width:236px;padding:10px 14px 12px;border-radius:20px;color:#fff;transition:opacity .3s,transform .3s;
  background:linear-gradient(135deg,rgba(20,16,50,.62),rgba(20,16,50,.38));border-color:rgba(255,255,255,.28)}
#tuner .top{display:flex;align-items:baseline;justify-content:space-between;gap:8px}
#tuner .lbl{font-size:15px;font-weight:700;letter-spacing:.01em;transition:color .2s}
#tuner .hint{font-size:11px;font-weight:600;opacity:.75;white-space:nowrap}
#tuner .bar{position:relative;height:12px;margin:9px 0 5px;border-radius:999px;
  background:linear-gradient(90deg,#ef4444 0%,#f97316 16%,#facc15 30%,#34d399 40%,#22c55e 50%,#34d399 60%,#facc15 70%,#f97316 84%,#ef4444 100%);
  box-shadow:inset 0 1px 2px rgba(0,0,0,.35),0 0 0 1px rgba(255,255,255,.25)}
#tuner .tick{position:absolute;top:-3px;bottom:-3px;width:1px;background:rgba(255,255,255,.55)}
#tuner .tick.mid{top:-6px;bottom:-6px;width:2px;margin-left:-1px;background:#fff}
#tuner .needle{position:absolute;top:-6px;bottom:-6px;width:6px;margin-left:-3px;border-radius:3px;background:#fff;
  border:2px solid var(--nc,#fff);box-shadow:0 0 10px var(--nc,#fff),0 1px 4px rgba(0,0,0,.5);transition:left .18s ease-out,border-color .2s,box-shadow .2s}
#tuner .ends{display:flex;justify-content:space-between;font-size:10px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;opacity:.7}
#tuner.nofac .needle{opacity:.25}
#tuner.ok{box-shadow:inset 0 1px 0 rgba(255,255,255,.5),0 0 0 2px rgba(34,197,94,.55),0 10px 40px rgba(20,16,60,.25)}
#voice{position:fixed;left:50%;bottom:calc(7vh + 70px);transform:translateX(-50%);display:flex;align-items:center;gap:12px;padding:12px 22px 12px 16px;border-radius:999px;
  font-size:17px;font-weight:600;max-width:78vw;color:#fff;background:linear-gradient(135deg,rgba(124,92,255,.78),rgba(20,184,196,.62));border-color:rgba(255,255,255,.4)}
#voice .bars{display:flex;align-items:center;gap:3px;height:22px}
#voice .bars i{width:4px;border-radius:2px;background:#fff;height:4px;transition:height .08s linear}
#voice span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#voice.think .bars i{animation:blinkled 1s infinite}
#voice.think .bars i:nth-child(2){animation-delay:.15s}#voice.think .bars i:nth-child(3){animation-delay:.3s}#voice.think .bars i:nth-child(4){animation-delay:.45s}#voice.think .bars i:nth-child(5){animation-delay:.6s}
@keyframes blinkled{50%{opacity:.3}}
#tb{position:fixed;left:50%;bottom:calc(7vh + 20px);transform:translateX(-50%);display:flex;gap:10px;padding:8px 14px;border-radius:999px}
#tb i{width:14px;height:14px;border-radius:50%;background:rgba(255,255,255,.35);border:2px solid rgba(255,255,255,.7);transition:background .1s,transform .1s}
#tb i.on{background:#19c46a;border-color:#fff;transform:scale(1.2)}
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
<svg id="cursor" class="hidden" viewBox="0 0 28 28"><path d="M4 2 L4 22 L9.5 17 L13 25 L16.5 23.5 L13 15.5 L21 15.5 Z" fill="#fff" stroke="#4b2fd6" stroke-width="2" stroke-linejoin="round"/></svg>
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
    grid.classList.toggle("show", !!visible);
    grid.innerHTML = "";
    cells = [];
    for (let i = 0; i < n * n; i++) {
      const c = document.createElement("div");
      c.className = "cell glass";
      let l = labels[i] || {};
      if (mode === "confirm") {
        const col = i % n;
        l = col === 0 ? { emoji: "✅", title: "Yes", detail: gridState.confirmText || "Go ahead" }
          : col === n - 1 ? { emoji: "✋", title: "No", detail: "Stop here" } : { emoji: "", title: "", detail: "" };
      }
      c.innerHTML = `<div class="emo"></div><div class="t"></div><div class="d"></div>
        <svg class="ring" viewBox="0 0 34 34"><circle cx="17" cy="17" r="14" stroke="rgba(124,92,255,.2)"/><circle class="p" cx="17" cy="17" r="14" stroke="#7c5cff" stroke-dasharray="88" stroke-dashoffset="88" transform="rotate(-90 17 17)"/></svg>`;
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
  function describe() {
    const vis = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight; };
    const pick = (sel, n) => [...document.querySelectorAll(sel)].filter(vis).map((e) => (e.innerText || e.value || e.placeholder || e.getAttribute("aria-label") || "").trim().replace(/\s+/g, " ")).filter(Boolean).slice(0, n);
    return {
      title: document.title, url: location.href, w: innerWidth, h: innerHeight,
      headings: pick("h1,h2,h3", 12),
      controls: pick("button,a[role=button],[role=tab],input[type=submit],input[placeholder],textarea[placeholder],select", 30),
      text: (document.body?.innerText || "").replace(/\s+/g, " ").slice(0, 1500),
    };
  }


  // ---- distance tuner (guitar-tuner style: too close / just right / too far) -----------------------
  const tuner = $("tuner"), tneedle = tuner.querySelector(".needle"), tlbl = tuner.querySelector(".lbl"), thint = tuner.querySelector(".hint");
  const TUNE_SPAN = 0.45, TUNE_TOL = 0.15; // gauge covers ratio 1 ± 0.45; the green band is 1 ± 0.15
  const STOPS = [[0, [239, 68, 68]], [0.16, [249, 115, 22]], [0.30, [250, 204, 21]], [0.40, [52, 211, 153]], [0.5, [34, 197, 94]]];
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
    tlbl.style.color = col;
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
