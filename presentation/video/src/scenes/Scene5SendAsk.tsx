import React from "react";
import { Sequence, useCurrentFrame, interpolate, Easing } from "remotion";
import { Paper, GlanceHeader, Caption } from "../components/Chrome";
import { PrimaryCell } from "../components/Cell";
import { GazeLight } from "../components/GazeLight";
import { WordReveal } from "../components/WordReveal";
import { StepsList } from "../components/StepsList";
import { StoreMock } from "../components/StoreMock";
import { theme, DRAFT_BEFORE, DRAFT_AFTER, CHOSEN_FEELING, HOLO_STEPS, EASE_GAZE } from "../theme";
import { SCENES, GRID } from "./timing";

const def = SCENES[4];

const c1 = { x: GRID.x + GRID.cellW + GRID.gap, y: GRID.y };
const c3 = { x: GRID.x + GRID.cellW + GRID.gap, y: GRID.y + GRID.cellH + GRID.gap };

const Scene5Inner: React.FC = () => {
  const frame = useCurrentFrame();

  // --- 0–55: review screen, gaze rests on Send, fill, flash ---
  const sendProgress = interpolate(frame, [14, 46], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const sendActive = frame >= 14 && frame < 50;
  const sendChosen = frame >= 50;
  const reviewOpacity = interpolate(frame, [50, 62], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  // --- 55–210: Ask / run — steps on the left, the store page on the right ---
  const runOpacity = interpolate(frame, [55, 70], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  // store mock scaled into the right part of the body
  const mockScale = 0.56;
  const mockW = 1920 * mockScale;
  const mockX = GRID.x + GRID.width - mockW;
  const mockY = GRID.y + (GRID.height - 1080 * mockScale) / 2;

  // Holo's cursor on the mock page (mock-local coordinates), synced to the steps
  const cursorPoints = [
    { x: 620, y: 135, t: 70 }, // "Returns & refunds" in the nav
    { x: 1700, y: 430, t: 118 }, // "Report a problem"
    { x: 500, y: 560, t: 166 }, // the problem text box
    { x: 140, y: 648, t: 200 }, // Submit
  ];
  let cursor: { x: number; y: number } | null = null;
  if (frame >= 70) {
    const sorted = [...cursorPoints].sort((a, b) => a.t - b.t);
    const last = sorted[sorted.length - 1];
    if (frame >= last.t) cursor = { x: last.x, y: last.y };
    else {
      for (let i = 0; i < sorted.length - 1; i++) {
        const a = sorted[i];
        const b = sorted[i + 1];
        if (frame >= a.t && frame <= b.t) {
          const p = (frame - a.t) / Math.max(1, b.t - a.t);
          const e = Easing.bezier(EASE_GAZE[0], EASE_GAZE[1], EASE_GAZE[2], EASE_GAZE[3])(p);
          cursor = { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e };
          break;
        }
      }
    }
  }
  const highlightIds = frame >= 118 && frame < 166 ? ["sm-report"] : frame >= 166 ? ["sm-box"] : [];

  const captionA = interpolate(frame, [0, 12, 44, 56], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const captionB = interpolate(frame, [58, 72], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <Paper>
      <GlanceHeader crumbs={frame < 62 ? ["Tell", "Report a problem"] : ["Ask", "Start a return"]} />

      {/* review → Send */}
      {reviewOpacity > 0 && (
        <div style={{ position: "absolute", inset: 0, opacity: reviewOpacity }}>
          <div
            style={{
              position: "absolute",
              left: c1.x,
              top: c1.y,
              width: GRID.cellW,
              height: GRID.cellH,
              borderRadius: theme.radius,
              background: theme.paper2,
              padding: "48px 52px",
            }}
          >
            <WordReveal before={DRAFT_BEFORE} feeling={CHOSEN_FEELING} after={DRAFT_AFTER} startFrame={-1000} perWord={1} fontSize={46} />
          </div>
          <PrimaryCell
            style={{ left: c3.x, top: c3.y, width: GRID.cellW, height: GRID.cellH }}
            progress={sendProgress}
            active={sendActive}
            chosen={sendChosen}
            label={<span style={{ fontSize: 56 }}>Send</span>}
          />
          {frame >= 8 && (
            <GazeLight
              points={[
                { x: 960, y: 572, t: 8 },
                { x: c3.x + GRID.cellW / 2, y: c3.y + GRID.cellH / 2, t: 14 },
              ]}
            />
          )}
        </div>
      )}

      {/* Ask / run */}
      {runOpacity > 0 && (
        <div style={{ position: "absolute", inset: 0, opacity: runOpacity }}>
          <div
            style={{
              position: "absolute",
              left: GRID.x,
              top: GRID.y,
              width: GRID.width - mockW - GRID.gap,
              height: GRID.height,
              borderRadius: theme.radius,
              background: theme.paper2,
              padding: "56px 60px",
              display: "flex",
              flexDirection: "column",
              gap: 28,
            }}
          >
            <div style={{ fontSize: 26, color: theme.ink2, fontWeight: 500 }}>Holo is working</div>
            <StepsList steps={HOLO_STEPS} startFrame={70} doingFrames={40} gapFrames={8} fontSize={42} />
          </div>
          <div
            style={{
              position: "absolute",
              left: mockX,
              top: mockY,
              width: 1920,
              height: 1080,
              transform: `scale(${mockScale})`,
              transformOrigin: "top left",
              borderRadius: 12,
              overflow: "hidden",
              boxShadow: `0 0 0 2px ${theme.ruleStrong}, 0 24px 60px rgba(20, 20, 20, 0.12)`,
            }}
          >
            <StoreMock highlightIds={highlightIds} cursor={cursor} style={{ position: "relative", width: 1920, height: 1080 }} />
          </div>
        </div>
      )}

      <Caption style={{ opacity: captionA, background: theme.paper, padding: "6px 14px", borderRadius: 12 }}>
        Nothing sends without your approval.
      </Caption>
      <Caption style={{ opacity: captionB, background: theme.paper, padding: "6px 14px", borderRadius: 12 }}>
        Holo does the typing. Steps in plain sight.
      </Caption>
    </Paper>
  );
};

/** Scene 5 (25–32 s): (faked) Send fills and flashes; then Ask — Holo's steps tick through on the store page. */
export const Scene5SendAsk: React.FC = () => (
  <Sequence from={def.from} durationInFrames={def.durationInFrames} name="5-send-ask">
    <Scene5Inner />
  </Sequence>
);
