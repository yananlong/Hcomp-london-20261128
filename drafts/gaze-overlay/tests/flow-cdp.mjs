// End-to-end flow test for the gaze overlay in mouse mode, driven over the Chrome DevTools Protocol.
// The mouse stands in for the eyes: hover = look, click = long blink, double-click = double blink.
// Pointer positions come from the DOM (centre of [data-cell="N"]), never hard-coded.
// It does NOT test the camera path: gaze accuracy and real blink detection need a person and a webcam.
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
const centre = (cell) => ev(`(() => { const el = document.querySelector('.ao-tile[data-cell="${cell}"]'); if (!el) return null; const b = el.getBoundingClientRect(); return { x: Math.round(b.left + b.width / 2), y: Math.round(b.top + b.height / 2) }; })()`);
const state = () => ev(`(() => { const r = document.querySelector('.ao'); return { bank: r.dataset.bank, mode: r.dataset.mode, hidden: r.classList.contains('ao-hidden'),
  looked: [...document.querySelectorAll('.ao-tile.ao-look')].map((e) => e.dataset.cell).join(','), bar: document.querySelector('.ao-mode').innerText.replace(/\\s+/g, ' '),
  tabs: [...document.querySelectorAll('.ao-tab')].map((e) => e.innerText.trim()).join(' | '), first: document.querySelector('.ao-tile[data-cell="0"] .ao-label').innerText }; })()`);
const goto = async (q = "") => { await send("Page.navigate", { url: `${base}/?panel=0${q}` }); await sleep(1200); };
const dbl = async (cell) => { await click(await centre(cell), 2); await sleep(700); return state(); };

let fails = 0;
const check = (name, ok, detail) => { if (!ok) fails++; console.log(`${ok ? "PASS" : "FAIL"}  ${name} — ${JSON.stringify(detail).slice(0, 150)}`); };

await send("Page.enable");
await goto();

// ---- start state, looking ---------------------------------------------------------------------
let s = await state();
check("1. starts on the Answer bank, asking, visible", s.bank === "answer" && s.mode === "ask" && !s.hidden && s.first === "Yes" && s.bar.includes("Shall I check you in now?"), s);
check("2. five command tabs name where each double blink goes", s.tabs === "Me | Steer | It’s asking | Hide | I’m telling", s.tabs);

const cells = []; for (let c = 0; c < 9; c++) cells.push(await centre(c));
const lookedAt = [];
for (let c = 0; c < 9; c++) { await move(cells[c].x, cells[c].y); await sleep(60); lookedAt.push((await state()).looked); }
check("3. hovering each ninth highlights exactly that tile", lookedAt.join(" ") === "0 1 2 3 4 5 6 7 8", lookedAt);
await move(cells[1].x, 20); await sleep(60);
check("4. the status bar is inside the top-middle ninth (not a target of its own)", (await state()).looked === "1", (await state()).looked);

// ---- long blink (click) selects ------------------------------------------------------------------
await click(cells[1]); await sleep(150);
s = await state();
check("5a. a click does not select at once (the tile fills first)", !s.bar.includes("You said"), s.bar);
await sleep(500); s = await state();
check("5b. after the fill, the answer is said", s.bar.includes("You said: Yes, do it"), s.bar);
await sleep(2000); s = await state();
check("5c. the bar returns to the assistant's question", !s.bar.includes("You said") && s.bar.includes("?"), s.bar);

// ---- double blink: banks ---------------------------------------------------------------------------
s = await dbl(5);
check("6. middle right ×2 → bank to the right (Steer, telling)", s.bank === "steer" && s.mode === "tell" && s.first === "Keep going", s);
check("7. it did not also select the tile it was done on", !s.bar.includes("You said"), s.bar);
s = await dbl(5);
check("8. middle right ×2 again → Me", s.bank === "me" && s.mode === "tell", s);
s = await dbl(5);
check("9. middle right ×2 again → wraps to Answer (asking)", s.bank === "answer" && s.mode === "ask", s);
s = await dbl(3);
check("10. middle left ×2 → wraps left to Me", s.bank === "me" && s.tabs.startsWith("Steer | Answer"), s);

// ---- double blink: asking / telling --------------------------------------------------------------
s = await dbl(6);
check("11. bottom left ×2 → asking", s.bank === "answer" && s.mode === "ask", s);
s = await dbl(8);
check("12. bottom right ×2 → telling, on the telling bank used last (Me)", s.bank === "me" && s.mode === "tell", s);
s = await dbl(8);
check("13. bottom right ×2 while already telling changes nothing", s.bank === "me" && !s.bar.includes("You said"), s);
s = await dbl(4);
check("14. the centre tile has no double-blink command", s.bank === "me" && !s.hidden, s);

// ---- a command cell still selects on a single long blink -----------------------------------------
await dbl(6);
await click(cells[6]); await sleep(1000); s = await state();
check("15. a single click on bottom left still chooses its tile (No)", s.bar.includes("You said: No") && s.bank === "answer", s.bar);
await sleep(1900);

// ---- hide / show ---------------------------------------------------------------------------------
s = await dbl(7);
check("16. bottom middle ×2 hides the overlay; only the Show tab is left", s.hidden && s.tabs.includes("Show"), s);
await click(cells[1]); await sleep(900); s = await state();
check("17. hidden tiles cannot be chosen", s.hidden && !s.bar.includes("You said"), s.bar);
const showTab = await ev(`(() => { const b = document.querySelector('.ao-tab[data-tab="7"]').getBoundingClientRect(); return { x: Math.round(b.left + b.width / 2), y: Math.round(b.top + b.height / 2) }; })()`);
await click(showTab, 2); await sleep(700); s = await state();
check("17b. double-clicking the Show tab itself shows once (does not toggle twice)", !s.hidden, s);
s = await dbl(7);
check("17c. …and bottom middle ×2 hides again", s.hidden, s);
s = await dbl(5);
check("18. bank commands do nothing while hidden", s.hidden && s.bank === "answer", s);
s = await dbl(7);
check("19. bottom middle ×2 again shows the overlay where it was", !s.hidden && s.bank === "answer" && s.tabs.includes("Hide"), s);

// ---- operator key and the assistant asking ------------------------------------------------------
const key = async (k) => { for (const type of ["keyDown", "keyUp"]) await send("Input.dispatchKeyEvent", { type, key: k, text: type === "keyDown" ? k : undefined }); await sleep(700); return state(); };
s = await key("h");
check("20. key H hides for the operator", s.hidden, s);
await dbl(5); await key("h"); await dbl(5); s = await state();
check("21. key H shows again; then on Steer", !s.hidden && s.bank === "steer", s);
const before = await ev(`document.querySelector('.ao-detail').innerText`); // empty: we are telling
s = await key("a");
check("22. the assistant asking brings back the Answer bank with its question", before === "" && s.bank === "answer" && s.mode === "ask" && /\?/.test(s.bar), s);
await dbl(7); s = await key("a");
check("23. …and shows the overlay if it was hidden", !s.hidden && s.bank === "answer", s);

// ---- previews --------------------------------------------------------------------------------------
await goto("&bank=me&hidden=1"); s = await state();
check("24. ?bank=me&hidden=1 opens hidden on the Me bank", s.hidden && s.bank === "me", s);

console.log(fails ? `\n${fails} check(s) FAILED` : "\nAll checks passed");
ws.close();
process.exit(fails ? 1 : 0);
