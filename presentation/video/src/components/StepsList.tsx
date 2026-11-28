import React from "react";
import { useCurrentFrame, interpolate } from "remotion";
import { theme } from "../theme";

export type StepState = "todo" | "doing" | "done";

/**
 * Holo's steps, ticking todo → doing → done, styled like .steps in glance.css.
 * Each step starts `startFrame + i * (doingFrames + gapFrames)`, stays
 * `doing` for `doingFrames`, then becomes `done`.
 */
export const StepsList: React.FC<{
  steps: string[];
  startFrame?: number;
  doingFrames?: number;
  gapFrames?: number;
  fontSize?: number;
  style?: React.CSSProperties;
}> = ({ steps, startFrame = 0, doingFrames = 45, gapFrames = 12, fontSize = 38, style }) => {
  const frame = useCurrentFrame();
  const stateOf = (i: number): StepState => {
    const start = startFrame + i * (doingFrames + gapFrames);
    if (frame >= start + doingFrames) return "done";
    if (frame >= start) return "doing";
    return "todo";
  };
  const progressOf = (i: number): number => {
    const start = startFrame + i * (doingFrames + gapFrames);
    return interpolate(frame, [start, start + doingFrames], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  };

  return (
    <ol
      style={{
        listStyle: "none",
        margin: 0,
        padding: 0,
        display: "grid",
        gap: 22,
        fontFamily: theme.fontFamily,
        letterSpacing: "-0.02em",
        fontSize,
        ...style,
      }}
    >
      {steps.map((label, i) => {
        const state = stateOf(i);
        const color = state === "todo" ? theme.ink2 : theme.ink;
        return (
          <li
            key={i}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 20,
              color,
              opacity: state === "todo" ? 0.45 : 1,
              fontWeight: state === "doing" ? 500 : 400,
            }}
          >
            <i
              style={{
                width: "1.1em",
                height: "1.1em",
                borderRadius: "50%",
                border: `3px solid ${state === "done" ? theme.ink : color}`,
                borderStyle: state === "doing" ? "dotted" : "solid",
                display: "grid",
                placeItems: "center",
                flex: "none",
                transform: state === "doing" ? `rotate(${(progressOf(i) * 360).toFixed(1)}deg)` : "none",
                background: state === "done" ? theme.ink : "transparent",
                color: theme.paper,
                fontStyle: "normal",
              }}
            >
              {state === "done" && (
                <svg viewBox="0 0 24 24" width="65%" height="65%" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 12.5l5 5L20 6.5" />
                </svg>
              )}
            </i>
            {label}
          </li>
        );
      })}
    </ol>
  );
};
