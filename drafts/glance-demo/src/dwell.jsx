import { useEffect, useRef } from "react";
import { playCellTone } from "react-gaze-tracker";

/**
 * A large selectable region, placed in one screen quadrant (`q`: 0 TL, 1 TR, 2 BL, 3 BR; a
 * space-separated list such as "2 3" spans several). Choose it by holding the gaze on it (dwell)
 * or with a long blink. Progress is written to the CSS variable --p (0..1) by the engine, not
 * React state. A click also selects (for the operator).
 */
export function Target({ q, dwell = 1200, onSelect, className = "", children, ...rest }) {
  const ref = useRef(null);
  const cfg = useRef({ dwell, onSelect });
  cfg.current = { dwell, onSelect };
  useEffect(() => { if (ref.current) ref.current.__glance = cfg; });
  return (
    <div ref={ref} data-target="" data-q={q} className={`target ${className}`} onClick={() => { playTone(ref.current); cfg.current.onSelect?.(); }} {...rest}>
      {children}
      <span className="fill" aria-hidden="true" />
    </div>
  );
}

// Each tile sounds its note (C major, top-left = C) when chosen. A tile that spans several quadrants uses the first.
const playTone = (el) => { const q = Number(String(el?.dataset.q ?? "").split(" ")[0]); if (Number.isFinite(q)) playCellTone(q); };

const GRACE_MS = 250;      // brief exits (jitter) don't reset progress
const REFRACTORY_MS = 600; // pause after any selection
const REARM_PX = 150;      // after a selection, the pointer must move this far before a new dwell can start

const byQuadrant = (q) => (q == null ? null : document.querySelector(`[data-target][data-q~="${q}"]`));

/**
 * Runs the selection loop. `src.current` provides:
 *   getPoint()    → {x, y} viewport px, or null when there's no reliable point
 *   getQuadrant() → 0..3 to hit-test by quadrant (eye mode, with the tracker's hysteresis), or null to hit-test the point
 *   getBlink()    → {q, p}: long-blink progress (0..1) and the quadrant it applies to
 * Returns { lightRef, selectQuadrant } — call selectQuadrant(q) when the tracker reports a long blink.
 */
export function useDwellEngine(src) {
  const lightRef = useRef(null);
  const api = useRef({ selectQuadrant: () => {} });

  useEffect(() => {
    let raf, cur = null, start = 0, lastIn = 0, prev = performance.now();
    let blockUntil = 0, rearmFrom = null, blinkEl = null;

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
      playTone(el);
      el.classList.add("chosen");
      setTimeout(() => el.classList.remove("chosen"), 450);
      el.__glance?.current?.onSelect?.();
    };

    // A long blink is deliberate, so it skips the re-arm rule (but not the refractory pause).
    api.current.selectQuadrant = (q) => {
      const now = performance.now();
      if (now < blockUntil) return;
      const el = byQuadrant(q);
      if (el) fire(el, now, src.current.getPoint());
    };

    const tick = (now) => {
      const dt = now - prev; prev = now;
      const { getPoint, getQuadrant, getBlink } = src.current;
      const pt = getPoint();

      const light = lightRef.current;
      if (light) {
        light.style.opacity = pt ? "1" : "0";
        if (pt) light.style.transform = `translate3d(${pt.x}px, ${pt.y}px, 0)`;
      }

      let hit = null;
      if (pt) {
        const q = getQuadrant?.();
        hit = q != null ? byQuadrant(q) : document.elementFromPoint(pt.x, pt.y)?.closest?.("[data-target]") ?? null;
      }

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

      // Long-blink progress shows on the same bar.
      const b = getBlink?.();
      const bEl = b && b.p > 0 && now >= blockUntil ? byQuadrant(b.q) : null;
      if (blinkEl && blinkEl !== bEl && blinkEl !== cur) setP(blinkEl, 0);
      if (bEl) {
        const own = bEl === cur ? Number(bEl.style.getPropertyValue("--p")) || 0 : 0;
        setP(bEl, Math.max(own, b.p));
      }
      blinkEl = bEl;

      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [src]);

  return { lightRef, selectQuadrant: (q) => api.current.selectQuadrant(q) };
}
