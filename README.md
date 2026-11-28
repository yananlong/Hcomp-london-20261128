# Glance

Use the web with your eyes, and say it in your own words.

![Glance answer board over a website](docs/readme/hero.png)

## The problem

Motor neurone disease takes away movement and often speech. The eyes keep working long after the hands and voice have gone. For many people with MND the web is how life still gets done. They shop and book and ask for help online.

Tools that let you use a computer with your eyes cost thousands of pounds and need a special setup. Tools that help people communicate often speak for them. They suggest whole sentences the person never chose.

## Our approach

Glance tracks your eyes with WebEyeTrack. It is an eye-tracking model that runs inside the browser and works with any webcam. The video never leaves your computer. Webcam tracking is less precise than dedicated hardware, so we designed for that. Every screen is a grid of nine large cells and there are only three gestures. Looking highlights. A long blink chooses. A double blink runs a command such as hide or switch.

The actions on the page are done by Holo, the web agent from H Company. You ask for something and Holo carries it out in the browser. It shows every step and stops when you tell it to. When Glance helps with a message it only uses facts from the page and words you picked yourself.

## The result

Glance turns any laptop into a computer you can use with your eyes. It is a Chrome extension. Anyone with a webcam can install it in a minute and use it on the websites they already use. A board of nine answers sits over the page. You can ask Holo to do something and watch it happen. You can tell people what you mean in your own words. A double blink hides the board when you want to read.

## The impact

Eye-gaze control has been out of reach for most of the people who need it. Glance puts it on the laptop they already own. It costs nothing to install and works the day someone needs it instead of after a long wait for specialist equipment.

Up to 5,000 adults live with MND in the UK at any one time. Many more lose movement or speech through stroke, cerebral palsy or spinal injury. For them the web becomes usable again. They can order the shopping, sort out a refund or message a friend without asking someone else to do it for them. And when they speak through Glance the words are their own.

![The home screen: Ask or Tell](docs/readme/home-screen.png)

![The Ask screen](docs/readme/ask.png)

![The Tell screen](docs/readme/tell.png)

![The Me bank of the answer board](docs/readme/me-bank.png)

## How you use it

Every surface uses the same three gestures. A screen never reads raw gaze.

| Gesture | Meaning | You see | Mouse fallback |
|---|---|---|---|
| **Look** | Highlight only. It never acts. | The soft light, and the target lifts | Hover |
| **Long blink** (≥ 400 ms) | **Choose** what you are looking at | A bar fills along the bottom of the target | Click |
| **Double blink** (two short blinks within 700 ms) | **Command**: navigate, hide or show | A **••** tab on that target | Double-click |
| Dwell (hold your gaze) | Also **choose**, but only where dwell is on | The same bar | Rest the pointer |

The nine cells of the 3 × 3 board always mean the same thing:

```
 0 Back*      1            2
 3 •• prev    4            5 •• next
 6 •• Ask     7 •• Hide/Show 8 •• Tell
```

Back is top-left. Ask is bottom-left and Tell is bottom-right on every screen.

## Principles

- Never put words in the user's mouth.
- Facts come only from the page or from the user's choices.
- The user stays in control: Stop is always there, and every command can be undone.
- The agent's progress is visible.
- Built for imprecise eyes, with a mouse fallback.
- Accessibility first: whole-cell targets on a 3 × 3 grid, labels 30–50 px, contrast at least 4.5:1, and nothing moves under `prefers-reduced-motion`.

## Design decisions (visual)

- The 3 × 3 grid was chosen over 2 × 2 after testing. The 2 × 2 layout is kept for comparison.
- Back is top-left. Ask is bottom-left and Tell is bottom-right on every screen.
- Utility-window minimalism (Muji / Swiss): solid surfaces, never translucent, so the page never shows through text; 1 px hairlines; a 2 px ink ring on the looked-at target; small radii; Inclusive Sans.
- Colour comes only from the mood model. Answer rows are green (positive), sand (neutral) and red (negative), and the ↑ – ↓ marks repeat the meaning, so colour is never the only signal. Feelings have their own hues. The soft pink/lilac gaze glow is the only colour without meaning.
- Springy, calm motion. Only state changes move.

## Design decisions (technical)

- One design-system package, `glance-ui`, serves the full-screen app, the overlay and the extension. New features compose its components; they do not write CSS.
- Gaze runs in the browser via WebEyeTrack (`react-gaze-tracker`). No video leaves the machine; there is no server-side video.
- Blinks: a long blink (≥ 400 ms) chooses. A double blink (two short blinks within 700 ms) runs the •• command.
- Safety timings:
  - a 250 ms grace period, so a glance away does not reset progress
  - a 600 ms pause after any action
  - blinks act on whatever was looked at within the last 1.5 s
  - 8 % hysteresis between cells
- Dwell is off over websites, so you can read the page behind the board.
- The extension mounts in a Shadow DOM, so host pages and Glance never restyle each other.
- The agent contract is suggest / draft / run: the agent suggests, drafts the words, and runs only after the user confirms.
- The API key stays on the server and is never in browser code.

## Repository map

| Path | What it is |
|---|---|
| `packages/glance-ui` | The design system: gesture grammar, grid primitives, the Ask/Tell flow and the overlay. One package for every Glance surface. |
| `packages/react-gaze` | `react-gaze-tracker`: a React hook (`useGaze`, `onBlink`, `longBlinkMs`) for webcam eye tracking via WebEyeTrack, with guided calibration. |
| `drafts/glance-demo` | The full-screen Ask/Tell demo app, wired to the gaze tracker with a mouse fallback. |
| `drafts/gaze-overlay` | The 3 × 3 answer board floating over a stand-in page, with double-blink commands. |
| `drafts/glance-extension` | The Chrome extension (Manifest V3) that mounts the answer board over any website in a Shadow DOM. |

## Glance extension (eyes-only browsing with H Company agents)
[`extension/`](extension/) is a Chromium side-panel extension: gaze calibration, 4 or 9 Holo-suggested actions picked with a long blink, Holo agents that act on the page, and Voxtral narration. To install, unzip [`extension/release/glance.zip`](extension/release/glance.zip) and use **Load unpacked**. See [extension/README.md](extension/README.md).

## Run it

Full-screen demo:

```bash
cd packages/react-gaze && npm install
cd ../../drafts/glance-demo && npm install && npm run dev    # http://localhost:5200
```

Overlay demo:

```bash
cd packages/react-gaze && npm install
cd ../../drafts/gaze-overlay && npm install && npm run dev   # http://localhost:5210
```

Chrome extension:

```bash
cd drafts/glance-extension
npm install
npm run build          # writes dist/
```

Then in Chrome: `chrome://extensions` → enable **Developer mode** → **Load unpacked** → select `drafts/glance-extension/dist`.

Use Chrome and allow camera access; the camera needs `localhost` or HTTPS. For the spoken prompts in the full-screen demo, copy `.env.example` to `.env`, set your API keys, and run the local key-holding server (`node drafts/chrome-extension/server/index.mjs`, port 8787). Without it, the browser voice is the fallback.

## What's next / limits

- Not yet tested with people who have MND.
- Eye tracking is not wired into the extension yet; the board currently runs in mouse mode there.
- The answer-bank wording is a draft.
