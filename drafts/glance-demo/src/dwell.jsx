import { useEffect, useRef } from "react";

/**
 * A large selectable region. Hold the pointer (gaze or mouse) on it to choose.
 * Progress is written to the CSS variable --p (0..1) by the dwell engine, not React state,
 * so 60 fps updates don't re-render the tree. A click also selects (for the operator).
 */
export function Target({ dwell = 1200, onSelect, className = "", children, ...rest }) {
  const ref = useRef(null);
  const cfg = useRef({ dwell, onSelect });
  cfg.current = { dwell, onSelect };
  useEffect(() => { if (ref.current) ref.current.__glance = cfg; });
  return (
    <div ref={ref} data-target="" className={`target ${className}`} onClick={() => cfg.current.onSelect?.()} {...rest}>
      {children}
      <span className="fill" aria-hidden="true" />
    </div>
  );
}

const GRACE_MS = 250;      // brief exits (jitter, blinks) don't reset progress
const REFRACTORY_MS = 600; // pause after any selection
const REARM_PX = 150;      // after a selection, the pointer must move this far before a new dwell can start

/**
 * Runs the dwell loop. `getPoint()` returns {x, y} in viewport px, or null when there is no reliable point.
 * Returns a ref for the gaze light element.
 */
export function useDwellEngine(getPoint) {
  const lightRef = useRef(null);
  useEffect(() => {
    let raf, cur = null, start = 0, lastIn = 0, prev = performance.now();
    let blockUntil = 0, rearmFrom = null;

    const setP = (el, p) => {
      el.style.setProperty("--p", p.toFixed(3));
      if (p > 0) el.setAttribute("data-on", ""); else el.removeAttribute("data-on");
    };
    const clear = () => { if (cur) setP(cur, 0); cur = null; };

    const tick = (now) => {
      const dt = now - prev; prev = now;
      const pt = getPoint();

      const light = lightRef.current;
      if (light) {
        light.style.opacity = pt ? "1" : "0";
        if (pt) light.style.transform = `translate3d(${pt.x}px, ${pt.y}px, 0)`;
      }

      let hit = null;
      if (pt) hit = document.elementFromPoint(pt.x, pt.y)?.closest?.("[data-target]") ?? null;

      if (rearmFrom && pt && Math.hypot(pt.x - rearmFrom.x, pt.y - rearmFrom.y) > REARM_PX) rearmFrom = null;
      const armed = now >= blockUntil && !rearmFrom;

      if (!armed) {
        clear();
      } else if (hit && hit === cur) {
        lastIn = now;
        const c = hit.__glance?.current;
        const p = Math.min(1, (now - start) / (c?.dwell ?? 1200));
        setP(hit, p);
        if (p >= 1) {
          clear();
          blockUntil = now + REFRACTORY_MS;
          rearmFrom = pt ? { x: pt.x, y: pt.y } : null;
          hit.classList.add("chosen");
          setTimeout(() => hit.classList.remove("chosen"), 450);
          c?.onSelect?.();
        }
      } else if (cur && now - lastIn < GRACE_MS) {
        start += dt; // freeze progress during the grace window
      } else {
        clear();
        if (hit) { cur = hit; start = now; lastIn = now; }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [getPoint]);
  return lightRef;
}
