# Glance — eye-tracking UI test

A minimal, working version of the Glance flow (design v2: `design/glance-visual-v2.html`), wired to
`react-gaze-tracker` (WebEyeTrack). Use it to find out how usable the Feeling Map and the big targets are
with real webcam eye tracking. There is no agent and no backend: the message is built from a fixed template.

Flow: **Feeling Map (4 × 3)** → **What it's about** → **Review** (read aloud) → **Done**.

## Run

```bash
cd packages/react-gaze && npm install      # tfjs + mediapipe for the tracker
cd ../../drafts/glance-demo && npm install
npm run dev                                 # http://localhost:5200
```

The BlazeGaze weights are served from `../gaze-demo/public/web` (no copy needed).

## Use

1. **Start eye tracking**, then follow the calibration dots (about 35 s). Or choose **Use mouse**.
2. Look at a region and hold your gaze. A bar fills along the bottom and the region is chosen when the bar is full.
   - Map: 1.5 s. Everything else: 1.2 s.
   - Glances under 250 ms away don't reset progress.
   - After a choice there's a 600 ms pause, and your gaze must move about 150 px before anything else can be chosen. Resting your eyes never selects twice.
3. Clicking a region also chooses it (for the operator).

Operator keys: **M** mouse ↔ eyes · **C** recalibrate · **F** fullscreen · **R** restart · **D** debug panel
(tracker status, calibration error in px, and time-to-select for every choice).

`?screen=map|about|review|done` jumps straight to a screen in mouse mode.

## Sizing

Webcam gaze error is roughly ±100 px, so every target is at least 1.5× that:

| Element | Size at 1440 × 900 |
|---|---|
| Map regions | ~348 × 262 |
| Option cards | ~448 × 560 |
| Back | 448 × 184 |
| Review buttons | 276 px tall |
