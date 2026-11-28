import React from "react";
import { Sequence, AbsoluteFill, useCurrentFrame, interpolate, Easing } from "remotion";
import { StoreMock } from "../components/StoreMock";
import { Caption } from "../components/Chrome";
import { theme } from "../theme";
import { SCENES } from "./timing";

const def = SCENES[1];

const Scene2Inner: React.FC = () => {
  const frame = useCurrentFrame();
  // slow zoom-out to take in the clutter; a cursor wanders, uselessly
  const scale = interpolate(frame, [0, def.durationInFrames], [1.07, 1], {
    easing: Easing.bezier(0.33, 0, 0.2, 1),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const cursorX = interpolate(frame, [10, 60, 110, 145], [1500, 700, 1100, 500], {
    easing: Easing.bezier(0.33, 0, 0.2, 1),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const cursorY = interpolate(frame, [10, 60, 110, 145], [300, 700, 480, 820], {
    easing: Easing.bezier(0.33, 0, 0.2, 1),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const captionOpacity = interpolate(frame, [8, 24], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ background: "#fff", overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: 0, transform: `scale(${scale})`, transformOrigin: "center center" }}>
        <StoreMock cursor={{ x: cursorX, y: cursorY }} />
      </div>
      <Caption style={{ opacity: captionOpacity, fontSize: 44, color: theme.ink, bottom: 56, left: 56 }}>
        The web is built for hands.
      </Caption>
    </AbsoluteFill>
  );
};

/** Scene 2 (6–11 s): the cluttered store page. "The web is built for hands." */
export const Scene2Store: React.FC = () => (
  <Sequence from={def.from} durationInFrames={def.durationInFrames} name="2-store">
    <Scene2Inner />
  </Sequence>
);
