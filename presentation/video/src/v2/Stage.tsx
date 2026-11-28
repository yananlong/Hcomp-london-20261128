import React from "react";
import { useCurrentFrame } from "remotion";
import { FONT_FAMILY } from "../theme";

/**
 * The stage: a calm, Apple-like desktop. Plain Glance paper with soft drifting glows in the
 * gaze-glow pinks/lilacs, and a small Glance wordmark bottom-left. No dot grid (utility-window
 * minimalism: solid paper, hairlines only).
 */
export const Stage: React.FC = () => {
  const frame = useCurrentFrame();
  const glows: { baseX: number; baseY: number; size: number; color: string; phase: number; ax: number; ay: number; sp: number }[] = [
    { baseX: 420, baseY: 260, size: 520, color: "rgba(246,168,206,.30)", phase: 0.4, ax: 110, ay: 70, sp: 260 },
    { baseX: 1420, baseY: 760, size: 620, color: "rgba(188,166,242,.26)", phase: 2.1, ax: 130, ay: 80, sp: 330 },
    { baseX: 1050, baseY: 180, size: 420, color: "rgba(246,168,206,.20)", phase: 4.0, ax: 90, ay: 60, sp: 290 },
  ];
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: "#F2EFE8",
        overflow: "hidden",
        fontFamily: FONT_FAMILY,
      }}
    >
      {glows.map((g, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: g.baseX + g.ax * Math.sin(frame / g.sp + g.phase),
            top: g.baseY + g.ay * Math.cos(frame / (g.sp * 1.3) + g.phase),
            width: g.size,
            height: g.size,
            borderRadius: "50%",
            background: `radial-gradient(closest-side, ${g.color}, transparent)`,
            filter: "blur(60px)",
          }}
        />
      ))}
      <div
        style={{
          position: "absolute",
          left: 48,
          bottom: 38,
          fontSize: 26,
          fontWeight: 600,
          letterSpacing: "-0.03em",
          color: "#141414",
        }}
      >
        Glance
      </div>
    </div>
  );
};
