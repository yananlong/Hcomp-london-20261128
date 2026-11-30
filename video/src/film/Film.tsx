import React from "react";
import { AbsoluteFill, Audio, Easing, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import "glance-overlay/overlay.css";
import { GazeGrid } from "glance-overlay/components/GazeGrid.jsx";
// @ts-ignore plain JS from the extension
import { confirmTiles } from "glance-overlay/layouts.js";
import { Dock, MenuBar, Wallpaper } from "../mac/Desktop";
import { ChromeWindow } from "../mac/ChromeWindow";
import { GlanceMark } from "../mac/icons";
import {
  ConfirmedPage, FILLED, HomePage, PieceAssist, PieceButton, PieceFromTo, PieceJourney, PieceOut, PiecePassengers,
  ResultsPage, STRAINLINE_TITLE, STRAINLINE_URL, StrainlineFavicon,
} from "../site/Strainline";

// The launch film. One idea at a time, like Apple and the Granola reference:
// - When there is something to say, the browser minimises to the Dock and the words are typed on a big sticky note.
// - Then the browser comes back and shows that one thing, in place, exactly as Glance does it.
// - Glance's eye rides along at the bottom as a dark pill (Granola's hero object). It blinks when the person blinks
//   and looks where they look. It never carries text.
// - When Glance acts for the person, the parts of the site come out of the page onto the desktop and a cursor
//   clicks and types through them (Granola's out-of-context collage). That's the only place things are taken apart.
// The camera is calm: a few slow, eased moves, never a quick dart.

const WIN = { x: 150, y: 62, w: 1620, h: 870 };
const PAGE = { x: 150, y: 150, w: 1620, h: 782 };
const DOCK_CHROME: [number, number] = [1000, 1021]; // the Chrome icon in the Dock

function cells(cols: number, rows: number) {
  const cw = (PAGE.w - 24 - 10 * (cols - 1)) / cols, chh = (PAGE.h - 24 - 10 * (rows - 1)) / rows;
  return Array.from({ length: cols * rows }, (_, i) => [PAGE.x + 12 + (i % cols) * (cw + 10) + cw / 2, PAGE.y + 12 + Math.floor(i / cols) * (chh + 10) + chh / 2]);
}
const QUAD = cells(2, 2);

// ——— What Glance shows ———
const ACTIONS = [
  { title: "Book a train", detail: "Search, pick a journey and pay" },
  { title: "Station help", detail: "Book a ramp and someone to meet you" },
  { title: "My tickets", detail: "Two journeys coming up" },
  { title: "Railcards", detail: "Your Disabled Persons Railcard" },
];
// The panel's own questions after a pick, one board each: the answer is the title, "1 · question" the detail.
const ask = (q: string, options: string[]) => options.map((o, i) => ({ title: o, detail: `${i + 1} · ${q}` }));
const Q1 = ask("Where are you going?", ["York", "Leeds", "Edinburgh", "Newcastle"]);
const Q2 = ask("Do you need help at the station?", ["A ramp and someone to meet me", "Someone to meet me", "A wheelchair space only", "No help needed"]);
const CONFIRM = confirmTiles(2, 1, "Book the 09:30 to York for £41.60, with station help?");

// ——— The words ———
const NOTES = [
  "If you can't move your hands, booking a train means asking for help.",
  "Glance needs only your eyes. Blink twice, then look at what you want.",
  "To choose it, close your eyes for a second.",
  "Then it asks a couple of quick questions.",
  "And it does the clicking and typing for you.",
  "Before it pays, it checks with you.",
  "Glance lets people use the web with only their eyes.",
];
const TYPE = 1.5; // letters a frame
const noteLen = (s: string) => 10 + Math.ceil(s.length / TYPE) + s.split(" ").length * 5 + 30; // in, typing, reading time
const MOVE = 18; // minimise / restore

// ——— Timeline (frames at 30 fps), built in order so every beat follows the last ———
const F = (() => {
  const n: { in: number; out: number }[] = [];
  const note = (at: number, i: number) => { n[i] = { in: at, out: at + noteLen(NOTES[i]) }; return n[i].out; };
  let t = note(14, 0);
  // Strainline, as it is: a slow lean in on the small search form, and back.
  const home = t, push1 = home + 24, pushBack1 = home + 110, min1 = home + 140;
  t = note(min1 + 10, 1);
  // Two blinks, the board, the eye looks around, and back out to the whole screen.
  const r2 = t, blink1 = r2 + 30, blink2 = r2 + 38, open1 = r2 + 48;
  const g0 = open1 + 34, tour: [number, number][] = [[1, g0], [3, g0 + 34], [2, g0 + 68], [0, g0 + 102]];
  const back1 = g0 + 140, min2 = back1 + 44;
  t = note(min2 + 10, 2);
  // Eyes closed on Book a train: dark, the rising tone, one warm flash, picked.
  const r3 = t, close1 = r3 + 34, flash1 = close1 + 28, hide1 = flash1 + 34, min3 = hide1 + 8;
  t = note(min3 + 10, 3);
  // Two questions, picked the same way.
  const r4 = t, q1 = r4 + 26, q1look = q1 + 30, q1close = q1look + 22, q1flash = q1close + 28, q1hide = q1flash + 26;
  const q2 = q1hide + 10, q2look = q2 + 34, q2close = q2look + 22, q2flash = q2close + 28, q2hide = q2flash + 26, min4 = q2hide + 8;
  t = note(min4 + 10, 4);
  // Glance does the clicking: the parts come out of the page and a cursor works through them.
  const mont = t + 4, STEP = 34;
  const steps = [0, 74, 74 + STEP, 74 + 2 * STEP, 74 + 3 * STEP, 74 + 4 * STEP, 74 + 5 * STEP].map((d) => mont + d);
  const montEnd = steps[6] + 46;
  t = note(montEnd + 10, 5);
  // The check before paying: Yes / No, eyes closed on Yes. Then booked.
  const r5 = t, open5 = r5 + 24, look5no = open5 + 34, look5yes = look5no + 22, close5 = look5yes + 24, flash5 = close5 + 28, hide5 = flash5 + 30;
  const confirmed = hide5 + 4, push6 = confirmed + 24, pushBack6 = push6 + 120, min6 = pushBack6 + 30;
  const cut = note(min6 + 10, 6), end = cut + 84;
  return {
    n, home, push1, pushBack1, min1, r2, blink1, blink2, open1, tour, back1, min2, r3, close1, flash1, hide1, min3,
    r4, q1, q1look, q1close, q1flash, q1hide, q2, q2look, q2close, q2flash, q2hide, min4, steps, montEnd,
    r5, open5, look5no, look5yes, close5, flash5, hide5, confirmed, push6, pushBack6, min6, cut, end,
  };
})();
export const FILM_FRAMES = F.end;

// ——— Helpers ———
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const ramp = (f: number, a: number, b: number) => clamp((f - a) / (b - a), 0, 1);
const ease = Easing.inOut(Easing.cubic);
const inRange = (f: number, a: number, b: number) => f >= a && f < b;

// The browser window: minimised to the Dock (1) or open (0). Events alternate restore / minimise.
const WINDOW: [number, "restore" | "min"][] = [
  [F.n[0].out, "restore"], [F.min1, "min"], [F.r2, "restore"], [F.min2, "min"], [F.r3, "restore"], [F.min3, "min"],
  [F.r4, "restore"], [F.min4, "min"], [F.r5, "restore"], [F.min6, "min"],
];
function minimised(f: number) {
  let m = 1;
  for (const [t, kind] of WINDOW) if (f >= t) m = kind === "min" ? ramp(f, t, t + MOVE) : 1 - ramp(f, t, t + MOVE);
  return m;
}
// A hint of the genie: it narrows first, then drops into the Chrome icon.
function genie(m: number): React.CSSProperties {
  const cx = WIN.x + WIN.w / 2, cy = WIN.y + WIN.h / 2;
  const ex = Easing.inOut(Easing.quad)(m), ey = Easing.in(Easing.cubic)(m);
  const sx = 1 - 0.955 * ex, sy = 1 - 0.93 * ey;
  return {
    transform: `translate(${(DOCK_CHROME[0] - cx) * ey}px, ${(DOCK_CHROME[1] - cy) * ey}px) scale(${sx}, ${sy})`,
    transformOrigin: `${cx}px ${cy}px`, opacity: 1 - ramp(m, 0.82, 1),
  };
}

// The camera: a few slow, eased moves. [start, end, cx, cy, scale]; between moves it holds still.
type Move = [number, number, number, number, number];
const MOVES: Move[] = [
  [F.push1, F.push1 + 60, 470, 520, 1.32],
  [F.pushBack1, F.pushBack1 + 24, 960, 540, 1],
  ...F.tour.map(([i, t]): Move => [t - 22, t, QUAD[i][0], QUAD[i][1] + 40, 1.42]),
  [F.back1, F.back1 + 26, 960, 540, 1],
  [F.push6, F.push6 + 90, 780, 560, 1.24],
  [F.pushBack6, F.pushBack6 + 24, 960, 540, 1],
];
function cameraAt(f: number) {
  let cx = 960, cy = 540, s = 1;
  for (const [a, b, x, y, z] of MOVES) {
    if (f < a) break;
    const p = ease(ramp(f, a, b));
    cx += (x - cx) * p; cy += (y - cy) * p; s += (z - s) * p;
  }
  return { cx, cy, s };
}

// Glance's pick, frame by frame (CSS animations are off for deterministic frames).
const PICK_CSS = `
.film .gaze-grid[data-committed] .tile[data-state="picked"] { scale: var(--press, 1); }
.film .gaze-grid[data-committed] .tile:not([data-state="picked"]) { opacity: var(--rest, .28) !important; scale: 1 !important; }
`;
type Pick = { open: number; gaze: [number, number][]; close: number; flash: number; hide: number; pick: number; tag: string };
function pickState(f: number, fps: number, b: Pick) {
  const shown = ease(ramp(f, b.open, b.open + 7)) * (1 - ease(ramp(f, b.hide, b.hide + 7)));
  let looking = -1;
  for (const [i, t] of b.gaze) if (f >= t) looking = i;
  const holding = inRange(f, b.close, b.flash);
  const hold = holding ? (f - b.close) / (b.flash - b.close) : 0;
  const picked = f >= b.flash;
  const pt = (f - b.flash) / (0.22 * fps);
  const press = picked && pt <= 1 ? interpolate(pt, [0, 0.3, 0.7, 1], [1, 0.96, 1.008, 1]) : 1;
  const rest = interpolate(f, [b.flash, b.flash + 4], [1, 0.28], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const dim = holding ? Math.min(1, (f - b.close) / 4) * (0.95 - 0.23 * hold) : 0;
  const ft = (f - b.flash) / (0.34 * fps);
  const flash = ft >= 0 && ft <= 1 ? interpolate(ft, [0, 0.05, 0.25, 1], [0, 1, 1, 0]) : 0;
  return { ...b, shown, looking: picked ? -1 : looking, holding, hold, picked, press, rest, dim, flash };
}
function Board({ st, tiles, cols, rows }: { st: ReturnType<typeof pickState>; tiles: object[]; cols: number; rows: number }) {
  if (st.shown <= 0) return null;
  return (
    <div style={{ position: "absolute", inset: 0, opacity: st.shown, transform: `scale(${0.985 + 0.015 * st.shown})`, ["--press" as string]: st.press, ["--rest" as string]: st.rest }}>
      <GazeGrid cols={cols} rows={rows} tiles={tiles} visible skin="glass" looking={st.looking} progress={st.hold} closed={st.holding}
        selection={st.picked ? { cell: st.pick, state: "picked", tag: st.tag } : undefined} />
    </div>
  );
}

// ——— The sticky note ———
// Big, warm paper, typed on with the newest letters in Glance's jade. It flies in with blur and snaps into place,
// then lifts away when the browser comes back.
function Note({ f, fps, i }: { f: number; fps: number; i: number }) {
  const { in: a, out: b } = F.n[i];
  if (f < a || f > b + 14) return null;
  const text = NOTES[i];
  const pIn = spring({ frame: f - a, fps, config: { damping: 15, stiffness: 120, mass: 0.9 } });
  const pOut = ease(ramp(f, b, b + 12));
  const typed = clamp(Math.floor((f - a - 8) * TYPE), 0, text.length);
  const fresh = typed < text.length ? 3 : Math.max(0, 3 - Math.floor((f - a - 8 - text.length / TYPE) / 2));
  const settled = text.slice(0, Math.max(0, typed - fresh)), glowing = text.slice(Math.max(0, typed - fresh), typed);
  const y = (1 - pIn) * 380 - pOut * 640;
  const blur = Math.min(14, Math.abs(1 - pIn) * 20 + pOut * 16);
  const rot = -1.6 + (1 - pIn) * -6 + pOut * 5;
  return (
    <div
      style={{
        position: "absolute", left: 960 - 370, top: 128, width: 740, height: 740, boxSizing: "border-box", padding: "70px 64px 40px",
        display: "flex", flexDirection: "column", justifyContent: "center",
        background: "linear-gradient(172deg, oklch(0.972 0.06 97) 0%, oklch(0.955 0.072 95) 100%)",
        borderRadius: 6, transform: `translateY(${y}px) rotate(${rot}deg) scale(${0.94 + 0.06 * pIn})`, filter: blur > 0.3 ? `blur(${blur}px)` : undefined,
        opacity: Math.min(1, pIn * 2) * (1 - ramp(f, b + 8, b + 14)),
        boxShadow: "0 1px 0 rgba(255,255,255,.6) inset, 0 40px 70px -30px rgba(48,32,110,.55), 0 10px 20px -8px rgba(48,32,110,.22)",
        fontFamily: "var(--font-sans)", fontWeight: 700, fontSize: 82, lineHeight: 1.12, letterSpacing: -1.6, color: "#1d1d1f",
      }}
    >
      {/* The sticky strip along the top, a shade deeper. */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 46, background: "oklch(0.93 0.075 93 / .55)", borderRadius: "6px 6px 0 0" }} />
      <div style={{ position: "relative" }}>
        <span>{settled}</span>
        <span style={{ color: "#29A383" }}>{glowing}</span>
      </div>
    </div>
  );
}

// ——— Glance's eye: the dark pill ———
function EyePill({ f, fps, open, look }: { f: number; fps: number; open: number; look: [number, number] }) {
  const p = spring({ frame: f - 2, fps, config: { damping: 15, stiffness: 120, mass: 0.9 } });
  const blur = Math.abs(1 - p) * 14;
  return (
    <div
      style={{
        position: "absolute", left: 960, top: 962, transform: `translate(-50%, -100%) translateY(${(1 - p) * 200}px)`,
        filter: blur > 0.3 ? `blur(${blur}px)` : undefined, padding: "12px 30px", borderRadius: 26, background: "#141414",
        boxShadow: "0 0 0 1px rgba(255,255,255,.08), 0 18px 40px -10px rgba(30,20,70,.6)",
      }}
    >
      <GlanceMark size={54} open={open} look={look} />
    </div>
  );
}

// ——— Glance does the clicking: the collage ———
// Each part flies in to the middle, big, with blur. The cursor (the extension's own agent cursor and label)
// clicks or types. Then the part settles into a slot round the edge as the next one arrives.
type Piece = { w: number; h: number; k: number; slot: [number, number, number]; label: string; at: [number, number] };
const PIECES: Piece[] = [
  { w: 352, h: 115, k: 2.1, slot: [330, 250, -2.5], label: "Type the stations", at: [300, 28] },
  { w: 352, h: 58, k: 2.1, slot: [320, 480, 1.5], label: "Pick Saturday 14 December, after 09:00", at: [300, 29] },
  { w: 352, h: 64, k: 2.1, slot: [340, 690, -1], label: "Add the Disabled Persons Railcard", at: [300, 32] },
  { w: 352, h: 48, k: 2.1, slot: [1590, 240, 2], label: "Search", at: [176, 24] },
  { w: 760, h: 92, k: 1.2, slot: [1600, 450, -1.5], label: "Pick the 09:30, direct", at: [380, 40] },
  { w: 440, h: 92, k: 1.8, slot: [1560, 690, 1.2], label: "Add Passenger Assist", at: [28, 26] },
  { w: 336, h: 48, k: 2.1, slot: [960, 500, 0], label: "Continue to payment", at: [168, 24] },
];
const STAGE: [number, number] = [960, 500];
const SLOT_K = 0.48; // a part's size in its slot, relative to its size on stage

function pieceBox(f: number, fps: number, i: number) {
  const t = F.steps[i], next = F.steps[i + 1] ?? Infinity;
  const p = PIECES[i];
  const pIn = spring({ frame: f - t, fps, config: { damping: 15, stiffness: 140, mass: 0.8 } });
  const pSlot = i < 6 ? spring({ frame: f - (next - 4), fps, config: { damping: 18, stiffness: 120, mass: 0.9 } }) : 0;
  const pOut = ease(ramp(f, F.montEnd, F.montEnd + 12));
  const [sx, sy, sr] = p.slot;
  const cx = STAGE[0] + (sx - STAGE[0]) * pSlot, cy = STAGE[1] + (1 - pIn) * 520 + (sy - STAGE[1]) * pSlot + pOut * 700;
  const k = p.k * (1 - (1 - SLOT_K) * pSlot) * (0.9 + 0.1 * pIn);
  const rot = (1 - pIn) * 8 + sr * pSlot;
  const blur = Math.min(14, Math.abs(1 - pIn) * 22 + pOut * 18);
  return { cx, cy, k, rot, blur, vis: f >= t };
}
// Where the cursor points, in screen space: the click target of the part on stage.
function targetOf(i: number, sub = 0): [number, number] {
  const p = PIECES[i];
  const [ax, ay] = i === 0 && sub === 1 ? [300, 85] : p.at;
  return [STAGE[0] + (ax - p.w / 2) * p.k, STAGE[1] + (ay - p.h / 2) * p.k];
}
// The cursor's path: [frame it arrives and clicks, target, label]
const CURSOR: [number, [number, number], string][] = [
  [F.steps[0] + 16, targetOf(0, 0), "Type London Kings Cross"],
  [F.steps[0] + 50, targetOf(0, 1), "Type York"],
  ...[1, 2, 3, 4, 5, 6].map((i): [number, [number, number], string] => [F.steps[i] + 16, targetOf(i), PIECES[i].label]),
];
function cursorAt(f: number): { x: number; y: number; label: string } {
  let x = 1300, y = 880, label = CURSOR[0][2];
  for (const [t, xy, l] of CURSOR) {
    const a = t - 12;
    if (f < a) break;
    const p = ease(ramp(f, a, t));
    x += (xy[0] - x) * p; y += (xy[1] - y) * p;
    label = l;
  }
  return { x, y, label };
}

function Montage({ f, fps }: { f: number; fps: number }) {
  const s = F.steps;
  if (f < s[0] || f > F.montEnd + 14) return null;
  const typed = (str: string, a: number) => str.slice(0, clamp(Math.floor((f - a) * 1.1), 0, str.length));
  const caret = Math.floor(f / 8) % 2 === 0;
  const from = typed(FILLED.from!, s[0] + 18), to = f >= s[0] + 52 ? typed(FILLED.to!, s[0] + 52) : "";
  const focus = f >= s[1] ? undefined : f >= s[0] + 50 ? "to" : f >= s[0] + 16 ? "from" : undefined;
  const press = (i: number) => (inRange(f, s[i] + 16, s[i] + 22) ? 0.97 : 1);
  const parts = [
    <PieceFromTo from={from || undefined} to={to || undefined} focus={focus} caret={caret} />,
    <PieceOut value={f >= s[1] + 18 ? FILLED.out : undefined} focus={inRange(f, s[1] + 16, s[2])} />,
    <PiecePassengers set={f >= s[2] + 18} focus={inRange(f, s[2] + 16, s[3])} />,
    <PieceButton label="Find cheap-ish tickets" press={press(3)} />,
    <PieceJourney selected={f >= s[4] + 17} />,
    <PieceAssist on={f >= s[5] + 17} />,
    <PieceButton label="Continue" w={336} press={press(6)} />,
  ];
  const cur = cursorAt(f);
  const clickAt = CURSOR.map(([t]) => t).filter((t) => f >= t && f < t + 16).pop();
  const rp = clickAt != null ? (f - clickAt) / 16 : -1;
  const cursorOut = ease(ramp(f, F.montEnd, F.montEnd + 10));
  return (
    <>
      {parts.map((el, i) => {
        const b = pieceBox(f, fps, i);
        if (!b.vis) return null;
        const p = PIECES[i];
        return (
          <div key={i} style={{
            position: "absolute", left: b.cx, top: b.cy, width: p.w, height: p.h, marginLeft: -p.w / 2, marginTop: -p.h / 2,
            transform: `scale(${b.k}) rotate(${b.rot}deg)`, filter: b.blur > 0.3 ? `blur(${b.blur / b.k}px)` : undefined,
          }}>
            {/* A white backing, as the part sits on the page. */}
            <div style={{ position: "absolute", inset: -14, borderRadius: 10, background: "#fff", boxShadow: "0 24px 50px -18px rgba(48,32,110,.5), 0 6px 14px rgba(48,32,110,.14)" }} />
            <div style={{ position: "relative" }}>{el}</div>
          </div>
        );
      })}
      {/* The extension's agent cursor: white arrow, dark edge, a ripple on click and the step's label. */}
      <div style={{ opacity: 1 - cursorOut }}>
        {rp >= 0 && (
          <div style={{ position: "absolute", left: cur.x, top: cur.y, width: 48, height: 48, margin: -24, borderRadius: "50%", border: "1.5px solid #141414", transform: `scale(${1.6 * (0.3 + rp)})`, opacity: 0.9 * (1 - rp) }} />
        )}
        <svg viewBox="0 0 28 28" style={{ position: "absolute", left: cur.x - 9, top: cur.y - 4, width: 56, height: 56, filter: "drop-shadow(0 3px 8px rgba(20,20,20,.3))" }}>
          <path d="M4 2 L4 22 L9.5 17 L13 25 L16.5 23.5 L13 15.5 L21 15.5 Z" fill="#fff" stroke="#141414" strokeWidth="2" strokeLinejoin="round" />
        </svg>
        <div className="cursor-label" style={{ position: "absolute", left: cur.x + 40, top: cur.y + 38, fontSize: 22, padding: "9px 14px", borderRadius: 7 }}>{cur.label}</div>
      </div>
    </>
  );
}

export function Film() {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();

  if (f >= F.cut) {
    const blink = inRange(f, F.cut + 44, F.cut + 49) ? 0 : 1;
    return (
      <AbsoluteFill style={{ background: "#000", alignItems: "center", justifyContent: "center", color: "#fff", fontFamily: "var(--font-sans)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 34 }}>
          <GlanceMark size={150} mono="#fff" open={blink} />
          <span style={{ fontSize: 150, fontWeight: 700, letterSpacing: -6, lineHeight: 1 }}>Glance</span>
        </div>
      </AbsoluteFill>
    );
  }

  // The boards.
  const b1 = pickState(f, fps, { open: F.open1, gaze: F.tour, close: F.close1, flash: F.flash1, hide: F.hide1, pick: 0, tag: "Starting" });
  const bq1 = pickState(f, fps, { open: F.q1, gaze: [[0, F.q1look]], close: F.q1close, flash: F.q1flash, hide: F.q1hide, pick: 0, tag: "Selected" });
  const bq2 = pickState(f, fps, { open: F.q2, gaze: [[0, F.q2look]], close: F.q2close, flash: F.q2flash, hide: F.q2hide, pick: 0, tag: "Selected" });
  const b5 = pickState(f, fps, { open: F.open5, gaze: [[1, F.look5no], [0, F.look5yes]], close: F.close5, flash: F.flash5, hide: F.hide5, pick: 0, tag: "Starting" });
  const boards = [b1, bq1, bq2, b5];
  const veil = Math.max(...boards.map((b) => b.shown));
  const dim = Math.max(...boards.map((b) => b.dim));
  const flash = Math.max(...boards.map((b) => b.flash));
  const holding = boards.some((b) => b.holding);

  // The blink counter: one dot, two dots, then the board.
  const blinks = f >= F.blink2 + 3 ? 2 : f >= F.blink1 + 3 ? 1 : 0;
  const showBlinks = inRange(f, F.blink1 + 3, F.open1 + 2);

  // Pages.
  const page = f >= F.confirmed ? "confirmed" : f >= F.montEnd ? "results" : "home";
  const url = page === "confirmed" ? `${STRAINLINE_URL}/book/confirmation` : page === "results" ? `${STRAINLINE_URL}/book/results` : STRAINLINE_URL;
  const confirmedIn = ease(ramp(f, F.confirmed, F.confirmed + 8));

  // Camera, with a touch of blur only while it moves.
  const c = cameraAt(f), c0 = cameraAt(f - 1);
  const tx = clamp(960 - c.cx * c.s, 1920 - 1920 * c.s, 0);
  const ty = clamp(540 - c.cy * c.s, 1080 - 1080 * c.s, 0);
  const speed = Math.hypot((c.cx - c0.cx) * c.s, (c.cy - c0.cy) * c.s) + Math.abs(c.s - c0.s) * 450;
  const blur = Math.min(2.5, speed / 40);

  // The eye: shut for the blinks and while the eyes are closed; looks at the note, the camera or the cursor.
  const m = minimised(f);
  const montage = inRange(f, F.steps[0], F.montEnd + 10);
  const cur = cursorAt(f);
  const look: [number, number] = montage
    ? [clamp((cur.x - 960) / 600, -1, 1), clamp((cur.y - 700) / 300, -1, 1)]
    : m > 0.5 ? [0, -0.7] : [clamp((c.cx - 960) / 560, -1, 1), clamp((c.cy - 560) / 260, -1, 1)];
  const shut = inRange(f, F.blink1, F.blink1 + 4) || inRange(f, F.blink2, F.blink2 + 4) || holding;

  return (
    <AbsoluteFill className="film" style={{ background: "#000", overflow: "hidden" }}>
      <style>{PICK_CSS}</style>
      <AbsoluteFill style={{ transform: `translate(${tx}px, ${ty}px) scale(${c.s})`, transformOrigin: "0 0", filter: blur > 0.3 ? `blur(${blur}px)` : undefined }}>
        <Wallpaper />
        <MenuBar app={m > 0.5 ? "Finder" : "Chrome"} />
        {NOTES.map((_, i) => <Note key={i} f={f} fps={fps} i={i} />)}
        <Montage f={f} fps={fps} />
        {m < 1 && (
          <div style={{ position: "absolute", inset: 0, ...genie(m) }}>
            <ChromeWindow {...WIN} url={url} title={STRAINLINE_TITLE} favicon={<StrainlineFavicon />}>
              {page === "home" ? <HomePage search={{}} /> : <ResultsPage />}
              {page === "confirmed" && <div style={{ position: "absolute", inset: 0, opacity: confirmedIn }}><ConfirmedPage /></div>}
              {veil > 0 && <div className="layer veil" data-on="" style={{ opacity: veil }} />}
              <Board st={b1} tiles={ACTIONS} cols={2} rows={2} />
              <Board st={bq1} tiles={Q1} cols={2} rows={2} />
              <Board st={bq2} tiles={Q2} cols={2} rows={2} />
              <Board st={b5} tiles={CONFIRM} cols={2} rows={1} />
              {showBlinks && <div className="blink-counter surface" style={{ position: "absolute" }}>{[0, 1, 2].map((i) => <i key={i} data-on={i < blinks || undefined} />)}</div>}
              {dim > 0 && <div className="layer" style={{ background: "#000", opacity: dim }} />}
              {flash > 0 && <div className="layer" style={{ background: "#FFFDF9", opacity: flash }} />}
            </ChromeWindow>
          </div>
        )}
        <Dock running={["finder", "chrome"]} />
      </AbsoluteFill>
      <EyePill f={f} fps={fps} open={shut ? 0 : 1} look={look} />

      {/* Glance's own sounds (sim/look/states.js). No music. */}
      {boards.flatMap((b) => b.gaze.map(([, t]) => <Sequence key={"g" + t} from={t}><Audio src={staticFile("sfx/tick.wav")} /></Sequence>))}
      {boards.map((b) => <Sequence key={"c" + b.close} from={b.close}><Audio src={staticFile("sfx/hold.wav")} /></Sequence>)}
      {boards.map((b) => <Sequence key={"f" + b.flash} from={b.flash}><Audio src={staticFile("sfx/chime.wav")} /></Sequence>)}
      {[F.blink1, F.blink2].map((t) => <Sequence key={"b" + t} from={t + 3}><Audio src={staticFile("sfx/tick.wav")} volume={0.6} /></Sequence>)}
      {CURSOR.map(([t]) => <Sequence key={"k" + t} from={t}><Audio src={staticFile("sfx/click.wav")} /></Sequence>)}
    </AbsoluteFill>
  );
}

// Key frames for checking stills: one per beat.
export const FILM_CHECK = {
  note1: F.n[0].in + 70, home: F.home + 30, push: F.push1 + 70, note2: F.n[1].in + 60, blinks: F.blink2 + 6, board: F.open1 + 20,
  tour1: F.tour[0][1] + 6, tour4: F.tour[3][1] + 10, out: F.back1 + 30, genie: F.min2 + 9, note3: F.n[2].in + 50, closed: F.close1 + 14,
  flash: F.flash1 + 2, picked: F.flash1 + 14, q1: F.q1look + 6, q2: F.q2look + 6, note5: F.n[4].in + 50, typing: F.steps[0] + 30,
  york: F.steps[0] + 60, out2: F.steps[1] + 24, railcard: F.steps[2] + 24, search: F.steps[3] + 18, journey: F.steps[4] + 24,
  assist: F.steps[5] + 24, cont: F.steps[6] + 18, collage: F.steps[6] + 36, confirm: F.look5yes + 6, yesClosed: F.close5 + 12,
  booked: F.push6 + 95, note7: F.n[6].in + 60, end: F.cut + 20, total: F.end,
};
