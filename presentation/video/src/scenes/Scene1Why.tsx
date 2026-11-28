import React from "react";
import { Sequence, useCurrentFrame, spring, interpolate } from "remotion";
import { Paper } from "../components/Chrome";
import { theme, ENTRANCE } from "../theme";
import { SCENES } from "./timing";

const def = SCENES[0];

const Line: React.FC<{ text: string; enterAt: number; fontSize: number }> = ({ text, enterAt, fontSize }) => {
  const frame = useCurrentFrame();
  const s = spring({ frame: frame - enterAt, fps: 30, config: ENTRANCE });
  return (
    <div
      style={{
        opacity: interpolate(s, [0, 0.6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
        transform: `scale(${interpolate(s, [0, 1], [0.92, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })})`,
        transformOrigin: "left center",
        fontSize,
        fontWeight: 500,
        letterSpacing: "-0.05em",
        lineHeight: 1.05,
      }}
    >
      {text}
    </div>
  );
};

/** Scene 1 (0–6 s): the why. Two title lines over paper. */
export const Scene1Why: React.FC = () => (
  <Sequence from={def.from} durationInFrames={def.durationInFrames} name="1-why">
    <Paper>
      <div
        style={{
          position: "absolute",
          left: 160,
          top: 0,
          bottom: 0,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: 36,
        }}
      >
        <Line text="Some people lose the use of their hands." enterAt={12} fontSize={104} />
        <Line text="Not their eyes." enterAt={72} fontSize={104} />
      </div>
    </Paper>
  </Sequence>
);
