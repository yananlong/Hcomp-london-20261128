<div align="center">

<img src="extension/public/icons/glance.svg" width="96" alt="Glance logo: a paper squircle with a thin ink eye">

# Glance

**Glance lets people use the web with only their eyes and no hands or voice needed.**

A Chrome extension · webcam eye tracking · [H Company Holo](https://hcompany.ai) agents · [Mistral Voxtral](https://mistral.ai) voice

Built at the H Company hackathon in London on 28 November 2026.

</div>

![Glance over a hotel search page. Nine large tiles sit over the page and the one being looked at lifts as a white card. The side panel on the right lists the same nine actions, suggested by Holo.](docs/readme/glance-hero.jpg)

<sub>The page is a made-up demo site. Every overlay and panel image in this README is the real extension code rendered in headless Chrome.</sub>

**Launch film (47 s):** [watch it here](docs/video/glance-launch-16x9.mp4). It's made in Remotion from the real Glance board, in `video/`.

---

## Why we built it

**The problem.** Many people live with severe motor and speech impairments but keep voluntary control of their eye movements and blinking. For them the eyes are often the most dependable way to interact with a computer. Most of the web assumes a mouse, a keyboard or a voice. Booking a room or sending a message takes many precise inputs, so these everyday tasks become slow and tiring, or depend on someone else.

**Our approach.** We turn the webcam a laptop already has into an eye tracker that runs inside the browser. Webcam gaze is coarse so we never ask the eyes to point. The page gets four or nine big tiles and a long blink picks one. H Company's Holo reads the page and suggests what you can do there. When you pick a tile Holo does the work with real clicks and typing. It asks short questions when it needs details and it always asks before it books or buys or sends.

**The result.** Glance is a working Chrome extension. You calibrate once in about 40 seconds. After that a hotel search in Lisbon is a few looks and blinks. You answer the questions Holo asks about dates and guests and budget, you watch every step, and you say Yes or No before anything final.

**The impact.** Glance gives people with limited hand function and speech independent access to the websites they already use. It runs on a standard laptop webcam, with no specialist eye-tracking hardware.

---

## Tech stack

Glance is one Chrome extension. The webcam tells us where you look, the grid turns that into a choice, Holo carries the choice out and Voxtral gives it a voice.

```text
webcam ──► MediaPipe + WebEyeTrack ──► gaze grid + long blink ──► Holo agent ──► clicks and typing in Chrome
               where you look               what you want        how to do it
```

| Part | What it does | Built with |
|---|---|---|
| **Vision** | Finds where you look with the laptop's own webcam. It runs on the laptop, so no video leaves it. | [MediaPipe](https://ai.google.dev/edge/mediapipe) Face Landmarker finds the eyes. [WebEyeTrack](https://github.com/RedForestAI/WebEyeTrack) and its BlazeGaze model turn them into a point on screen, running on TensorFlow.js. |
| **Gaze grid** | Puts 4 or 9 big tiles over the page. Looking at a tile highlights it and a long blink picks it. | A content script that draws in a Shadow DOM. The One Euro filter keeps the gaze steady. |
| **Agent** | Reads the page and suggests what you can do there. When you pick a tile it does the work step by step. | [H Company Holo](https://hcompany.ai) (Holo3.1 by default, Holo4 selectable). It clicks and types through the Chrome DevTools Protocol (`chrome.debugger`). |
| **Voice** | Turns a spoken task into text and reads each step aloud. | [Mistral Voxtral](https://mistral.ai) transcription and text to speech. |
| **App** | The side panel and the extension itself. | React 19, Vite 7 and Chrome Manifest V3. |

The details, with diagrams, are in [Under the hood](#under-the-hood). Credits and licences are in [Stack and credits](#stack-and-credits).

---

## How it works for the user

Four gestures cover everything. A screen never reacts to raw gaze alone.

| Gesture | What it does |
|---|---|
| **Look** | Highlights a tile. Looking never acts. |
| **Long blink** (about 0.4 s) | Arms the tile you are looking at. A second long blink on it runs it. During a run a long blink stops the agent. When Holo asks something it picks the answer. |
| **Double blink** | Shows or hides the tiles so you can read the page. |
| **Triple blink, then speak** | Starts a spoken task. Voxtral transcribes it and Glance reads it back for a Yes or No. |

| | |
|:--|:--|
| <img src="docs/readme/flow-1-calibrate.jpg" alt="Calibration: the page is dimmed and a dot glides along a dotted route"><br>**1 · Calibrate.** A dot holds in the corners and glides along the edges and diagonals for about 40 s. Four quick checks then measure the fit. | <img src="docs/readme/flow-2-look.jpg" alt="The 3 by 3 grid over the page with the middle tile lifted as a white card"><br>**2 · Look.** Nine tiles cover the page. The tile you look at becomes a white lifted card. The tuner in the corner says if you sit too close. |
| <img src="docs/readme/flow-3-arm.jpg" alt="The top-left tile is armed with a sand bar on its left edge and a progress ring"><br>**3 · Arm.** A long blink arms *Book a stay* and Glance reads it aloud. The ring fills while you hold the second long blink that runs it. | <img src="docs/readme/flow-4-ask.jpg" alt="Four answer tiles for the question: what budget per night"><br>**4 · Answer.** Holo asks for missing details with `ask_choice`. The answers become tiles so you pick one with a long blink. |
| <img src="docs/readme/flow-5-run.jpg" alt="The agent cursor with a dark label points at See availability; a status pill at the top shows the current step"><br>**5 · Watch it run.** The tiles step aside. A ghost cursor and a status pill show each action before it happens. A long blink stops it. | <img src="docs/readme/flow-6-confirm.jpg" alt="Yes tiles in the left column and No tiles in the right column"><br>**6 · Confirm.** Before checkout Holo must ask with `ask_user`. Yes is the whole left column and No is the whole right column. |
| <img src="docs/readme/flow-7-done.jpg" alt="The page with a status pill: ready at checkout, stopped before payment"><br>**7 · Done.** Holo reports back in one line. It stops before payment and never types passwords or card details. | <img src="docs/readme/flow-voice.jpg" alt="A listening pill with sound bars showing the transcribed task"><br>**Or say it.** A triple blink opens the microphone. Voxtral writes down the task and Glance asks Yes or No before it runs. |

<details>
<summary><b>The side panel</b> (Holo's suggestions and the run as a chat)</summary>
<br>

| Actions | A run, step by step |
|:--|:--|
| <img src="docs/readme/panel-actions.png" width="360" alt="The side panel with the Eyes card and nine action tiles with keycap numbers"> | <img src="docs/readme/panel-run.png" width="360" alt="The run card shows answered questions as chat bubbles, completed steps with green ticks and a Yes or No question"> |
| Holo suggests 4 or 9 actions for the page in front of you. Each tile is a goal plus a step plan. You can also type or dictate a task. | Your answers are bubbles on the right. Each agent step is a quiet line with a tick. The final question waits for Yes or No by blink or by click. |

</details>

<details>
<summary><b>First run</b> (onboarding in six steps)</summary>
<br>

1. **Keys.** Paste an H Company key and a Mistral key. They are stored only in `chrome.storage.local`.
2. **Camera.** A side panel cannot show the camera prompt so a one-off tab asks for access. A distance meter then helps you sit about an arm's length away.
3. **Calibrate** on the page you have open. A black dot holds and glides and then four checks follow.
4. **Test.** The grid appears and you try a few long blinks.
5. **Try it on Booking.com.** Open the site and run *Find a hotel*, *Book a flight* or *Rent a car*. A *Sign in with Google* helper clicks the Google button and lets you choose the account. You type any password yourself.
6. **Use.** Glance switches Eyes to *Use* and you start.

Voxtral reads every step aloud. The first two lines ship as pre-rendered Voxtral audio so the voice works before you have a key.

</details>

---

## Design language

A calm utility style in the spirit of Taskk, Notion and Apple, in Glance's own palette and the [Inclusive Sans](https://fonts.google.com/specimen/Inclusive+Sans) font.

![Design tokens: canvas, panel, card and ink swatches; green, sand and red meaning colours; type samples; status chips; keycap numbers; status bars; the easing curve](docs/readme/design-tokens.png)

| Token | Value | Used for |
|---|---|---|
| Canvas | `#EDEBE6` | The warm grey ground of the panel and the dimmed page |
| Panel | `#F7F6F3` | Cards on the canvas. Tone separates surfaces, never borders. |
| Card | `#FFFFFF` | The selected tile, lifted with a soft shadow |
| Ink | `#141414` | Primary buttons, your chat bubbles, corner marks, the agent's cursor label |
| Go · yes · done | `oklch(62% .13 155)` | 3 to 4 px status bars and pastel chips only |
| Armed · waiting | `oklch(62% .05 75)` | The sand bar on an armed tile |
| No · stop · error | `oklch(61% .16 27)` | The No column, Stop and errors |
| Motion | `cubic-bezier(.2, .8, .2, 1)` | Every transition. No bounce. Respects `prefers-reduced-motion`. |

![Close-ups of the overlay: a looked-at tile, an armed tile, a Yes tile, the agent status pill, the agent cursor label, the voice pill, the distance tuner and the calibration dot](docs/readme/design-components.png)

### Decisions and why

| Decision | Why |
|---|---|
| Big tiles, 4 or 9 per screen | Webcam gaze is coarse, so we pick between regions and never point at small controls. |
| A long blink picks, not dwell | People blink all the time, so dwell or a normal blink would misfire. A held 0.4 s blink is deliberate. |
| Arm first, then confirm with a second long blink | One stray blink can never run an action. An armed tile disarms itself after 8 s. |
| Yes is the left column and No the right | Left versus right is the most robust split a webcam tracker can make. |
| Holo asks before it books, buys or sends | The person stays in charge of anything that cannot be undone. Passwords and payment details are never typed. |
| Calm and nearly colourless | The overlay sits on someone else's website and the user looks at it all day. |
| The selected tile is a white lifted card, never a coloured ring | Lift and tone read clearly over any page without adding visual noise. |
| Every agent step is shown | A ghost cursor, a status pill and a chat log keep the user in control and able to stop. |
| The tracker runs in the side panel | It survives page navigations and the camera permission is granted once for the extension. |
| Inclusive Sans, small calm type, tiny uppercase labels | A typeface designed for legibility, with hierarchy from weight and size instead of colour. |
| Keycap numbers on panel tiles | Each number maps a panel tile to the same place in the page grid. |

---

## Under the hood

### Architecture

```mermaid
flowchart LR
  subgraph panel["Side panel · React 19 + Vite"]
    cam["Webcam"] --> gaze["react-gaze-tracker<br/>WebEyeTrack · BlazeGaze<br/>MediaPipe WASM"]
    gaze --> app["App.jsx<br/>gesture grammar"]
    app --> sug["suggest.js"]
    app --> agt["agent.js"]
    agt --> cdp["cdp.js"]
    app --> voice["voice.js"]
  end
  subgraph tab["Web page"]
    overlay["content.js<br/>Shadow DOM overlay"]
    site["The website"]
  end
  app -- "grid · gaze · cal · agent status" --> overlay
  overlay -- "page summary" --> app
  cdp -- "chrome.debugger<br/>trusted input + screenshots" --> site
  sug -- "screenshot + page text" --> holo[("H Company Holo")]
  agt -- "function calling" --> holo
  voice -- "speech and dictation" --> vox[("Mistral Voxtral")]
```

- **Side panel.** Runs the camera, the tracker, the gesture logic and every API call. Gaze is mapped to page-viewport fractions so it lines up with the page and not the panel.
- **content.js.** Draws on the page inside a closed Shadow DOM with `pointer-events: none`. The page never restyles the overlay and the agent's clicks pass through it. When the panel closes the overlay clears itself.
- **cdp.js.** A small Playwright-style driver over `chrome.debugger`. CDP input events are trusted so they work on React apps and drag and drop.

### One agent run

```mermaid
sequenceDiagram
  actor U as User
  participant P as Side panel
  participant O as Page overlay
  participant H as Holo
  participant T as Tab via CDP
  U->>P: second long blink on the armed tile
  P->>T: attach chrome.debugger
  loop until answer, Stop or 25 steps
    P->>O: hide overlay for the screenshot
    P->>T: Page.captureScreenshot
    P->>H: task + history + last 3 screenshots + tools
    H-->>P: exactly one tool call
    alt ask_choice
      P->>O: 2 to 4 answers as tiles
      U->>P: long blink on an answer
    else ask_user
      P->>O: Yes column and No column
      U->>P: long blink Yes or No
    else click, type_text, scroll, drag, key, navigate
      P->>O: ghost cursor and label
      P->>T: trusted Input events
    else answer
      P->>O: done status
    end
  end
  P->>T: detach
```

### Gesture grammar

```mermaid
stateDiagram-v2
  [*] --> Looking
  Looking --> Armed: long blink on a tile
  Armed --> Armed: long blink on another tile
  Armed --> Looking: 8 s without a blink
  Armed --> Running: long blink on the same tile
  Running --> Asking: Holo calls ask_choice or ask_user
  Asking --> Running: long blink on an answer
  Running --> Looking: long blink stops it, or Holo answers
  Looking --> Hidden: double blink
  Hidden --> Looking: double blink
  Looking --> Listening: triple blink
  Listening --> ReadBack: Voxtral transcript
  ReadBack --> Running: Yes on the left
  ReadBack --> Looking: No on the right
```

### Calibration pipeline

```mermaid
flowchart TB
  subgraph cap["1 · Capture, about 40 s with narration"]
    direction LR
    a["Face check<br/>steady for 0.8 s"] --> b["Journey<br/>centre and 4 corners held<br/>8 lines traced"] --> c["Clean<br/>held dots keep the most consistent 70%<br/>moving dot labelled 180 ms late"]
  end
  subgraph fit["2 · Fit and measure"]
    direction LR
    d["Fit<br/>WebEyeTrack affine map<br/>runs behind the first check"] --> e["4 held-out checks<br/>quadrant centres"] --> f["Score<br/>good 4 of 4 · ok 3 of 4"] --> g["Track<br/>One Euro filter + dead-zone<br/>cell hysteresis"]
  end
  cap --> fit
```

<details>
<summary><b>Timings and thresholds</b></summary>
<br>

| What | Value | Where |
|---|---|---|
| Long blink | 400 ms, eyes closed with the face in view | `react-gaze/src/index.tsx` |
| Cell used for a blink | Where you looked about 250 ms before the lids started to close | `index.tsx` |
| Armed tile timeout | 8 s | `extension/src/panel/App.jsx` |
| Double blink | Two quick blinks and no third within 750 ms | `App.jsx` |
| Triple blink | Each blink 50 to 350 ms, gaps under 650 ms, all within 1.8 s, then 1.5 s cooldown | `react-gaze/src/blinks.ts` |
| Cell hysteresis | 5% of the screen around the current cell | `calibration.ts` |
| 3 × 3 rows | Top row 40% tall, because gaze estimates sag and looking up is harder | `calibration.ts` |
| Smoothing | One Euro filter plus a 22 px fixation dead-zone scaled to the page width | `filter.ts`, `App.jsx` |
| Calibration holds | 700 ms settle and 900 ms capture per held dot. Checks are 450 + 450 ms. | `index.tsx` |
| Distance tuner | Green within ±15% of the distance you calibrated at | `content.js` |
| Agent | Up to 25 steps, last 3 screenshots kept, rate limits retried with back-off | `agent.js`, `hcompany.js` |

</details>

<details>
<summary><b>Agent tools</b> (function calling, coordinates as integers in 0 to 1000)</summary>
<br>

Follows H Company's [agent-loop guide](https://hub.hcompany.ai/agent-loop) with `tool_choice: "required"` and thinking on.

| Tool | What it does |
|---|---|
| `click` · `double_click` | Trusted mouse events at a point |
| `type_text` | Click a field and insert text, optionally clear it first and press Enter |
| `select_option` | Choose an option in a native `<select>` without opening it |
| `press_key` | Keys and combinations such as `Enter` or `Control+a` |
| `scroll` · `drag` | Wheel events, and press-move-release for sliders or chess moves |
| `navigate` · `go_back` · `wait` | Page navigation and pauses |
| `ask_choice` | A question with 2 to 4 answers. They become tiles and chat chips. Typing works too. |
| `ask_user` | A Yes or No question. The system prompt requires it before booking, buying, sending, submitting or deleting. |
| `answer` | Ends the run with one or two sentences for the user |

Holo also follows a few rules from the system prompt. It asks 3 to 5 short questions on open-ended tasks. It offers a choice between the top results instead of picking for you. It closes cookie banners. It never enters passwords, card details or one-time codes. When a link opens a new tab the agent follows it.

</details>

<details>
<summary><b>How suggestions are made</b></summary>
<br>

1. Wait for the tab to finish loading.
2. `content.js` sends a short summary of what is visible: title, headings, buttons, form fields and viewport text.
3. The panel takes a screenshot with the overlay hidden.
4. Holo returns exactly 4 or 9 actions as structured JSON. Each has a title, a detail, an on-screen anchor, a task, a step plan and optional questions.
5. Tiles whose anchor is not on the page are dropped and replaced with honest generic tiles.

Hand-written presets for a few demo sites act as hints for Holo and as a fallback without a key. `tests/suggest-pages.mjs` runs the same prompt against live pages.

On booking.com the hotel, flight and car tiles run scripted flows from `src/lib/flows.js`. The panel asks each detail itself with fixed options, builds a precise task and plan from the answers, and Holo still asks at the real forks such as which hotel or which fare.

</details>

<details>
<summary><b>Privacy and keys</b></summary>
<br>

| Data | Where it goes |
|---|---|
| Camera frames | Nowhere. Eye tracking runs locally in the side panel. |
| Page screenshots and page text | H Company, only while suggesting actions or running a task |
| Your "About me" profile | H Company, only during a run, to fill forms |
| Spoken audio and narration text | Mistral Voxtral |
| API keys | `chrome.storage.local` in your browser profile, never synced and never in shipped code |

- MV3 forbids remote code, so the MediaPipe WASM, the face model and the BlazeGaze weights are bundled with the extension.
- The test scripts read keys from a git-ignored `.env`. The CRX signing key `key.pem` is git-ignored too.

</details>

<details>
<summary><b>Overlay message protocol</b> (panel to page)</summary>
<br>

| Message | Draws |
|---|---|
| `cal:begin` · `cal:show` · `cal:caption` · `cal:end` | Dimmed page, calibration dot and route, caption |
| `grid` | 2 × 2 or 3 × 3 tiles in `actions`, `test`, `choose` or `confirm` mode |
| `gaze` · `select` | Looked-at tile, blink ring, armed or picked state |
| `agent:cursor` · `agent:status` | Ghost cursor with label, status pill and page edge while running |
| `tuner` · `blinks` · `voice` | Distance gauge, triple-blink dots, listening pill |
| `hide` · `describe` · `ping` | Hide for screenshots, page summary, health check |

</details>

---

## Build it, run it, test it

### Install (no build needed)

1. Unzip [`extension/release/glance.zip`](extension/release/glance.zip).
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and pick the unzipped folder.
4. Pin Glance and click its icon to open the side panel.

Works in Chromium browsers from Chrome 116. You need an H Company key for suggestions and agents and a Mistral key for voice.

### Build from source

```bash
cd extension
npm install
npm run build     # fetches the face model once, then builds dist/ (Load unpacked → dist/)
npm run pack      # build + release/glance.zip and a signed release/glance.crx
```

### Tests

| Test | What it checks | Run |
|---|---|---|
| [`extension/tests/e2e.mjs`](extension/tests/e2e.mjs) | Loads `dist/` in Playwright's Chromium with a fake camera. The gaze model loads under the MV3 CSP, the overlay draws, Holo suggests actions, and a real Holo agent fills in and submits a [sign-up form](extension/tests/fixtures/form.html) after answering Yes. | `npm run build && npm run test:e2e` (needs `HCOMPANY_API_KEY` in `.env`) |
| [`extension/tests/suggest-pages.mjs`](extension/tests/suggest-pages.mjs) | Runs the suggestion prompt on live pages and saves the screenshots | `node tests/suggest-pages.mjs [url …]` |
| [`drafts/gaze-overlay/tests/flow-cdp.mjs`](drafts/gaze-overlay/tests/flow-cdp.mjs) | The earlier answer-board overlay in mouse mode, driven over CDP: look, choose and command | See the header of the file |
| [`packages/react-gaze/test`](packages/react-gaze/test) | Unit tests for calibration maths and the triple-blink detector | `cd packages/react-gaze && npm test` |

### Repository map

| Path | What it is |
|---|---|
| [`extension/`](extension/) | **The submission.** The Chrome MV3 extension. See [`extension/README.md`](extension/README.md). |
| [`packages/react-gaze/`](packages/react-gaze/) | `react-gaze-tracker`, our React hook around WebEyeTrack with calibration, long blink, triple blink and the distance estimate |
| [`packages/glance-ui/`](packages/glance-ui/) | The design system of the earlier full-screen and overlay prototypes, with a live gallery. The gesture grammar started here. |
| [`drafts/`](drafts/) | Earlier prototypes: the full-screen Ask/Tell app, the answer-board overlay and two extension drafts |
| [`demo/`](demo/) | GazeShop, the first demo of the day with YOLO, Holo3 and EyeTrax |
| [`design/`](design/) · [`docs/`](docs/) | Visual explorations, the plan and README images |

### Stack and credits

| | |
|---|---|
| Agents and suggestions | [H Company](https://hcompany.ai) Holo models (Holo3.1 35B-A3B by default, Holo4 selectable) through the OpenAI-compatible Models API |
| Voice | [Mistral Voxtral](https://mistral.ai) text to speech (voice `gb_oliver_neutral`) and transcription |
| Eye tracking | [WebEyeTrack](https://github.com/RedForestAI/WebEyeTrack) by Davalos, Zhang, Goodwin and Biswas (MIT), vendored with BlazeGaze. [MediaPipe](https://ai.google.dev/edge/mediapipe) Face Landmarker and TensorFlow.js. |
| Smoothing | The One Euro filter (Casiez et al., CHI 2012) |
| App | React 19, Vite 7, Chrome Manifest V3 (side panel, `chrome.debugger`, Shadow DOM) |
| Type | Inclusive Sans |

### Team

[Martin He](https://github.com/martin-he543) · [Yanan Long](https://github.com/yananlong) · [Oscar Yarbrough](https://github.com/oscaryarbrough) · [Jakub (Kuba) Jarzebski](https://github.com/qubula)

---

## Limits

- Glance is designed for people with reliable control of eye movement and blinking. We have not yet evaluated it with patients or clinical users.
- People with restricted eye movement, for example vertical movement only, or unreliable blink control would need other selection methods, such as dwell selection or a single switch.
- Webcam gaze is coarse. Glance picks between 4 or 9 regions and cannot point at a single link.
- If you move your head or the window a lot you need to recalibrate. Calibration is lost when the side panel closes because the camera stops with it.
- It works on websites only and not on the rest of the computer. Chrome's own pages and the Web Store cannot be scripted.
- Holo can be slow or wrong on unfamiliar pages. On the free tier rate limits add waits, which the panel shows.
- Screenshots go to H Company and audio goes to Mistral while you use those features.
- It is installed with Load unpacked and is not in the Chrome Web Store yet.

<details>
<summary>Earlier prototype: the full-screen Ask/Tell board</summary>
<br>

Before the extension we built a full-screen board for asking and telling, with a mood model for answers. Its design system lives in [`packages/glance-ui`](packages/glance-ui/) and the app in [`drafts/glance-demo`](drafts/glance-demo/).

| | |
|:--|:--|
| ![The home screen: Ask or Tell](docs/readme/home-screen.png) | ![The Ask screen](docs/readme/ask.png) |
| ![The Tell screen](docs/readme/tell.png) | ![The Me bank of the answer board](docs/readme/me-bank.png) |

</details>

<sub>MIT licensed. See [LICENSE](LICENSE).</sub>
