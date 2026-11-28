import { useCallback, useEffect, useRef, useState } from "react";
import { useGaze, GazeCalibration } from "react-gaze-tracker";
import { FEELINGS, TOPICS, compose } from "./content.js";
import { Target, useDwellEngine } from "./dwell.jsx";

const STEP = { map: 0, about: 1, review: 2, done: 3 };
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

export default function App() {
  // ---- pointer sources -------------------------------------------------------------------
  const gazeRef = useRef(null);
  const mouseRef = useRef(null);
  const modeRef = useRef("mouse");
  const [mode, setModeState] = useState("mouse");
  const setMode = (m) => { modeRef.current = m; setModeState(m); };

  const gaze = useGaze({
    onGaze: (p) => { gazeRef.current = { x: p.x, y: p.y, t: performance.now() }; },
  });
  const [cal, setCal] = useState(false);
  const [wantCal, setWantCal] = useState(false);
  const [calResult, setCalResult] = useState(null);

  const getPoint = useCallback(() => {
    if (modeRef.current === "mouse") return mouseRef.current;
    const g = gazeRef.current;
    return g && performance.now() - g.t < STALE_MS ? g : null;
  }, []);
  const lightRef = useDwellEngine(getPoint);

  useEffect(() => {
    const move = (e) => { mouseRef.current = { x: e.clientX, y: e.clientY }; };
    const leave = () => { mouseRef.current = null; };
    addEventListener("mousemove", move);
    document.addEventListener("mouseleave", leave);
    return () => { removeEventListener("mousemove", move); document.removeEventListener("mouseleave", leave); };
  }, []);

  // Open calibration once the camera + model are ready.
  useEffect(() => {
    if (wantCal && gaze.status === "ready") { setWantCal(false); setCal(true); }
    if (gaze.status === "error") setWantCal(false);
  }, [wantCal, gaze.status]);

  // ---- flow ------------------------------------------------------------------------------
  // ?screen=map|about|review|done jumps straight to a screen (mouse mode) for quick testing.
  const jump = new URLSearchParams(location.search).get("screen");
  const [screen, setScreen] = useState(STEP[jump] !== undefined ? jump : "start");
  const [feeling, setFeeling] = useState(jump ? FEELINGS[4] : null);
  const [topic, setTopic] = useState(jump ? TOPICS[0] : null);
  const [variant, setVariant] = useState(0);
  const [debug, setDebug] = useState(false);
  const [log, setLog] = useState([]);
  const enteredAt = useRef(performance.now());
  useEffect(() => { enteredAt.current = performance.now(); }, [screen, variant]);

  const record = (choice) =>
    setLog((l) => [{ screen, choice, ms: Math.round(performance.now() - enteredAt.current), mode: modeRef.current }, ...l].slice(0, 10));

  const restart = () => { setFeeling(null); setTopic(null); setVariant(0); setScreen("map"); };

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
  const message = feeling && topic ? compose(feeling.word, topic.id, variant) : null;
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

  // ---- screens ------------------------------------------------------------------------------
  let body = null;

  if (screen === "start") {
    const loading = gaze.status === "loading" || wantCal;
    body = (
      <div className="start">
        <div className="start-brand"><span className="eye" />glance</div>
        <div className="start-actions">
          <button className="target go" disabled={loading} onClick={() => { if (gaze.status === "ready" || gaze.status === "tracking") setCal(true); else { setWantCal(true); gaze.start(); } }}>
            {loading ? (gaze.progress === "model" ? "Loading model…" : "Starting camera…") : "Start eye tracking"}
          </button>
          <button className="target" onClick={() => { setMode("mouse"); setScreen("map"); }}>Use mouse</button>
        </div>
        {gaze.error && <p className="error">{String(gaze.error.message || gaze.error)}</p>}
      </div>
    );
  }

  if (screen === "map") {
    body = (
      <div className="map">
        <div className="field" aria-hidden="true" />
        {FEELINGS.map((f) => (
          <Target key={f.word} dwell={1500} className="cell" aria-label={f.word}
            onSelect={() => { record(f.word); setFeeling(f); setScreen("about"); }}>
            <span className="w">{f.word}</span>
          </Target>
        ))}
      </div>
    );
  }

  if (screen === "about" && feeling) {
    body = (
      <div className="about">
        <Target className="back" onSelect={() => { record("back"); setScreen("map"); }}><Arrow />Back</Target>
        <h1 className="title"><span className="feel" style={{ "--fc": feeling.color }}>{feeling.word}</span> about…</h1>
        {TOPICS.map((t) => (
          <Target key={t.id} className="opt"
            onSelect={() => { record(t.label); setTopic(t); setVariant(0); setScreen("review"); }}>
            <h2>{t.label}</h2><p>{t.fact}</p>
          </Target>
        ))}
      </div>
    );
  }

  if (screen === "review" && message) {
    body = (
      <div className="review">
        <Target className="back" onSelect={() => { record("back"); setScreen("about"); }}><Arrow />Back</Target>
        <p className="text">{message.before}<mark style={{ "--fc": feeling.color }}>{message.word}</mark>{message.after}</p>
        <div className={`wave ${speaking ? "on" : ""}`} aria-hidden="true"><i /><i /><i /><i /><i /></div>
        <Target className="again" onSelect={() => { record("again"); setVariant((v) => v + 1); }}><span className="lbl"><Again />Again</span></Target>
        <Target className="go" onSelect={() => { record("use this"); setScreen("done"); }}><span className="lbl"><Check />Use this</span></Target>
      </div>
    );
  }

  if (screen === "done" && message) {
    body = (
      <div className="done">
        <div className="done-msg"><span className="tick"><Check /></span>Done</div>
        <p className="text small">{message.before}<mark style={{ "--fc": feeling.color }}>{message.word}</mark>{message.after}</p>
        <Target className="again wide" onSelect={() => { record("start again"); restart(); }}><span className="lbl"><Again />Start again</span></Target>
      </div>
    );
  }

  const step = STEP[screen] ?? -1;

  return (
    <div className={`app ${debug ? "debug" : ""}`}>
      <header className="head">
        {screen !== "start" && <div className="brand"><span className="eye" />glance</div>}
        {screen !== "start" && (
          <div className="head-right">
            <span className="mode">{mode === "eyes" ? "Eyes" : "Mouse"}</span>
            <div className="progress">{[0, 1, 2, 3].map((i) => <i key={i} className={i <= step ? "d" : ""} />)}</div>
          </div>
        )}
      </header>

      <main className="body">{body}</main>

      <div ref={lightRef} className="light" aria-hidden="true" />

      <GazeCalibration gaze={gaze} active={cal}
        onDone={(r) => {
          setCal(false);
          if (r) { setCalResult(r); setMode("eyes"); if (screen === "start") setScreen("map"); }
        }} />

      {debug && (
        <aside className="debug-panel">
          <div><b>Mode</b> {mode} · <b>Tracker</b> {gaze.status}{gaze.face.found ? ` · face ${Math.round(gaze.face.distance)} cm` : " · no face"}</div>
          {calResult && <div><b>Calibration</b> {Math.round(calResult.errorPx)} px ({calResult.quality})</div>}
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
