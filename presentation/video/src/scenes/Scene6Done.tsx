import React from "react";
import { Sequence, useCurrentFrame, spring, interpolate } from "remotion";
import { Paper, GlanceHeader, Caption } from "../components/Chrome";
import { PrimaryCell } from "../components/Cell";
import { theme, ENTRANCE } from "../theme";
import { SCENES, GRID } from "./timing";

const def = SCENES[5];

const Pop: React.FC<{ enterAt: number; style?: React.CSSProperties; children?: React.ReactNode }> = ({ enterAt, style, children }) => {
  const frame = useCurrentFrame();
  const s = spring({ frame: frame - enterAt, fps: 30, config: ENTRANCE });
  return (
    <div
      style={{
        position: "absolute",
        opacity: interpolate(s, [0, 0.6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
        transform: `scale(${interpolate(s, [0, 1], [0.92, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })})`,
        transformOrigin: "center center",
        ...style,
      }}
    >
      {children}
    </div>
  );
};

const Scene6Inner: React.FC = () => {
  const frame = useCurrentFrame();

  // done screen 0–80
  const doneOpacity = interpolate(frame, [70, 84], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  // title card 70–180
  const pitchOpacity = interpolate(frame, [84, 102], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const nameSpring = spring({ frame: frame - 128, fps: 30, config: ENTRANCE });
  const nameScale = interpolate(nameSpring, [0, 1], [0.92, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const nameOpacity = interpolate(nameSpring, [0, 0.5], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  const captionOpacity = interpolate(frame, [0, 12, 64, 76], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <Paper>
      {/* done screen */}
      {doneOpacity > 0 && (
        <div style={{ position: "absolute", inset: 0, opacity: doneOpacity }}>
          <GlanceHeader />
          <Pop enterAt={6} style={{ left: GRID.x, top: GRID.y, width: GRID.cellW, height: GRID.height }}>
            <div
              style={{
                position: "absolute",
                inset: 0,
                borderRadius: theme.radius,
                background: theme.paper2,
                padding: "56px 60px",
                display: "flex",
                flexDirection: "column",
                justifyContent: "flex-start",
                gap: 20,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 24, fontSize: 96, fontWeight: 500, letterSpacing: "-0.05em" }}>
                <span
                  style={{
                    width: "1em",
                    height: "1em",
                    borderRadius: "50%",
                    background: theme.ink,
                    color: theme.paper,
                    display: "inline-grid",
                    placeItems: "center",
                    fontSize: "0.8em",
                  }}
                >
                  <svg viewBox="0 0 24 24" width="55%" height="55%" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 12.5l5 5L20 6.5" />
                  </svg>
                </span>
                Sent
              </div>
              <p style={{ margin: 0, fontSize: 32, color: theme.ink2, maxWidth: 1000 }}>
                Return started. The complaint went in Sam's own words.
              </p>
            </div>
          </Pop>
          <Pop enterAt={20} style={{ left: GRID.x + GRID.cellW + GRID.gap, top: GRID.y + GRID.cellH + GRID.gap, width: GRID.cellW, height: GRID.cellH }}>
            <PrimaryCell style={{ position: "absolute", inset: 0 }} label={<span style={{ fontSize: 56 }}>Home</span>} />
          </Pop>
          <Caption style={{ opacity: captionOpacity, background: theme.paper, padding: "6px 14px", borderRadius: 12 }}>
            Done. In Sam's own words.
          </Caption>
        </div>
      )}

      {/* title card */}
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 48 }}>
        <div
          style={{
            opacity: pitchOpacity,
            fontSize: 64,
            fontWeight: 500,
            letterSpacing: "-0.04em",
            textAlign: "center",
            lineHeight: 1.15,
            maxWidth: 1500,
          }}
        >
          Glance lets you use the web with your eyes,
          <br />
          and say it in your own words.
        </div>
        <div
          style={{
            opacity: nameOpacity,
            transform: `scale(${nameScale})`,
            fontSize: 220,
            fontWeight: 600,
            letterSpacing: "-0.05em",
            lineHeight: 1,
          }}
        >
          Glance
        </div>
      </div>
    </Paper>
  );
};

/** Scene 6 (32–38 s): Done, then the pitch and the name. */
export const Scene6Done: React.FC = () => (
  <Sequence from={def.from} durationInFrames={def.durationInFrames} name="6-done">
    <Scene6Inner />
  </Sequence>
);
