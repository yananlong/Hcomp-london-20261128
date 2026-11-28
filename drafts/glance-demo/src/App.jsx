import { useEffect, useMemo, useRef, useState } from "react";
import { useGaze } from "react-gaze-tracker";
import { FAMILIES, TOPICS, compose } from "./content.js";
import { Target, useDwellEngine } from "./dwell.jsx";
import { initialLang, saveLang } from "./i18n.js";
import { Calibration, DistanceMeter, CAL_PREVIEW } from "./Calibration.jsx";

// ?cal=intro|route|result renders a calibration screen with stand-in data (no camera needed).
const calPreview = CAL_PREVIEW[new URLSearchParams(location.search).get("cal")];
const PREVIEW_GAZE = { face: { found: true, distance: 58 }, gaze: { x: 0.36, y: 0.62 }, waitForFace: async () => false, calibrate: async () => { throw new Error("preview"); } };

// Every screen is a 2 × 2 of screen quadrants (0 TL, 1 TR, 2 BL, 3 BR): the tracker is reliable at that size.
const STEP = { family: 0, word: 0, about: 1, review: 2, done: 3 };
const STALE_MS = 300; // ignore gaze older than this (blinks, lost face) so dwell pauses instead of firing

const Arrow = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
);
const Again = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7" /></svg>
);
const Check = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
);

const Back = ({ onSelect }) => (
  <Target q="0" className="back q0" onSelect={onSelect}><span className="lbl"><Arrow />Back</span></Target>
);

export default function App() {
  // ---- pointer sources -------------------------------------------------------------------
  const gazeRef = useRef(null);
  const mouseRef = useRef(null);
  const quadRef = useRef(null);
  const blinkRef = useRef({ q: null, p: 0 });
  const modeRef = useRef("mouse");
  const [mode, setModeState] = useState("mouse");
  const setMode = (m) => { modeRef.current = m; setModeState(m); };

  const selectRef = useRef(() => {});
  const calBlinkRef = useRef(null); // set by the calibration result screen: a long blink finishes it
  const [lang, setLangState] = useState(initialLang);
  const setLang = (l) => { setLangState(l); saveLang(l); };
  const gaze = useGaze({
    onGaze: (p) => { gazeRef.current = { x: p.x, y: p.y, t: performance.now() }; },
    onSelect: (q) => {
      if (calBlinkRef.current) calBlinkRef.current(q);
      else if (modeRef.current === "eyes") selectRef.current(q);
    },
    longBlinkMs: 400, // long enough that a natural blink never selects
    sound: false,     // the dwell engine plays the tile's note itself (dwell and blink both end in fire())
  });
  useEffect(() => { quadRef.current = gaze.quadrant; }, [gaze.quadrant]);
  useEffect(() => { blinkRef.current = { q: gaze.quadrant, p: gaze.blinkProgress }; }, [gaze.quadrant, gaze.blinkProgress]);

  const src = useRef(null);
  src.current = {
    getPoint: () => {
      if (modeRef.current === "mouse") return mouseRef.current;
      const g = gazeRef.current;
      return g && performance.now() - g.t < STALE_MS ? g : null;
    },
    getQuadrant: () => (modeRef.current === "eyes" ? quadRef.current : null),
    getBlink: () => (modeRef.current === "eyes" ? blinkRef.current : null),
  };
  const engine = useDwellEngine(src);
  selectRef.current = engine.selectQuadrant;

  useEffect(() => {
    const move = (e) => { mouseRef.current = { x: e.clientX, y: e.clientY }; };
    const leave = () => { mouseRef.current = null; };
    addEventListener("mousemove", move);
    document.addEventListener("mouseleave", leave);
    return () => { removeEventListener("mousemove", move); document.removeEventListener("mouseleave", leave); };
  }, []);

  // ---- calibration -------------------------------------------------------------------------
  const [cal, setCal] = useState(false);
  const [wantCal, setWantCal] = useState(false);
  const [calResult, setCalResult] = useState(null);
  useEffect(() => {
    if (wantCal && gaze.status === "ready") { setWantCal(false); setCal(true); }
    if (gaze.status === "error") setWantCal(false);
  }, [wantCal, gaze.status]);

  // ---- flow ------------------------------------------------------------------------------
  // ?screen=family|word|about|review|done jumps straight to a screen (mouse mode) for quick testing.
  const jump = new URLSearchParams(location.search).get("screen");
  const [screen, setScreen] = useState(STEP[jump] !== undefined ? jump : "start");
  const [family, setFamily] = useState(jump ? FAMILIES[0] : null);
  const [feeling, setFeeling] = useState(jump ? FAMILIES[0].words[2] : null);
  const [topic, setTopic] = useState(jump ? TOPICS[0] : null);
  const [variant, setVariant] = useState(0);
  const [debug, setDebug] = useState(false);
  const [log, setLog] = useState([]);
  const enteredAt = useRef(performance.now());
  useEffect(() => { enteredAt.current = performance.now(); }, [screen, variant]);

  const record = (choice) =>
    setLog((l) => [{ screen, choice, ms: Math.round(performance.now() - enteredAt.current), mode: modeRef.current }, ...l].slice(0, 10));
  const restart = () => { setFamily(null); setFeeling(null); setTopic(null); setVariant(0); setScreen("family"); };

  // ---- keys (operator) ---------------------------------------------------------------------
  useEffect(() => {
    const onKey = (e) => {
      const k = e.key.toLowerCase();
      if (k === "m") setMode(modeRef.current === "mouse" && gaze.calibrated ? "eyes" : "mouse");
      else if (k === "d") setDebug((d) => !d);
      else if (k === "c" && gaze.status !== "idle" && gaze.status !== "loading") setCal(true);
      else if (k === "f") document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
      else if (k === "r" && screen !== "start") restart();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [gaze.calibrated, gaze.status, screen]);

  // ---- read the message aloud on review -----------------------------------------------------
  const [speaking, setSpeaking] = useState(false);
  const message = useMemo(() => (feeling && topic ? compose(feeling.word, topic.id, variant) : null), [feeling, topic, variant]);
  useEffect(() => {
    if (screen !== "review" || !message || !("speechSynthesis" in window)) return;
    const u = new SpeechSynthesisUtterance(message.text);
    u.rate = 0.95;
    u.onstart = () => setSpeaking(true);
    u.onend = u.onerror = () => setSpeaking(false);
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
    return () => { speechSynthesis.cancel(); setSpeaking(false); };
  }, [screen, message?.text]);

  const Feel = ({ f }) => <span className="chip" style={{ background: f.color, color: f.text }}>{f.word}</span>;
  const Mark = ({ m, f }) => <>{m.before}<mark style={{ background: f.color, color: f.text }}>{m.word}</mark>{m.after}</>;

  // ---- screens ------------------------------------------------------------------------------
  let body = null;

  if (screen === "start") {
    const loading = gaze.status === "loading" || wantCal;
    body = (
      <div className="start">
        <div className="start-brand"><span className="eye" />glance</div>
        <div className="start-actions">
          <button className="target go" disabled={loading}
            onClick={() => { if (gaze.status === "ready" || gaze.status === "tracking") setCal(true); else { setWantCal(true); gaze.start(); } }}>
            {loading ? (gaze.progress === "model" ? "Loading model…" : "Starting camera…") : "Start eye tracking"}
          </button>
          <button className="target" onClick={() => { setMode("mouse"); setScreen("family"); }}>Use mouse</button>
        </div>
        {gaze.error && <p className="error">{String(gaze.error.message || gaze.error)}</p>}
      </div>
    );
  }

  // 1a. Feeling family: the four quadrants of the circumplex, each listing its three words.
  if (screen === "family") {
    body = (
      <div className="quad">
        {FAMILIES.map((f) => (
          <Target key={f.id} q={String(f.q)} dwell={1500} className={`fam q${f.q}`} style={{ "--c": f.base, "--l": f.light }}
            aria-label={f.words.map((w) => w.word).join(", ")}
            onSelect={() => { record(f.id); setFamily(f); setScreen("word"); }}>
            <ul className="fam-words">
              {f.words.map((w) => <li key={w.word}><i style={{ background: w.color }} />{w.word}</li>)}
            </ul>
          </Target>
        ))}
      </div>
    );
  }

  // 1b. The exact word: Back + the family's three words, each in its own shade.
  if (screen === "word" && family) {
    body = (
      <div className="quad">
        <Back onSelect={() => { record("back"); setScreen("family"); }} />
        {family.words.map((w, i) => (
          <Target key={w.word} q={String(i + 1)} dwell={1500} className={`word q${i + 1}`} style={{ background: w.color, color: w.text }}
            onSelect={() => { record(w.word); setFeeling(w); setScreen("about"); }}>
            <span className="word-label">{w.word}</span>
          </Target>
        ))}
      </div>
    );
  }

  // 2. What it's about: Back + three options from the page.
  if (screen === "about" && feeling) {
    body = (
      <div className="titled">
        <h1 className="title"><Feel f={feeling} /> about…</h1>
        <div className="quad">
          <Back onSelect={() => { record("back"); setScreen("word"); }} />
          {TOPICS.map((t, i) => (
            <Target key={t.id} q={String(i + 1)} className={`opt q${i + 1}`}
              onSelect={() => { record(t.label); setTopic(t); setVariant(0); setScreen("review"); }}>
              <h2>{t.label}</h2><p>{t.fact}</p>
            </Target>
          ))}
        </div>
      </div>
    );
  }

  // 3. Review: Back | message, Again | Use this.
  if (screen === "review" && message) {
    body = (
      <div className="quad">
        <Back onSelect={() => { record("back"); setScreen("about"); }} />
        <div className="msg q1">
          <p className="text"><Mark m={message} f={feeling} /></p>
          <div className={`wave ${speaking ? "on" : ""}`} aria-hidden="true"><i /><i /><i /><i /><i /></div>
        </div>
        <Target q="2" className="again q2" onSelect={() => { record("again"); setVariant((v) => v + 1); }}><span className="lbl"><Again />Again</span></Target>
        <Target q="3" className="go q3" onSelect={() => { record("use this"); setScreen("done"); }}><span className="lbl"><Check />Use this</span></Target>
      </div>
    );
  }

  if (screen === "done" && message) {
    body = (
      <div className="quad">
        <div className="done-top">
          <div className="done-msg"><span className="tick"><Check /></span>Done</div>
          <p className="text small"><Mark m={message} f={feeling} /></p>
        </div>
        <Target q="2 3" className="again done-again" onSelect={() => { record("start again"); restart(); }}><span className="lbl"><Again />Start again</span></Target>
      </div>
    );
  }

  const step = STEP[screen] ?? -1;

  return (
    <div className={`app ${debug ? "debug" : ""}`}>
      <header className="head">
        {screen !== "start" && <div className="brand"><span className="eye" />glance</div>}
        {screen !== "start" && mode === "eyes" && <DistanceMeter distance={gaze.distance} />}
        {screen !== "start" && (
          <div className="head-right">
            <span className="mode">{mode === "eyes" ? "Eyes" : "Mouse"}</span>
            <div className="progress">{[0, 1, 2, 3].map((i) => <i key={i} className={i <= step ? "d" : ""} />)}</div>
          </div>
        )}
      </header>

      <main className="body">{body}</main>

      <div ref={engine.lightRef} className="light" aria-hidden="true" />

      {calPreview && <Calibration gaze={PREVIEW_GAZE} active preview={calPreview} lang={lang} onDone={() => {}} />}
      <Calibration gaze={gaze} active={cal} lang={lang} setLang={setLang} blinkRef={calBlinkRef}
        onDone={(r) => {
          setCal(false);
          if (r) { setCalResult(r); setMode("eyes"); if (screen === "start") setScreen("family"); }
        }} />

      {debug && (
        <aside className="debug-panel">
          <div><b>Mode</b> {mode} · <b>Tracker</b> {gaze.status}{gaze.face.found ? ` · face ${Math.round(gaze.face.distance)} cm` : " · no face"}</div>
          <div><b>Quadrant</b> {gaze.quadrant ?? "–"} · <b>Blink</b> {Math.round(gaze.blinkProgress * 100)}%</div>
          {calResult && <div><b>Calibration</b> {calResult.hits}/{calResult.total} quadrants ({calResult.quality}) · {Math.round(calResult.errorPx)} px</div>}
          <div className="keys">M mouse/eyes · C calibrate · F fullscreen · R restart · D hide</div>
          {log.length > 0 && (
            <table><tbody>
              {log.map((e, i) => <tr key={i}><td>{e.screen}</td><td>{e.choice}</td><td>{(e.ms / 1000).toFixed(1)} s</td><td>{e.mode}</td></tr>)}
            </tbody></table>
          )}
        </aside>
      )}
    </div>
  );
}
