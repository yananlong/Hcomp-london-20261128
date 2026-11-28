import { useState } from "react";
import { createRoot } from "react-dom/client";
import { useGaze, GazeCalibration, GazeQuadrants, DistanceTuner, QUADRANT_NAMES } from "react-gaze-tracker";

function App() {
  const [log, setLog] = useState([]);
  const gaze = useGaze({ onSelect: (q) => setLog((l) => [QUADRANT_NAMES[q], ...l].slice(0, 5)) });
  const [cal, setCal] = useState(false);
  const [result, setResult] = useState(null);
  const begin = async () => { await gaze.start(); setCal(true); };
  return (
    <div style={{ padding: 24, paddingTop: 90, position: "relative", zIndex: 1 }}>
      <h1>react-gaze-tracker demo</h1>
      <p>Status: <b>{gaze.status}</b> {gaze.progress && `(${gaze.progress})`} {gaze.calibrated && "· calibrated"}</p>
      {gaze.error && <p style={{ color: "crimson" }}>{String(gaze.error.message || gaze.error)}</p>}
      <p>
        <button onClick={begin} disabled={gaze.status === "loading"}>Start &amp; calibrate</button>{" "}
        <button onClick={() => setCal(true)} disabled={gaze.status === "idle" || gaze.status === "loading" || gaze.status === "error"}>Recalibrate</button>{" "}
        <button onClick={gaze.stop}>Stop</button>
      </p>
      {result && <p>Last calibration: right quadrant {result.hits}/{result.total} ({result.quality})</p>}
      <p>Look at a corner, then <b>close your eyes for about a second</b> to select it.</p>
      {gaze.calibrated && <p>Looking at: <b>{gaze.quadrant === null ? "–" : QUADRANT_NAMES[gaze.quadrant]}</b></p>}
      {log.length > 0 && <><b>Selected:</b><ol>{log.map((l, i) => <li key={i}>{l}</li>)}</ol></>}
      <GazeQuadrants gaze={gaze} />
      <GazeCalibration gaze={gaze} active={cal} onDone={(r) => { setCal(false); if (r) setResult(r); }} />
      {gaze.status !== "idle" && gaze.status !== "error" && <DistanceTuner gaze={gaze} />}
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
