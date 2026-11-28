import { useState } from "react";
import { SIGN_IN } from "../lib/flows.js";
import { PRERENDERED } from "../lib/lines.js";
import { Say, DistanceMeter, Segmented, GridGlyph } from "./ui.jsx";

export const DEMO_SITES = [
  { url: "https://www.booking.com/", label: "🏨 Booking.com" },
  { url: "https://www.chess.com/play/computer", label: "♟️ Chess.com" },
  { url: "https://web.whatsapp.com/", label: "💬 WhatsApp Web" },
  { url: "https://www.encodeclub.com/", label: "📝 Encode Club" },
];

const STEPS = ["welcome", "keys", "camera", "calibrate", "test", "demo", "done"];

const LINES = {
  welcome: PRERENDERED.welcome,
  keys: PRERENDERED.keys,
  camera: "Next, I need your camera. Video never leaves this computer: the eye tracker runs right here in the browser. Sit about an arm's length from the screen with your face in good light. The meter turns green when you're in range.",
  calibrate: "Now let's calibrate on this page. A black dot will rest in the corners and glide along the edges. Follow it with your eyes and keep your head still. It takes about forty seconds.",
  test: "Let's test it. Look at any tile on the page and it lights up. To select it, close your eyes for about half a second, then open them.",
  demo: "Now let's try it for real on Booking.com. Open it, and if you're not signed in I can start a Google sign-in for you. I never type your password: you do that part. Then pick Find a hotel, Book a flight or Rent a car, and answer my questions.",
  done: "You're all set. Choose four or nine actions. Look at one and do a long blink to pick it, then blink again to start. While an agent works, a long blink stops it.",
};

export function Onboarding({ s, update, gaze, ctl }) {
  const [i, setI] = useState(0);
  const step = STEPS[i];
  const next = () => setI((v) => Math.min(STEPS.length - 1, v + 1));
  const back = () => setI((v) => Math.max(0, v - 1));
  const [keys, setKeys] = useState({ hKey: s.hKey, mistralKey: s.mistralKey });

  let line = LINES[step];
  if (step === "calibrate" && ctl.calResult) {
    const r = ctl.calResult;
    line = r.quality === "poor"
      ? `That was a bit shaky: ${r.hits} of ${r.total} checks landed. Try sitting still and recalibrating, or carry on.`
      : `Calibration ${r.quality}: ${r.hits} of ${r.total} checks landed. Nice work.`;
  }

  return (
    <div className="glass card">
      <div className="steps" aria-label={`Step ${i + 1} of ${STEPS.length}`}>{STEPS.map((x, k) => <i key={x} className={k <= i ? "on" : ""} />)}</div>

      {step === "welcome" && (
        <div className="hero">
          <div className="orb" />
          <h1>Browse with your eyes</h1>
          <p className="lead">Calibrate once, then pick one of 4 or 9 suggested actions with a look and a long blink. H Company's Holo agents do the clicking for you.</p>
        </div>
      )}

      {step === "keys" && (
        <>
          <h2>Connect the models</h2>
          <label className="field-label" htmlFor="hk">H Company API key (Holo agents)</label>
          <input id="hk" className="input" type="password" autoComplete="off" placeholder="from platform.hcompany.ai → API keys" value={keys.hKey} onChange={(e) => setKeys({ ...keys, hKey: e.target.value.trim() })} />
          <label className="field-label" htmlFor="mk">Mistral API key (Voxtral voice + dictation)</label>
          <input id="mk" className="input" type="password" autoComplete="off" placeholder="from console.mistral.ai → API keys" value={keys.mistralKey} onChange={(e) => setKeys({ ...keys, mistralKey: e.target.value.trim() })} />
          <p className="muted">Stored only in this browser profile (chrome.storage.local). Without a Mistral key I stay silent after this screen.</p>
        </>
      )}

      {step === "camera" && (
        <>
          <h2>Turn on eye tracking</h2>
          <p className="lead">Status: <b>{gaze.status === "loading" ? `loading ${gaze.progress}…` : gaze.status}</b></p>
          {(gaze.status === "idle" || gaze.status === "error") && <button className="btn primary" onClick={ctl.startCamera}>Turn on camera</button>}
          {gaze.error && <p className="err">{String(gaze.error.message || gaze.error)}</p>}
          {ctl.camError && <p className="err">{ctl.camError}</p>}
          {(gaze.status === "ready" || gaze.status === "tracking") && <DistanceMeter distance={gaze.distance} />}
        </>
      )}

      {step === "calibrate" && (
        <>
          <h2>Calibrate</h2>
          {!ctl.pageOk && (
            <>
              <p className="lead">Calibration runs on a web page. Open one to begin:</p>
              <div className="quickgo">{DEMO_SITES.map((d) => <button key={d.url} className="btn small" onClick={() => ctl.openSite(d.url)}>{d.label}</button>)}</div>
            </>
          )}
          {ctl.pageOk && !ctl.calibrating && (
            <div className="row">
              <button className="btn primary" onClick={ctl.calibrate}>{ctl.calResult ? "Recalibrate" : "Start calibration"}</button>
              {ctl.calResult && <span className={`chip ${ctl.calResult.quality === "poor" ? "warn" : "ok"}`}><span className="led" />{ctl.calResult.hits}/{ctl.calResult.total} · {ctl.calResult.quality}</span>}
            </div>
          )}
          {ctl.calibrating && <p className="lead"><span className="chip live"><span className="led" />Calibrating</span> Follow the dot on the page…</p>}
          {ctl.calError && <p className="err">{ctl.calError}</p>}
        </>
      )}

      {step === "test" && (
        <>
          <h2>Test it</h2>
          <p className="lead">Looking at: <b>{gaze.quadrant == null ? "–" : ctl.actions[gaze.quadrant]?.title ?? `cell ${gaze.quadrant + 1}`}</b></p>
          <div className="row" style={{ marginBottom: 6 }}>
            <Segmented label="Grid size" value={s.grid} onChange={(g) => update({ grid: g })} options={[{ value: 2, label: <><GridGlyph n={2} /> 4</> }, { value: 3, label: <><GridGlyph n={3} /> 9</> }]} />
            <span className="muted">Selections: <b>{ctl.testHits}</b></span>
          </div>
          {!gaze.calibrated && <p className="err">Not calibrated yet. Go back a step.</p>}
        </>
      )}

      {step === "demo" && (
        <>
          <h2>Try it on Booking.com</h2>
          <p className="lead">Open Booking.com, sign in if you aren't already, then run a booking. I'll ask you each detail one by one, and stop before any payment.</p>
          <div className="row" style={{ marginBottom: 8 }}>
            <button className="btn primary" onClick={() => ctl.openSite("https://www.booking.com/")}>Open Booking.com</button>
            <button className="btn" disabled={!ctl.pageOk || ctl.running} onClick={() => ctl.runAction(SIGN_IN)}>Sign in with Google</button>
          </div>
          <p className="muted">Sign-in opens Booking.com's Google button and lets you choose your account. Passwords and codes are always typed by you, never by the agent.</p>
          {!s.hKey && <p className="err">Add your H Company key in Settings (⚙) to run the agent.</p>}
          {ctl.runCard}
          <div className="quickgo" style={{ marginTop: 8 }}>
            {ctl.actions.filter((a) => a.flow).map((a) => <button key={a.title} className="btn small" disabled={ctl.running} onClick={() => ctl.runAction(a)}>{a.emoji} {a.title}</button>)}
          </div>
        </>
      )}

      {step === "done" && (
        <div className="hero">
          <div className="orb" />
          <h1>You're ready</h1>
          <p className="lead">Look and long-blink to pick, blink again to go. Long-blink while an agent runs to stop it.</p>
        </div>
      )}

      <Say text={line} muted={s.muted} />

      <div className="row" style={{ justifyContent: "space-between", marginTop: 6 }}>
        {i > 0 ? <button className="btn small" onClick={back}>Back</button> : <span />}
        <div className="row">
          {step !== "done" && step !== "welcome" && <button className="btn small" onClick={next}>Skip</button>}
          {step === "welcome" && <button className="btn primary" onClick={next}>Get started</button>}
          {step === "keys" && <button className="btn primary" onClick={async () => { await update(keys); next(); }}>Continue</button>}
          {step === "camera" && <button className="btn primary" disabled={gaze.distance.status === "no-face"} onClick={next}>Continue</button>}
          {step === "calibrate" && <button className="btn primary" disabled={!ctl.calResult || ctl.calibrating} onClick={() => { ctl.setMode("test"); next(); }}>Continue</button>}
          {step === "test" && <button className="btn primary" onClick={next}>Looks good</button>}
          {step === "demo" && <button className="btn primary" disabled={ctl.running} onClick={next}>Continue</button>}
          {step === "done" && <button className="btn primary" onClick={() => { ctl.setMode(gaze.calibrated ? "control" : "off"); update({ onboarded: true }); }}>Start using Glance</button>}
        </div>
      </div>
    </div>
  );
}
