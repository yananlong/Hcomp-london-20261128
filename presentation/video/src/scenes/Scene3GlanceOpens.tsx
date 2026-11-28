import React from "react";
import { Sequence, useCurrentFrame, spring, interpolate } from "remotion";
import { Paper, GlanceHeader, Caption } from "../components/Chrome";
import { Cell } from "../components/Cell";
import { GazeLight } from "../components/GazeLight";
import { theme, ENTRANCE } from "../theme";
import { SCENES, GRID } from "./timing";

const def = SCENES[2];

const BigCell: React.FC<{
  x: number;
  enterAt: number;
  label: string;
  sub: string;
  progress: number;
  active: boolean;
  chosen: boolean;
}> = ({ x, enterAt, label, sub, progress, active, chosen }) => {
  const frame = useCurrentFrame();
  const s = spring({ frame: frame - enterAt, fps: 30, config: ENTRANCE });
  const scale = interpolate(s, [0, 1], [0.92, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", left: x, top: GRID.y, width: GRID.cellW, height: GRID.height, transform: `scale(${scale})`, transformOrigin: "center center" }}>
      <Cell
        style={{ position: "absolute", inset: 0 }}
        progress={progress}
        active={active}
        chosen={chosen}
      >
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "flex-end", gap: 16, padding: 72, height: "100%" }}>
          <span style={{ fontSize: 170, fontWeight: 500, letterSpacing: "-0.055em", lineHeight: 0.9 }}>{label}</span>
          <span style={{ fontSize: 38, color: theme.ink2 }}>{sub}</span>
        </div>
      </Cell>
    </div>
  );
};

const Scene3Inner: React.FC = () => {
  const frame = useCurrentFrame();
  const askX = GRID.x + GRID.cellW / 2;
  const tellX = GRID.x + GRID.cellW + GRID.gap + GRID.cellW / 2;
  const cy = GRID.y + GRID.height / 2;

  const tellProgress = interpolate(frame, [95, 130], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const tellActive = frame >= 95 && frame < 136;
  const tellChosen = frame >= 136;
  const askActive = frame >= 55 && frame < 80;

  return (
    <Paper>
      <GlanceHeader />
      <BigCell x={GRID.x} enterAt={8} label="Ask" sub="Get something done" progress={0} active={askActive} chosen={false} />
      <BigCell x={GRID.x + GRID.cellW + GRID.gap} enterAt={26} label="Tell" sub="Say something" progress={tellProgress} active={tellActive} chosen={tellChosen} />
      {frame >= 20 && (
        <GazeLight
          points={[
            { x: 200, y: 200, t: 20 },
            { x: askX, y: cy, t: 55 },
            { x: tellX, y: cy, t: 95 },
          ]}
        />
      )}
      <Caption style={{ background: theme.paper, padding: "6px 14px", borderRadius: 12 }}>Glance is built for eyes. Look to choose.</Caption>
    </Paper>
  );
};

/** Scene 3 (11–16 s): Glance opens — Ask | Tell; (faked) gaze picks Tell. */
export const Scene3GlanceOpens: React.FC = () => (
  <Sequence from={def.from} durationInFrames={def.durationInFrames} name="3-glance-opens">
    <Scene3Inner />
  </Sequence>
);
