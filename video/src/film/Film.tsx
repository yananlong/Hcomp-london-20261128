import React from "react";
import { AbsoluteFill, Audio, Easing, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import "glance-overlay/overlay.css";
import { GazeGrid } from "glance-overlay/components/GazeGrid.jsx";
// @ts-ignore plain JS from the extension
import { confirmTiles } from "glance-overlay/layouts.js";
import { DOCK_ICON, Dock, MenuBar, Wallpaper } from "../mac/Desktop";
import { ChromeWindow } from "../mac/ChromeWindow";
import { GlanceMark } from "../mac/icons";
import {
  ConfirmedPage, FILLED, HomePage, PieceAssist, PieceButton, PieceFromTo, PieceJourney, PieceOut, PiecePassengers,
  ResultsPage, STRAINLINE_TITLE, STRAINLINE_URL, StrainlineFavicon,
} from "../site/Strainline";

// The launch film (v3). The flow of the PassingBy advert, in one continuous take on the Mac:
// - Chrome stays open the whole time. A Stickies note pops out of the Dock, says one short line, and drops back in.
//   Words rise into place one by one; the newest word glows in Glance's jade for a moment.
// - The camera is the eye: it darts from card to card on the board (1, 2, 3, 4) with a hair of overshoot and a
//   slow living drift, a touch calmer than the first cut. It is back on the whole screen before the eyes close.
// - When Glance clicks and types, the parts of the page lift out of it and a cursor works through them.
// - Glance's eye rides along at the bottom as a dark pill. It blinks when the person blinks and looks where they look.

const WIN = { x: 150, y: 62, w: 1620, h: 870 };
const PAGE = { x: 150, y: 150, w: 1620, h: 782 };

function cells(cols: number, rows: number) {
  const cw = (PAGE.w - 24 - 10 * (cols - 1)) / cols, chh = (PAGE.h - 24 - 10 * (rows - 1)) / rows;
  return Array.from({ length: cols * rows }, (_, i) => [PAGE.x + 12 + (i % cols) * (cw + 10) + cw / 2, PAGE.y + 12 + Math.floor(i / cols) * (chh + 10) + chh / 2]);
}
const QUAD = cells(2, 2), PAIR = cells(2, 1);

const ACTIONS = [
  { title: "Book a train", detail: "Search, pick a journey and pay" },
  { title: "Station help", detail: "Book a ramp and someone to meet you" },
  { title: "My tickets", detail: "Two journeys coming up" },
  { title: "Railcards", detail: "Your Disabled Persons Railcard" },
];
const CONFIRM = confirmTiles(2, 1, "Book the 09:30 to York for £41.60, with station help?");

// ——— Timeline (frames at 30 fps) ———
const F = {
  // The web is built for hands: the eye skims the small fields.
  fields: [80, 96, 112, 128], fieldsOut: 150,
  // Two blinks, the board, the eye looks around.
  blink1: 292, blink2: 300, open1: 310,
  tour: [[1, 396], [3, 422], [2, 448], [0, 474]] as [number, number][], back1: 504,
  close1: 590, flash1: 618, hide1: 652,
  // Glance clicks and types.
  steps: [726, 784, 810, 836, 862, 888, 914], montEnd: 954,
  // You stay in control: Yes / No.
  open5: 1030, look5no: 1050, look5yes: 1068, back5: 1080, close5: 1092, flash5: 1120, hide5: 1150,
  confirmed: 1152, push6: 1162, back6: 1244,
  cut: 1380, end: 1460,
};
export const FILM_FRAMES = F.end;
const LAND = 3;

// The Stickies note: [opens, closes, lines as [frame, text]]. A new line in an open note swaps the words in place.
const NOTES: [number, number, [number, string][]][] = [
  [8, 70, [[8, "The web is built for hands."]]],
  [176, 284, [[176, "Glance needs only your eyes."], [230, "Blink twice to start."]]],
  [334, 386, [[334, "Then look at what you want."]]],
  [528, 580, [[528, "Close your eyes to choose."]]],
  [662, 720, [[662, "Glance clicks and types for you."]]],
  [972, 1022, [[972, "You stay in control."]]],
  [1262, F.cut, [[1262, "Booked, with only a glance."], [1318, "No hands. No voice."]]],
];

// ——— Helpers ———
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const ramp = (f: number, a: number, b: number) => clamp((f - a) / (b - a), 0, 1);
const ease = Easing.inOut(Easing.cubic);
const inRange = (f: number, a: number, b: number) => f >= a && f < b;

// ——— Camera = the eye ———
// Keyframes [frame, cx, cy, scale, spring]; the camera is the sum of springs between them.
type Cfg = { damping: number; stiffness: number; mass: number };
type Key = [number, number, number, number, Cfg];
const SACCADE: Cfg = { damping: 20, stiffness: 230, mass: 0.6 }; // quick, a hair of overshoot (a touch calmer than v1)
const DIVE: Cfg = { damping: 18, stiffness: 140, mass: 0.8 };
const BACK: Cfg = { damping: 24, stiffness: 110, mass: 0.9 };
const SLOW: Cfg = { damping: 26, stiffness: 40, mass: 1 };
const LIFT = 45;
const FIELD = [[600, 353], [600, 409], [600, 534], [600, 746]]; // From, To, Out, the search button
const KEYS: Key[] = [
  [0, 960, 540, 1, SACCADE],
  ...F.fields.map((t, k): Key => [t, FIELD[k][0], FIELD[k][1], 2.1, k === 0 ? DIVE : SACCADE]),
  [F.fieldsOut, 960, 540, 1, BACK],
  ...F.tour.map(([i, t], k): Key => [t - LAND, QUAD[i][0], QUAD[i][1] + LIFT, 1.75, k === 0 ? DIVE : SACCADE]),
  [F.back1, 960, 540, 1, BACK],
  [F.look5no - LAND, PAIR[1][0] - 120, PAIR[1][1] + 40, 1.22, DIVE],
  [F.look5yes - LAND, PAIR[0][0] + 60, PAIR[0][1] + 40, 1.22, SACCADE],
  [F.back5, 960, 540, 1, BACK],
  [F.push6, 780, 560, 1.22, SLOW],
  [F.back6, 960, 540, 1, BACK],
];
function cameraAt(f: number, fps: number) {
  let [, cx, cy, s] = KEYS[0];
  for (let k = 1; k < KEYS.length; k++) {
    const [t, x, y, z, cfg] = KEYS[k];
    const p = spring({ frame: f - t, fps, config: cfg });
    const [, px, py, pz] = KEYS[k - 1];
    cx += (x - px) * p; cy += (y - py) * p; s += (z - pz) * p;
  }
  return { cx, cy, s: Math.max(1, s) };
}
// Fixational drift: the eye is never quite still. Small, slow, layered sines.
const drift = (f: number) => [3 * Math.sin(f * 0.19) + 1.5 * Math.sin(f * 0.47 + 0.7), 2.5 * Math.sin(f * 0.23 + 1.3) + 1.2 * Math.sin(f * 0.61)];

// ——— Glance's pick, frame by frame (CSS animations are off for deterministic frames) ———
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

// ——— The Stickies note ———
// A copy of a macOS Stickies window: pale yellow paper, a slightly deeper title strip with the close box on the left
// and the collapse box on the right, square to the screen. It pops out of the Stickies icon in the Dock (fast in,
// soft settle) and drops back in.
const NOTE_C = { x: 960, y: 452 };
const STICKY = { paper: "#FFF8B0", bar: "#F6E985", edge: "rgba(120,100,0,.22)", ink: "#1d1d1f" };

function noteOpen(f: number, fps: number) {
  for (const [a, b] of NOTES) {
    if (f < a || f > b + 12) continue;
    const pIn = spring({ frame: f - a, fps, config: { damping: 15, stiffness: 190, mass: 0.7 } });
    const pOut = Easing.in(Easing.cubic)(ramp(f, b, b + 11));
    return { p: pIn * (1 - pOut), out: pOut };
  }
  return { p: 0, out: 0 };
}

function Words({ f, fps, text, at, leave }: { f: number; fps: number; text: string; at: number; leave?: number }) {
  const words = text.split(" ");
  return (
    <>
      {words.map((w, j) => {
        const t0 = at + 4 + j * 2.4;
        const p = spring({ frame: f - t0, fps, config: { damping: 18, stiffness: 210, mass: 0.6 } });
        const q = leave != null ? Easing.in(Easing.cubic)(ramp(f, leave + j * 0.8, leave + 6 + j * 0.8)) : 0;
        const glow = 1 - ramp(f, t0 + 4, t0 + 14);
        return (
          <span key={j} style={{ display: "inline-block", overflow: "hidden", verticalAlign: "top", paddingBottom: "0.12em", marginBottom: "-0.12em" }}>
            <span style={{ display: "inline-block", transform: `translateY(${(1 - p) * 110 - q * 110}%)`, color: glow > 0 ? `color-mix(in oklch, #29A383 ${glow * 100}%, ${STICKY.ink})` : STICKY.ink }}>
              {w}{j < words.length - 1 ? " " : ""}
            </span>
          </span>
        );
      })}
    </>
  );
}

function StickyNote({ f, fps }: { f: number; fps: number }) {
  const note = NOTES.find(([a, b]) => f >= a && f <= b + 12);
  if (!note) return null;
  const { p } = noteOpen(f, fps);
  const [, , lines] = note;
  let li = 0;
  for (let k = 0; k < lines.length; k++) if (f >= lines[k][0]) li = k;
  const prev = li > 0 && f < lines[li][0] + 10 ? lines[li - 1] : null;
  const [dx, dy] = [DOCK_ICON("stickies")[0] - NOTE_C.x, DOCK_ICON("stickies")[1] - NOTE_C.y];
  // Genie-ish: it widens a beat before it grows tall, and rises out of the icon.
  const pw = clamp(p * 1.15, 0, 1.2), ph = p;
  const blur = Math.max(0, (1 - Math.min(1, p)) * 10);
  return (
    <div style={{
      position: "absolute", left: NOTE_C.x, top: NOTE_C.y, width: 1000, transform: `translate(-50%, -50%) translate(${dx * (1 - Math.min(1, p))}px, ${dy * (1 - Math.min(1, p))}px) scale(${0.05 + 0.95 * pw}, ${0.05 + 0.95 * ph})`,
      opacity: clamp(p * 3, 0, 1), filter: blur > 0.3 ? `blur(${blur}px)` : undefined,
      background: STICKY.paper, borderRadius: 10, overflow: "hidden",
      boxShadow: `0 0 0 1px ${STICKY.edge}, 0 30px 70px -12px rgba(40,24,90,.45), 0 8px 20px rgba(40,24,90,.18)`,
    }}>
      {/* Title strip: close box left, collapse box right, as Stickies draws them. */}
      <div style={{ position: "relative", height: 40, background: STICKY.bar, borderBottom: `1px solid ${STICKY.edge}` }}>
        <div style={{ position: "absolute", left: 16, top: 12, width: 15, height: 15, border: "1.5px solid rgba(90,75,0,.45)", borderRadius: 2 }} />
        <div style={{ position: "absolute", right: 16, top: 12, width: 15, height: 15, border: "1.5px solid rgba(90,75,0,.45)", borderRadius: 2 }}>
          <div style={{ position: "absolute", left: 2, right: 2, top: 4, height: 1.5, background: "rgba(90,75,0,.45)" }} />
        </div>
      </div>
      <div style={{ position: "relative", padding: "0 56px", height: 2 * 110 + 76, boxSizing: "border-box", display: "flex", alignItems: "center", fontFamily: "var(--sys)", fontWeight: 700, fontSize: 100, lineHeight: 1.1, letterSpacing: -2.6 }}>
        {prev && <div style={{ position: "absolute", left: 56, right: 56, top: 0, bottom: 0, display: "flex", alignItems: "center" }}><Words f={f} fps={fps} text={prev[1]} at={prev[0]} leave={lines[li][0]} /></div>}
        <div style={{ position: "relative" }}><Words f={f} fps={fps} text={lines[li][1]} at={li > 0 ? lines[li][0] + 4 : lines[li][0]} /></div>
      </div>
    </div>
  );
}

// ——— Glance's eye: the dark pill ———
function EyePill({ f, fps, open, look }: { f: number; fps: number; open: number; look: [number, number] }) {
  const p = spring({ frame: f - 2, fps, config: { damping: 15, stiffness: 120, mass: 0.9 } });
  const blur = Math.abs(1 - p) * 14;
  return (
    <div style={{
      position: "absolute", left: 960, top: 962, transform: `translate(-50%, -100%) translateY(${(1 - p) * 200}px)`,
      filter: blur > 0.3 ? `blur(${blur}px)` : undefined, padding: "12px 30px", borderRadius: 26, background: "#141414",
      boxShadow: "0 0 0 1px rgba(255,255,255,.08), 0 18px 40px -10px rgba(30,20,70,.6)",
    }}>
      <GlanceMark size={54} open={open} look={look} />
    </div>
  );
}

// ——— Glance clicks and types: the parts lift out of the page ———
// Each part starts where it sits on the page, lifts to the middle, big, and the cursor (the extension's agent
// cursor and label) clicks or types. Then it settles into a slot round the edge as the next one lifts.
type Piece = { w: number; h: number; k: number; from: [number, number]; slot: [number, number, number]; label: string; at: [number, number] };
const PIECES: Piece[] = [
  { w: 352, h: 115, k: 2.1, from: [600, 381], slot: [330, 250, -2.5], label: "Type the stations", at: [300, 28] },
  { w: 352, h: 58, k: 2.1, from: [600, 534], slot: [320, 480, 1.5], label: "Pick Saturday 14 December, after 09:00", at: [300, 29] },
  { w: 352, h: 64, k: 2.1, from: [600, 610], slot: [340, 690, -1], label: "Add the Disabled Persons Railcard", at: [300, 32] },
  { w: 352, h: 48, k: 2.1, from: [600, 746], slot: [1590, 240, 2], label: "Search", at: [176, 24] },
  { w: 760, h: 92, k: 1.2, from: [780, 540], slot: [1600, 450, -1.5], label: "Pick the 09:30, direct", at: [380, 40] },
  { w: 440, h: 92, k: 1.8, from: [1352, 560], slot: [1560, 690, 1.2], label: "Add Passenger Assist", at: [28, 26] },
  { w: 336, h: 48, k: 2.1, from: [1352, 700], slot: [960, 500, 0], label: "Continue to payment", at: [168, 24] },
];
const STAGE: [number, number] = [960, 500];
const SLOT_K = 0.48;

function pieceBox(f: number, fps: number, i: number) {
  const t = F.steps[i], next = F.steps[i + 1] ?? Infinity;
  const p = PIECES[i];
  const pIn = spring({ frame: f - t, fps, config: { damping: 16, stiffness: 150, mass: 0.8 } });
  const pSlot = i < 6 ? spring({ frame: f - (next - 4), fps, config: { damping: 18, stiffness: 130, mass: 0.9 } }) : 0;
  const pOut = ease(ramp(f, F.montEnd, F.montEnd + 12));
  const [sx, sy, sr] = p.slot;
  const ox = p.from[0] + (STAGE[0] - p.from[0]) * pIn, oy = p.from[1] + (STAGE[1] - p.from[1]) * pIn;
  const cx = ox + (sx - STAGE[0]) * pSlot, cy = oy + (sy - STAGE[1]) * pSlot + pOut * 700;
  const k = (1 + (p.k - 1) * pIn) * (1 - (1 - SLOT_K) * pSlot);
  const rot = sr * pSlot + Math.sin(pIn * Math.PI) * -3;
  const blur = Math.min(10, Math.abs(spring({ frame: f - t - 1, fps, config: { damping: 16, stiffness: 150, mass: 0.8 } }) - pIn) * 120 + pOut * 18);
  return { cx, cy, k, rot, blur, lift: pIn, vis: f >= t };
}
function targetOf(i: number, sub = 0): [number, number] {
  const p = PIECES[i];
  const [ax, ay] = i === 0 && sub === 1 ? [300, 85] : p.at;
  return [STAGE[0] + (ax - p.w / 2) * p.k, STAGE[1] + (ay - p.h / 2) * p.k];
}
const CURSOR: [number, [number, number], string][] = [
  [F.steps[0] + 16, targetOf(0, 0), "Type London Kings Cross"],
  [F.steps[0] + 40, targetOf(0, 1), "Type York"],
  ...[1, 2, 3, 4, 5, 6].map((i): [number, [number, number], string] => [F.steps[i] + 14, targetOf(i), PIECES[i].label]),
];
function cursorAt(f: number): { x: number; y: number; label: string } {
  let x = 1300, y = 880, label = CURSOR[0][2];
  for (const [t, xy, l] of CURSOR) {
    const a = t - 10;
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
  const typed = (str: string, a: number) => str.slice(0, clamp(Math.floor((f - a) * 1.5), 0, str.length));
  const caret = Math.floor(f / 8) % 2 === 0;
  const from = typed(FILLED.from!, s[0] + 18), to = f >= s[0] + 42 ? typed(FILLED.to!, s[0] + 42) : "";
  const focus = f >= s[1] ? undefined : f >= s[0] + 40 ? "to" : f >= s[0] + 16 ? "from" : undefined;
  const press = (i: number) => (inRange(f, s[i] + 14, s[i] + 20) ? 0.97 : 1);
  const parts = [
    <PieceFromTo from={from || undefined} to={to || undefined} focus={focus} caret={caret} />,
    <PieceOut value={f >= s[1] + 16 ? FILLED.out : undefined} focus={inRange(f, s[1] + 14, s[2])} />,
    <PiecePassengers set={f >= s[2] + 16} focus={inRange(f, s[2] + 14, s[3])} />,
    <PieceButton label="Find cheap-ish tickets" press={press(3)} />,
    <PieceJourney selected={f >= s[4] + 15} />,
    <PieceAssist on={f >= s[5] + 15} />,
    <PieceButton label="Continue" w={336} press={press(6)} />,
  ];
  const cur = cursorAt(f);
  const clickAt = CURSOR.map(([t]) => t).filter((t) => f >= t && f < t + 16).pop();
  const rp = clickAt != null ? (f - clickAt) / 16 : -1;
  const cursorIn = ease(ramp(f, s[0] + 4, s[0] + 10)) * (1 - ease(ramp(f, F.montEnd, F.montEnd + 10)));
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
            <div style={{ position: "absolute", inset: -14, borderRadius: 10, background: "#fff", opacity: Math.min(1, b.lift * 2), boxShadow: `0 ${24 * b.lift}px ${50 * b.lift}px -18px rgba(30,20,70,.55), 0 6px 14px rgba(30,20,70,${0.16 * b.lift})` }} />
            <div style={{ position: "relative" }}>{el}</div>
          </div>
        );
      })}
      <div style={{ opacity: cursorIn }}>
        {rp >= 0 && (
          <div style={{ position: "absolute", left: cur.x, top: cur.y, width: 48, height: 48, margin: -24, borderRadius: "50%", border: "1.5px solid #fff", boxShadow: "0 0 0 1px rgba(20,20,20,.4)", transform: `scale(${1.6 * (0.3 + rp)})`, opacity: 0.9 * (1 - rp) }} />
        )}
        <svg viewBox="0 0 28 28" style={{ position: "absolute", left: cur.x - 9, top: cur.y - 4, width: 56, height: 56, filter: "drop-shadow(0 3px 8px rgba(20,20,20,.35))" }}>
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
    const blink = inRange(f, F.cut + 40, F.cut + 45) ? 0 : 1;
    return (
      <AbsoluteFill style={{ background: "#000", alignItems: "center", justifyContent: "center", color: "#fff", fontFamily: "var(--font-sans)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 34 }}>
          <GlanceMark size={150} mono="#fff" open={blink} />
          <span style={{ fontSize: 150, fontWeight: 700, letterSpacing: -6, lineHeight: 1 }}>Glance</span>
        </div>
      </AbsoluteFill>
    );
  }

  const b1 = pickState(f, fps, { open: F.open1, gaze: F.tour, close: F.close1, flash: F.flash1, hide: F.hide1, pick: 0, tag: "Starting" });
  const b5 = pickState(f, fps, { open: F.open5, gaze: [[1, F.look5no], [0, F.look5yes]], close: F.close5, flash: F.flash5, hide: F.hide5, pick: 0, tag: "Starting" });
  const boards = [b1, b5];
  const veil = Math.max(...boards.map((b) => b.shown));
  const dim = Math.max(...boards.map((b) => b.dim));
  const flash = Math.max(...boards.map((b) => b.flash));
  const holding = boards.some((b) => b.holding);

  const blinks = f >= F.blink2 + 3 ? 2 : f >= F.blink1 + 3 ? 1 : 0;
  const showBlinks = inRange(f, F.blink1 + 3, F.open1 + 2);

  const page = f >= F.confirmed ? "confirmed" : f >= F.steps[4] ? "results" : "home";
  const url = page === "confirmed" ? `${STRAINLINE_URL}/book/confirmation` : page === "results" ? `${STRAINLINE_URL}/book/results` : STRAINLINE_URL;
  const confirmedIn = ease(ramp(f, F.confirmed, F.confirmed + 8));

  // Camera = the eye, with motion blur from speed and a little drift while it rests.
  const c = cameraAt(f, fps), c0 = cameraAt(f - 1, fps);
  const zoomAmt = clamp((c.s - 1) / 0.75, 0, 1);
  const [dx, dy] = drift(f).map((v) => v * zoomAmt);
  const tx = clamp(960 - c.cx * c.s + dx, 1920 - 1920 * c.s, 0);
  const ty = clamp(540 - c.cy * c.s + dy, 1080 - 1080 * c.s, 0);
  const speed = Math.hypot((c.cx - c0.cx) * c.s, (c.cy - c0.cy) * c.s) + Math.abs(c.s - c0.s) * 450;
  const blur = Math.min(5, speed / 34);

  // The note and the montage dim what's behind them a little, so they read cleanly.
  const note = noteOpen(f, fps);
  const montOn = ease(ramp(f, F.steps[0] - 6, F.steps[0] + 6)) * (1 - ease(ramp(f, F.montEnd + 2, F.montEnd + 14)));
  const shade = Math.max(clamp(note.p, 0, 1) * 0.22, montOn * 0.5);

  const montage = inRange(f, F.steps[0], F.montEnd + 10);
  const cur = cursorAt(f);
  const look: [number, number] = montage
    ? [clamp((cur.x - 960) / 600, -1, 1), clamp((cur.y - 700) / 300, -1, 1)]
    : note.p > 0.5 ? [0.2, -0.8] : [clamp((c.cx - 960) / 560, -1, 1), clamp((c.cy - 560) / 260, -1, 1)];
  const shut = inRange(f, F.blink1, F.blink1 + 4) || inRange(f, F.blink2, F.blink2 + 4) || holding;
  const app = note.p > 0.5 ? "Stickies" : "Chrome";

  return (
    <AbsoluteFill className="film" style={{ background: "#000", overflow: "hidden" }}>
      <style>{PICK_CSS}</style>
      <AbsoluteFill style={{ transform: `translate(${tx}px, ${ty}px) scale(${c.s})`, transformOrigin: "0 0", filter: blur > 0.4 ? `blur(${blur}px)` : undefined }}>
        <Wallpaper />
        <MenuBar app={app} />
        <ChromeWindow {...WIN} url={url} title={STRAINLINE_TITLE} favicon={<StrainlineFavicon />} style={montOn > 0.01 ? { filter: `blur(${montOn * 7}px)` } : undefined}>
          {page === "home" ? <HomePage search={{}} /> : <ResultsPage />}
          {page === "confirmed" && <div style={{ position: "absolute", inset: 0, opacity: confirmedIn }}><ConfirmedPage /></div>}
          {veil > 0 && <div className="layer veil" data-on="" style={{ opacity: veil }} />}
          <Board st={b1} tiles={ACTIONS} cols={2} rows={2} />
          <Board st={b5} tiles={CONFIRM} cols={2} rows={1} />
          {showBlinks && <div className="blink-counter surface" style={{ position: "absolute" }}>{[0, 1, 2].map((i) => <i key={i} data-on={i < blinks || undefined} />)}</div>}
          {dim > 0 && <div className="layer" style={{ background: "#000", opacity: dim }} />}
          {flash > 0 && <div className="layer" style={{ background: "#FFFDF9", opacity: flash }} />}
        </ChromeWindow>
        {shade > 0 && <AbsoluteFill style={{ background: "rgb(28,20,54)", opacity: shade }} />}
        <Dock running={["finder", "chrome", "stickies"]} />
      </AbsoluteFill>
      <Montage f={f} fps={fps} />
      <StickyNote f={f} fps={fps} />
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
