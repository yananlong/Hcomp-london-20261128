# Glance — eye-tracking UI test

A minimal, working Glance flow on `react-gaze-tracker` (WebEyeTrack), designed around what the tracker
is reliable at: **screen quadrants**. Every screen is a 2 × 2, so every target is a quarter of the screen.
There is no agent and no backend: the message comes from a fixed template.

**Flow:** feeling family → exact feeling → what it's about → review (read aloud) → done.

## Run

```bash
cd packages/react-gaze && npm install      # tfjs + mediapipe for the tracker
cd ../../drafts/glance-demo && npm install
npm run dev                                 # http://localhost:5200
```

The BlazeGaze weights are served from `../gaze-demo/public/web`, so no copy is needed.

### On another computer

1. `git clone` the repo, check out this branch, and run the three commands above. Camera access needs
   `localhost` or HTTPS, so open it **on that computer** at `http://localhost:5200`.
2. Use Chrome, and allow camera access when asked.
3. Calibrate on that machine. Calibration is per person, per screen and per seating position.

## Use

1. Click **Start eye tracking** and follow the calibration journey (about 40 s). Or choose **Use mouse**.
2. Look at a quadrant. It's highlighted, and a bar fills along its bottom. Then choose it in either way:
   - **Hold your gaze**: 1.5 s on the feeling screens, 1.2 s elsewhere.
   - **Close your eyes for 400 ms** (long blink). This uses the quadrant you were looking at just before.
3. Safety rules:
   - Glances away under 250 ms don't reset progress.
   - After a choice there's a 600 ms pause.
   - A dwell can't start again until your gaze has moved about 150 px, so resting your eyes never selects twice.
4. Every choice plays a short sine note for its tile: C major, top-left = C (D top-right, E bottom-left, F bottom-right).
5. Sit about **1 m** from the screen; calibration checks for 80–125 cm.
6. When the eyes are in use, the bar in the header shows head distance. It only shows words when you drift ("Move back", "Move closer").

### Finishing calibration hands-free

On the calibration result screen you can finish without the mouse (both are options on the intro screen, on by default):
**say "done"** (Voxtral speech-to-text, in the chosen language), or **look left or right and blink**. The prompt is read aloud by Voxtral TTS.
Pick the language on the intro screen: English, Français, Español, Deutsch, Italiano, Português (add more in `src/i18n.js`).
Voice needs the local key-holding server (`VOXTRAL_API_KEY` in `.env`); without it the browser voice reads the prompt and the other two ways still work:

```bash
node drafts/chrome-extension/server/index.mjs   # port 8787; vite proxies /api to it
```

Operator keys: **M** mouse ↔ eyes · **C** recalibrate · **F** fullscreen · **R** restart · **D** debug panel
(tracker status, current quadrant, blink progress, calibration score, and time-to-select for every choice).

Preview without a camera: `?screen=family|word|about|review|done`, `?cal=intro|route|result`.

## Colour

Colour is systematic, so it isn't open to interpretation:

- **Hue = quadrant of the mood model.** Each of the four quadrants gets one of the four most universally named colours:
  - **red**: unpleasant, high energy
  - **yellow**: pleasant, high energy
  - **blue**: unpleasant, low energy
  - **green**: pleasant, low energy
- **Depth = intensity.** Within a family, the deepest shade is the strongest word.

| | Strong | Medium | Mild |
|---|---|---|---|
| Red | Angry | Stressed | Frustrated |
| Yellow | Excited | Delighted | Happy |
| Blue | Sad | Disappointed | Fed up |
| Green | Grateful | Content | Calm |

Every text/background pair is at least 4.5:1, which is AAA for large text. Most pairs are 7:1 or better.
