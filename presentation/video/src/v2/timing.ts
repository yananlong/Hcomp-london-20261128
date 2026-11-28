import { spring, interpolate } from "remotion";

/** Glance v2 — the answer board floating over a website. 1920×1080, 30 fps, 42 s (1260 frames). */
export const FPS = 30;
export const WIDTH = 1920;
export const HEIGHT = 1080;
export const DURATION = 1260; // 42 s

/** The floating browser window: 1480×860 centred in the frame. */
export const BROWSER = { w: 1480, h: 860, x: (WIDTH - 1480) / 2, y: (HEIGHT - 860) / 2 }; // 220, 110
export const CHROME_H = 44;
export const CONTENT = { x: BROWSER.x, y: BROWSER.y + CHROME_H, w: BROWSER.w, h: BROWSER.h - CHROME_H }; // 1480×816

/** Board geometry inside the browser content, matching overlay.css (padding 12, bar 64, gap 12, grid gap 12). */
const OV = 12;
export const GRID3 = {
  x: CONTENT.x + OV,
  y: CONTENT.y + OV + 64 + OV,
  w: CONTENT.w - 2 * OV,
  h: CONTENT.h - 2 * OV - 64 - OV,
  gap: 12,
};
const cellW = (GRID3.w - 2 * GRID3.gap) / 3;
const cellH = (GRID3.h - 2 * GRID3.gap) / 3;

/** Centre of board cell i (0–8, reading order) in frame coordinates. */
export const cellCenter = (i: number) => {
  const r = Math.floor(i / 3);
  const c = i % 3;
  return {
    x: GRID3.x + c * (cellW + GRID3.gap) + cellW / 2,
    y: GRID3.y + r * (cellH + GRID3.gap) + cellH / 2,
  };
};

// ---------- key frames ----------
export const F = {
  browserIn: 150, // 5 s
  boardIn: 270, // 9 s — Holo asks, board rises
  lookYes: 330, // gaze lands on "Yes, do it" (cell 1)
  blink1: 382,
  blink1End: 394, // --p fills 0→1 over 0.4 s
  chosen1: 394,
  said1: 405, // bar: "You said Yes, do it"
  basket1: 412, // site: Basket (0) → Basket (1)
  pageBasket: 425,
  glowHide: 500, // gaze moves to bottom-middle (cell 7)
  dblHide: [508, 526] as [number, number], // two short blinks
  hidden: 532,
  dblShow: [606, 624] as [number, number],
  shown: 632,
  dblSteer: [668, 686] as [number, number], // cell 5 → Steer bank
  bankSteer: 687,
  dblMe: [706, 724] as [number, number], // cell 5 → Me bank
  bankMe: 725,
  glowTired: 775, // gaze lands on "I'm tired" (cell 4 of Me)
  blink2: 782,
  blink2End: 794,
  chosen2: 794,
  said2: 805, // bar: "You said I'm tired" + speaking wave
  outro: 900, // 30 s
  outroEnd: 965,
  pitch: 1005,
  wordmark: 1160,
};

/** Gaze waypoints in frame coordinates: [frame, x, y]. Repeated positions = hold there. */
const WAYPOINTS: [number, number, number][] = [
  [150, 700, 430],
  [200, 1060, 470],
  [245, 780, 640],
  [285, 1180, 440],
  [320, cellCenter(1).x, cellCenter(1).y], // "Yes, do it"
  [470, cellCenter(1).x, cellCenter(1).y], // hold while the long blink fills
  [505, cellCenter(7).x, cellCenter(7).y], // Hide tab
  [535, 730, 520], // reading the basket page
  [575, 1160, 610],
  [612, cellCenter(7).x, cellCenter(7).y], // Show tab
  [660, cellCenter(5).x, cellCenter(5).y], // •• Steer, then •• Me
  [760, cellCenter(5).x, cellCenter(5).y], // hold on cell 5 through both commands
  [778, cellCenter(4).x, cellCenter(4).y], // "I'm tired"
  [900, 960, 560],
];

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Spring-eased gaze position at a frame. */
export function gazeAt(frame: number): { x: number; y: number } {
  const w = WAYPOINTS;
  if (frame <= w[0][0]) return { x: w[0][1], y: w[0][2] };
  for (let i = 0; i < w.length - 1; i++) {
    const [f0, x0, y0] = w[i];
    const [f1, x1, y1] = w[i + 1];
    if (frame >= f0 && frame <= f1) {
      const s = spring({ frame: frame - f0, fps: FPS, config: { damping: 15, mass: 1, stiffness: 110 } });
      return { x: interpolate(s, [0, 1], [x0, x1]), y: interpolate(s, [0, 1], [y0, y1]) };
    }
  }
  const last = w[w.length - 1];
  return { x: last[1], y: last[2] };
}

/** Eye-pill blink windows: long blinks (closed for the whole window) and double-blink pairs. */
const BLINK_WINDOWS: [number, number][] = [
  [F.blink1, F.blink1End],
  [508, 514],
  [520, 526],
  [606, 612],
  [618, 624],
  [668, 674],
  [680, 686],
  [706, 712],
  [718, 724],
  [F.blink2, F.blink2End],
];

/** 1 = eye fully closed (long blink or mid double blink), with a 2-frame ramp at each edge. */
export function eyeClosed(frame: number): number {
  let c = 0;
  for (const [a, b] of BLINK_WINDOWS) {
    if (frame >= a && frame <= b) {
      const inRamp = clamp01((frame - a + 2) / 2);
      const outRamp = clamp01((b + 2 - frame) / 2);
      c = Math.max(c, Math.min(inRamp, outRamp));
    }
  }
  return c;
}

/** Which board cell carries data-look at a frame. */
export function lookCellAt(frame: number): number | null {
  if (frame >= F.lookYes && frame < F.glowHide) return 1;
  if (frame >= F.glowHide && frame < F.hidden) return 7;
  if (frame >= F.hidden && frame < F.shown) return frame >= F.dblShow[0] ? 7 : null;
  if (frame >= F.shown && frame < 660) return 7;
  if (frame >= 660 && frame < F.glowTired) return 5;
  if (frame >= F.glowTired && frame < F.outro) return 4;
  return null;
}

/** Long-blink fill progress (--p) on the looked-at cell. */
export function progressAt(frame: number): number {
  if (frame >= F.blink1 && frame <= F.blink1End) return clamp01((frame - F.blink1) / (F.blink1End - F.blink1));
  if (frame >= F.blink2 && frame <= F.blink2End) return clamp01((frame - F.blink2) / (F.blink2End - F.blink2));
  return 0;
}

export type Caption = { text: string; opacity: number } | null;

export function captionAt(frame: number): Caption {
  const caps: { text: string; from: number; to: number }[] = [
    { text: "Look to highlight.", from: 336, to: 378 },
    { text: "Long blink to choose.", from: 380, to: 424 },
    { text: "Double blink for the •• commands.", from: 506, to: 600 },
  ];
  for (const c of caps) {
    if (frame >= c.from && frame <= c.to) {
      const fade = 8;
      const o = Math.min(clamp01((frame - c.from) / fade), clamp01((c.to - frame) / fade));
      return { text: c.text, opacity: o };
    }
  }
  return null;
}

export type V2State = {
  browser: { scale: number; y: number; opacity: number };
  gaze: { x: number; y: number; opacity: number }; // frame coords
  overlayMode: "light" | "hidden" | "board"; // mounted from the browser entrance on
  boardEnter: number; // spring 0..1 for the board rise
  bankIndex: number;
  lookCell: number | null;
  p: number;
  chosen: number | null;
  commanded: number | null;
  said: string | null;
  question: string;
  wave: boolean;
  basket: number;
  basketPage: boolean;
  eye: number;
  caption: Caption;
  why: { l1: number; l2: number; fade: number };
  pitch: number;
  wordmark: number;
};

const SPRING_IN = { damping: 12, mass: 0.85, stiffness: 100 } as const;
const SPRING_BOARD = { damping: 13, mass: 0.9, stiffness: 110 } as const;

/** The whole deterministic timeline, derived from the frame number only. */
export function stateAt(frame: number): V2State {
  // browser entrance / outro
  const sIn = spring({ frame: frame - F.browserIn, fps: FPS, config: SPRING_IN });
  const sOut = spring({ frame: frame - F.outro, fps: FPS, config: { damping: 14, mass: 1, stiffness: 100 } });
  const browser = {
    scale: interpolate(sIn, [0, 1], [0.96, 1]) - 0.05 * clamp01(sOut),
    y: (1 - clamp01(sIn)) * 40,
    opacity: frame < F.browserIn ? 0 : 1 - clamp01(sOut),
  };

  const g = gazeAt(frame);
  const gaze = {
    x: g.x,
    y: g.y,
    opacity: Math.min(clamp01((frame - F.browserIn) / 15), clamp01((F.outro + 30 - frame) / 30)),
  };

  const hidden = frame >= F.hidden && frame < F.shown;
  const overlayMode: V2State["overlayMode"] = frame < F.browserIn ? "light" : frame < F.boardIn ? "light" : hidden ? "hidden" : "board";
  const boardEnter =
    overlayMode === "board"
      ? spring({ frame: frame - (frame >= F.shown ? F.shown : F.boardIn), fps: FPS, config: SPRING_BOARD })
      : 1;

  const bankIndex = frame < F.bankSteer ? 0 : frame < F.bankMe ? 1 : 2;
  const lookCell = lookCellAt(frame);
  const p = progressAt(frame);
  const chosen = frame >= F.chosen1 && frame < F.chosen1 + 46 ? 1 : frame >= F.chosen2 && frame < F.chosen2 + 46 ? 4 : null;
  const commanded =
    frame >= F.dblHide[0] && frame < F.dblHide[1] + 22 ? 7 :
    frame >= F.dblShow[0] && frame < F.dblShow[1] + 21 ? 7 :
    frame >= F.dblSteer[0] && frame < F.dblSteer[1] + 19 ? 5 :
    frame >= F.dblMe[0] && frame < F.dblMe[1] + 18 ? 5 : null;

  const said = frame >= F.said2 ? "I'm tired" : frame >= F.said1 ? "Yes, do it" : null;
  const question = "Shall I add the matcha bowl to your basket?";

  const caption = captionAt(frame);

  const why = {
    l1: spring({ frame: frame - 15, fps: FPS, config: SPRING_IN }),
    l2: spring({ frame: frame - 80, fps: FPS, config: SPRING_IN }),
    fade: 1 - clamp01((frame - 135) / 15),
  };

  return {
    browser,
    gaze,
    overlayMode,
    boardEnter: clamp01(boardEnter),
    bankIndex,
    lookCell,
    p,
    chosen,
    commanded,
    said,
    question,
    wave: frame >= F.said2,
    basket: frame >= F.basket1 ? 1 : 0,
    basketPage: frame >= F.pageBasket,
    eye: eyeClosed(frame),
    caption,
    why,
    pitch: clamp01(spring({ frame: frame - F.pitch, fps: FPS, config: SPRING_IN })),
    wordmark: clamp01(spring({ frame: frame - F.wordmark, fps: FPS, config: { damping: 11, mass: 0.9, stiffness: 90 } })),
  };
}
