// End-to-end flow test for the gaze overlay (<Overlay> from glance-ui) in mouse mode, driven over the
// Chrome DevTools Protocol. The mouse stands in for the eyes: hover = look, click = long blink
// (choose), double-click = double blink (command).
// Pointer positions come from the DOM (centre of [data-cell="N"]), never hard-coded.
// It does NOT test the camera path: gaze accuracy and real blink detection need a person and a webcam.
//
// DOM under test: .glance-overlay (.is-hidden when hidden), tiles .ov-tile[data-cell], look =
// [data-look], top bar .ov-bar with .ov-mode / .ov-banks span.on / .ov-said ("You said <label>"),
// •• command tabs .cmd, and the hidden state's .ov-show .cmd ("Show").
//
// How to run (needs Chrome or Edge):
//   cd drafts/gaze-overlay
//   npx vite build
//   (npx vite preview --port 5211 --strictPort &)
//   chrome --headless=new --remote-debugging-port=9334 --user-data-dir=<tmp dir> --window-size=1440,810 about:blank &
//   node tests/flow-cdp.mjs 9334
//
// argv[2] = CDP port (default 9334), argv[3] = app base URL (default http://localhost:5211).
// Prints PASS/FAIL per check and exits 1 if any check fails.

const port = process.argv[2] ?? "9334";
const base = process.argv[3] ?? "http://localhost:5211";

const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
const page = list.find((t) => t.type === "page");
if (!page) { console.log(`FAIL  no page target on CDP port ${port}`); process.exit(1); }
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r));
let id = 0; const pending = new Map();
ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ev = async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true })).result?.result?.value;

const mouse = (type, x, y, clickCount = 0) => send("Input.dispatchMouseEvent", { type, x, y, button: clickCount ? "left" : "none", clickCount });
const move = (x, y) => mouse("mouseMoved", x, y);
const click = async ({ x, y }, count = 1) => {
  await move(x, y);
  for (let n = 1; n <= count; n++) { await mouse("mousePressed", x, y, n); await mouse("mouseReleased", x, y, n); }
};
const centre = (cell) => ev(`(() => { const el = document.querySelector('.ov-tile[data-cell="${cell}"]'); if (!el) return null; const b = el.getBoundingClientRect(); return { x: Math.round(b.left + b.width / 2), y: Math.round(b.top + b.height / 2) }; })()`);
const showTabCentre = () => ev(`(() => { const el = document.querySelector('.ov-show .cmd'); if (!el) return null; const b = el.getBoundingClientRect(); return { x: Math.round(b.left + b.width / 2), y: Math.round(b.top + b.height / 2) }; })()`);
// The board re-mounts on bank changes, so a centre read can come back null; retry before giving up.
const centreR = async (cell) => { for (let i = 0; i < 10; i++) { const p = await centre(cell); if (p) return p; await sleep(100); } return null; };
const showTabCentreR = async () => { for (let i = 0; i < 10; i++) { const p = await ev(`(() => { const el = document.querySelector('.ov-show .cmd'); if (!el) return null; const b = el.getBoundingClientRect(); return { x: Math.round(b.left + b.width / 2), y: Math.round(b.top + b.height / 2) }; })()`); if (p) return p; await sleep(100); } return null; };
const state = () => ev(`(() => { const r = document.querySelector('.glance-overlay'); if (!r) return null; const t = (s) => (s?.innerText ?? '').replace(/\\s+/g, ' ').trim();
  return { hidden: r.classList.contains('is-hidden'),
    looked: [...r.querySelectorAll('[data-look]')].map((e) => e.dataset.cell).join(','),
    mode: t(document.querySelector('.ov-mode')), bankOn: t(document.querySelector('.ov-banks span.on')),
    said: t(document.querySelector('.ov-said')),
    tabs: [...r.querySelectorAll('.cmd')].map((e) => t(e)).join(' | '),
    first: t(document.querySelector('.ov-tile[data-cell="0"] .ov-label')) }; })()`);
const goto = async (q = "") => { await send("Page.navigate", { url: `${base}/?panel=0${q}` }); await sleep(2200); };
// A CDP double-click can be split into two single clicks on a loaded machine (the browser's own
// double-click threshold); re-deliver the gesture if the expected effect did not land. The
// assertions are unchanged — this only retries input delivery.
const dbl = async (cell) => { const pt = await centreR(cell); if (pt) await click(pt, 2); await sleep(700); return state(); };
const dblAt = async (pt) => { if (pt) await click(pt, 2); await sleep(700); return state(); };
const dblUntil = async (cell, verify, tries = 3) => { let s = await dbl(cell); for (let i = 1; i < tries && !verify(s); i++) s = await dbl(cell); return s; };
const clickUntil = async (cell, verify, tries = 3) => { let pt = await centreR(cell); if (pt) await click(pt); await sleep(700); let s = await state(); for (let i = 1; i < tries && !verify(s); i++) { pt = await centreR(cell); if (pt) await click(pt); await sleep(700); s = await state(); } return s; };

let fails = 0;
const check = (name, ok, detail) => { if (!ok) fails++; console.log(`${ok ? "PASS" : "FAIL"}  ${name} — ${JSON.stringify(detail).slice(0, 150)}`); };

await send("Page.enable");
await goto();

// ---- start state, looking ---------------------------------------------------------------------
let s = await state();
check("1. starts on the Answer bank, asking, visible, question in the bar", !s.hidden && s.mode === "Asking" && s.bankOn === "Answer" && s.first === "Yes" && s.said.endsWith("?"), s);
check("2. five command tabs: prev/next bank names, then Ask / Hide / Tell", s.tabs === "Me | Steer | Ask | Hide | Tell", s.tabs);

const cells = []; for (let c = 0; c < 9; c++) cells.push(await centreR(c));
const lookedAt = [];
for (let c = 0; c < 9; c++) { const pt = cells[c] ?? await centreR(c); await move(pt.x, pt.y); await sleep(80); lookedAt.push((await state()).looked); }
check("3. hovering each ninth sets data-look on exactly that tile (hover = look)", lookedAt.join(" ") === "0 1 2 3 4 5 6 7 8", lookedAt);

// ---- looking never chooses ---------------------------------------------------------------------
{ const pt = cells[4] ?? await centreR(4); await move(pt.x, pt.y); } await sleep(3000); s = await state();
check("4. resting the pointer 3 s on the centre tile says nothing", !s.said.includes("You said") && s.looked === "4", s.said);

// ---- double-click: banks -------------------------------------------------------------------------
s = await dblUntil(5, (x) => x.bankOn === "Steer");
check("5. middle-right ×2 → next bank (Steer, telling); no tile was chosen", s.bankOn === "Steer" && s.mode === "Telling" && !s.said.includes("You said"), s);
s = await dblUntil(5, (x) => x.bankOn === "Me");
check("6. middle-right ×2 again → Me", s.bankOn === "Me" && s.mode === "Telling", s);
s = await dblUntil(5, (x) => x.bankOn === "Answer");
check("7. middle-right ×2 again → wraps to Answer (asking)", s.bankOn === "Answer" && s.mode === "Asking", s);
s = await dblUntil(3, (x) => x.bankOn === "Me");
check("8. middle-left ×2 → previous bank, wrapping left to Me", s.bankOn === "Me" && s.mode === "Telling", s);

// ---- double-click: asking / telling ---------------------------------------------------------------
s = await dblUntil(6, (x) => x.bankOn === "Answer" && x.mode === "Asking");
check("9. bottom-left ×2 → Answer bank (Asking)", s.bankOn === "Answer" && s.mode === "Asking", s);
s = await dblUntil(8, (x) => x.bankOn === "Me" && x.mode === "Telling");
check("10. bottom-right ×2 → the last telling bank (Me)", s.bankOn === "Me" && s.mode === "Telling", s);

// ---- click = choose -----------------------------------------------------------------------------
await dblUntil(6, (x) => x.bankOn === "Answer" && x.mode === "Asking");
s = await clickUntil(1, (x) => x.said.includes("You said"));
check("11. a click chooses: the bar shows You said <label>", s.said.includes("You said") && s.said.includes("Yes, do it"), s.said);

// ---- a command cell still chooses on a single click ------------------------------------------------
s = await clickUntil(6, (x) => x.said.includes("You said")); await sleep(900);
check("12. a single click on bottom-left still chooses its tile (No)", s.said.includes("You said") && s.said.includes("No") && s.bankOn === "Answer", s.said);
await sleep(1500);

// ---- hide / show -----------------------------------------------------------------------------------
s = await dblUntil(7, (x) => x.hidden);
check("13. bottom-middle ×2 hides the overlay; only the Show tab is left", s.hidden && s.tabs.includes("Show"), s);
s = await dblAt(await centreR(5)); // where the next-bank tile used to be
check("14. while hidden, bank commands do nothing", s.hidden, s);
s = await clickUntil(1, () => false, 1); await sleep(900); s = await state();
check("15. hidden tiles cannot be chosen", s.hidden && s.said === "", s.said);
let showTab = await showTabCentreR();
if (showTab) await click(showTab, 2); await sleep(700); s = await state();
check("16. double-clicking the Show tab brings the board back (once, not toggled twice), nothing new said", !s.hidden && s.bankOn === "Answer" && s.mode === "Asking" && s.said === "You said No", s);
s = await dblUntil(7, (x) => x.hidden);
check("17. bottom-middle ×2 hides again", s.hidden, s);
showTab = await showTabCentreR();
if (showTab) await click(showTab, 2); await sleep(700); s = await state();
check("18. Show tab again → back where it was (Answer, asking)", !s.hidden && s.bankOn === "Answer" && s.mode === "Asking", s);

// ---- operator keys -----------------------------------------------------------------------------------
const key = async (k) => { for (const type of ["keyDown", "keyUp"]) await send("Input.dispatchKeyEvent", { type, key: k, text: type === "keyDown" ? k : undefined }); await sleep(700); return state(); };
s = await key("h");
check("19. key H hides for the operator", s.hidden, s);
s = await key("h");
check("20. key H shows again", !s.hidden && s.bankOn === "Answer", s);
s = await key("a");
check("21. key A (assistant asks) → Answer bank (Asking)", s.bankOn === "Answer" && s.mode === "Asking", s);

// ---- deep link ---------------------------------------------------------------------------------------
await goto("&bank=me&hidden=1"); s = await state();
check("22. ?bank=me&hidden=1 opens hidden", s.hidden, s);
showTab = await showTabCentreR();
if (showTab) await click(showTab, 2); await sleep(700); s = await state();
check("23. …on the Me bank (shown via the Show tab)", !s.hidden && s.bankOn === "Me" && s.mode === "Telling", s);

console.log(fails ? `\n${fails} check(s) FAILED` : "\nAll checks passed");
ws.close();
process.exit(fails ? 1 : 0);
