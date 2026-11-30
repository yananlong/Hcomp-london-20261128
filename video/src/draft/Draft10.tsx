import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import "glance-overlay/overlay.css";
import { GazeGrid } from "glance-overlay/components/GazeGrid.jsx";
import { Dock, MenuBar, Wallpaper } from "../mac/Desktop";
import { ChromeWindow } from "../mac/ChromeWindow";
import { GlanceMark } from "../mac/icons";
import { GlanceChip, TRAIN_TILES } from "../glance/Glance";
import { FILLED, HomePage, ResultsPage, STRAINLINE_TITLE, STRAINLINE_URL, StrainlineFavicon } from "../site/Strainline";

// The 10-second draft: Glance used for real, on the page, and the camera is the eye.
// Once the board is open, the camera zooms in and moves the way eyes do: a quick saccade to each choice
// with a tiny overshoot, a slow living drift while it rests, the card turning green as it lands (tick).
// It visits all four, settles on Station help, the eyes close (page dark, rising tone), one warm flash
// (click + chime), picked, then the camera pulls back out to the whole screen while Glance does the clicking.
// The caption's Glance eye looks where the camera looks, and shuts with the user.

const WIN = { x: 150, y: 62, w: 1620, h: 870 };
const PAGE = { x: 150, y: 150, w: 1620, h: 782 };
const cw = (PAGE.w - 34) / 2, ch = (PAGE.h - 34) / 2; // glass grid: 12 px padding, 10 px gap
const CENTRE = [0, 1, 2, 3].map((i) => [PAGE.x + 12 + (i % 2) * (cw + 10) + cw / 2, PAGE.y + 12 + Math.floor(i / 2) * (ch + 10) + ch / 2]);
const HELP = 2;

// Frames at 30 fps.
const F = {
  type1: 4, blink1: 24, blink2: 31, open: 38,
  type2: 48, type3: 110, close: 122, flash: 150, type4: 156,
  out: 170, hide: 184, fill: 190, type5: 194, results: 214,
  cut: 252,
};
// The eye's path: which card, and when the saccade starts. Find trains → Change date → My tickets → Station help.
const GAZE: [number, number][] = [[0, 48], [1, 64], [3, 80], [HELP, 96]];
const LAND = 3; // frames after a saccade starts that the card counts as looked at

const ZOOM = 1.85, PICK_ZOOM = 1.98;
const ramp = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
const smooth = (t: number) => t * t * (3 - 2 * t);

// Camera keyframes [frame, cx, cy, scale, spring]. The camera centre sits a little below the card's centre,
// so the card rides high and the caption never covers its title.
type Key = [number, number, number, number, { damping: number; stiffness: number; mass: number }];
const LIFT = 45;
const SACCADE = { damping: 17, stiffness: 300, mass: 0.55 }; // fast, a hair of overshoot
const KEYS: Key[] = [
  [0, 960, 540, 1, SACCADE],
  ...GAZE.map(([i, t], k): Key => [t, CENTRE[i][0], CENTRE[i][1] + LIFT, ZOOM, k === 0 ? { damping: 16, stiffness: 150, mass: 0.8 } : SACCADE]),
  [F.close, CENTRE[HELP][0], CENTRE[HELP][1] + LIFT, PICK_ZOOM, { damping: 26, stiffness: 40, mass: 1 }], // a slow lean-in while the eyes are shut
  [F.out, 960, 540, 1, { damping: 22, stiffness: 95, mass: 0.9 }], // pull back out to the whole screen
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

// Fixational drift: the eye is never perfectly still. Small, slow, layered sines (screen pixels).
const drift = (f: number) => [5 * Math.sin(f * 0.19) + 2.5 * Math.sin(f * 0.47 + 0.7), 4 * Math.sin(f * 0.23 + 1.3) + 2 * Math.sin(f * 0.61)];

const LINES: [number, string][] = [
  [F.type1, "Two blinks bring up Glance."],
  [F.type2, "Look around. Each choice lights up."],
  [F.type3, "Close your eyes to pick it."],
  [F.type4, "A flash tells you it worked."],
  [F.type5, "Then Glance does the clicking."],
];
function chipLine(f: number) {
  let cur = LINES[0];
  for (const l of LINES) if (f >= l[0]) cur = l;
  const typed = Math.max(0, Math.min(cur[1].length, Math.floor((f - cur[0]) * 1.5)));
  return { text: cur[1], typed, fresh: f < cur[0] + cur[1].length / 1.5 + 4 ? 3 : 0 };
}

const PICK_CSS = `
.draft .gaze-grid[data-committed] .tile[data-state="picked"] { scale: var(--press, 1); }
.draft .gaze-grid[data-committed] .tile:not([data-state="picked"]) { opacity: var(--rest, .28) !important; scale: 1 !important; }
`;

export function Draft10() {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();

  if (f >= F.cut) {
    const blink = f >= 276 && f < 281 ? 0 : 1;
    return (
      <AbsoluteFill style={{ background: "#000", alignItems: "center", justifyContent: "center", color: "#fff", fontFamily: "var(--font-sans)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 34 }}>
          <GlanceMark size={150} mono="#fff" open={blink} />
          <span style={{ fontSize: 150, fontWeight: 700, letterSpacing: -6, lineHeight: 1 }}>Glance</span>
        </div>
      </AbsoluteFill>
    );
  }

  // Board, with the overlay's own timings (tiles .22 s, veil .25 s, slight scale-up).
  const shown = smooth(ramp(f, F.open, F.open + 7)) * (1 - smooth(ramp(f, F.hide, F.hide + 7)));
  const veil = smooth(ramp(f, F.open, F.open + 8)) * (1 - smooth(ramp(f, F.hide, F.hide + 8)));

  // Which card the eyes are on.
  let looking = -1;
  for (const [i, t] of GAZE) if (f >= t + LAND) looking = i;
  const holding = f >= F.close && f < F.flash;
  const hold = holding ? (f - F.close) / (F.flash - F.close) : 0;
  const picked = f >= F.flash;
  const pt = (f - F.flash) / (0.22 * fps);
  const press = picked && pt <= 1 ? interpolate(pt, [0, 0.3, 0.7, 1], [1, 0.96, 1.008, 1]) : 1;
  const rest = interpolate(f, [F.flash, F.flash + 4], [1, 0.28], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const dim = holding ? Math.min(1, (f - F.close) / 4) * (0.95 - 0.23 * hold) : 0;
  const ft = (f - F.flash) / (0.34 * fps);
  const flash = ft >= 0 && ft <= 1 ? interpolate(ft, [0, 0.05, 0.25, 1], [0, 1, 1, 0]) : 0;

  // Glance does the clicking.
  const typedOf = (s: string, start: number) => s.slice(0, Math.max(0, Math.floor((f - start) * 2.2)));
  const search = f >= F.fill
    ? { from: typedOf(FILLED.from!, F.fill) || undefined, to: f >= F.fill + 9 ? typedOf(FILLED.to!, F.fill + 9) || undefined : undefined, out: FILLED.out, who: f >= F.fill + 12 ? FILLED.who : undefined, railcard: f >= F.fill + 12 ? FILLED.railcard : undefined }
    : {};
  const onResults = f >= F.results;
  const resultsIn = smooth(ramp(f, F.results, F.results + 6));

  // Camera = the eye. Motion blur follows speed, like a real saccade smears.
  const c = cameraAt(f, fps), c0 = cameraAt(f - 1, fps);
  const zoomAmt = Math.min(1, (c.s - 1) / (ZOOM - 1));
  const [dx, dy] = drift(f).map((v) => v * zoomAmt * (holding ? 0.15 : 1));
  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
  const tx = clamp(960 - c.cx * c.s + dx, 1920 - 1920 * c.s, 0);
  const ty = clamp(540 - c.cy * c.s + dy, 1080 - 1080 * c.s, 0);
  const speed = Math.hypot((c.cx - c0.cx) * c.s, (c.cy - c0.cy) * c.s) + Math.abs(c.s - c0.s) * 450;
  const blur = Math.min(7, speed / 28);

  // The caption's eye looks where the camera looks.
  const look: [number, number] = [clamp((c.cx - 960) / 560, -1, 1), clamp((c.cy - 560) / 260, -1, 1)];
  const shut = (f >= F.blink1 && f < F.blink1 + 4) || (f >= F.blink2 && f < F.blink2 + 4) || (f >= F.close && f < F.flash + 6);
  const line = chipLine(f);

  return (
    <AbsoluteFill className="draft" style={{ background: "#000", overflow: "hidden" }}>
      <style>{PICK_CSS}</style>
      <AbsoluteFill style={{ transform: `translate(${tx}px, ${ty}px) scale(${c.s})`, transformOrigin: "0 0", filter: blur > 0.4 ? `blur(${blur}px)` : undefined }}>
        <Wallpaper />
        <MenuBar />
        <ChromeWindow {...WIN} url={onResults ? `${STRAINLINE_URL}/book/results` : STRAINLINE_URL} title={STRAINLINE_TITLE} favicon={<StrainlineFavicon />}>
          <HomePage search={search} />
          {onResults && <div style={{ position: "absolute", inset: 0, opacity: resultsIn }}><ResultsPage /></div>}
          {veil > 0 && <div className="layer veil" data-on="" style={{ opacity: veil }} />}
          {shown > 0 && (
            <div style={{ position: "absolute", inset: 0, opacity: shown, transform: `scale(${0.985 + 0.015 * shown})`, ["--press" as string]: press, ["--rest" as string]: rest }}>
              <GazeGrid
                cols={2} rows={2} tiles={TRAIN_TILES} visible skin="glass"
                looking={picked ? -1 : looking} progress={hold} closed={holding}
                selection={picked ? { cell: HELP, state: "picked", tag: "Starting" } : undefined}
              />
            </div>
          )}
          {dim > 0 && <div className="layer" style={{ background: "#000", opacity: dim }} />}
          {flash > 0 && <div className="layer" style={{ background: "#FFFDF9", opacity: flash }} />}
        </ChromeWindow>
        <Dock badge="1" />
      </AbsoluteFill>
      <GlanceChip text={line.text} typed={line.typed} fresh={line.fresh} open={shut ? 0 : 1} look={look} eye={50 + 18 * zoomAmt} />

      {/* Glance's own sounds (sim/look/states.js). */}
      {GAZE.map(([, t]) => <Sequence key={t} from={t + LAND}><Audio src={staticFile("sfx/tick.wav")} /></Sequence>)}
      <Sequence from={F.close}><Audio src={staticFile("sfx/hold.wav")} /></Sequence>
      <Sequence from={F.flash}><Audio src={staticFile("sfx/chime.wav")} /></Sequence>
    </AbsoluteFill>
  );
}
