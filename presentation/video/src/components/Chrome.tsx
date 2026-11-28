import React from "react";
import { AbsoluteFill } from "remotion";
import { theme } from "../theme";

/** Paper background for every scene. */
export const Paper: React.FC<{ children?: React.ReactNode }> = ({ children }) => (
  <AbsoluteFill style={{ background: theme.paper, color: theme.ink, fontFamily: theme.fontFamily }}>
    {children}
  </AbsoluteFill>
);

/** Glance header: brand with the eye mark, plus breadcrumbs. Matches .head in glance.css. */
export const GlanceHeader: React.FC<{ crumbs?: string[] }> = ({ crumbs = [] }) => (
  <div
    style={{
      position: "absolute",
      left: 0,
      right: 0,
      top: 0,
      height: theme.head,
      display: "flex",
      alignItems: "center",
      padding: "0 40px",
      gap: 28,
    }}
  >
    <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 26, fontWeight: 600, letterSpacing: "-0.03em" }}>
      <span
        style={{
          width: 28,
          height: 28,
          border: `2px solid ${theme.ink}`,
          borderRadius: "50%",
          display: "inline-grid",
          placeItems: "center",
        }}
      >
        <span style={{ width: "38%", height: "38%", background: theme.ink, borderRadius: "50%" }} />
      </span>
      glance
    </div>
    {crumbs.length > 0 && (
      <nav style={{ display: "flex", gap: 14, fontSize: 22, color: theme.ink2 }}>
        {crumbs.map((c, i) => (
          <span key={i} style={{ color: i === crumbs.length - 1 ? theme.ink : theme.ink2, fontWeight: i === crumbs.length - 1 ? 500 : 400 }}>
            {i > 0 && <span style={{ opacity: 0.5, marginRight: 14 }}>›</span>}
            {c}
          </span>
        ))}
      </nav>
    )}
  </div>
);

/** Small caption, bottom-left, like the captions-only track. */
export const Caption: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <div
    style={{
      position: "absolute",
      left: 40,
      bottom: 34,
      fontSize: 30,
      fontWeight: 500,
      letterSpacing: "-0.02em",
      color: theme.ink2,
      ...style,
    }}
  >
    {children}
  </div>
);
