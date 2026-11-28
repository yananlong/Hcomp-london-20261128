import React from "react";
import { AbsoluteFill, useCurrentFrame, interpolate } from "remotion";
import "glance-ui/glance.css";
import "glance-ui/overlay.css";
import "./v2.css";
import { Stage } from "./Stage";
import { Site } from "./Site";
import { Board } from "./Board";
import { stateAt, FPS, WIDTH, HEIGHT, DURATION, BROWSER, CHROME_H, CONTENT, F } from "./timing";
import { FONT_FAMILY } from "../theme";

export { FPS as V2_FPS, WIDTH as V2_WIDTH, HEIGHT as V2_HEIGHT, DURATION as V2_DURATION };

const ink = "#141414";
const ink2 = "#3F3C38";
const paper2 = "#F8F6F1";

/** The eye pill in the browser's top-right corner: the camera. Closes for a long blink, blinks twice for a double blink. */
const EyePill: React.FC<{ closed: number }> = ({ closed }) => (
  <div
    style={{
      marginLeft: "auto",
      display: "flex",
      alignItems: "center",
      background: paper2,
      borderRadius: 999,
      padding: "5px 14px 5px 12px",
      boxShadow: "inset 0 0 0 1.5px rgba(20,20,20,.16)",
    }}
  >
    <span style={{ display: "inline-flex", transform: `scaleY(${1 - 0.88 * closed})`, transformOrigin: "center" }}>
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M2 12s3.6-6.2 10-6.2S22 12 22 12s-3.6 6.2-10 6.2S2 12 2 12z"
          fill="none"
          stroke={ink}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <circle cx="12" cy="12" r="3" fill={ink} />
      </svg>
    </span>
  </div>
);

/** The floating browser window: minimal chrome (three grey dots + URL pill + eye pill) over the shop. */
const Browser: React.FC<{ st: ReturnType<typeof stateAt> }> = ({ st }) => {
  const { browser } = st;
  if (browser.opacity <= 0) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: BROWSER.x,
        top: BROWSER.y,
        width: BROWSER.w,
        height: BROWSER.h,
        borderRadius: 18,
        overflow: "hidden",
        background: "#F2EFE8",
        boxShadow: "0 40px 80px -30px rgba(20,20,20,.35)",
        transform: `translateY(${browser.y}px) scale(${browser.scale})`,
        transformOrigin: "center center",
        opacity: browser.opacity,
      }}
    >
      {/* chrome: one 44px bar */}
      <div
        style={{
          position: "relative",
          height: CHROME_H,
          background: "#F2EFE8",
          borderBottom: "1px solid rgba(20,20,20,.10)",
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "0 16px",
          fontFamily: FONT_FAMILY,
        }}
      >
        {[0, 1, 2].map((i) => (
          <span key={i} style={{ width: 10, height: 10, borderRadius: "50%", background: "#CFC9BE" }} />
        ))}
        <div
          style={{
            position: "absolute",
            left: "50%",
            transform: "translateX(-50%)",
            background: paper2,
            borderRadius: 999,
            padding: "5px 18px",
            fontSize: 15,
            color: ink2,
            boxShadow: "inset 0 0 0 1px rgba(20,20,20,.08)",
          }}
        >
          kiln-and-leaf.shop
        </div>
        <EyePill closed={st.eye} />
      </div>
      {/* page + the Glance board, scoped so the overlay's position:fixed stays inside the viewport */}
      <div style={{ position: "relative", width: CONTENT.w, height: CONTENT.h }}>
        <Site basket={st.basket} basketPage={st.basketPage} />
        <div style={{ position: "absolute", inset: 0, transform: "translateZ(0)" }}>
          <Board st={st} contentX={CONTENT.x} contentY={CONTENT.y} />
        </div>
      </div>
    </div>
  );
};

/** One caption line below the browser, fading in and out. */
const CaptionLine: React.FC<{ text: string; opacity: number }> = ({ text, opacity }) => (
  <div
    style={{
      position: "absolute",
      left: 0,
      right: 0,
      top: BROWSER.y + BROWSER.h + 16,
      textAlign: "center",
      fontSize: 32,
      fontWeight: 500,
      letterSpacing: "-0.02em",
      color: ink,
      opacity,
      fontFamily: FONT_FAMILY,
    }}
  >
    {text}
  </div>
);

/** A large line on the stage that springs in and scales from .92. */
const StageLine: React.FC<{ text: string; s: number; fade: number; fontSize: number; maxWidth: number }> = ({
  text,
  s,
  fade,
  fontSize,
  maxWidth,
}) => (
  <div
    style={{
      opacity: interpolate(s, [0, 0.6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) * fade,
      transform: `scale(${interpolate(s, [0, 1], [0.92, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })})`,
      transformOrigin: "left center",
      fontSize,
      fontWeight: 500,
      letterSpacing: "-0.045em",
      lineHeight: 1.1,
      color: ink,
      maxWidth,
    }}
  >
    {text}
  </div>
);

/**
 * Glance v2 — the answer board floating over a website. 42 s:
 * why (0–5) → browser + reading (5–9) → ask & choose "Yes, do it" (9–16) → hide/show (16–22)
 * → steer to Me & choose "I'm tired" (22–30) → outro with the pitch (30–42).
 */
export const GlanceV2: React.FC = () => {
  const frame = useCurrentFrame();
  const st = stateAt(frame);
  return (
    <AbsoluteFill style={{ background: "#F2EFE8", fontFamily: FONT_FAMILY }}>
      <Stage />

      {/* 0–5 s: two why lines from STORY.md, one at a time, on the stage */}
      {st.why.fade > 0 && (
        <div
          style={{
            position: "absolute",
            left: 160,
            top: 0,
            bottom: 0,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            gap: 44,
          }}
        >
          <StageLine
            text="Some people lose the use of their hands and their voice, but not their eyes."
            s={st.why.l1}
            fade={st.why.fade}
            fontSize={76}
            maxWidth={1480}
          />
          <StageLine
            text="The web was built for hands, so the simplest things become impossible alone."
            s={st.why.l2}
            fade={st.why.fade}
            fontSize={76}
            maxWidth={1480}
          />
        </div>
      )}

      <Browser st={st} />

      {st.caption && <CaptionLine text={st.caption.text} opacity={st.caption.opacity} />}

      {/* 30–42 s: outro — pitch line, then the Glance wordmark */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "grid",
          placeItems: "center",
          pointerEvents: "none",
        }}
      >
        <div style={{ textAlign: "center", maxWidth: 1680 }}>
          <div
            style={{
              opacity: interpolate(st.pitch, [0, 0.6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
              transform: `scale(${interpolate(st.pitch, [0, 1], [0.96, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}) translateY(${interpolate(st.pitch, [0, 1], [24, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}px)`,
              fontSize: 58,
              fontWeight: 500,
              letterSpacing: "-0.04em",
              lineHeight: 1.15,
              color: ink,
            }}
          >
            Glance lets you use the web with your eyes, and say it in your own words.
          </div>
          <div
            style={{
              marginTop: 90,
              opacity: st.wordmark,
              transform: `scale(${interpolate(st.wordmark, [0, 1], [0.9, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })})`,
              fontSize: 150,
              fontWeight: 600,
              letterSpacing: "-0.05em",
              color: ink,
            }}
          >
            Glance
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
