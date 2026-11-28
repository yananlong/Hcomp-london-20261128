import { useCallback, useEffect, useRef, useState } from "react";
import { GazeEngine, type StepOut } from "./engine";
import { convertVideoFrameToImageData } from "./vendor/webeyetrack/utils/misc";
import { OneEuro2D } from "./filter";

export type { StepOut } from "./engine";
export { OneEuro2D } from "./filter";

export type GazePoint = { x: number; y: number }; // viewport fractions, origin top-left
export type GazeStatus = "idle" | "loading" | "ready" | "tracking" | "error";
export type CalibrationQuality = "good" | "ok" | "poor";
/** Screen quadrant: 0 top-left, 1 top-right, 2 bottom-left, 3 bottom-right. */
export type Quadrant = 0 | 1 | 2 | 3;
export const QUADRANT_NAMES = ["top-left", "top-right", "bottom-left", "bottom-right"] as const;
export interface CalibrationResult {
  /** Held-out quadrant checks the tracker got right (out of `total`). */
  hits: number;
  total: number;
  quality: CalibrationQuality;
  samples: number;
  /** Mean position error on the held-out checks, for information (we only need the quadrant). */
  errorPx: number;
  perPoint: { target: GazePoint; quadrant: Quadrant; got: Quadrant | null; errorPx: number }[];
}
export type DistanceStatus = "no-face" | "too-close" | "in-range" | "too-far";
export interface DistanceInfo {
  status: DistanceStatus;
  /** Estimated camera distance, cm (rough: from face size). 0 when no face. */
  cm: number;
  /** Distance the user calibrated at (or a default before calibration), cm. */
  ref: number;
  /** cm / ref. 1 = exactly where you calibrated. */
  ratio: number;
}
/** Allowed deviation from the calibration distance (±). Before calibration, ±25% of 60 cm. */
export const DISTANCE_TOLERANCE = 0.15;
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
  /** Eyes closed this long (ms) counts as a select. Natural blinks are < 400 ms. Default 800. */
  longBlinkMs?: number;
  /** Fired on a long blink with the quadrant you were looking at just before closing your eyes. */
  onSelect?: (q: Quadrant) => void;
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

/** The four corners. Margins keep the targets on-screen. */
export const CALIBRATION_POINTS: GazePoint[] = [
  [0.08, 0.1], [0.92, 0.1], [0.92, 0.9], [0.08, 0.9],
].map(([x, y]) => ({ x, y }));
/** Held-out checks (not used for fitting): the centre of each quadrant, in an order that differs from fitting. */
export const VALIDATION_POINTS: GazePoint[] = [
  [0.75, 0.75], [0.25, 0.25], [0.75, 0.25], [0.25, 0.75],
].map(([x, y]) => ({ x, y }));

/** Quadrant of a viewport-fraction point. `prev` adds hysteresis so the highlight doesn't flicker on the midlines. */
export function quadrantOf(fx: number, fy: number, prev: Quadrant | null = null, h = 0.05): Quadrant {
  const right = prev === null ? fx > 0.5 : prev % 2 === 1 ? fx > 0.5 - h : fx > 0.5 + h;
  const bottom = prev === null ? fy > 0.5 : prev >= 2 ? fy > 0.5 - h : fy > 0.5 + h;
  return ((bottom ? 2 : 0) + (right ? 1 : 0)) as Quadrant;
}

const SETTLE_MS = 850;
const CAPTURE_MS = 1000;
const MIN_SAMPLES = 5;
const MAX_EXTRA_MS = 2500;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const median = (a: number[]) => [...a].sort((p, q) => p - q)[Math.floor(a.length / 2)];

// ---- hook -------------------------------------------------------------------------------------

export function useGaze(opts: UseGazeOptions = {}) {
  const { onGaze, smoothing, modelBaseUrl, clickRefine = false } = opts;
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
  const onSelect = useRef(opts.onSelect); onSelect.current = opts.onSelect;
  const longBlinkMs = useRef(opts.longBlinkMs ?? 800); longBlinkMs.current = opts.longBlinkMs ?? 800;
  const quadRef = useRef<Quadrant | null>(null);
  const quadHist = useRef<{ t: number; q: Quadrant }[]>([]);
  const blink = useRef<{ since: number; last: number; quad: Quadrant | null; fired: boolean } | null>(null);
  const distEma = useRef(0);
  const calDist = useRef<number | null>(null);
  const distSamples = useRef<number[]>([]);

  const [quadrant, setQuadrant] = useState<Quadrant | null>(null);
  const [blinkProgress, setBlinkProgress] = useState(0);
  const [selected, setSelected] = useState<{ quadrant: Quadrant; at: number } | null>(null);
  const [distance, setDistance] = useState<DistanceInfo>({ status: "no-face", cm: 0, ref: 60, ratio: 0 });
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

    // Distance tuner: smoothed estimate vs. the distance you calibrated at.
    const now = performance.now();
    if (r.face && r.distance > 0) {
      distEma.current = distEma.current ? distEma.current * 0.85 + r.distance * 0.15 : r.distance;
      const ref = calDist.current ?? 60, tol = calDist.current ? DISTANCE_TOLERANCE : 0.25;
      const ratio = distEma.current / ref;
      const st: DistanceStatus = ratio < 1 - tol ? "too-close" : ratio > 1 + tol ? "too-far" : "in-range";
      setDistance((p) => (p.status === st && Math.abs(p.ratio - ratio) < 0.01 ? p : { status: st, cm: distEma.current, ref, ratio }));
    } else {
      distEma.current = 0;
      setDistance((p) => (p.status === "no-face" ? p : { status: "no-face", cm: 0, ref: calDist.current ?? 60, ratio: 0 }));
    }

    // Long blink = select. Only counts when the face is visible and eyes are closed (not a lost face).
    if (!calibrating.current && calibratedRef.current) {
      if (r.face && !r.open) {
        let bl = blink.current;
        if (!bl || now - bl.last > 400) {
          // Use where you were looking ~250 ms before the lids started to close; they drift as they droop.
          const h = quadHist.current.filter((e) => e.t <= now - 250);
          bl = blink.current = { since: now, last: now, quad: (h.length ? h[h.length - 1].q : quadRef.current), fired: false };
        }
        bl.last = now;
        const p = Math.min(1, (now - bl.since) / longBlinkMs.current);
        setBlinkProgress((v) => (Math.abs(v - p) > 0.04 || p === 1 ? p : v));
        if (p >= 1 && !bl.fired && bl.quad !== null) {
          bl.fired = true;
          setSelected({ quadrant: bl.quad, at: Date.now() });
          onSelect.current?.(bl.quad);
        }
      } else if (blink.current) {
        blink.current = null; setBlinkProgress(0);
      }
    }

    // Blinks / lost face: hold the last point instead of snapping to (0,0).
    if (!r.open || calibrating.current) return;
    const o = smoothOpts.current ?? {};
    const f = filter.current;
    f.minCutoff = o.minCutoff ?? 0.5;
    f.beta = o.beta ?? 0.004;
    f.deadzone = o.deadzonePx ?? 22;
    const [sx, sy] = f.filter(px, py, r.timestamp * 1000 || performance.now());
    setGaze({ x: sx / innerWidth, y: sy / innerHeight });
    const q = quadrantOf(sx / innerWidth, sy / innerHeight, quadRef.current);
    quadHist.current.push({ t: now, q });
    while (quadHist.current.length && quadHist.current[0].t < now - 1500) quadHist.current.shift();
    if (q !== quadRef.current) { quadRef.current = q; setQuadrant(q); }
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
        else if (r.distance > 0) distSamples.current.push(r.distance);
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
        distSamples.current = []; calDist.current = null;
        for (const p of CALIBRATION_POINTS) await captureAt(p, show, false);
        show(null, "fitting");
        const fit = await b.fit();
        filter.current.reset();
        const perPoint: CalibrationResult["perPoint"] = [];
        for (const p of VALIDATION_POINTS) {
          const want = quadrantOf(p.x, p.y);
          const preds = await captureAt(p, show, true);
          if (preds.length < 3) { perPoint.push({ target: p, quadrant: want, got: null, errorPx: NaN }); continue; }
          const gx = median(preds.map((q) => q[0])), gy = median(preds.map((q) => q[1]));
          perPoint.push({
            target: p, quadrant: want, got: quadrantOf(gx, gy),
            errorPx: Math.hypot((gx - p.x) * innerWidth, (gy - p.y) * innerHeight),
          });
        }
        show(null, "fitting");
        const hits = perPoint.filter((q) => q.got === q.quadrant).length;
        const ok = perPoint.filter((q) => Number.isFinite(q.errorPx));
        const errorPx = ok.length ? ok.reduce((a, q) => a + q.errorPx, 0) / ok.length : Infinity;
        const quality: CalibrationQuality = hits === perPoint.length ? "good" : hits >= perPoint.length - 1 ? "ok" : "poor";
        const accepted = ok.length > 0;
        if (distSamples.current.length) calDist.current = median(distSamples.current);
        distEma.current = 0;
        quadRef.current = null; quadHist.current = [];
        calibratedRef.current = accepted; setCalibrated(accepted);
        setStatus(accepted ? "tracking" : "ready");
        return { hits, total: perPoint.length, quality, samples: fit.samples, errorPx, perPoint };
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
    setQuadrant(null); quadRef.current = null; blink.current = null; setBlinkProgress(0); setSelected(null);
    calDist.current = null; distEma.current = 0; setDistance({ status: "no-face", cm: 0, ref: 60, ratio: 0 });
    setFace({ found: false, distance: 0 });
  }, []);
  useEffect(() => stop, [stop]);

  return { status, progress, error, gaze, face, calibrated, quadrant, blinkProgress, selected, distance, start, calibrate, waitForFace, stop };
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
      [dist > 35 && dist < 90, dist ? `Distance about ${Math.round(dist)} cm ${dist < 35 ? "— move back a little" : dist > 90 ? "— move closer" : "(good)"}` : "Distance: waiting for face"],
    ] as const;
    return (
      <div style={overlay} role="dialog" aria-label="Eye tracking calibration">
        <div style={{ maxWidth: 560, margin: "10vh auto", padding: 24 }}>
          <h2 style={{ marginTop: 0 }}>Calibrate eye tracking</h2>
          <ul style={{ paddingLeft: 20 }}>
            <li>Sit comfortably with your face centred and keep your head fairly still.</li>
            <li>Light should fall on your face, not come from behind you.</li>
            <li><b>Glasses:</b> keep them on, tilt the screen slightly or move lights so you don’t see a reflection of the screen in the lenses.</li>
            <li>Follow each dot with your eyes only: the four corners, then four quick checks (~15 s).</li>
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
            Picked the right corner {result.hits} of {result.total} times — <b>{result.quality}</b>
          </p>
          <p>Keep this distance while you use it: the bar at the top shows when you drift.</p>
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

// ---- distance tuner + quadrant highlight ------------------------------------------------------

const TUNER_COLORS: Record<DistanceStatus, string> = { "in-range": "#22c55e", "too-close": "#f59e0b", "too-far": "#f59e0b", "no-face": "#94a3b8" };
const TUNER_TEXT: Record<DistanceStatus, string> = {
  "in-range": "Distance just right", "too-close": "Too close — move back", "too-far": "Too far — move closer", "no-face": "No face detected",
};

/**
 * Violin-tuner style head-distance gauge, pinned to the top of the screen. The green band is the
 * range around the distance you calibrated at; the needle is where you are now.
 */
export function DistanceTuner({ gaze }: { gaze: Pick<ReturnType<typeof useGaze>, "distance"> }) {
  const { status, ratio } = gaze.distance;
  const tol = DISTANCE_TOLERANCE;
  const span = 0.45; // gauge covers ratio 1 ± span
  const pos = status === "no-face" ? 0.5 : Math.min(1, Math.max(0, 0.5 + (ratio - 1) / (2 * span)));
  const band = (tol / (2 * span)) * 100; // half-width of green band, % of gauge
  const color = TUNER_COLORS[status];
  return (
    <div
      role="meter" aria-label="Head distance" aria-valuemin={1 - span} aria-valuemax={1 + span} aria-valuenow={status === "no-face" ? undefined : ratio}
      aria-valuetext={TUNER_TEXT[status]}
      style={{
        position: "fixed", top: 12, left: "50%", transform: "translateX(-50%)", width: "min(360px, 90vw)", zIndex: 2147483647,
        pointerEvents: "none", font: "600 14px/1.3 system-ui, sans-serif", textAlign: "center", color: "#f8fafc",
        background: "rgba(15,23,42,.88)", borderRadius: 12, padding: "8px 14px 10px", boxShadow: "0 2px 12px rgba(0,0,0,.3)",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, fontWeight: 500, opacity: 0.75 }}>
        <span>too close</span><span>in range</span><span>too far</span>
      </div>
      <div style={{ position: "relative", height: 18, margin: "4px 0 6px" }}>
        <div style={{ position: "absolute", inset: "7px 0", borderRadius: 2, background: "#334155" }} />
        <div style={{ position: "absolute", top: 3, bottom: 3, left: `${50 - band}%`, width: `${band * 2}%`, borderRadius: 4, background: "rgba(34,197,94,.45)", border: "1px solid #22c55e" }} />
        {[0, 25, 50, 75, 100].map((t) => <div key={t} style={{ position: "absolute", left: `${t}%`, top: t === 50 ? 0 : 5, bottom: t === 50 ? 0 : 5, width: 1, background: "#64748b" }} />)}
        <div style={{
          position: "absolute", left: `${pos * 100}%`, top: -1, bottom: -1, width: 4, marginLeft: -2, borderRadius: 2,
          background: color, boxShadow: `0 0 8px ${color}`, transition: "left .15s ease-out, background .2s", opacity: status === "no-face" ? 0.4 : 1,
        }} />
      </div>
      <div aria-live="polite" style={{ color }}>{TUNER_TEXT[status]}</div>
    </div>
  );
}

const Q_POS: React.CSSProperties[] = [
  { left: 0, top: 0 }, { right: 0, top: 0 }, { left: 0, bottom: 0 }, { right: 0, bottom: 0 },
];

/**
 * Highlights the quadrant you are looking at. Closing your eyes for `longBlinkMs` fills it and
 * selects it (a green flash). Non-interactive overlay (pointer-events: none).
 */
export function GazeQuadrants({
  gaze, labels = ["Top left", "Top right", "Bottom left", "Bottom right"], enabled = true,
}: { gaze: Pick<ReturnType<typeof useGaze>, "quadrant" | "blinkProgress" | "selected" | "calibrated">; labels?: string[]; enabled?: boolean }) {
  if (!enabled || !gaze.calibrated) return null;
  return (
    <div aria-hidden style={{ position: "fixed", inset: 0, zIndex: 2147483000, pointerEvents: "none" }}>
      {([0, 1, 2, 3] as Quadrant[]).map((q) => {
        const active = gaze.quadrant === q;
        const sel = gaze.selected?.quadrant === q ? gaze.selected.at : 0;
        return (
          <div key={q} style={{
            position: "absolute", width: "50%", height: "50%", boxSizing: "border-box", ...Q_POS[q],
            background: active ? "rgba(37,99,235,.16)" : "transparent",
            border: active ? "4px solid rgba(37,99,235,.9)" : "4px solid transparent",
            transition: "background .12s, border-color .12s", display: "flex", alignItems: "center", justifyContent: "center",
            font: "600 28px system-ui, sans-serif", color: active ? "#1e3a8a" : "transparent",
          }}>
            {labels[q]}
            {active && gaze.blinkProgress > 0 && (
              <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: `${gaze.blinkProgress * 100}%`, background: "rgba(34,197,94,.35)" }} />
            )}
            {sel > 0 && <div key={sel} style={{ position: "absolute", inset: 0, background: "rgba(34,197,94,.55)", animation: "gazeSelect .8s ease-out forwards" }} />}
          </div>
        );
      })}
      <style>{"@keyframes gazeSelect{from{opacity:1}to{opacity:0}}"}</style>
    </div>
  );
}
