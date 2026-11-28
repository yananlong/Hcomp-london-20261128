import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { BANKS, COMMAND, isCommandCell } from "./banks.js";
import "./overlay.css";

/*
 * AnswerOverlay: a 3 x 3 board of answers that sits over another application.
 *
 * It has no tracker or backend imports. The host tells it which ninth of the screen is being looked
 * at (`look`, 0..8 row by row, the same numbering as react-gaze-tracker's 3 x 3 grid) and calls
 * `select(cell)` on a long blink and `doubleBlink(cell)` on a double blink.
 *
 * Long blink on a tile          choose that answer
 * Double blink, middle left     the bank to the left
 * Double blink, middle right    the bank to the right
 * Double blink, bottom left     asking (the Answer bank)
 * Double blink, bottom right    telling (the telling bank used last)
 * Double blink, bottom middle   hide the overlay; again to show it
 *
 * A mouse can stand in for the eyes: click is the long blink, double-click is the double blink.
 */

const SELECT_FILL_MS = 400;   // mouse stand-in for the long blink (matches the tracker's longBlinkMs)
const SAID_MS = 1700;         // how long a chosen tile and "You said" stay up
const DBLCLICK_WAIT_MS = 300; // on a command cell, a click waits this long in case it is a double-click

const Icon = ({ d }) => <svg viewBox="0 0 16 16" aria-hidden="true"><path d={d} /></svg>;
// One mark per row, so green / orange / red is never the only signal.
const ROW_MARK = ["M3 10.5l5-5 5 5", "M3.5 8h9", "M3 5.5l5 5 5-5"];
const Pips = () => <span className="ao-pips" aria-hidden="true"><i /><i /></span>;

export const AnswerOverlay = forwardRef(function AnswerOverlay(
  { banks = BANKS, question = "", look = null, blinkProgress = 0, opacity = 0.65, initialBank = 0, initialHidden = false, onSay, onEvent },
  ref,
) {
  const [cur, setCur] = useState(initialBank);
  const [dir, setDir] = useState(0);            // which side the current bank slid in from
  const [hidden, setHiddenState] = useState(initialHidden);
  const [chosen, setChosen] = useState(null);   // { cell, label }
  const [filling, setFilling] = useState(null); // cell being "long blinked" with the mouse
  const [fired, setFired] = useState(null);     // command cell whose tab is pulsing

  const now = useRef(); now.current = { cur, hidden };
  const lastTell = useRef(Math.max(0, banks.findIndex((b) => b.mode === "tell")));
  const cb = useRef(); cb.current = { onSay, onEvent };
  const timers = useRef({});
  useEffect(() => () => Object.values(timers.current).forEach(clearTimeout), []);
  const after = (name, ms, fn) => { clearTimeout(timers.current[name]); timers.current[name] = setTimeout(fn, ms); };

  const api = useRef(null);
  api.current = {
    go(target, d) {
      if (target === now.current.cur) return;
      if (banks[target].mode === "tell") lastTell.current = target;
      clearTimeout(timers.current.said); clearTimeout(timers.current.fill); clearTimeout(timers.current.click);
      setChosen(null); setFilling(null); setDir(d); setCur(target);
      cb.current.onEvent?.({ type: "bank", bank: banks[target].id, mode: banks[target].mode });
    },
    setHidden(v) {
      if (v === now.current.hidden) return;
      setHiddenState(v);
      cb.current.onEvent?.({ type: v ? "hide" : "show" });
    },
    /** Long blink: choose the tile in `cell`. */
    select(cell) {
      const { cur: c, hidden: h } = now.current;
      const label = banks[c].tiles[cell];
      if (h || label === undefined) return false;
      setChosen({ cell, label });
      after("said", SAID_MS, () => setChosen(null));
      cb.current.onSay?.({ bank: banks[c].id, mode: banks[c].mode, cell, label });
      return true;
    },
    /** Double blink: run the command that belongs to `cell`. Returns false when that cell has none. */
    doubleBlink(cell) {
      const { cur: c, hidden: h } = now.current, n = banks.length;
      if (!isCommandCell(cell) || (h && cell !== COMMAND.HIDE)) return false;
      if (cell === COMMAND.HIDE) api.current.setHidden(!h);
      else if (cell === COMMAND.BANK_LEFT) api.current.go((c - 1 + n) % n, -1);
      else if (cell === COMMAND.BANK_RIGHT) api.current.go((c + 1) % n, 1);
      else if (cell === COMMAND.ASK) api.current.ask();
      else if (cell === COMMAND.TELL && banks[c].mode !== "tell") api.current.go(lastTell.current, 1);
      setFired(cell);
      after("fired", 220, () => setFired(null));
      return true;
    },
    /** The assistant has asked something: show the overlay on the asking bank. */
    ask() {
      api.current.setHidden(false);
      const i = banks.findIndex((b) => b.mode === "ask");
      if (i >= 0 && banks[now.current.cur].mode !== "ask") api.current.go(i, -1);
    },
  };
  useImperativeHandle(ref, () => ({
    select: (cell) => api.current.select(cell),
    doubleBlink: (cell) => api.current.doubleBlink(cell),
    ask: () => api.current.ask(),
    show: () => api.current.setHidden(false),
    hide: () => api.current.setHidden(true),
    toggle: () => api.current.setHidden(!now.current.hidden),
  }), []);

  // Mouse stand-in. Click = long blink (the tile fills first), double-click = double blink.
  const press = (cell) => {
    setFilling(cell);
    after("fill", SELECT_FILL_MS, () => { setFilling(null); api.current.select(cell); });
  };
  const onClick = (cell) => (e) => {
    if (e.detail > 1) return; // second click of a double-click
    if (isCommandCell(cell)) after("click", DBLCLICK_WAIT_MS, () => press(cell));
    else press(cell);
  };
  const onDoubleClick = (cell) => () => {
    if (!isCommandCell(cell)) return;
    clearTimeout(timers.current.click);
    api.current.doubleBlink(cell);
  };

  const bank = banks[cur], n = banks.length;
  const asking = bank.mode === "ask";
  const said = chosen ? `You said: ${chosen.label}` : "";
  const chips = (mode) => banks.map((b, i) => b.mode === mode && (
    <span key={b.id} className={`ao-chip ${i === cur ? "ao-chip-cur" : ""}`}>{b.name}</span>
  ));
  const tab = (cell, cls, children) => (
    <button type="button" key={cell} data-tab={cell} tabIndex={-1}
      className={`ao-tab ${cls} ${fired === cell ? "ao-tab-fire" : ""}`}
      style={{ gridArea: `${Math.floor(cell / 3) + 1} / ${(cell % 3) + 1}` }}
      onClick={(e) => { if (e.detail <= 1) api.current.doubleBlink(cell); }}>
      <Pips />{children}
    </button>
  );

  return (
    <div className={`ao ${hidden ? "ao-hidden" : ""}`} style={{ "--ao-a": opacity }} data-bank={bank.id} data-mode={bank.mode}>
      <div className="ao-banks" inert={hidden}>
        <div key={cur} className={`ao-bank ${dir < 0 ? "ao-from-left" : dir > 0 ? "ao-from-right" : ""}`}>
          {bank.tiles.map((label, cell) => {
            const row = Math.floor(cell / 3);
            const looked = look === cell;
            const cls = ["ao-tile", `ao-row${row}`, looked && "ao-look", filling === cell && "ao-filling", chosen?.cell === cell && "ao-chosen"].filter(Boolean).join(" ");
            return (
              <button type="button" key={cell} className={cls} data-cell={cell} onClick={onClick(cell)} onDoubleClick={onDoubleClick(cell)}>
                <Icon d={ROW_MARK[row]} />
                <span className="ao-label">{label}</span>
                <span className="ao-fill" aria-hidden="true" style={looked && blinkProgress > 0 && filling !== cell ? { height: `${Math.min(1, blinkProgress) * 100}%` } : undefined} />
              </button>
            );
          })}
        </div>
      </div>

      {/* Status only: which mode and bank we are in, and what was asked or said. Never a target. */}
      <div className="ao-mode" aria-live="polite">
        <div className={`ao-half ${asking ? "ao-on" : ""}`}>
          <h2>It’s asking</h2>
          <span className="ao-detail">{asking ? said || question : ""}</span>
          <span className="ao-chips">{chips("ask")}</span>
        </div>
        <div className={`ao-half ${asking ? "" : "ao-on"}`}>
          <h2>I’m telling</h2>
          <span className="ao-detail">{asking ? "" : said}</span>
          <span className="ao-chips">{chips("tell")}</span>
        </div>
      </div>

      {/* One tab per command, inside the ninth you look at to use it. */}
      <div className="ao-dock">
        {tab(COMMAND.BANK_LEFT, "ao-side", <><Icon d="M10 3L5 8l5 5" /><span>{banks[(cur - 1 + n) % n].name}</span></>)}
        {tab(COMMAND.BANK_RIGHT, "ao-side", <><span>{banks[(cur + 1) % n].name}</span><Icon d="M6 3l5 5-5 5" /></>)}
        {tab(COMMAND.ASK, `ao-side ${asking ? "ao-tab-on" : ""}`, <span>It’s asking</span>)}
        {tab(COMMAND.HIDE, "", <span>{hidden ? "Show" : "Hide"}</span>)}
        {tab(COMMAND.TELL, `ao-side ${asking ? "" : "ao-tab-on"}`, <span>I’m telling</span>)}
      </div>
    </div>
  );
});
