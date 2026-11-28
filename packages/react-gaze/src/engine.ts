// Calibration-aware wrapper around the vendored WebEyeTrack. It adds "collect many frames per
// target, reject outliers, fit once" calibration, which WebEyeTrack's one-click adapt() flow lacks.
import WebEyeTrack from "./vendor/webeyetrack/WebEyeTrack";

export interface StepOut {
  /** Normalised point of gaze, centre origin, [-0.5, 0.5]. */
  pog: [number, number];
  /** A face was found in the frame. */
  face: boolean;
  /** Eyes open (not blinking). */
  open: boolean;
  /** Estimated camera distance in cm (0 when no face). */
  distance: number;
  /** Samples gathered for the current capture window. */
  collected: number;
  timestamp: number;
}

interface Sample { eye: ImageData; head: number[]; origin: number[]; pred: number[]; }

export class GazeEngine {
  private t = new WebEyeTrack(60, 60);
  private capture: { x: number; y: number; samples: Sample[] } | null = null;
  private targets: { x: number; y: number; samples: Sample[] }[] = [];

  async init(baseUrl: string) {
    await this.t.initialize(baseUrl);
  }

  async step(frame: ImageData, timestamp: number): Promise<StepOut> {
    const r = await this.t.step(frame, timestamp);
    const face = r.facialLandmarks.length > 0;
    const open = face && r.gazeState === "open";
    if (open && this.capture) {
      this.capture.samples.push({
        eye: r.eyePatch, head: r.headVector, origin: r.faceOrigin3D, pred: [r.normPog[0], r.normPog[1]],
      });
    }
    return {
      pog: [r.normPog[0], r.normPog[1]], face, open,
      distance: face ? r.faceOrigin3D[2] : 0,
      collected: this.capture?.samples.length ?? 0, timestamp,
    };
  }

  /** Forget any previous personalisation and start a fresh calibration. */
  reset() {
    const t = this.t as any;
    t.affineMatrix?.dispose?.();
    t.affineMatrix = null;
    t.calibData = { supportX: [], supportY: [], timestamps: [], ptType: [] };
    this.targets = [];
    this.capture = null;
  }

  /** x, y: viewport fractions in [0,1]. */
  beginCapture(x: number, y: number) { this.capture = { x, y, samples: [] }; }

  /** Close the window; keeps the most self-consistent 70% of frames (min 3). */
  endCapture(): number {
    const c = this.capture;
    this.capture = null;
    if (!c || c.samples.length < 3) return 0;
    const med = (a: number[]) => [...a].sort((p, q) => p - q)[Math.floor(a.length / 2)];
    const mx = med(c.samples.map((s) => s.pred[0]));
    const my = med(c.samples.map((s) => s.pred[1]));
    const ranked = c.samples
      .map((s) => ({ s, d: Math.hypot(s.pred[0] - mx, s.pred[1] - my) }))
      .sort((a, b) => a.d - b.d);
    const keep = ranked.slice(0, Math.max(3, Math.ceil(ranked.length * 0.7))).map((r) => r.s);
    this.targets.push({ x: c.x, y: c.y, samples: keep });
    return keep.length;
  }

  /** Fit the personalisation on everything collected since reset(). */
  async fit(): Promise<{ targets: number; samples: number }> {
    const all = this.targets.flatMap((t) => t.samples.map((s) => ({ s, x: t.x, y: t.y })));
    if (all.length < 4) throw new Error("Not enough calibration samples — keep your face in view and retry.");
    await this.t.adapt(
      all.map((a) => a.s.eye),
      all.map((a) => a.s.head),
      all.map((a) => a.s.origin),
      all.map((a) => [a.x - 0.5, a.y - 0.5]),
      10, // inner steps
    );
    return { targets: this.targets.length, samples: all.length };
  }

  /** Optional drift correction: treat the latest frame as looking at (x, y). */
  async refine(x: number, y: number) {
    const r = this.t.latestGazeResult;
    if (!r || r.gazeState !== "open" || !r.facialLandmarks.length) return;
    await this.t.adapt([r.eyePatch], [r.headVector], [r.faceOrigin3D], [[x - 0.5, y - 0.5]], 1, 1e-5, "click");
  }
}
