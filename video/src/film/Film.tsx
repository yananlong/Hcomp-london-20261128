import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import "glance-overlay/overlay.css";
import { GazeGrid } from "glance-overlay/components/GazeGrid.jsx";
// @ts-ignore plain JS from the extension
import { confirmTiles } from "glance-overlay/layouts.js";
import { AppIcon, Dock, MenuBar, Notification, Wallpaper } from "../mac/Desktop";
import { ChromeWindow } from "../mac/ChromeWindow";
import { GlanceMark } from "../mac/icons";
import { GlanceChip, TRAIN_TILES } from "../glance/Glance";
import { ConfirmedPage, FILLED, HomePage, ResultsPage, STRAINLINE_TITLE, STRAINLINE_URL, StrainlineFavicon, StrainlineIcon, T } from "../site/Strainline";

// The full launch film (~33 s). One continuous take on the Mac, like the Granola reference, and
// every Glance interaction shown in place, exactly as the extension does it. The camera is the eye:
// quick saccades with a hair of overshoot, a slow living drift while it rests, still while the eyes are shut.
// It always pulls back to the whole screen before the eyes close, so the dark, the flash and the pick are seen in full.
//
//   1 Problem   Mum's message; the eye skims Strainline's tiny fields. Booking means asking for help.
//   2 Setup     The webcam light comes on; calibration: the page goes white and the eye follows the dot.
//   3 Pick      Two blinks, the board, the eye visits each choice, back out, eyes close, flash, picked.
//   4 Acts      Glance fills the search, opens the results, Passenger Assist is in; it checks before paying: Yes.
//   5 Result    Booked; the tickets arrive. Hard cut to the black end card.

const WIN = { x: 150, y: 62, w: 1620, h: 870 };
const PAGE = { x: 150, y: 150, w: 1620, h: 782 };
const pageXY = (fx: number, fy: number): [number, number] => [PAGE.x + fx * PAGE.w, PAGE.y + fy * PAGE.h];

// Board cells (glass grid: 12 px padding, 10 px gaps).
function cells(cols: number, rows: number) {
  const cw = (PAGE.w - 24 - 10 * (cols - 1)) / cols, chh = (PAGE.h - 24 - 10 * (rows - 1)) / rows;
  return Array.from({ length: cols * rows }, (_, i) => [PAGE.x + 12 + (i % cols) * (cw + 10) + cw / 2, PAGE.y + 12 + Math.floor(i / cols) * (chh + 10) + chh / 2]);
}
const QUAD = cells(2, 2), PAIR = cells(2, 1);
const HELP = 2, YES = 0, NO = 1;
const CONFIRM = confirmTiles(2, 1, "Book the 09:30 to York for £41.60?");

// ——— Timeline (frames at 30 fps) ———
const F = {
  // 1 Problem
  mum: 12, mumOut: 150, fields: [128, 142, 156, 170], fieldsOut: 186,
  // 2 Setup
  notch: 200, light: 206, notchOut: 232, cal: 240, hops: [246, 258, 270, 282, 294], calDone: 306,
  // 3 Pick
  blink1: 340, blink2: 347, open1: 354, gaze1: [[0, 364], [1, 380], [3, 396], [HELP, 412]] as [number, number][],
  back1: 428, close1: 446, flash1: 474, hide1: 496,
  // 4 Acts
  fill: 504, results: 540, assist: 552, assistOut: 594, open2: 606,
  gaze2: [[YES, 622], [NO, 638], [YES, 654]] as [number, number][], back2: 668, close2: 684, flash2: 712, hide2: 734,
  // 5 Result
  confirmed: 740, tickets: 770, push: 790,
  cut: 916, end: 1000,
};
export const FILM_FRAMES = F.end;
const LAND = 3;

// Captions: [start, text]. Typed at ~45 letters a second, the newest letters glow. Each stays long enough to read.
const LINES: [number, string][] = [
  [8, "Mum's asking if you're still coming on Saturday."],
  [80, "If you can't move from the neck down, booking a train means asking for help."],
  [196, "Glance needs only a webcam."],
  [252, "Set it up once: follow the dot."],
  [318, "Two blinks bring up Glance."],
  [364, "Look around. Each choice lights up."],
  [432, "Close your eyes to pick it."],
  [478, "A flash tells you it worked."],
  [526, "Then Glance does the clicking."],
  [612, "Before it pays, it checks with you."],
  [676, "Close your eyes on Yes."],
  [746, "Booked. With only a look."],
  [830, "Glance lets you use the web with only your eyes."],
];
function chipLine(f: number) {
  let cur = LINES[0];
  for (const l of LINES) if (f >= l[0]) cur = l;
  const typed = Math.max(0, Math.min(cur[1].length, Math.floor((f - cur[0]) * 1.5)));
  return { text: cur[1], typed, fresh: f < cur[0] + cur[1].length / 1.5 + 4 ? 3 : 0 };
}

// ——— Camera = the eye ———
type Cfg = { damping: number; stiffness: number; mass: number };
type Key = [number, number, number, number, Cfg];
const SACCADE: Cfg = { damping: 17, stiffness: 300, mass: 0.55 };
const DIVE: Cfg = { damping: 16, stiffness: 150, mass: 0.8 };
const BACK: Cfg = { damping: 24, stiffness: 110, mass: 0.9 };
const SLOW: Cfg = { damping: 26, stiffness: 30, mass: 1 };
const LIFT = 45; // the card rides a little high so the caption never covers it
const FIELD = [[600, 353], [600, 409], [600, 534], [600, 746]]; // From, To, Out, the button
const CAL = [[0.5, 0.5], [0.08, 0.12], [0.92, 0.12], [0.92, 0.88], [0.08, 0.88]].map(([x, y]) => pageXY(x, y));

const KEYS: Key[] = [
  [0, 960, 540, 1.12, SACCADE],
  [1, 960, 540, 1, { damping: 20, stiffness: 90, mass: 1 }], // open on a soft pull-back
  // 1 The eye skims the small fields.
  ...F.fields.map((t, k): Key => [t, FIELD[k][0], FIELD[k][1], 2.4, k === 0 ? DIVE : SACCADE]),
  [F.fieldsOut, 960, 540, 1, BACK],
  // 2 To the webcam in the notch, then follow the calibration dot.
  [F.notch, 960, 40, 3.2, DIVE],
  [F.notchOut, 960, 540, 1, BACK],
  ...F.hops.map((t, k): Key => [t + 2, CAL[k][0], CAL[k][1], 1.25, k === 0 ? DIVE : SACCADE]),
  [F.calDone, 960, 540, 1, BACK],
  // 3 Visit each choice, then back out before the eyes close.
  ...F.gaze1.map(([i, t], k): Key => [t, QUAD[i][0], QUAD[i][1] + LIFT, 1.85, k === 0 ? DIVE : SACCADE]),
  [F.back1, 960, 540, 1, BACK],
  // 4 A look at Passenger Assist in the basket, out, then Yes / No / Yes, out.
  [F.assist, 1352, 600, 1.7, DIVE],
  [F.assistOut, 960, 540, 1, BACK],
  ...F.gaze2.map(([i, t], k): Key => [t, PAIR[i][0], PAIR[i][1] + 60, 1.45, k === 0 ? DIVE : SACCADE]),
  [F.back2, 960, 540, 1, BACK],
  // 5 A slow lean towards the booked journey.
  [F.push, 1150, 420, 1.1, SLOW], // leans toward the top right, keeping the tickets banner in frame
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
const drift = (f: number) => [5 * Math.sin(f * 0.19) + 2.5 * Math.sin(f * 0.47 + 0.7), 4 * Math.sin(f * 0.23 + 1.3) + 2 * Math.sin(f * 0.61)];

// ——— Small helpers ———
const ramp = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const inRange = (f: number, a: number, b: number) => f >= a && f < b;

// Glance's pick styling driven per frame (CSS animations are off for deterministic frames).
const PICK_CSS = `
.film .gaze-grid[data-committed] .tile[data-state="picked"] { scale: var(--press, 1); }
.film .gaze-grid[data-committed] .tile:not([data-state="picked"]) { opacity: var(--rest, .28) !important; scale: 1 !important; }
`;

// One pick on one board: opening, the eye's path, the closed-eyes hold, the flash and the picked state.
function pickState(f: number, fps: number, b: { open: number; gaze: [number, number][]; close: number; flash: number; hide: number; pick: number }) {
  const shown = smooth(ramp(f, b.open, b.open + 7)) * (1 - smooth(ramp(f, b.hide, b.hide + 7)));
  const veil = smooth(ramp(f, b.open, b.open + 8)) * (1 - smooth(ramp(f, b.hide, b.hide + 8)));
  let looking = -1;
  for (const [i, t] of b.gaze) if (f >= t + LAND) looking = i;
  const holding = inRange(f, b.close, b.flash);
  const hold = holding ? (f - b.close) / (b.flash - b.close) : 0;
  const picked = f >= b.flash;
  const pt = (f - b.flash) / (0.22 * fps);
  const press = picked && pt <= 1 ? interpolate(pt, [0, 0.3, 0.7, 1], [1, 0.96, 1.008, 1]) : 1;
  const rest = interpolate(f, [b.flash, b.flash + 4], [1, 0.28], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const dim = holding ? Math.min(1, (f - b.close) / 4) * (0.95 - 0.23 * hold) : 0;
  const ft = (f - b.flash) / (0.34 * fps);
  const flash = ft >= 0 && ft <= 1 ? interpolate(ft, [0, 0.05, 0.25, 1], [0, 1, 1, 0]) : 0;
  return { shown, veil, looking: picked ? -1 : looking, holding, hold, picked, press, rest, dim, flash, pick: b.pick };
}

function Board({ st, tiles, cols, rows }: { st: ReturnType<typeof pickState>; tiles: object[]; cols: number; rows: number }) {
  if (st.shown <= 0) return null;
  return (
    <div style={{ position: "absolute", inset: 0, opacity: st.shown, transform: `scale(${0.985 + 0.015 * st.shown})`, ["--press" as string]: st.press, ["--rest" as string]: st.rest }}>
      <GazeGrid cols={cols} rows={rows} tiles={tiles} visible skin="glass" looking={st.looking} progress={st.hold} closed={st.holding}
        selection={st.picked ? { cell: st.pick, state: "picked", tag: "Starting" } : undefined} />
    </div>
  );
}

// A macOS banner that slides in from the right and, optionally, away again.
function Banner({ f, at, out, children }: { f: number; at: number; out?: number; children: React.ReactNode }) {
  const { fps } = useVideoConfig();
  if (f < at) return null;
  const inP = spring({ frame: f - at, fps, config: { damping: 18, stiffness: 160, mass: 0.8 } });
  const outP = out ? spring({ frame: f - out, fps, config: { damping: 20, stiffness: 160, mass: 0.8 } }) : 0;
  return <div style={{ position: "absolute", inset: 0, transform: `translateX(${(1 - inP) * 460 + outP * 460}px)` }}>{children}</div>;
}

export function Film() {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();

  if (f >= F.cut) {
    const blink = inRange(f, 960, 965) ? 0 : 1;
    return (
      <AbsoluteFill style={{ background: "#000", alignItems: "center", justifyContent: "center", color: "#fff", fontFamily: "var(--font-sans)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 34 }}>
          <GlanceMark size={150} mono="#fff" open={blink} />
          <span style={{ fontSize: 150, fontWeight: 700, letterSpacing: -6, lineHeight: 1 }}>Glance</span>
        </div>
      </AbsoluteFill>
    );
  }

  // The two picks.
  const p1 = pickState(f, fps, { open: F.open1, gaze: F.gaze1, close: F.close1, flash: F.flash1, hide: F.hide1, pick: HELP });
  const p2 = pickState(f, fps, { open: F.open2, gaze: F.gaze2, close: F.close2, flash: F.flash2, hide: F.hide2, pick: YES });
  const holding = p1.holding || p2.holding;

  // Calibration: the page goes near-white and a black dot hops to each target (.25 s ease-out).
  const calOn = smooth(ramp(f, F.cal, F.cal + 6)) * (1 - smooth(ramp(f, F.calDone, F.calDone + 8)));
  let dot: [number, number] | null = null;
  if (inRange(f, F.hops[0], F.calDone + 4)) {
    let k = 0;
    for (let i = 0; i < F.hops.length; i++) if (f >= F.hops[i]) k = i;
    const from = CAL[Math.max(0, k - 1)], to = CAL[k];
    const e = k === 0 ? 1 : 1 - Math.pow(1 - ramp(f, F.hops[k], F.hops[k] + 7.5), 3);
    dot = [from[0] + (to[0] - from[0]) * e - PAGE.x, from[1] + (to[1] - from[1]) * e - PAGE.y];
  }

  // Pages: Glance fills the search, then results, then the confirmation.
  const typedOf = (s: string, start: number) => s.slice(0, Math.max(0, Math.floor((f - start) * 2.2)));
  const search = f >= F.fill
    ? { from: typedOf(FILLED.from!, F.fill) || undefined, to: f >= F.fill + 9 ? typedOf(FILLED.to!, F.fill + 9) || undefined : undefined, out: FILLED.out, who: f >= F.fill + 12 ? FILLED.who : undefined, railcard: f >= F.fill + 12 ? FILLED.railcard : undefined }
    : {};
  const resultsIn = smooth(ramp(f, F.results, F.results + 6));
  const confirmedIn = smooth(ramp(f, F.confirmed, F.confirmed + 6));
  const url = f >= F.confirmed ? `${STRAINLINE_URL}/book/confirmation` : f >= F.results ? `${STRAINLINE_URL}/book/results` : STRAINLINE_URL;

  // Camera.
  const c = cameraAt(f, fps), c0 = cameraAt(f - 1, fps);
  const zoomAmt = clamp((c.s - 1) / 0.85, 0, 1);
  const [dx, dy] = drift(f).map((v) => v * zoomAmt * (holding ? 0.15 : 1));
  const tx = clamp(960 - c.cx * c.s + dx, 1920 - 1920 * c.s, 0);
  const ty = clamp(540 - c.cy * c.s + dy, 1080 - 1080 * c.s, 0);
  const speed = Math.hypot((c.cx - c0.cx) * c.s, (c.cy - c0.cy) * c.s) + Math.abs(c.s - c0.s) * 450;
  const blur = Math.min(7, speed / 28);

  // The caption's eye looks where the camera looks, blinks twice to open the board, and shuts with the user.
  const look: [number, number] = [clamp((c.cx - 960) / 560, -1, 1), clamp((c.cy - 560) / 260, -1, 1)];
  const shut = inRange(f, F.blink1, F.blink1 + 4) || inRange(f, F.blink2, F.blink2 + 4) || inRange(f, F.close1, F.flash1 + 6) || inRange(f, F.close2, F.flash2 + 6);
  const line = chipLine(f);
  const light = smooth(ramp(f, F.light, F.light + 4));

  return (
    <AbsoluteFill className="film" style={{ background: "#000", overflow: "hidden" }}>
      <style>{PICK_CSS}</style>
      <AbsoluteFill style={{ transform: `translate(${tx}px, ${ty}px) scale(${c.s})`, transformOrigin: "0 0", filter: blur > 0.4 ? `blur(${blur}px)` : undefined }}>
        <Wallpaper />
        <MenuBar />
        {/* The webcam in the notch, and its green light once Glance is on. */}
        <div style={{ position: "absolute", left: 955, top: 13, width: 10, height: 10, borderRadius: 5, background: "#1c1c26", boxShadow: "inset 0 0 0 2px #2a2a3a" }} />
        <div style={{ position: "absolute", left: 973, top: 15, width: 6, height: 6, borderRadius: 3, background: "#30d158", opacity: light, boxShadow: `0 0 ${6 * light}px #30d158` }} />
        <ChromeWindow {...WIN} url={url} title={STRAINLINE_TITLE} favicon={<StrainlineFavicon />}>
          <HomePage search={search} />
          {f >= F.results && <div style={{ position: "absolute", inset: 0, opacity: resultsIn }}><ResultsPage /></div>}
          {f >= F.confirmed && <div style={{ position: "absolute", inset: 0, opacity: confirmedIn }}><ConfirmedPage /></div>}
          {/* Calibration, as the overlay draws it: the near-white dim and the black dot. */}
          {calOn > 0 && <div className="layer dim" style={{ opacity: calOn }} />}
          {dot && <div className="cal-dot" style={{ position: "absolute", left: dot[0], top: dot[1], opacity: calOn }} />}
          {(p1.veil > 0 || p2.veil > 0) && <div className="layer veil" data-on="" style={{ opacity: Math.max(p1.veil, p2.veil) }} />}
          <Board st={p1} tiles={TRAIN_TILES} cols={2} rows={2} />
          <Board st={p2} tiles={CONFIRM} cols={2} rows={1} />
          {/* Glance's eyes-closed light, on the page like the real overlay. */}
          {(p1.dim > 0 || p2.dim > 0) && <div className="layer" style={{ background: "#000", opacity: Math.max(p1.dim, p2.dim) }} />}
          {(p1.flash > 0 || p2.flash > 0) && <div className="layer" style={{ background: "#FFFDF9", opacity: Math.max(p1.flash, p2.flash) }} />}
        </ChromeWindow>
        <Banner f={f} at={F.mum} out={F.mumOut}><Notification from="Mum" text="Still coming up on Saturday? 🙂" icon={<AppIcon id="messages" size={44} />} /></Banner>
        <Banner f={f} at={F.tickets}>
          <Notification from="Strainline" text="Your tickets for Saturday are ready. Passenger Assist is booked at King's Cross and York."
            icon={<div style={{ width: 44, height: 44, borderRadius: 10, background: T.mint, display: "grid", placeItems: "center" }}><StrainlineIcon size={20} white /></div>} />
        </Banner>
        <Dock badge={f >= F.mum ? "1" : undefined} />
      </AbsoluteFill>
      <GlanceChip text={line.text} typed={line.typed} fresh={line.fresh} open={shut ? 0 : 1} look={look} eye={50 + 18 * zoomAmt} />

      {/* Sound: Glance's own (sim/look/states.js), plus a soft notification. No music. */}
      <Sequence from={F.mum}><Audio src={staticFile("sfx/notify.wav")} /></Sequence>
      <Sequence from={F.tickets}><Audio src={staticFile("sfx/notify.wav")} /></Sequence>
      {F.hops.map((t) => <Sequence key={"h" + t} from={t}><Audio src={staticFile("sfx/tick.wav")} volume={0.7} /></Sequence>)}
      {[...F.gaze1, ...F.gaze2].map(([, t]) => <Sequence key={"g" + t} from={t + LAND}><Audio src={staticFile("sfx/tick.wav")} /></Sequence>)}
      {[F.close1, F.close2].map((t) => <Sequence key={"c" + t} from={t}><Audio src={staticFile("sfx/hold.wav")} /></Sequence>)}
      {[F.flash1, F.flash2].map((t) => <Sequence key={"f" + t} from={t}><Audio src={staticFile("sfx/chime.wav")} /></Sequence>)}
    </AbsoluteFill>
  );
}
