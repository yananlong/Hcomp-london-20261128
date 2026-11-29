import { useMemo } from "react";
import { useOverlay } from "../store.js";
import { confirmTiles } from "../layouts.js";
import { GazeGrid } from "./GazeGrid.jsx";
import { Calibration } from "./Calibration.jsx";
import { AgentCursor, AgentStatus } from "./Agent.jsx";
import { BlinkCounter, DistanceTuner, GazePoint, VoicePrompt } from "./Feedback.jsx";
import { EyesClosedLight } from "./EyesClosedLight.jsx";

// Everything drawn on the page, back to front. All of it ignores the mouse, so the page
// (and the agent's clicks) keep working underneath.
export function Overlay() {
  return (
    <>
      <Calibration />
      <Veil />
      <ConnectedGrid />
      <GazePoint />
      <AgentCursor />
      <DistanceTuner />
      <BlinkCounter />
      <VoicePrompt />
      <AgentStatus />
      <EyesClosedLight />
    </>
  );
}

// When the grid opens, the page behind is blurred and washed out so the tiles stand alone.
export function Veil() {
  const on = useOverlay((s) => s.grid.visible);
  return <div className="layer veil" data-on={on || undefined} />;
}

// The gaze grid, fed from the store.
function ConnectedGrid() {
  const g = useOverlay((s) => s.grid);
  const looking = useOverlay((s) => s.gaze.cell);
  const progress = useOverlay((s) => s.gaze.progress);
  const selection = useOverlay((s) => s.selection);
  const tiles = useMemo(() => {
    if (g.mode === "confirm") return confirmTiles(g.cols, g.rows, g.confirmText);
    return Array.from({ length: g.cols * g.rows }, (_, i) => {
      const t = g.tiles[i] || {};
      return { title: t.title || (g.mode === "test" ? `Cell ${i + 1}` : ""), detail: t.detail || "", variant: t.variant };
    });
  }, [g]);
  return (
    <GazeGrid
      cols={g.cols} rows={g.rows} tiles={tiles} visible={g.visible} accent={g.accent} skin={g.skin}
      looking={g.visible ? looking : -1} progress={progress} selection={selection}
    />
  );
}
