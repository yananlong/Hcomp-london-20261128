import React from "react";
import { FONT_FAMILY } from "../theme";

/**
 * "Kiln & Leaf" — a small Japanese ceramics and tea shop, drawn only with the Glance palette
 * (paper / ink / sand) and simple CSS shapes. Product page, or a minimal basket page after
 * the bowl is added.
 */

const ink = "#141414";
const ink2 = "#3F3C38";
const paper = "#F2EFE8";
const paper2 = "#F8F6F1";
const sand = "#E8DFCB";
const sand2 = "#C9BB9B";
const rule = "rgba(20,20,20,.16)";

/** A matcha bowl: two soft sand ellipses. */
const Bowl: React.FC<{ w?: number; h?: number }> = ({ w = 300, h = 108 }) => (
  <div style={{ position: "relative", width: w, height: h }}>
    <div
      style={{
        position: "absolute",
        inset: 0,
        borderRadius: "50%",
        background: `linear-gradient(180deg, ${sand2} 0%, ${sand} 70%)`,
        boxShadow: "inset 0 -16px 28px rgba(20,20,20,.10), 0 26px 44px -22px rgba(20,20,20,.30)",
      }}
    />
    <div
      style={{
        position: "absolute",
        left: "8%",
        right: "8%",
        top: "-16%",
        height: "42%",
        borderRadius: "50%",
        background: `linear-gradient(180deg, ${paper2}, ${sand})`,
        boxShadow: "inset 0 6px 12px rgba(20,20,20,.14)",
      }}
    />
  </div>
);

/** A small teapot: circle body, spout and lid knob in sand tones. */
const Teapot: React.FC<{ s?: number }> = ({ s = 1 }) => (
  <div style={{ position: "relative", width: 110 * s, height: 92 * s }}>
    <div
      style={{
        position: "absolute",
        left: 18 * s,
        top: 18 * s,
        width: 74 * s,
        height: 70 * s,
        borderRadius: "50%",
        background: `linear-gradient(160deg, ${sand} 0%, ${sand2} 100%)`,
        boxShadow: "inset -8px -10px 18px rgba(20,20,20,.10), 0 18px 30px -16px rgba(20,20,20,.28)",
      }}
    />
    <div
      style={{
        position: "absolute",
        left: 0,
        top: 34 * s,
        width: 26 * s,
        height: 12 * s,
        borderRadius: 8 * s,
        background: sand2,
        transform: "rotate(-24deg)",
      }}
    />
    <div
      style={{
        position: "absolute",
        left: 50 * s,
        top: 6 * s,
        width: 14 * s,
        height: 14 * s,
        borderRadius: "50%",
        background: ink2,
      }}
    />
  </div>
);

/** A small cup for the "You may also like" row. */
const Cup: React.FC = () => (
  <div style={{ position: "relative", width: 74, height: 62 }}>
    <div
      style={{
        position: "absolute",
        left: 6,
        bottom: 0,
        width: 56,
        height: 46,
        borderRadius: "10px 10px 26px 26px",
        background: `linear-gradient(160deg, ${sand}, ${sand2})`,
        boxShadow: "inset -6px -8px 14px rgba(20,20,20,.10), 0 14px 24px -14px rgba(20,20,20,.28)",
      }}
    />
    <div style={{ position: "absolute", left: 62, top: 18, width: 16, height: 22, border: `4px solid ${sand2}`, borderLeft: "none", borderRadius: "0 10px 10px 0" }} />
  </div>
);

const Nav: React.FC<{ basket: number }> = ({ basket }) => (
  <div
    style={{
      height: 72,
      padding: "0 40px",
      display: "flex",
      alignItems: "center",
      gap: 40,
      borderBottom: `1px solid ${rule}`,
      background: paper,
    }}
  >
    <div style={{ fontSize: 26, fontWeight: 600, letterSpacing: "-0.03em", color: ink }}>Kiln &amp; Leaf</div>
    <div style={{ fontSize: 20, color: ink2 }}>Shop</div>
    <div style={{ fontSize: 20, color: ink2 }}>Journal</div>
    <div style={{ marginLeft: "auto", fontSize: 20, color: ink }}>Basket ({basket})</div>
  </div>
);

const ProductPage: React.FC = () => (
  <>
    <div style={{ display: "flex", gap: 48, padding: "44px 40px 0" }}>
      <div style={{ width: 620, flex: "none" }}>
        <div
          style={{
            height: 400,
            borderRadius: 22,
            background: paper2,
            boxShadow: `inset 0 0 0 1.5px ${rule}`,
            display: "grid",
            placeItems: "center",
          }}
        >
          <Bowl />
        </div>
        <div style={{ display: "flex", gap: 16, marginTop: 16 }}>
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              style={{
                width: 128,
                height: 92,
                borderRadius: 16,
                background: paper2,
                boxShadow: `inset 0 0 0 1.5px ${rule}`,
                display: "grid",
                placeItems: "center",
              }}
            >
              {i === 0 ? <Bowl w={86} h={32} /> : i === 1 ? <Teapot s={0.55} /> : <Cup />}
            </div>
          ))}
        </div>
      </div>
      <div style={{ flex: 1, paddingTop: 8 }}>
        <div style={{ fontSize: 46, fontWeight: 500, letterSpacing: "-0.04em", lineHeight: 1.05, color: ink }}>
          Matcha bowl, ash glaze
        </div>
        <div style={{ fontSize: 28, color: ink2, marginTop: 12 }}>£38</div>
        <p style={{ fontSize: 22, lineHeight: 1.45, color: ink2, maxWidth: 540, marginTop: 20 }}>
          Hand-thrown stoneware with a soft ash glaze. Each bowl is fired once, so no two are alike.
        </p>
        <div
          style={{
            display: "inline-block",
            marginTop: 28,
            background: ink,
            color: paper,
            fontSize: 22,
            fontWeight: 500,
            padding: "16px 30px",
            borderRadius: 14,
          }}
        >
          Add to basket
        </div>
      </div>
    </div>
    <div style={{ padding: "40px 40px 0" }}>
      <div style={{ fontSize: 24, fontWeight: 500, letterSpacing: "-0.02em", color: ink }}>You may also like</div>
      <div style={{ display: "flex", gap: 20, marginTop: 16 }}>
        {[<Teapot key="t" s={0.9} />, <Bowl key="b" w={120} h={44} />, <Cup key="c" />].map((shape, i) => (
          <div
            key={i}
            style={{
              width: 220,
              height: 150,
              borderRadius: 18,
              background: paper2,
              boxShadow: `inset 0 0 0 1.5px ${rule}`,
              display: "grid",
              placeItems: "center",
            }}
          >
            {shape}
          </div>
        ))}
      </div>
    </div>
  </>
);

const BasketPage: React.FC = () => (
  <div style={{ padding: "56px 40px 0" }}>
    <div style={{ fontSize: 44, fontWeight: 500, letterSpacing: "-0.04em", color: ink }}>Your basket</div>
    <div
      style={{
        marginTop: 28,
        background: paper2,
        borderRadius: 18,
        boxShadow: `inset 0 0 0 1.5px ${rule}`,
        padding: "24px 28px",
        display: "flex",
        alignItems: "center",
        gap: 24,
        maxWidth: 720,
      }}
    >
      <Bowl w={110} h={40} />
      <div>
        <div style={{ fontSize: 24, fontWeight: 500, color: ink }}>Matcha bowl, ash glaze</div>
        <div style={{ fontSize: 20, color: ink2, marginTop: 4 }}>£38</div>
      </div>
    </div>
    <div
      style={{
        display: "inline-block",
        marginTop: 28,
        background: ink,
        color: paper,
        fontSize: 22,
        fontWeight: 500,
        padding: "16px 30px",
        borderRadius: 14,
      }}
    >
      Checkout
    </div>
  </div>
);

export const Site: React.FC<{ basket: number; basketPage: boolean }> = ({ basket, basketPage }) => (
  <div
    style={{
      position: "absolute",
      inset: 0,
      background: paper,
      fontFamily: FONT_FAMILY,
      color: ink,
      overflow: "hidden",
    }}
  >
    <Nav basket={basket} />
    {basketPage ? <BasketPage /> : <ProductPage />}
  </div>
);
