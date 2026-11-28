import React from "react";
import { useCurrentFrame, spring, interpolate } from "remotion";
import { BANKS, COMMAND_CELLS, tileOf, areaOf, CommandTab } from "glance-ui";
import { V2State, F } from "./timing";

/*
 * The Glance answer board over the website, rendered by hand with the real glance-ui markup
 * (glance-overlay > header.ov-bar + .ov-board > .grid.g3 > .target.ov-tile.* with .cmd tabs).
 * It is fully deterministic: every attribute comes from the frame number, no gaze engine runs.
 */

const Mark: React.FC<{ tone: string }> = ({ tone }) => (
  <svg className="ov-mark" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {tone === "up" && <path d="M6 15l6-6 6 6" />}
    {tone === "level" && <path d="M6 12h12" />}
    {tone === "down" && <path d="M6 9l6 6 6-6" />}
  </svg>
);

const Chevron: React.FC<{ dir: "left" | "right" }> = ({ dir }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={dir === "left" ? "M15 6l-6 6 6 6" : "M9 6l6 6-6 6"} />
  </svg>
);

/** The gaze glow (glance-ui .light): --gaze-a pink over --gaze-b lilac, multiply-blended. While a
 *  tile is looked at the glow steps back — the looked-at ring on the tile shows the gaze instead. */
const GazeGlow: React.FC<{ gaze: V2State["gaze"]; hidden: boolean }> = ({ gaze, hidden }) => (
  <div
    aria-hidden="true"
    style={{
      position: "absolute",
      left: 0,
      top: 0,
      width: 160,
      height: 160,
      borderRadius: "50%",
      background:
        "radial-gradient(closest-side, var(--gaze-a) 0%, var(--gaze-b) 55%, transparent 100%)",
      mixBlendMode: "multiply",
      filter: "blur(6px)",
      transform: `translate(${gaze.x - 80}px, ${gaze.y - 80}px)`,
      opacity: hidden ? 0 : gaze.opacity,
      zIndex: 800,
      pointerEvents: "none",
    }}
  />
);

export const Board: React.FC<{ st: V2State; contentX: number; contentY: number }> = ({ st, contentX, contentY }) => {
  const frame = useCurrentFrame();
  const bank = BANKS[st.bankIndex];
  const prev = BANKS[(st.bankIndex - 1 + BANKS.length) % BANKS.length];
  const next = BANKS[(st.bankIndex + 1) % BANKS.length];
  const commands: Record<number, { label: string; icon?: React.ReactNode }> = {
    [COMMAND_CELLS.prev]: { label: prev.name, icon: <Chevron dir="left" /> },
    [COMMAND_CELLS.next]: { label: next.name, icon: <Chevron dir="right" /> },
    [COMMAND_CELLS.ask]: { label: "Ask" },
    [COMMAND_CELLS.hide]: { label: "Hide" },
    [COMMAND_CELLS.tell]: { label: "Tell" },
  };

  // gaze position inside the overlay's coordinate space (the browser content area)
  const glow = { x: st.gaze.x - contentX, y: st.gaze.y - contentY, opacity: st.gaze.opacity };

  const rise = st.boardEnter;
  const frameStyle: React.CSSProperties = {
    transform: `translateY(${(1 - rise) * 46}px) scale(${0.985 + 0.015 * rise})`,
    opacity: rise,
  };

  return (
    <div className={`glance-overlay${st.overlayMode === "hidden" ? " is-hidden" : ""}`} style={st.overlayMode === "board" ? frameStyle : undefined}>
      {st.overlayMode === "hidden" ? (
        // Hidden: only the •• Show tab is left, bottom-middle (cell 7).
        <div className="grid g3 ov-ghost" data-grid="3" style={{ "--n": 3 } as React.CSSProperties}>
          <div
            data-target=""
            data-cell={String(COMMAND_CELLS.hide)}
            className={`target has-cmd ov-show${st.commanded === 7 ? " commanded" : ""}`}
            style={areaOf(String(COMMAND_CELLS.hide), 3)}
            {...(st.lookCell === 7 ? { "data-look": "" } : {})}
          >
            <CommandTab command={{ label: "Show" }} />
            <span className="fill" aria-hidden="true" />
          </div>
        </div>
      ) : st.overlayMode === "board" ? (
        <>
          <header className={`ov-bar ${bank.mode}`}>
            <span className="ov-mode">{bank.mode === "ask" ? "Asking" : "Telling"}</span>
            <nav className="ov-banks" aria-label="Banks">
              {BANKS.map((b, i) => (
                <span key={b.id} className={i === st.bankIndex ? "on" : ""}>
                  {b.name}
                </span>
              ))}
            </nav>
            <span className="ov-said">
              {st.said ? (
                <>
                  You said <b>{st.said}</b>
                  {st.wave && (
                    <span className="wave on" style={{ display: "inline-flex", marginLeft: 14, verticalAlign: "middle" }} aria-hidden="true">
                      <i />
                      <i />
                      <i />
                      <i />
                      <i />
                    </span>
                  )}
                </>
              ) : (
                st.question
              )}
            </span>
          </header>
          <div className="ov-board" key={bank.id}>
            <div className="grid g3" data-grid="3" style={{ "--n": 3 } as React.CSSProperties}>
              {bank.tiles.map((raw, i) => {
                const t = tileOf(raw, i);
                const cmd = commands[i];
                const looked = st.lookCell === i;
                const chosen = st.chosen === i;
                const chosenAt = st.chosen === 1 ? F.chosen1 : st.chosen === 4 ? F.chosen2 : 0;
                // frame-driven press (the CSS keyframe is neutralised in v2.css for determinism)
                const press = chosen
                  ? interpolate(
                      spring({ frame: frame - chosenAt, fps: 30, config: { damping: 9, mass: 0.8, stiffness: 170 } }),
                      [0, 1],
                      [0.965, 1],
                      { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
                    )
                  : 1;
                const cls = [
                  "target",
                  "ov-tile",
                  t.tone,
                  cmd ? "has-cmd" : "",
                  chosen ? "chosen" : "",
                  st.commanded === i ? "commanded" : "",
                ]
                  .filter(Boolean)
                  .join(" ");
                return (
                  <div
                    key={i}
                    data-target=""
                    data-cell={String(i)}
                    className={cls}
                    style={{
                      ...areaOf(String(i), 3),
                      "--p": looked ? st.p : 0,
                      ...(chosen ? { transform: `scale(${looked ? 1.012 * press : press})` } : {}),
                    } as React.CSSProperties}
                    {...(looked ? { "data-look": "" } : {})}
                  >
                    <span className="ov-label">
                      <Mark tone={t.tone} />
                      {t.label}
                    </span>
                    {cmd && <CommandTab command={cmd} />}
                    <span className="fill" aria-hidden="true" />
                  </div>
                );
              })}
            </div>
          </div>
        </>
      ) : null}
      <GazeGlow gaze={glow} hidden={st.lookCell != null} />
    </div>
  );
};
