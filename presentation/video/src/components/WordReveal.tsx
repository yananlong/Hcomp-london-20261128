import React from "react";
import { useCurrentFrame, spring, interpolate } from "remotion";
import { theme, ENTRANCE, type FeelingWord } from "../theme";

/**
 * The draft message appearing word by word. The feeling word (if any) is
 * highlighted in its own colour, verbatim. Each word settles in with a spring.
 */
export const WordReveal: React.FC<{
  before: string;
  feeling?: FeelingWord | null;
  after?: string;
  startFrame?: number;
  perWord?: number;
  fontSize?: number;
  color?: string;
  style?: React.CSSProperties;
}> = ({ before, feeling = null, after = "", startFrame = 0, perWord = 7, fontSize = 44, color = theme.ink, style }) => {
  const frame = useCurrentFrame();
  const words = before.split(" ").filter(Boolean);
  const segments: { text: string; highlight?: FeelingWord }[] = [
    ...words.map((w) => ({ text: w })),
    ...(feeling ? [{ text: feeling.word.toLowerCase(), highlight: feeling }] : []),
    ...(after ? after.split(" ").filter(Boolean).map((w) => ({ text: w })) : []),
  ];

  return (
    <p
      style={{
        margin: 0,
        fontFamily: theme.fontFamily,
        fontWeight: 400,
        fontSize,
        lineHeight: 1.32,
        letterSpacing: "-0.015em",
        color,
        ...style,
      }}
    >
      {segments.map((seg, i) => {
        const appearAt = startFrame + i * perWord;
        const s = spring({ frame: frame - appearAt, fps: 30, config: ENTRANCE });
        const opacity = interpolate(s, [0, 0.5], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        const scale = interpolate(s, [0, 1], [0.92, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        if (frame < appearAt) return null;
        const inner = (
          <span
            style={{
              display: "inline-block",
              opacity,
              transform: `scale(${scale})`,
              transformOrigin: "left center",
            }}
          >
            {seg.text}
          </span>
        );
        return (
          <React.Fragment key={i}>
            {seg.highlight ? (
              <mark
                style={{
                  padding: "0 0.18em 0.04em",
                  borderRadius: 10,
                  fontWeight: 500,
                  background: seg.highlight.color,
                  color: seg.highlight.text,
                }}
              >
                {inner}
              </mark>
            ) : (
              inner
            )}{" "}
          </React.Fragment>
        );
      })}
    </p>
  );
};
