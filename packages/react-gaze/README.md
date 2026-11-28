# react-gaze-tracker

Webcam eye tracking for React, built on [WebEyeTrack](https://github.com/RedForestAI/WebEyeTrack)
(MIT; MediaPipe face mesh + the BlazeGaze CNN with few-shot on-device personalisation, [paper](https://arxiv.org/abs/2508.19544)).
Everything runs in the browser; video never leaves the device.

On top of WebEyeTrack this package adds a coarse, robust "look at a corner, long-blink to select" interaction:

- **Four-corner calibration** with a pre-flight check (face found, distance), many frames per corner and outlier rejection (WebEyeTrack alone adapts on one click at a time). Four held-out quadrant checks then report how many times the right quadrant was picked (good / ok / poor), with Recalibrate.
- **Quadrant highlight** (`GazeQuadrants`): the quadrant you look at lights up, with hysteresis at the midlines so it doesn't flicker.
- **Long blink to select**: eyes closed for `longBlinkMs` (default 800 ms, natural blinks are < 400 ms) fires `onSelect(quadrant)`, using where you were looking just *before* the lids drooped. Lost faces don't count as blinks.
- **Distance tuner** (`DistanceTuner`): a violin-tuner gauge at the top of the screen — too close / in range / too far, relative to the distance you calibrated at (±15%).
- **Steadier gaze**: One Euro filter + fixation dead-zone on top of WebEyeTrack's Kalman filter.
- Optional `clickRefine` drift correction (each click = "I'm looking here").

```jsx
import { useGaze, GazeCalibration, GazeQuadrants, DistanceTuner, QUADRANT_NAMES } from "react-gaze-tracker";

function App() {
  const gaze = useGaze({ onSelect: (q) => console.log("selected", QUADRANT_NAMES[q]) });
  const [cal, setCal] = useState(false);
  return (
    <>
      <button onClick={async () => { await gaze.start(); setCal(true); }}>Start eye tracking</button>
      <GazeCalibration gaze={gaze} active={cal} onDone={() => setCal(false)} />
      <GazeQuadrants gaze={gaze} labels={["Yes", "No", "Help", "Menu"]} />
      <DistanceTuner gaze={gaze} />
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
