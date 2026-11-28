/** Scene layout for the Glance composition. 30 fps, 1920×1080, 38 s total. */
export const FPS = 30;
export const WIDTH = 1920;
export const HEIGHT = 1080;

export type SceneDef = { id: string; from: number; durationInFrames: number; seconds: [number, number] };

export const SCENES: SceneDef[] = [
  { id: "why", from: 0, durationInFrames: 180, seconds: [0, 6] },
  { id: "store", from: 180, durationInFrames: 150, seconds: [6, 11] },
  { id: "glance-opens", from: 330, durationInFrames: 150, seconds: [11, 16] },
  { id: "draft-feeling", from: 480, durationInFrames: 270, seconds: [16, 25] },
  { id: "send-ask", from: 750, durationInFrames: 210, seconds: [25, 32] },
  { id: "done", from: 960, durationInFrames: 180, seconds: [32, 38] },
];

export const TOTAL_FRAMES = SCENES[SCENES.length - 1].from + SCENES[SCENES.length - 1].durationInFrames; // 1140

/** Shared 2 × 2 grid geometry (header 88 + 24 padding, gap 24), matching glance.css. */
export const GRID = {
  x: 24,
  y: 88,
  width: WIDTH - 48,
  height: HEIGHT - 88 - 24,
  gap: 24,
  cellW: (WIDTH - 48 - 24) / 2, // 924
  cellH: (HEIGHT - 88 - 24 - 24) / 2, // 472
};
