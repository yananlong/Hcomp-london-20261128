import { useCallback, useEffect, useRef, useState } from "react";
import { SaccadeTracker, defaultGrid13, runCalibration } from "@saccadejs/core";

export type GazePoint = { x: number; y: number }; // viewport fractions, origin top-left
export type GazeStatus = "idle" | "loading" | "ready" | "tracking" | "error";
type TrackerOptions = ConstructorParameters<typeof SaccadeTracker>[0];

export interface UseGazeOptions {
  /** Called on every frame that has a gaze estimate (pixels, viewport coords). */
  onGaze?: (p: { x: number; y: number; fx: number; fy: number }) => void;
  /** Passed through to SaccadeTracker (assets, smoothingFrames, ...). */
  tracker?: TrackerOptions;
}

export function useGaze({ onGaze, tracker: trackerOpts }: UseGazeOptions = {}) {
  const trackerRef = useRef<SaccadeTracker | null>(null);
  const cb = useRef(onGaze);
  cb.current = onGaze;
  const [status, setStatus] = useState<GazeStatus>("idle");
  const [progress, setProgress] = useState<string>("");
  const [error, setError] = useState<Error | null>(null);
  const [gaze, setGaze] = useState<GazePoint | null>(null);
  const [calibrated, setCalibrated] = useState(false);
  const unsub = useRef<(() => void) | null>(null);

  const start = useCallback(async () => {
    if (trackerRef.current) return;
    setStatus("loading");
    try {
      const t = new SaccadeTracker({ ...trackerOpts, onProgress: (p) => setProgress(p.stage) });
      trackerRef.current = t;
      await t.init(); // camera prompt + model load
      t.start();
      unsub.current = t.onFrame((f) => {
        if (!f.gaze) return;
        setGaze({ x: f.gaze.x, y: f.gaze.y });
        cb.current?.({ x: f.gaze.x * innerWidth, y: f.gaze.y * innerHeight, fx: f.gaze.x, fy: f.gaze.y });
      });
      setStatus("ready");
    } catch (e) {
      trackerRef.current = null;
      setError(e as Error);
      setStatus("error");
    }
  }, [trackerOpts]);

  const calibrate = useCallback(
    async (showTarget: (target: GazePoint | null, phase: "settle" | "capture") => void) => {
      const t = trackerRef.current;
      if (!t) throw new Error("Call start() before calibrate()");
      await runCalibration(t, defaultGrid13(), { settleMs: 1000, captureMs: 500 }, { showTarget });
      t.fitCalibration();
      setCalibrated(true);
      setStatus("tracking");
    },
    [],
  );

  const stop = useCallback(() => {
    unsub.current?.();
    trackerRef.current?.dispose();
    trackerRef.current = null;
    setStatus("idle");
    setGaze(null);
    setCalibrated(false);
  }, []);

  useEffect(() => stop, [stop]);

  return { status, progress, error, gaze, calibrated, start, calibrate, stop, tracker: trackerRef };
}

/** Full-screen 13-point calibration. Renders nothing until `active`. */
export function GazeCalibration({
  gaze, active, onDone,
}: { gaze: Pick<ReturnType<typeof useGaze>, "calibrate">; active: boolean; onDone?: () => void }) {
  const [target, setTarget] = useState<{ t: GazePoint | null; phase: string }>({ t: null, phase: "settle" });
  useEffect(() => {
    if (!active) return;
    let live = true;
    gaze.calibrate((t, phase) => live && setTarget({ t, phase })).then(() => live && onDone?.());
    return () => { live = false; };
  }, [active]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!active || !target.t) return null;
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,.85)", zIndex: 2147483647 }} role="dialog" aria-label="Eye tracking calibration">
      <div style={{
        position: "absolute", left: `${target.t.x * 100}%`, top: `${target.t.y * 100}%`,
        width: 28, height: 28, margin: -14, borderRadius: "50%",
        background: target.phase === "capture" ? "#22c55e" : "#f59e0b", transition: "background .2s",
      }} />
    </div>
  );
}
