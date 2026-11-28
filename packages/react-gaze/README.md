# react-gaze-tracker

Webcam eye tracking for React. A thin hook + calibration component over
[`@saccadejs/core`](https://www.npmjs.com/package/@saccadejs/core) (MediaPipe face landmarks → ONNX eye model → ridge calibration).

**Why not WebGazer.js?** WebGazer is GPL-3.0 (copyleft) and, as of Feb 2026, no longer maintained. `@saccadejs/core` is MIT, maintained, and reports roughly half WebGazer's error in its validation study.

```jsx
import { useGaze, GazeCalibration } from "react-gaze-tracker";

function App() {
  const gaze = useGaze({ onGaze: ({ x, y }) => console.log(x, y) });
  const [cal, setCal] = useState(false);
  return (
    <>
      <button onClick={async () => { await gaze.start(); setCal(true); }}>Start eye tracking</button>
      <GazeCalibration gaze={gaze} active={cal} onDone={() => setCal(false)} />
      {gaze.gaze && <div>gaze: {gaze.gaze.x.toFixed(2)}, {gaze.gaze.y.toFixed(2)}</div>}
    </>
  );
}
```

Needs HTTPS (or localhost) for camera access. The ~20 MB model loads from jsDelivr by default; self-host via `useGaze({ tracker: { assets } })`.
