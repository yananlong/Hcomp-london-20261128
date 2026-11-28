import React from "react";
import { theme } from "../theme";

/**
 * A Glance target cell: paper fill, thin ink outline, a fill bar along the
 * bottom driven by `progress` (0..1), a thick outline while the gaze rests on
 * it (`active`) and a heavy inset flash when chosen (`chosen`).
 */
export const Cell: React.FC<{
  style?: React.CSSProperties;
  label?: React.ReactNode;
  progress?: number;
  active?: boolean;
  chosen?: boolean;
  color?: string;
  children?: React.ReactNode;
}> = ({ style, label, progress = 0, active = false, chosen = false, color = theme.ink, children }) => {
  const shadow = chosen
    ? `inset 0 0 0 18px ${color}`
    : active
      ? `inset 0 0 0 6px ${color}`
      : `inset 0 0 0 2px ${theme.ruleStrong}`;
  return (
    <div
      style={{
        position: "absolute",
        overflow: "hidden",
        borderRadius: theme.radius,
        background: theme.paper2,
        color: theme.ink,
        boxShadow: shadow,
        ...style,
      }}
    >
      {children ?? (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            height: "100%",
            width: "100%",
            fontFamily: theme.fontFamily,
            fontWeight: 500,
            letterSpacing: "-0.03em",
          }}
        >
          {label}
        </div>
      )}
      <div
        style={{
          position: "absolute",
          left: 0,
          bottom: 0,
          height: 16,
          width: `${Math.min(1, Math.max(0, progress)) * 100}%`,
          background: color,
          pointerEvents: "none",
        }}
      />
    </div>
  );
};

/** The primary action cell: ink-filled, paper label (the .go style). */
export const PrimaryCell: React.FC<{
  style?: React.CSSProperties;
  label?: React.ReactNode;
  progress?: number;
  active?: boolean;
  chosen?: boolean;
  children?: React.ReactNode;
}> = ({ style, label, progress = 0, active = false, chosen = false, children }) => {
  const shadow = chosen
    ? `inset 0 0 0 18px ${theme.paper}`
    : active
      ? `0 0 0 6px ${theme.paper}, 0 0 0 12px ${theme.ink}`
      : "none";
  return (
    <div
      style={{
        position: "absolute",
        overflow: "hidden",
        borderRadius: theme.radius,
        background: theme.ink,
        color: theme.paper,
        boxShadow: shadow,
        ...style,
      }}
    >
      {children ?? (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            height: "100%",
            width: "100%",
            fontFamily: theme.fontFamily,
            fontWeight: 500,
            letterSpacing: "-0.03em",
          }}
        >
          {label}
        </div>
      )}
      <div
        style={{
          position: "absolute",
          left: 0,
          bottom: 0,
          height: 16,
          width: `${Math.min(1, Math.max(0, progress)) * 100}%`,
          background: theme.paper,
          pointerEvents: "none",
        }}
      />
    </div>
  );
};
