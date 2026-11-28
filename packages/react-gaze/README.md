# react-gaze-tracker

Webcam eye tracking for React, built on [WebEyeTrack](https://github.com/RedForestAI/WebEyeTrack)
(MIT; MediaPipe face mesh + the BlazeGaze CNN with few-shot on-device personalisation, [paper](https://arxiv.org/abs/2508.19544)).
Everything runs in the browser; video never leaves the device.

On top of WebEyeTrack this package adds:

- **Guided calibration**: pre-flight check (face found, distance), 13 targets with a shrinking-ring cue, *many frames per target* with outlier rejection (WebEyeTrack alone adapts on one click at a time).
- **Measured accuracy**: after fitting, 5 held-out validation points give an error in px / % of screen and a good / ok / poor verdict, with Recalibrate.
- **Steadier cursor**: One Euro filter + fixation dead-zone on top of WebEyeTrack's Kalman filter; blinks and lost faces hold the last point.
- Optional `clickRefine` drift correction (each click = "I'm looking here").

```jsx
import { useGaze, GazeCalibration } from "react-gaze-tracker";

function App() {
  const gaze = useGaze({ smoothing: { minCutoff: 0.5, beta: 0.004, deadzonePx: 22 } });
  const [cal, setCal] = useState(false);
  return (
    <>
      <button onClick={async () => { await gaze.start(); setCal(true); }}>Start eye tracking</button>
      <GazeCalibration gaze={gaze} active={cal} onDone={(result) => setCal(false)} />
      {gaze.gaze && <div>gaze: {gaze.gaze.x.toFixed(2)}, {gaze.gaze.y.toFixed(2)}</div>}
    </>
  );
}
```

Setup:

- Serve the BlazeGaze weights at `<base>/web/model.json` (copy `web/` from WebEyeTrack's
  `js/examples/minimal-example/public/web`, ~660 KB), or pass `modelBaseUrl`.
- Needs HTTPS (or localhost) for camera access.
- The package ships TypeScript source (`exports` → `src/index.tsx`); your bundler (Vite etc.) compiles it.
  WebEyeTrack's source is vendored in `src/vendor/webeyetrack` (see its README for the pinned commit).
- Inference runs on the main thread: MediaPipe's loader does not work inside ES-module workers.

Tuning: lower `minCutoff` / larger `deadzonePx` = steadier but laggier; raise `beta` for faster response to real eye movements.
