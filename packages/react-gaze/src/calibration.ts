// Pure calibration logic (no React, no TensorFlow) so it can be unit-tested in isolation.

export type GazePoint = { x: number; y: number }; // viewport fractions, origin top-left
/** Screen quadrant: 0 top-left, 1 top-right, 2 bottom-left, 3 bottom-right. */
export type Quadrant = 0 | 1 | 2 | 3;
export type CalibrationQuality = "good" | "ok" | "poor";

/** One stop on the calibration journey: hold on a point, or follow the dot along a line. */
export type PlanStep =
  | { kind: "point"; at: GazePoint }
  | { kind: "path"; from: GazePoint; to: GazePoint; ms: number };

const P = (x: number, y: number): GazePoint => ({ x, y });
const L = 0.08, R = 0.92, T = 0.1, B = 0.9, MX = 0.5, MY = 0.5;

/**
 * The calibration journey: centre, then all four corners joined by the screen edges, then both
 * diagonals and the horizontal and vertical middle lines. Eight directions of travel in total,
 * so the fit sees the whole screen and not just four dots.
 */
export const CALIBRATION_PLAN: PlanStep[] = [
  { kind: "point", at: P(MX, MY) },
  { kind: "point", at: P(L, T) },
  { kind: "path", from: P(L, T), to: P(R, T), ms: 2200 },
  { kind: "point", at: P(R, T) },
  { kind: "path", from: P(R, T), to: P(R, B), ms: 1800 },
  { kind: "point", at: P(R, B) },
  { kind: "path", from: P(R, B), to: P(L, B), ms: 2200 },
  { kind: "point", at: P(L, B) },
  { kind: "path", from: P(L, B), to: P(L, T), ms: 1800 },
  { kind: "path", from: P(L, T), to: P(R, B), ms: 2600 },
  { kind: "path", from: P(R, T), to: P(L, B), ms: 2600 },
  { kind: "path", from: P(L, MY), to: P(R, MY), ms: 2200 },
  { kind: "path", from: P(MX, T), to: P(MX, B), ms: 1800 },
];

/** The four corner dwell points of the plan, kept for backwards compatibility. */
export const CALIBRATION_POINTS: GazePoint[] = [P(L, T), P(R, T), P(R, B), P(L, B)];

/** Held-out checks (not used for fitting): the centre of each quadrant, in an order that differs from fitting. */
export const VALIDATION_POINTS: GazePoint[] = [P(0.75, 0.75), P(0.25, 0.25), P(0.75, 0.25), P(0.25, 0.75)];

export const stepStart = (s: PlanStep): GazePoint => (s.kind === "point" ? s.at : s.from);
export const stepEnd = (s: PlanStep): GazePoint => (s.kind === "point" ? s.at : s.to);

/** Where the dot is `t` (0..1, clamped) of the way along a step. */
export function pointAlong(s: PlanStep, t: number): GazePoint {
  if (s.kind === "point") return s.at;
  const k = Math.min(1, Math.max(0, t));
  return { x: s.from.x + (s.to.x - s.from.x) * k, y: s.from.y + (s.to.y - s.from.y) * k };
}

/**
 * Where the eyes were pointing `lagMs` ago: people trail a moving dot by roughly 150-250 ms, so a
 * frame captured at `elapsedMs` is labelled with the dot position from `lagMs` earlier.
 */
export function laggedTarget(s: PlanStep, elapsedMs: number, lagMs: number): GazePoint {
  if (s.kind === "point") return s.at;
  return pointAlong(s, (elapsedMs - lagMs) / s.ms);
}

/** Total time a plan takes, ms (dwell on points, travel along paths, plus the hops between steps). */
export function planDurationMs(plan: PlanStep[], o: { settle: number; capture: number; hop: number; lead: number }): number {
  let t = 0, at: GazePoint | null = null;
  for (const s of plan) {
    const a = stepStart(s);
    if (at && (Math.abs(at.x - a.x) > 1e-6 || Math.abs(at.y - a.y) > 1e-6)) t += o.hop;
    t += s.kind === "point" ? o.settle + o.capture : o.lead + s.ms;
    at = stepEnd(s);
  }
  return t;
}

/** Quadrant of a viewport-fraction point. `prev` adds hysteresis so the highlight doesn't flicker on the midlines. */
export function quadrantOf(fx: number, fy: number, prev: Quadrant | null = null, h = 0.05): Quadrant {
  const right = prev === null ? fx > 0.5 : prev % 2 === 1 ? fx > 0.5 - h : fx > 0.5 + h;
  const bottom = prev === null ? fy > 0.5 : prev >= 2 ? fy > 0.5 - h : fy > 0.5 + h;
  return ((bottom ? 2 : 0) + (right ? 1 : 0)) as Quadrant;
}

export const median = (a: number[]) => [...a].sort((p, q) => p - q)[Math.floor(a.length / 2)];

export interface PointResult {
  target: GazePoint;
  quadrant: Quadrant;
  got: Quadrant | null;
  /** Where the tracker thought you were looking (median of the frames), viewport fractions. */
  gotPoint: GazePoint | null;
  errorPx: number;
}

export interface Score {
  hits: number;
  total: number;
  quality: CalibrationQuality;
  errorPx: number;
  perPoint: PointResult[];
  accepted: boolean;
}

/** Score held-out checks: one list of raw predictions ([x, y] fractions) per target. */
export function scoreValidation(targets: GazePoint[], preds: [number, number][][], width: number, height: number): Score {
  const perPoint: PointResult[] = targets.map((p, i) => {
    const want = quadrantOf(p.x, p.y);
    const ps = preds[i] ?? [];
    if (ps.length < 3) return { target: p, quadrant: want, got: null, gotPoint: null, errorPx: NaN };
    const gx = median(ps.map((q) => q[0])), gy = median(ps.map((q) => q[1]));
    return {
      target: p, quadrant: want, got: quadrantOf(gx, gy), gotPoint: { x: gx, y: gy },
      errorPx: Math.hypot((gx - p.x) * width, (gy - p.y) * height),
    };
  });
  const hits = perPoint.filter((q) => q.got === q.quadrant).length;
  const ok = perPoint.filter((q) => Number.isFinite(q.errorPx));
  const errorPx = ok.length ? ok.reduce((a, q) => a + q.errorPx, 0) / ok.length : Infinity;
  const quality: CalibrationQuality = hits === perPoint.length ? "good" : hits >= perPoint.length - 1 ? "ok" : "poor";
  return { hits, total: perPoint.length, quality, errorPx, perPoint, accepted: ok.length > 0 };
}
