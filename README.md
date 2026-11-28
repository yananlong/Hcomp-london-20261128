Our grand idea
## Setup
Copy `.env.example` to `.env` and set `HCOMPANY_API_KEY` (create one at https://platform.hcompany.ai/settings/api-keys). `.env` is gitignored.


## Run it
Everything lives in `chrome-extension/` (secrets stay in the repo-root `.env`).
```
cd chrome-extension
npm install
npm run dev          # local server (:8787, holds the API keys) + standalone React app (http://localhost:5173)
npm run build:ext    # -> dist-ext/  (Chrome: chrome://extensions → Developer mode → Load unpacked → dist-ext)
npm run watch:ext    # rebuild on change, then hit reload on the extension card
```
- `server/index.mjs` — proxies H Company vision, Voxtral TTS/STT, Zendesk. Add `VOXTRAL_API_KEY` to `.env` for Voxtral (browser voice is the fallback).
- `src/overlay/` — the overlay UI (Shadow DOM). Used by both the standalone page and the extension.
- `src/ext/` + `extension/manifest.json` — content script, service worker, manifest.
- `src/lib/friction.js` — friction heuristics (rage clicks, dwell, re-entry, validation errors, erratic cursor). Gaze is not implemented yet; a gaze source can emit into the same detector.
