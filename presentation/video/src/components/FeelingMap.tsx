import React from "react";
import { useCurrentFrame, spring, interpolate } from "remotion";
import { FAMILIES, theme, ENTRANCE, type Family } from "../theme";

/** Radial gradient per quadrant, matching .fam q0..q3 in glance.css. */
const quadrantBackground = (f: Family) => {
  switch (f.q) {
    case 0:
      return `radial-gradient(130% 130% at 100% 100%, ${f.light}, ${f.base} 70%)`;
    case 1:
      return `radial-gradient(130% 130% at 0% 100%, ${f.light}, ${f.base} 70%)`;
    case 2:
      return `radial-gradient(130% 130% at 100% 0%, ${f.light}, ${f.base} 70%)`;
    default:
      return `radial-gradient(130% 130% at 0% 0%, ${f.light}, ${f.base} 70%)`;
  }
};

const quadrantAlign = (q: number) => {
  const v = q < 2 ? "flex-start" : "flex-end"; // top row top-aligned, bottom row bottom-aligned
  const h = q % 2 === 0 ? "flex-start" : "flex-end";
  return { alignItems: v, justifyContent: h } as React.CSSProperties;
};

/**
 * The feeling map: a 2 × 2 of the four colour families (exact hex values from
 * content.js). `dwell` (0..1) deepens the active family's colour; `activeWord`
 * locks one word in with a spring.
 */
export const FeelingMap: React.FC<{
  x: number;
  y: number;
  width: number;
  height: number;
  gap?: number;
  enterAt?: number;
  activeFamily?: string | null;
  dwell?: number;
  activeWord?: string | null;
}> = ({ x, y, width, height, gap = theme.gap, enterAt = 0, activeFamily = null, dwell = 0, activeWord = null }) => {
  const frame = useCurrentFrame();
  const s = spring({ frame: frame - enterAt, fps: 30, config: ENTRANCE });
  const scale = interpolate(s, [0, 1], [0.92, 1]);
  const opacity = interpolate(s, [0, 0.6], [0, 1]);

  const cw = (width - gap) / 2;
  const ch = (height - gap) / 2;

  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width,
        height,
        transform: `scale(${scale})`,
        transformOrigin: "center center",
        opacity,
      }}
    >
      {FAMILIES.map((f) => {
        const col = f.q % 2;
        const row = Math.floor(f.q / 2);
        const isActive = activeFamily === f.id;
        const deepen = isActive ? interpolate(dwell, [0, 1], [0, 0.55]) : 0;
        return (
          <div
            key={f.id}
            style={{
              position: "absolute",
              left: col * (cw + gap),
              top: row * (ch + gap),
              width: cw,
              height: ch,
              borderRadius: theme.radius,
              background: quadrantBackground(f),
              boxShadow: isActive ? `inset 0 0 0 6px ${theme.ink}` : "none",
              color: theme.ink,
              overflow: "hidden",
              display: "flex",
              padding: 48,
              ...quadrantAlign(f.q),
            }}
          >
            {deepen > 0 && (
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  background: "#A72A22",
                  opacity: f.id === "red" ? deepen : 0,
                  mixBlendMode: "multiply",
                }}
              />
            )}
            {isActive ? (
              <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 14 }}>
                {f.words.map((w) => {
                  const isWord = activeWord === w.word;
                  const ws = isWord
                    ? spring({ frame: frame - (enterAt + 150), fps: 30, config: ENTRANCE })
                    : 1;
                  return (
                    <li
                      key={w.word}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 18,
                        flexDirection: f.q % 2 === 1 ? "row-reverse" : "row",
                        fontFamily: theme.fontFamily,
                        fontWeight: 500,
                        letterSpacing: "-0.035em",
                        lineHeight: 1.05,
                        fontSize: 52,
                        transform: `scale(${isWord ? interpolate(ws, [0, 1], [0.92, 1]) : 1})`,
                        transformOrigin: "center center",
                      }}
                    >
                      <i
                        style={{
                          width: 34,
                          height: 34,
                          borderRadius: 10,
                          background: w.color,
                          boxShadow: isWord ? `inset 0 0 0 4px ${theme.ink}` : "inset 0 0 0 2px rgba(20, 20, 20, 0.25)",
                          flex: "none",
                        }}
                      />
                      {w.word}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <span
                style={{
                  fontFamily: theme.fontFamily,
                  fontWeight: 500,
                  fontSize: 44,
                  letterSpacing: "-0.04em",
                  opacity: 0.85,
                }}
              >
                {f.words[2].word}…
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
};
