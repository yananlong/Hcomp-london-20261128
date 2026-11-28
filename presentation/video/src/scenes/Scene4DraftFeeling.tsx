import React from "react";
import { Sequence, useCurrentFrame, spring, interpolate } from "remotion";
import { Paper, GlanceHeader, Caption } from "../components/Chrome";
import { Cell, PrimaryCell } from "../components/Cell";
import { GazeLight } from "../components/GazeLight";
import { FeelingMap } from "../components/FeelingMap";
import { WordReveal } from "../components/WordReveal";
import { theme, ENTRANCE, DRAFT_BEFORE, DRAFT_AFTER, CHOSEN_FEELING } from "../theme";
import { SCENES, GRID } from "./timing";

const def = SCENES[3];

const c0 = { x: GRID.x, y: GRID.y };
const c1 = { x: GRID.x + GRID.cellW + GRID.gap, y: GRID.y };
const c2 = { x: GRID.x, y: GRID.y + GRID.cellH + GRID.gap };
const c3 = { x: GRID.x + GRID.cellW + GRID.gap, y: GRID.y + GRID.cellH + GRID.gap };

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

const MsgPanel: React.FC<{ feeling: boolean; complete: boolean; enterAt: number; style?: React.CSSProperties }> = ({
  feeling,
  complete,
  enterAt,
  style,
}) => (
  <Pop enterAt={enterAt} style={{ left: c1.x, top: c1.y, width: GRID.cellW, height: GRID.cellH, ...style }}>
    <div
      style={{
        position: "absolute",
        inset: 0,
        borderRadius: theme.radius,
        background: theme.paper2,
        padding: "48px 52px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "flex-start",
      }}
    >
      <WordReveal
        before={DRAFT_BEFORE}
        feeling={feeling ? CHOSEN_FEELING : null}
        after={DRAFT_AFTER}
        startFrame={complete ? -1000 : 14}
        perWord={complete ? 1 : 4}
        fontSize={46}
      />
    </div>
  </Pop>
);

const Scene4Inner: React.FC = () => {
  const frame = useCurrentFrame();

  // --- phase B: feeling map (110–270) ---
  const mapOpacity = interpolate(frame, [110, 126, 240, 256], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const redCenter = { x: GRID.x + GRID.cellW / 2, y: GRID.y + GRID.cellH / 2 };
  const activeFamily = frame >= 165 && frame < 256 ? "red" : null;
  const dwell = interpolate(frame, [165, 205], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const activeWord = frame >= 212 ? CHOSEN_FEELING.word : null;
  const feelChosen = frame >= 100 && frame < 110;

  // --- phase C overlay: the message with the feeling word highlighted (240–270) ---
  const review2Opacity = interpolate(frame, [240, 256], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  const captionA = interpolate(frame, [0, 14, 100, 114], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const captionB = interpolate(frame, [114, 128], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <Paper>
      <GlanceHeader crumbs={["Tell", "Report a problem"]} />

      {/* phase A: the review screen (stays up; the message panel swaps in phase C) */}
      <div style={{ position: "absolute", inset: 0 }}>
        <Pop enterAt={8} style={{ left: c0.x, top: c0.y, width: GRID.cellW, height: GRID.cellH }}>
          <Cell style={{ position: "absolute", inset: 0 }} label={<span style={{ fontSize: 44 }}>← Back</span>} />
        </Pop>
        <MsgPanel feeling={false} complete={false} enterAt={16} />
        <Pop enterAt={24} style={{ left: c2.x, top: c2.y, width: GRID.cellW, height: GRID.cellH }}>
          <Cell style={{ position: "absolute", inset: 0 }} chosen={feelChosen} label={<span style={{ fontSize: 56 }}>Add feeling</span>} />
        </Pop>
        <Pop enterAt={32} style={{ left: c3.x, top: c3.y, width: GRID.cellW, height: GRID.cellH }}>
          <PrimaryCell style={{ position: "absolute", inset: 0 }} label={<span style={{ fontSize: 56 }}>Send</span>} />
        </Pop>
      </div>

      {/* phase C overlay: same review, message complete with the feeling highlighted */}
      {frame >= 240 && (
        <div style={{ position: "absolute", inset: 0, opacity: review2Opacity }}>
          <MsgPanel feeling complete enterAt={-1000} />
        </div>
      )}

      {/* phase B: the feeling map */}
      {mapOpacity > 0 && (
        <div style={{ position: "absolute", inset: 0, opacity: mapOpacity }}>
          <FeelingMap
            x={GRID.x}
            y={GRID.y}
            width={GRID.width}
            height={GRID.height}
            enterAt={112}
            activeFamily={activeFamily}
            dwell={dwell}
            activeWord={activeWord}
          />
          {frame >= 120 && (
            <GazeLight
              points={[
                { x: 960, y: 572, t: 120 },
                { x: redCenter.x, y: redCenter.y, t: 165 },
              ]}
            />
          )}
        </div>
      )}

      <Caption style={{ opacity: captionA, background: theme.paper, padding: "6px 14px", borderRadius: 12 }}>
        Facts from the page. Nothing invented.
      </Caption>
      <Caption style={{ opacity: captionB, background: theme.paper, padding: "6px 14px", borderRadius: 12 }}>
        Sam adds how they feel — in their own word.
      </Caption>
    </Paper>
  );
};

/** Scene 4 (16–25 s): (faked) draft builds from page facts; Add feeling → map → red → Frustrated. */
export const Scene4DraftFeeling: React.FC = () => (
  <Sequence from={def.from} durationInFrames={def.durationInFrames} name="4-draft-feeling">
    <Scene4Inner />
  </Sequence>
);
