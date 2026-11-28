import { useEffect, useRef, useState } from "react";
import { CALIBRATION_PLAN, DISTANCE_TOLERANCE } from "react-gaze-tracker";

// Same journey and timings as react-gaze-tracker's GazeCalibration, drawn in Glance's paper + ink language.
// The fitting logic is untouched: this component only renders what gaze.calibrate(show) asks for.
const SETTLE_MS = 700;   // keep in sync with react-gaze-tracker
const CAPTURE_MS = 900;
const stepStart = (s) => (s.kind === "point" ? s.at : s.from);
const stepEnd = (s) => (s.kind === "point" ? s.at : s.to);
const pct = (n) => `${n * 100}%`;

function Dot({ t, to, ms, phase }) {
  const [pos, setPos] = useState(t);
  useEffect(() => {
    setPos(t);
    if (!to) return;
    let r2 = 0;
    const r1 = requestAnimationFrame(() => { r2 = requestAnimationFrame(() => setPos(to)); });
    return () => { cancelAnimationFrame(r1); cancelAnimationFrame(r2); };
  }, [t.x, t.y, to?.x, to?.y]);
  const moving = !!to && pos === to;
  const validating = phase.startsWith("validate");
  return (
    <div className="cal-dot-wrap" style={{ left: pct(pos.x), top: pct(pos.y), transition: moving ? `left ${ms}ms linear, top ${ms}ms linear` : "none" }}>
      {(phase === "settle" || phase === "validate-settle") && <div className="cal-ring" style={{ animationDuration: `${SETTLE_MS}ms` }} />}
      {phase === "capture" && (
        <svg className="cal-fill" viewBox="0 0 56 56" aria-hidden="true">
          <circle cx="28" cy="28" r="24" className="track" />
          <circle cx="28" cy="28" r="24" className="arc" pathLength="1" style={{ animationDuration: `${CAPTURE_MS}ms` }} />
        </svg>
      )}
      <div className={`cal-dot ${validating ? "check" : ""} ${phase === "travel" ? "travel" : ""}`} />
    </div>
  );
}

function Route({ step, drawing }) {
  return (
    // Percent coordinates in an unscaled SVG: strokes stay in px and pathLength works (a stretched viewBox breaks it).
    <svg className="cal-route" aria-hidden="true">
      {CALIBRATION_PLAN.map((s, i) => {
        if (s.kind === "point") return null;
        const a = stepStart(s), b = stepEnd(s);
        const done = i < step, now = i === step;
        const common = { x1: pct(a.x), y1: pct(a.y), x2: pct(b.x), y2: pct(b.y), strokeLinecap: "round" };
        return (
          <g key={i}>
            <line {...common} className="leg" />
            {(done || (now && drawing)) && (
              <line {...common} className={`leg-done ${now && drawing ? "drawing" : ""}`} pathLength="1"
                style={now && drawing ? { animationDuration: `${s.ms}ms` } : undefined} />
            )}
          </g>
        );
      })}
    </svg>
  );
}

const caption = (phase, kind) => {
  if (phase.startsWith("validate")) return "Quick check: look at the ring";
  if (phase === "fitting") return "Fitting…";
  if (phase === "travel") return "Keep following the dot";
  if (phase === "trace") return "Follow the dot along the line";
  if (phase === "capture") return "Hold your gaze on it";
  return kind === "path" ? "Get ready to follow the dot" : "Look at the dot";
};

/** Stand-in states for ?cal=intro|route|result, so the calibration screens can be reviewed without a camera. */
export const CAL_PREVIEW = {
  intro: { step: "intro" },
  route: { step: "running", target: { t: { x: 0.92, y: 0.1 }, phase: "trace", info: { step: 4, steps: CALIBRATION_PLAN.length, to: { x: 0.92, y: 0.9 }, ms: 1800 } } },
  result: {
    step: "result",
    result: {
      hits: 3, total: 4, quality: "ok", errorPx: 140, samples: 0,
      perPoint: [
        { target: { x: 0.75, y: 0.75 }, quadrant: 3, got: 3, gotPoint: { x: 0.7, y: 0.69 } },
        { target: { x: 0.25, y: 0.25 }, quadrant: 0, got: 0, gotPoint: { x: 0.31, y: 0.3 } },
        { target: { x: 0.75, y: 0.25 }, quadrant: 1, got: 1, gotPoint: { x: 0.69, y: 0.33 } },
        { target: { x: 0.25, y: 0.75 }, quadrant: 2, got: 3, gotPoint: { x: 0.53, y: 0.7 } },
      ],
    },
  },
};

export function Calibration({ gaze, active, onDone, preview }) {
  const [step, setStep] = useState(preview?.step ?? "intro");
  const [target, setTarget] = useState(preview?.target ?? { t: null, phase: "settle", info: undefined });
  const [result, setResult] = useState(preview?.result ?? null);
  const [err, setErr] = useState("");
  const [n, setN] = useState(0);
  const live = useRef(true);
  useEffect(() => { live.current = true; return () => { live.current = false; }; }, []);
  useEffect(() => { if (active && !preview) { setStep("intro"); setResult(null); setErr(""); } }, [active, preview]);

  const run = async () => {
    setErr("");
    setStep("running");
    if (!(await gaze.waitForFace())) { setErr("Can't see your face. Check the camera and the light."); setStep("intro"); return; }
    try {
      const r = await gaze.calibrate((t, phase, info) => { if (!live.current) return; setTarget({ t, phase, info }); setN((x) => x + 1); });
      if (!live.current) return;
      setResult(r); setStep("result");
    } catch (e) { setErr(e.message); setStep("intro"); }
  };

  if (!active) return null;

  if (step === "intro") {
    const dist = gaze.face.distance;
    const distOk = dist > 35 && dist < 90;
    return (
      <div className="cal" role="dialog" aria-label="Calibrate eye tracking">
        <div className="cal-intro">
          <h1>Calibrate</h1>
          <p>Follow the dot with your eyes. About 40 seconds.</p>
          <ul className="cal-checks">
            <li className={gaze.face.found ? "ok" : ""}>{gaze.face.found ? "Face found" : "Looking for your face"}</li>
            <li className={dist && distOk ? "ok" : ""}>
              {!dist ? "Distance" : distOk ? `${Math.round(dist)} cm away` : dist <= 35 ? "Move back a little" : "Move a little closer"}
            </li>
          </ul>
          {err && <p className="cal-err">{err}</p>}
          <div className="cal-actions">
            <button className="target go" onClick={run}>Start</button>
            <button className="target" onClick={() => onDone?.(null)}>Cancel</button>
          </div>
        </div>
      </div>
    );
  }

  if (step === "result" && result) {
    const title = { good: "Good", ok: "Okay", poor: "Try again" }[result.quality];
    const live = gaze.gaze;
    return (
      <div className="cal" role="dialog" aria-label="Calibration result">
        <div className="cal-map" aria-hidden="true">
          <svg>
            <line x1="50%" y1="0" x2="50%" y2="100%" className="mid" />
            <line x1="0" y1="50%" x2="100%" y2="50%" className="mid" />
            {result.perPoint.map((p, i) => p.gotPoint && (
              <line key={i} x1={pct(p.target.x)} y1={pct(p.target.y)} x2={pct(p.gotPoint.x)} y2={pct(p.gotPoint.y)}
                className={p.got === p.quadrant ? "miss-ok" : "miss-bad"} />
            ))}
          </svg>
          {result.perPoint.map((p, i) => (
            <div key={i}>
              <div className="res-target" style={{ left: pct(p.target.x), top: pct(p.target.y) }} />
              {p.gotPoint && <div className={`res-got ${p.got === p.quadrant ? "" : "bad"}`} style={{ left: pct(p.gotPoint.x), top: pct(p.gotPoint.y) }} />}
            </div>
          ))}
          {live && <div className="res-live" style={{ left: pct(live.x), top: pct(live.y) }} />}
        </div>
        <div className="cal-result">
          <h1>{title}</h1>
          <p>Right quadrant {result.hits} of {result.total}</p>
          <div className="cal-actions">
            <button className="target go" onClick={() => onDone?.(result)}>{result.quality === "poor" ? "Use anyway" : "Done"}</button>
            <button className="target" onClick={run}>Again</button>
          </div>
        </div>
      </div>
    );
  }

  const { phase, info, t } = target;
  const validating = phase.startsWith("validate");
  const cur = info ? CALIBRATION_PLAN[Math.min(info.step, CALIBRATION_PLAN.length - 1)] : null;
  const progress = !info ? 0 : validating || phase === "fitting" ? 1 : (info.step + (phase === "trace" || phase === "capture" ? 0.5 : 0)) / info.steps;
  return (
    <div className="cal" role="dialog" aria-label="Calibration in progress">
      {!validating && phase !== "fitting" && <Route step={info?.step ?? 0} drawing={phase === "trace"} />}
      {!validating && phase !== "fitting" && CALIBRATION_PLAN.map((s, i) => s.kind === "point" && (
        <div key={i} className={`cal-stop ${info && i < info.step ? "done" : ""}`} style={{ left: pct(s.at.x), top: pct(s.at.y) }} />
      ))}
      {t ? (
        <Dot key={n} t={t} to={phase === "trace" || phase === "travel" ? info?.to : undefined} ms={info?.ms} phase={phase} />
      ) : <div className="cal-fitting">Fitting…</div>}
      <div className="cal-caption">
        <div aria-live="polite">{caption(phase, cur?.kind ?? null)}</div>
        <div className="cal-progress"><i style={{ width: `${Math.round(progress * 100)}%` }} /></div>
      </div>
    </div>
  );
}

/** Minimal head-distance meter: a needle in a band around the distance you calibrated at. Words only when you drift. */
export function DistanceMeter({ distance }) {
  const { status, ratio } = distance;
  const span = 0.45;
  const pos = status === "no-face" ? 0.5 : Math.min(1, Math.max(0, 0.5 + (ratio - 1) / (2 * span)));
  const band = (DISTANCE_TOLERANCE / (2 * span)) * 100;
  const text = { "in-range": "", "too-close": "Move back", "too-far": "Move closer", "no-face": "Can't see you" }[status];
  return (
    <div className={`dist ${status}`} role="meter" aria-label="Head distance" aria-valuetext={text || "Distance good"}>
      <div className="dist-track">
        <span className="dist-band" style={{ left: `${50 - band}%`, width: `${band * 2}%` }} />
        <span className="dist-needle" style={{ left: `${pos * 100}%` }} />
      </div>
      {text && <span className="dist-text">{text}</span>}
    </div>
  );
}
