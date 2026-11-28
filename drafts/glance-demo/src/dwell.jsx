import { useEffect, useRef } from "react";
import { playCellTone } from "react-gaze-tracker";

/**
 * A large selectable region placed in one or more cells of the current <Grid>.
 * `cell` is a space-separated list of cell indexes in reading order: on a 2 × 2, "0" is top-left and
 * "2 3" spans the bottom row; on a 3 × 3, "0".."8". Choose it by holding the gaze on it (dwell) or
 * with a long blink. Progress is written to the CSS variable --p (0..1) by the engine, not React
 * state. A click also selects (operator / mouse fallback).
 */
export function Target({ cell, dwell = 1200, onSelect, className = "", style, children, ...rest }) {
  const ref = useRef(null);
  const cfg = useRef({ dwell, onSelect });
  cfg.current = { dwell, onSelect };
  useEffect(() => { if (ref.current) ref.current.__glance = cfg; });
  return (
    <div ref={ref} data-target="" data-cell={cell} className={`target ${className}`} style={style}
      onClick={() => { playTone(ref.current); cfg.current.onSelect?.(); }} {...rest}>
      {children}
      <span className="fill" aria-hidden="true" />
    </div>
  );
}

const GRACE_MS = 250;      // brief exits (jitter) don't reset progress
const REFRACTORY_MS = 600; // pause after any selection
const REARM_PX = 150;      // after a selection, the pointer must move this far before a new dwell can start
const BLINK_MEMORY_MS = 1500; // a long blink selects the target you were looking at up to this long ago
const HYSTERESIS = 0.08;   // 3 × 3: stay in the current cell until the point is 8% of a cell past its edge

// Each cell sounds its note (C major, top-left = C) when chosen. A target spanning several cells uses the first.
const playTone = (el) => { const c = Number(String(el?.dataset.cell ?? "").split(" ")[0]); if (Number.isFinite(c)) playCellTone(c); };

const gridEl = () => document.querySelector("[data-grid]");
const byCell = (c) => (c == null ? null : document.querySelector(`[data-target][data-cell~="${c}"]`));

/** Cell under a viewport point, relative to the grid's box. Points outside the grid clamp to the nearest cell. */
function cellAt(pt, el, prev) {
  const n = Number(el.dataset.grid);
  const r = el.getBoundingClientRect();
  const fx = ((pt.x - r.left) / r.width) * n, fy = ((pt.y - r.top) / r.height) * n;
  if (prev != null) {
    const pc = prev % n, pr = Math.floor(prev / n);
    if (fx > pc - HYSTERESIS && fx < pc + 1 + HYSTERESIS && fy > pr - HYSTERESIS && fy < pr + 1 + HYSTERESIS) return prev;
  }
  const c = Math.min(n - 1, Math.max(0, Math.floor(fx)));
  const rr = Math.min(n - 1, Math.max(0, Math.floor(fy)));
  return rr * n + c;
}

/**
 * Runs the selection loop. `input.current` provides:
 *   mode            "eyes" | "mouse"
 *   getPoint()      {x, y} viewport px, or null when there's no reliable point (blink, lost face)
 *   getQuadrant()   optional, eyes mode: the tracker's own quadrant (0..3, with hysteresis). Used on 2 × 2 grids.
 *   getBlink()      optional: long-blink progress 0..1 (shown on the target you were looking at)
 * Hit-testing: mouse → element under the pointer. Eyes → the cell the gaze is in (2 × 2: tracker
 * quadrant when available; otherwise computed from the point, with hysteresis).
 * Returns { lightRef, selectCurrent } — call selectCurrent() when the tracker reports a long blink.
 */
export function useDwellEngine(input) {
  const lightRef = useRef(null);
  const api = useRef({ selectCurrent: () => {} });

  useEffect(() => {
    let raf, cur = null, start = 0, lastIn = 0, prev = performance.now();
    let blockUntil = 0, rearmFrom = null, blinkEl = null, cell = null, seen = null, seenAt = 0;

    const setP = (el, p) => {
      el.style.setProperty("--p", p.toFixed(3));
      if (p > 0) el.setAttribute("data-on", ""); else el.removeAttribute("data-on");
    };
    const clear = () => { if (cur) setP(cur, 0); cur = null; };
    const fire = (el, now, pt) => {
      clear();
      if (blinkEl) { setP(blinkEl, 0); blinkEl = null; }
      blockUntil = now + REFRACTORY_MS;
      rearmFrom = pt ? { x: pt.x, y: pt.y } : null;
      seen = null;
      playTone(el);
      el.classList.add("chosen");
      setTimeout(() => el.classList.remove("chosen"), 450);
      el.__glance?.current?.onSelect?.();
    };
    const recent = (now) => (seen && seen.isConnected && now - seenAt < BLINK_MEMORY_MS ? seen : null);

    // A long blink is deliberate, so it skips the re-arm rule (but not the refractory pause).
    api.current.selectCurrent = () => {
      const now = performance.now();
      if (now < blockUntil) return;
      const el = recent(now);
      if (el) fire(el, now, input.current.getPoint());
    };

    const tick = (now) => {
      const dt = now - prev; prev = now;
      const src = input.current;
      const pt = src.getPoint();

      const light = lightRef.current;
      if (light) {
        light.style.opacity = pt ? "1" : "0";
        if (pt) light.style.transform = `translate3d(${pt.x}px, ${pt.y}px, 0)`;
      }

      let hit = null;
      if (pt) {
        if (src.mode === "eyes") {
          const g = gridEl();
          if (g) {
            const q = Number(g.dataset.grid) === 2 ? src.getQuadrant?.() : null;
            cell = q != null ? q : cellAt(pt, g, cell);
            hit = byCell(cell);
          }
        } else {
          hit = document.elementFromPoint(pt.x, pt.y)?.closest?.("[data-target]") ?? null;
        }
      }
      if (hit) { seen = hit; seenAt = now; }

      if (rearmFrom && pt && Math.hypot(pt.x - rearmFrom.x, pt.y - rearmFrom.y) > REARM_PX) rearmFrom = null;
      const armed = now >= blockUntil && !rearmFrom;

      if (!armed) {
        clear();
      } else if (hit && hit === cur) {
        lastIn = now;
        const c = hit.__glance?.current;
        const p = Math.min(1, (now - start) / (c?.dwell ?? 1200));
        setP(hit, p);
        if (p >= 1) fire(hit, now, pt);
      } else if (cur && now - lastIn < GRACE_MS) {
        start += dt; // freeze progress during the grace window
      } else {
        clear();
        if (hit) { cur = hit; start = now; lastIn = now; }
      }

      // Long-blink progress shows on the same bar, on the target you were looking at.
      const b = src.getBlink?.() ?? 0;
      const bEl = b > 0 && now >= blockUntil ? recent(now) : null;
      if (blinkEl && blinkEl !== bEl && blinkEl !== cur) setP(blinkEl, 0);
      if (bEl) {
        const own = bEl === cur ? Number(bEl.style.getPropertyValue("--p")) || 0 : 0;
        setP(bEl, Math.max(own, b));
      }
      blinkEl = bEl;

      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [input]);

  return { lightRef, selectCurrent: () => api.current.selectCurrent() };
}
