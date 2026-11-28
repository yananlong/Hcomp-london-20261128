import { useState } from "react";
import { createRoot } from "react-dom/client";
import { useGaze, GazeCalibration } from "react-gaze-tracker";

function App() {
  const gaze = useGaze({ clickRefine: false });
  const [result, setResult] = useState(null);
  const [cal, setCal] = useState(false);
  const begin = async () => { await gaze.start(); setCal(true); };
  return (
    <div style={{ padding: 24 }}>
      <h1>react-gaze-tracker demo</h1>
      <p>Status: <b>{gaze.status}</b> {gaze.progress && `(${gaze.progress})`} {gaze.calibrated && "· calibrated"}</p>
      {result && <p>Last calibration error: <b>{Math.round(result.errorPx)} px</b> ({result.quality})</p>}
      <button onClick={() => setCal(true)} disabled={gaze.status === "idle" || gaze.status === "loading"}>Recalibrate</button>{" "}
      {gaze.error && <p style={{ color: "crimson" }}>{String(gaze.error.message || gaze.error)}</p>}
      <button onClick={begin} disabled={gaze.status === "loading"}>Start &amp; calibrate</button>{" "}
      <button onClick={gaze.stop}>Stop</button>
      <GazeCalibration gaze={gaze} active={cal} onDone={(r) => { setCal(false); if (r) setResult(r); }} />
      {gaze.gaze && (
        <div style={{ position: "fixed", pointerEvents: "none", width: 30, height: 30, margin: -15, borderRadius: "50%",
          background: "rgba(239,68,68,.5)", border: "2px solid #ef4444",
          left: `${gaze.gaze.x * 100}%`, top: `${gaze.gaze.y * 100}%` }} />
      )}
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
