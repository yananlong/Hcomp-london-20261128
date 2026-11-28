import { useCurrentFrame, Easing } from "remotion";
import { EASE_GAZE } from "../theme";

export type GazePoint = { x: number; y: number; t: number };

/**
 * The gaze "light": a soft white radial glow that follows an eased path.
 * Points are {x, y, t} in local frames; motion between them uses
 * Easing.bezier(0.33, 0, 0.2, 1). Matches the .light element in glance.css.
 */
export const GazeLight: React.FC<{
  points: GazePoint[];
  size?: number;
  opacity?: number;
}> = ({ points, size = 320, opacity = 1 }) => {
  const frame = useCurrentFrame();
  const sorted = [...points].sort((a, b) => a.t - b.t);

  let x = sorted[0].x;
  let y = sorted[0].y;
  const last = sorted[sorted.length - 1];
  if (frame >= last.t) {
    x = last.x;
    y = last.y;
  } else {
    for (let i = 0; i < sorted.length - 1; i++) {
      const a = sorted[i];
      const b = sorted[i + 1];
      if (frame >= a.t && frame <= b.t) {
        const p = (frame - a.t) / Math.max(1, b.t - a.t);
        const e = Easing.bezier(EASE_GAZE[0], EASE_GAZE[1], EASE_GAZE[2], EASE_GAZE[3])(p);
        x = a.x + (b.x - a.x) * e;
        y = a.y + (b.y - a.y) * e;
        break;
      }
    }
  }

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: size,
        height: size,
        marginLeft: -size / 2,
        marginTop: -size / 2,
        transform: `translate(${x}px, ${y}px)`,
        borderRadius: "50%",
        pointerEvents: "none",
        opacity,
        background:
          "radial-gradient(closest-side, rgba(255, 255, 255, 0.95), rgba(255, 255, 255, 0.45) 50%, rgba(255, 255, 255, 0))",
        mixBlendMode: "soft-light",
      }}
    />
  );
};
