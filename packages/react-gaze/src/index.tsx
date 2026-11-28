import { useCallback, useEffect, useRef, useState } from "react";
import { GazeEngine, type StepOut } from "./engine";
import { convertVideoFrameToImageData } from "./vendor/webeyetrack/utils/misc";
import { OneEuro2D } from "./filter";

export type { StepOut } from "./engine";
export { OneEuro2D } from "./filter";

export type GazePoint = { x: number; y: number }; // viewport fractions, origin top-left
export type GazeStatus = "idle" | "loading" | "ready" | "tracking" | "error";
export type CalibrationQuality = "good" | "ok" | "poor";
export interface CalibrationResult {
  /** Mean error on held-out validation points. */
  errorPx: number;
  /** Same, as a fraction of the viewport diagonal. */
  errorFrac: number;
  quality: CalibrationQuality;
  samples: number;
  perPoint: { target: GazePoint; errorPx: number }[];
}
export type CalibrationPhase = "settle" | "capture" | "validate-settle" | "validate-capture" | "fitting";

export interface SmoothingOptions {
  /** One Euro min cutoff (Hz). Lower = steadier at rest. Default 0.5. */
  minCutoff?: number;
  /** One Euro speed coefficient. Higher = less lag on fast moves. Default 0.004. */
  beta?: number;
  /** Cursor ignores moves smaller than this many px (fixation lock). Default 22. */
  deadzonePx?: number;
}

export interface UseGazeOptions {
  /** Called on every smoothed estimate (pixels, viewport coords). */
  onGaze?: (p: { x: number; y: number; fx: number; fy: number }) => void;
  smoothing?: SmoothingOptions;
  /** URL prefix that serves `web/model.json` (BlazeGaze weights). Default: page base URL. */
  modelBaseUrl?: string;
  /** Treat each click as "I am looking here" and refine the fit (drift correction). Default false. */
  clickRefine?: boolean;
}

// ---- backend (main thread: MediaPipe cannot start inside an ES-module worker) ------------------------------------------------

interface Backend {
  step(frame: ImageData, ts: number): Promise<StepOut | null>;
  reset(): void;
  begin(x: number, y: number): void;
  end(): Promise<number>;
  fit(): Promise<{ targets: number; samples: number }>;
  refine(x: number, y: number): void;
  dispose(): void;
}

async function createMainBackend(baseUrl: string): Promise<Backend> {
  const e = new GazeEngine();
  await e.init(baseUrl);
  let busy = false;
  return {
    step: async (frame, ts) => {
      if (busy) return null;
      busy = true;
      try { return await e.step(frame, ts); } finally { busy = false; }
    },
    reset: () => e.reset(),
    begin: (x, y) => e.beginCapture(x, y),
    end: async () => e.endCapture(),
    fit: () => e.fit(),
    refine: (x, y) => { void e.refine(x, y); },
    dispose: () => {},
  };
}

// ---- calibration layout -----------------------------------------------------------------------

/** 13 points, ordered so the dot never jumps far. Margins keep targets on-screen. */
export const CALIBRATION_POINTS: GazePoint[] = [
  [0.5, 0.5], [0.06, 0.06], [0.5, 0.06], [0.94, 0.06], [0.94, 0.5], [0.94, 0.94], [0.5, 0.94],
  [0.06, 0.94], [0.06, 0.5], [0.28, 0.28], [0.72, 0.28], [0.72, 0.72], [0.28, 0.72],
].map(([x, y]) => ({ x, y }));
/** Held-out points (not used for fitting) that measure real accuracy. */
export const VALIDATION_POINTS: GazePoint[] = [
  [0.4, 0.3], [0.7, 0.45], [0.3, 0.65], [0.62, 0.78], [0.5, 0.15],
].map(([x, y]) => ({ x, y }));

const SETTLE_MS = 850;
const CAPTURE_MS = 1000;
const MIN_SAMPLES = 5;
const MAX_EXTRA_MS = 2500;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const median = (a: number[]) => [...a].sort((p, q) => p - q)[Math.floor(a.length / 2)];

// ---- hook -------------------------------------------------------------------------------------

export function useGaze({ onGaze, smoothing, modelBaseUrl, clickRefine = false }: UseGazeOptions = {}) {
  const backend = useRef<Backend | null>(null);
  const video = useRef<HTMLVideoElement | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const alive = useRef(false);
  const cb = useRef(onGaze);
  cb.current = onGaze;
  const smoothOpts = useRef(smoothing);
  smoothOpts.current = smoothing;
  const filter = useRef(new OneEuro2D());
  const raw = useRef<{ x: number; y: number; face: boolean; open: boolean; distance: number; collected: number; t: number } | null>(null);
  const calibrating = useRef(false);
  const calibratedRef = useRef(false);

  const [status, setStatus] = useState<GazeStatus>("idle");
  const [progress, setProgress] = useState("");
  const [error, setError] = useState<Error | null>(null);
  const [gaze, setGaze] = useState<GazePoint | null>(null);
  const [face, setFace] = useState<{ found: boolean; distance: number }>({ found: false, distance: 0 });
  const [calibrated, setCalibrated] = useState(false);

  const handle = useCallback((r: StepOut) => {
    const px = (r.pog[0] + 0.5) * innerWidth;
    const py = (r.pog[1] + 0.5) * innerHeight;
    raw.current = { x: r.pog[0] + 0.5, y: r.pog[1] + 0.5, face: r.face, open: r.open, distance: r.distance, collected: r.collected, t: performance.now() };
    setFace((p) => (p.found === r.face && Math.abs(p.distance - r.distance) < 2 ? p : { found: r.face, distance: r.distance }));
    // Blinks / lost face: hold the last point instead of snapping to (0,0).
    if (!r.open || calibrating.current) return;
    const o = smoothOpts.current ?? {};
    const f = filter.current;
    f.minCutoff = o.minCutoff ?? 0.5;
    f.beta = o.beta ?? 0.004;
    f.deadzone = o.deadzonePx ?? 22;
    const [sx, sy] = f.filter(px, py, r.timestamp * 1000 || performance.now());
    setGaze({ x: sx / innerWidth, y: sy / innerHeight });
    cb.current?.({ x: sx, y: sy, fx: sx / innerWidth, fy: sy / innerHeight });
  }, []);

  const start = useCallback(async () => {
    if (backend.current) return;
    setStatus("loading"); setError(null);
    try {
      setProgress("camera");
      const v = document.createElement("video");
      v.muted = true; v.playsInline = true;
      const s = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: "user" }, audio: false,
      });
      v.srcObject = s; await v.play();
      video.current = v; stream.current = s;

      setProgress("model");
      const baseUrl = modelBaseUrl ?? new URL(".", document.baseURI).toString();
      const b = await createMainBackend(baseUrl);
      backend.current = b;

      alive.current = true;
      const loop = async () => {
        if (!alive.current) return;
        const vid = video.current;
        if (vid && vid.readyState >= 2 && vid.videoWidth) {
          const r = await b.step(convertVideoFrameToImageData(vid), vid.currentTime);
          if (r && alive.current) handle(r);
        }
        if (alive.current) (vid as any)?.requestVideoFrameCallback ? (vid as any).requestVideoFrameCallback(loop) : requestAnimationFrame(loop);
      };
      loop();
      setProgress("ready");
      setStatus("ready");
    } catch (e) {
      stopInternal();
      setError(e as Error); setStatus("error");
    }
  }, [handle, modelBaseUrl]);

  const stopInternal = () => {
    alive.current = false;
    backend.current?.dispose(); backend.current = null;
    stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null;
    video.current = null;
  };

  /** Wait until the face has been continuously visible for `ms`. */
  const waitForFace = useCallback(async (ms = 800, timeout = 30_000) => {
    const t0 = performance.now(); let since = 0;
    while (performance.now() - t0 < timeout) {
      const r = raw.current;
      if (r && r.face && r.open && performance.now() - r.t < 500) { since ||= performance.now(); if (performance.now() - since >= ms) return true; }
      else since = 0;
      await sleep(50);
    }
    return false;
  }, []);

  const captureAt = async (p: GazePoint, show: (t: GazePoint | null, ph: CalibrationPhase) => void, validate: boolean) => {
    const b = backend.current!;
    show(p, validate ? "validate-settle" : "settle");
    await sleep(SETTLE_MS);
    show(p, validate ? "validate-capture" : "capture");
    if (!validate) b.begin(p.x, p.y);
    const preds: [number, number][] = [];
    const t0 = performance.now(); let n = 0;
    while (true) {
      await sleep(40);
      const r = raw.current; const el = performance.now() - t0;
      if (r && r.open && performance.now() - r.t < 300) {
        if (validate) preds.push([r.x, r.y]);
        n = validate ? preds.length : r.collected;
      }
      if (el >= CAPTURE_MS && n >= MIN_SAMPLES) break;
      if (el >= CAPTURE_MS + MAX_EXTRA_MS) break;
    }
    if (!validate) await b.end();
    return preds;
  };

  /**
   * Full calibration: fit on CALIBRATION_POINTS (many frames each, outliers rejected),
   * then measure error on held-out VALIDATION_POINTS. Resolves with the measured accuracy.
   */
  const calibrate = useCallback(
    async (show: (target: GazePoint | null, phase: CalibrationPhase) => void): Promise<CalibrationResult> => {
      const b = backend.current;
      if (!b) throw new Error("Call start() before calibrate()");
      calibrating.current = true;
      try {
        b.reset(); calibratedRef.current = false; setCalibrated(false);
        for (const p of CALIBRATION_POINTS) await captureAt(p, show, false);
        show(null, "fitting");
        const fit = await b.fit();
        filter.current.reset();
        const perPoint: CalibrationResult["perPoint"] = [];
        for (const p of VALIDATION_POINTS) {
          const preds = await captureAt(p, show, true);
          if (preds.length < 3) { perPoint.push({ target: p, errorPx: NaN }); continue; }
          const gx = median(preds.map((q) => q[0])), gy = median(preds.map((q) => q[1]));
          perPoint.push({ target: p, errorPx: Math.hypot((gx - p.x) * innerWidth, (gy - p.y) * innerHeight) });
        }
        show(null, "fitting");
        const ok = perPoint.filter((q) => Number.isFinite(q.errorPx));
        const errorPx = ok.length ? ok.reduce((a, q) => a + q.errorPx, 0) / ok.length : Infinity;
        const errorFrac = errorPx / Math.hypot(innerWidth, innerHeight);
        const quality: CalibrationQuality = errorFrac < 0.06 ? "good" : errorFrac < 0.11 ? "ok" : "poor";
        const accepted = ok.length > 0;
        calibratedRef.current = accepted; setCalibrated(accepted);
        setStatus(accepted ? "tracking" : "ready");
        return { errorPx, errorFrac, quality, samples: fit.samples, perPoint };
      } finally {
        calibrating.current = false; show(null, "fitting");
      }
    }, []);

  useEffect(() => {
    if (!clickRefine) return;
    const h = (e: MouseEvent) => { if (calibratedRef.current) backend.current?.refine(e.clientX / innerWidth, e.clientY / innerHeight); };
    addEventListener("click", h);
    return () => removeEventListener("click", h);
  }, [clickRefine]);

  const stop = useCallback(() => {
    stopInternal();
    setStatus("idle"); setGaze(null); setCalibrated(false); calibratedRef.current = false; raw.current = null;
    setFace({ found: false, distance: 0 });
  }, []);
  useEffect(() => stop, [stop]);

  return { status, progress, error, gaze, face, calibrated, start, calibrate, waitForFace, stop };
}

// ---- calibration UI ---------------------------------------------------------------------------

type Step = "intro" | "running" | "fitting" | "result";
const overlay: React.CSSProperties = {
  position: "fixed", inset: 0, background: "rgba(15,23,42,.94)", zIndex: 2147483647, color: "#e2e8f0",
  font: "16px/1.5 system-ui, sans-serif",
};
const btn: React.CSSProperties = {
  font: "inherit", padding: "10px 22px", borderRadius: 8, border: "1px solid #64748b",
  background: "#1e293b", color: "#f1f5f9", cursor: "pointer", marginRight: 10,
};

/** Full-screen guided calibration with a pre-flight check, validation, and retry. Renders nothing until `active`. */
export function GazeCalibration({
  gaze, active, onDone,
}: { gaze: Pick<ReturnType<typeof useGaze>, "calibrate" | "face" | "waitForFace">; active: boolean; onDone?: (r: CalibrationResult | null) => void }) {
  const [step, setStep] = useState<Step>("intro");
  const [target, setTarget] = useState<{ t: GazePoint | null; phase: CalibrationPhase }>({ t: null, phase: "settle" });
  const [result, setResult] = useState<CalibrationResult | null>(null);
  const [err, setErr] = useState("");
  const [n, setN] = useState(0);
  const live = useRef(true);
  useEffect(() => { live.current = true; return () => { live.current = false; }; }, []);
  useEffect(() => { if (active) { setStep("intro"); setResult(null); setErr(""); } }, [active]);

  const run = async () => {
    setErr("");
    setStep("running");
    if (!(await gaze.waitForFace())) { setErr("I can't see your face — check the camera and lighting."); setStep("intro"); return; }
    try {
      const r = await gaze.calibrate((t, phase) => { if (!live.current) return; setTarget({ t, phase }); if (phase === "settle") setN((x) => x + 1); });
      if (!live.current) return;
      setResult(r); setStep("result");
    } catch (e) { setErr((e as Error).message); setStep("intro"); }
  };

  if (!active) return null;
  const dist = gaze.face.distance;

  if (step === "intro") {
    const tips = [
      [gaze.face.found, gaze.face.found ? "Face detected" : "No face detected — look at the camera"],
      [!dist || (dist > 35 && dist < 90), dist ? `Distance about ${Math.round(dist)} cm ${dist < 35 ? "— move back a little" : dist > 90 ? "— move closer" : "(good)"}` : "Distance: waiting for face"],
    ] as const;
    return (
      <div style={overlay} role="dialog" aria-label="Eye tracking calibration">
        <div style={{ maxWidth: 560, margin: "10vh auto", padding: 24 }}>
          <h2 style={{ marginTop: 0 }}>Calibrate eye tracking</h2>
          <ul style={{ paddingLeft: 20 }}>
            <li>Sit comfortably with your face centred and keep your head fairly still.</li>
            <li>Light should fall on your face, not come from behind you.</li>
            <li><b>Glasses:</b> keep them on, tilt the screen slightly or move lights so you don’t see a reflection of the screen in the lenses.</li>
            <li>Follow each dot with your eyes only. 13 dots, then 5 quick accuracy checks (~35 s).</li>
          </ul>
          {tips.map(([ok, text], i) => <div key={i} style={{ color: ok ? "#86efac" : "#fcd34d" }}>{ok ? "✓" : "•"} {text}</div>)}
          {err && <p style={{ color: "#fca5a5" }}>{err}</p>}
          <p style={{ marginTop: 24 }}>
            <button style={{ ...btn, background: "#2563eb", borderColor: "#2563eb" }} onClick={run}>Start</button>
            <button style={btn} onClick={() => onDone?.(null)}>Cancel</button>
          </p>
        </div>
      </div>
    );
  }
  if (step === "result" && result) {
    const color = { good: "#86efac", ok: "#fcd34d", poor: "#fca5a5" }[result.quality];
    return (
      <div style={overlay} role="dialog" aria-label="Calibration result">
        <div style={{ maxWidth: 560, margin: "10vh auto", padding: 24 }}>
          <h2 style={{ marginTop: 0 }}>Calibration {result.quality === "poor" ? "needs another go" : "done"}</h2>
          <p style={{ color }}>
            Accuracy: {Number.isFinite(result.errorPx) ? `${Math.round(result.errorPx)} px (${(result.errorFrac * 100).toFixed(1)}% of the screen)` : "couldn’t measure"} — <b>{result.quality}</b>
          </p>
          {result.quality === "poor" && <p>Try again with your head still, more even lighting, and no glare on your glasses.</p>}
          <p>
            <button style={{ ...btn, background: "#2563eb", borderColor: "#2563eb" }} onClick={() => onDone?.(result)}>{result.quality === "poor" ? "Use anyway" : "Done"}</button>
            <button style={btn} onClick={run}>Recalibrate</button>
          </p>
        </div>
      </div>
    );
  }
  const validating = target.phase.startsWith("validate");
  const capturing = target.phase.endsWith("capture");
  return (
    <div style={overlay} role="dialog" aria-label="Eye tracking calibration in progress">
      {target.t ? (
        <div key={`${n}-${target.t.x}-${target.t.y}-${validating}`} style={{ position: "absolute", left: `${target.t.x * 100}%`, top: `${target.t.y * 100}%` }}>
          <div style={{
            position: "absolute", width: 56, height: 56, margin: -28, borderRadius: "50%",
            border: `2px solid ${validating ? "#38bdf8" : "#f59e0b"}`, opacity: capturing ? 0 : 0.9,
            animation: capturing ? undefined : `gazeShrink ${SETTLE_MS}ms ease-out forwards`,
          }} />
          <div style={{
            position: "absolute", width: 18, height: 18, margin: -9, borderRadius: "50%",
            background: capturing ? "#22c55e" : validating ? "#38bdf8" : "#f59e0b", transition: "background .15s",
          }} />
        </div>
      ) : <div style={{ textAlign: "center", marginTop: "45vh" }}>Fitting…</div>}
      <style>{"@keyframes gazeShrink{from{transform:scale(1)}to{transform:scale(.3)}}"}</style>
    </div>
  );
}
