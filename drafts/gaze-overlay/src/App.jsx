import { useEffect, useMemo, useRef, useState } from "react";
import { useGaze, GazeCalibration, cellOf, cellName, playCellTone } from "react-gaze-tracker";
import { AnswerOverlay } from "./AnswerOverlay.jsx";
import { BANKS } from "./banks.js";
import { createDoubleBlink } from "./doubleBlink.js";
import "./demo.css";

/*
 * Demo shell: a stand-in booking page with <AnswerOverlay> on top, wired to react-gaze-tracker
 * (3 x 3 grid, long blink, short blinks) with a mouse fallback, operator keys and a status panel.
 * To use the overlay elsewhere you only need AnswerOverlay.jsx, banks.js, doubleBlink.js and overlay.css.
 */

const params = new URLSearchParams(location.search);
const num = (k, d) => (params.has(k) && Number.isFinite(+params.get(k)) ? +params.get(k) : d);

// Stand-in questions. In the real flow these come from the assistant.
const QUESTIONS = ["Shall I check you in now?", "Do you want to choose a seat?", "Is the passport number right?"];

function CheckInPage() {
  return (
    <div className="page" aria-hidden="true">
      <div className="page-bar"><b>Online check-in</b><span>My booking</span><span>Flight status</span><span>Help</span></div>
      <div className="page-main">
        <div className="page-card">
          <h3>Check in for your flight</h3>
          <div className="page-field"><span>Booking reference</span><i>ABC123</i></div>
          <div className="page-field"><span>Last name</span><i /></div>
          <div className="page-field"><span>Passport number</span><i className="err">9 digits</i><em>Passport number must be exactly 9 digits (no spaces).</em></div>
          <div className="page-field"><span>Passport expiry</span><i>MM/YYYY</i></div>
          <span className="page-cta">Check in</span>
        </div>
        <div className="page-card page-sum">
          <h3>Your trip</h3>
          <p><span>Passengers</span>1 adult</p>
          <p><span>Bags</span>1 cabin bag</p>
          <p><span>Seat</span>Not chosen</p>
          <p><span>Check-in</span>Open</p>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const ui = useRef(null);
  const [mode, setMode] = useState("mouse");
  const modeRef = useRef(mode); modeRef.current = mode;
  const [mouseCell, setMouseCell] = useState(null);
  const [q, setQ] = useState(0);
  const [cal, setCal] = useState(false);
  const [wantCal, setWantCal] = useState(false);
  const [calResult, setCalResult] = useState(null);
  const [panel, setPanel] = useState(params.get("panel") !== "0");
  const [log, setLog] = useState([]);
  const note = (text) => setLog((l) => [text, ...l].slice(0, 6));

  const doubles = useMemo(() => createDoubleBlink((cell) => {
    if (ui.current?.doubleBlink(cell)) note(`double blink, ${cellName(cell, 3)}`);
  }), []);

  const gaze = useGaze({
    grid: 3,
    longBlinkMs: 400, // long enough that a natural blink never selects
    onSelect: (cell) => { if (modeRef.current === "eyes") ui.current?.select(cell); },
    onBlink: (cell, ms) => { if (modeRef.current === "eyes") doubles.blink(cell, ms); },
  });

  // Mouse fallback: the pointer stands in for gaze, using the tracker's own cell edges and hysteresis.
  useEffect(() => {
    let prev = null;
    const move = (e) => { const c = cellOf(e.clientX / innerWidth, e.clientY / innerHeight, 3, prev); if (c !== prev) { prev = c; setMouseCell(c); } };
    const leave = () => { prev = null; setMouseCell(null); };
    // While the overlay is hidden its tiles take no clicks, so "look bottom middle, blink twice" is caught here.
    // Capture phase: it reads the hidden state before any other handler has had a chance to change it.
    const dbl = (e) => {
      if (modeRef.current !== "mouse" || !document.querySelector(".ao.ao-hidden") || e.target.closest?.(".ao-tab, .panel")) return;
      ui.current?.doubleBlink(cellOf(e.clientX / innerWidth, e.clientY / innerHeight, 3));
    };
    addEventListener("mousemove", move);
    document.addEventListener("mouseleave", leave);
    addEventListener("dblclick", dbl, true);
    return () => { removeEventListener("mousemove", move); document.removeEventListener("mouseleave", leave); removeEventListener("dblclick", dbl, true); };
  }, []);

  // Start the tracker, then calibrate as soon as the camera and model are ready.
  const startEyes = () => {
    if (gaze.status === "ready" || gaze.status === "tracking") setCal(true);
    else if (gaze.status !== "loading") { setWantCal(true); gaze.start(); }
  };
  useEffect(() => {
    if (wantCal && gaze.status === "ready") { setWantCal(false); setCal(true); }
    if (gaze.status === "error") setWantCal(false);
  }, [wantCal, gaze.status]);

  const assistantAsks = () => { setQ((n) => (n + 1) % QUESTIONS.length); ui.current?.ask(); };

  // Operator keys.
  const keys = useRef(null);
  keys.current = { startEyes, assistantAsks, calibrated: gaze.calibrated, status: gaze.status };
  useEffect(() => {
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase(), s = keys.current;
      if (k === "e") s.startEyes();
      else if (k === "m") setMode((m) => (m === "mouse" && s.calibrated ? "eyes" : "mouse"));
      else if (k === "c" && s.status !== "idle" && s.status !== "loading") setCal(true);
      else if (k === "h") ui.current?.toggle();
      else if (k === "a") s.assistantAsks();
      else if (k === "d") setPanel((p) => !p);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);

  const onSay = ({ mode: bankMode, cell, label }) => {
    note(`said "${label}"`);
    if (modeRef.current === "mouse") playCellTone(cell); // in eyes mode the tracker plays the note itself
    if ("speechSynthesis" in window) {
      speechSynthesis.cancel();
      speechSynthesis.speak(new SpeechSynthesisUtterance(label));
    }
    // Stand-in assistant: once a question is answered, it asks the next one.
    if (bankMode === "ask") setTimeout(() => setQ((n) => (n + 1) % QUESTIONS.length), 2200);
  };

  const eyes = mode === "eyes";
  const look = cal ? null : eyes ? gaze.quadrant : mouseCell;
  const loading = gaze.status === "loading" || wantCal;

  return (
    <>
      <CheckInPage />

      <AnswerOverlay ref={ui} question={QUESTIONS[q]} look={look} blinkProgress={eyes ? gaze.blinkProgress : 0}
        opacity={num("opacity", 0.65)}
        initialBank={Math.max(0, BANKS.findIndex((b) => b.id === params.get("bank")))}
        initialHidden={params.get("hidden") === "1"}
        onSay={onSay}
        onEvent={(e) => { if (e.type !== "bank") note(e.type); else note(`bank: ${e.bank}`); }} />

      <GazeCalibration gaze={gaze} active={cal}
        onDone={(r) => { setCal(false); if (r) { setCalResult(r); setMode("eyes"); setPanel(false); } }} />

      {panel && (
        <aside className="panel">
          <div><b>Input</b> {mode} · <b>Tracker</b> {gaze.status}{gaze.face.found ? ` · face ${Math.round(gaze.face.distance)} cm` : ""}</div>
          <div><b>Looking at</b> {look === null ? "–" : cellName(look, 3)}{eyes ? ` · blink ${Math.round(gaze.blinkProgress * 100)}%` : ""}</div>
          {calResult && <div><b>Calibration</b> {calResult.hits}/{calResult.total} ({calResult.quality})</div>}
          {gaze.error && <div className="panel-err">{String(gaze.error.message || gaze.error)}</div>}
          <button type="button" onClick={startEyes} disabled={loading}>
            {loading ? (gaze.progress === "model" ? "Loading model…" : "Starting camera…") : gaze.calibrated ? "Recalibrate" : "Start eye tracking"}
          </button>
          <div className="panel-keys">E eyes · M mouse/eyes · C calibrate · H hide/show · A assistant asks · D this panel</div>
          {log.length > 0 && <ol>{log.map((l, i) => <li key={i}>{l}</li>)}</ol>}
        </aside>
      )}
    </>
  );
}
