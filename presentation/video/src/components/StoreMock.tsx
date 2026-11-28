import React from "react";
import { theme } from "../theme";

/**
 * "Kettle & Home" — a simplified, cluttered-looking web store order page.
 * Small type, many links, a promo banner and a cookie bar make it read as a
 * typical retailer site. Used in scenes 2 and 5.
 *
 * `highlightIds` draws an ink box around matching anchors (scene 5: Holo's
 * steps act on the page); `cursor` renders a moving pointer.
 */
export const StoreMock: React.FC<{
  highlightIds?: string[];
  cursor?: { x: number; y: number } | null;
  style?: React.CSSProperties;
}> = ({ highlightIds = [], cursor = null, style }) => {
  const hi = (id: string) =>
    highlightIds.includes(id)
      ? { boxShadow: `0 0 0 4px ${theme.paper}, 0 0 0 8px ${theme.ink}`, borderRadius: 8 }
      : undefined;

  const link: React.CSSProperties = { color: "#1F4FB8", textDecoration: "underline", cursor: "pointer" };
  const small: React.CSSProperties = { fontSize: 17, color: "#444", lineHeight: 1.45 };

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: "#FFFFFF",
        color: "#1a1a1a",
        fontFamily: "Arial, Helvetica, sans-serif",
        overflow: "hidden",
        ...style,
      }}
    >
      {/* browser chrome */}
      <div style={{ height: 52, background: "#E8E6E1", display: "flex", alignItems: "center", gap: 10, padding: "0 18px", borderBottom: "1px solid #cfccc4" }}>
        <span style={{ width: 13, height: 13, borderRadius: "50%", background: "#d66" }} />
        <span style={{ width: 13, height: 13, borderRadius: "50%", background: "#ec5" }} />
        <span style={{ width: 13, height: 13, borderRadius: "50%", background: "#6c6" }} />
        <div style={{ marginLeft: 16, flex: 1, background: "#fff", borderRadius: 8, fontSize: 16, color: "#555", padding: "6px 14px" }}>
          kettleandhome.example/orders/KH-48213
        </div>
      </div>

      {/* nav */}
      <div style={{ height: 58, display: "flex", alignItems: "center", gap: 26, padding: "0 28px", borderBottom: "1px solid #e2e2e2", fontSize: 17 }}>
        <b style={{ fontSize: 21 }}>Kettle<span style={{ color: "#1F4FB8" }}>&amp;</span>Home</b>
        <span style={link}>Home</span>
        <span style={link}>Shop</span>
        <span style={link}>Orders</span>
        <span style={link}>Returns &amp; refunds</span>
        <span style={link}>Help</span>
        <span style={{ flex: 1 }} />
        <span style={small}>Hello, sign in</span>
        <span style={link}>Account</span>
        <span>🛒 Cart (1)</span>
      </div>

      {/* promo banner */}
      <div style={{ background: "#FFF3C4", fontSize: 16, textAlign: "center", padding: "8px 0", borderBottom: "1px solid #e8d89a" }}>
        <b>FREE delivery</b> on orders over £40 · <span style={link}>See details</span> · ends Sunday
      </div>

      {/* breadcrumb + page */}
      <div style={{ padding: "18px 28px 0", fontSize: 15, color: "#666" }}>
        <span style={link}>Your account</span> › <span style={link}>Your orders</span> › <b style={{ color: "#1a1a1a" }}>Order KH-48213</b>
      </div>

      <div style={{ display: "flex", gap: 28, padding: "14px 28px" }}>
        {/* main column */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ border: "1px solid #ddd", borderRadius: 8, padding: "18px 22px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
              <h1 style={{ margin: 0, fontSize: 26 }}>Order KH-48213</h1>
              <span style={{ ...small, fontSize: 15 }}>
                <span style={link}>View invoice</span> · <span style={link}>Print</span> · <span style={link}>Share</span>
              </span>
            </div>
            <p style={{ ...small, margin: "10px 0 0" }}>
              Placed 12 November · <span style={link}>Order details</span> · <span style={link}>Payment method</span> ·{" "}
              <span style={link}>Delivery options</span> · <span style={link}>Gift options</span>
            </p>

            <div style={{ display: "flex", gap: 18, marginTop: 16, alignItems: "center" }}>
              <div style={{ width: 84, height: 84, borderRadius: 8, background: "#EFE9DC", display: "grid", placeItems: "center", fontSize: 40 }}>🏮</div>
              <div>
                <div style={{ fontSize: 19, fontWeight: "bold" }}>Sage ceramic table lamp</div>
                <div style={small}>Colour: Sage · Qty 1 · Sold by Kettle &amp; Home · <span style={link}>View product</span></div>
                <div style={{ ...small, marginTop: 4 }}>
                  <b>Due 18 November</b> · <span style={{ color: "#B00020" }}><b>Delivered 25 November</b></span> ·{" "}
                  <span style={link}>Track package</span>
                </div>
              </div>
              <div style={{ marginLeft: "auto", textAlign: "right", ...small }}>
                <div><span style={link}>Buy it again</span></div>
                <div><span style={link}>Leave a review</span></div>
                <div>
                  <span id="sm-report" style={{ ...link, padding: 4, ...hi("sm-report") }}>
                    Report a problem
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* problem box */}
          <div style={{ border: "1px solid #ddd", borderRadius: 8, padding: "16px 22px", marginTop: 20 }}>
            <div style={{ fontSize: 19, fontWeight: "bold" }}>Something wrong with this order?</div>
            <p style={{ ...small, margin: "8px 0" }}>
              <span style={link}>Return or replace items</span> · <span style={link}>Ask a question</span> ·{" "}
              <span style={link}>Request a callback</span> · <span style={link}>Contact the seller</span> ·{" "}
              <span style={link}>Leave feedback</span>
            </p>
            <textarea
              id="sm-box"
              readOnly
              placeholder="Describe the problem (order number, item, what happened)…"
              style={{
                width: "100%",
                height: 74,
                fontSize: 15,
                fontFamily: "inherit",
                padding: "8px 10px",
                border: "1px solid #bbb",
                borderRadius: 6,
                color: "#777",
                resize: "none",
                ...hi("sm-box"),
              }}
            />
            <div style={{ marginTop: 8, display: "flex", gap: 18, alignItems: "center" }}>
              <span style={{ fontSize: 15, background: "#FFD814", border: "1px solid #c9a800", borderRadius: 20, padding: "7px 22px" }}>
                Submit
              </span>
              <span style={{ ...small, fontSize: 14 }}>By submitting you agree to our <span style={link}>conditions of use</span> and <span style={link}>privacy notice</span>.</span>
            </div>
          </div>

          {/* dense link list */}
          <div style={{ marginTop: 20, ...small, columns: 3, columnGap: 30, fontSize: 15, lineHeight: 1.9 }}>
            <div><span style={link}>Your account</span></div>
            <div><span style={link}>Your orders</span></div>
            <div><span style={link}>Your addresses</span></div>
            <div><span style={link}>Payment methods</span></div>
            <div><span style={link}>Gift cards</span></div>
            <div><span style={link}>Digital orders</span></div>
            <div><span style={link}>Wish lists</span></div>
            <div><span style={link}>Recommendations</span></div>
            <div><span style={link}>Customer service</span></div>
            <div><span style={link}>Delivery info</span></div>
            <div><span style={link}>Returns policy</span></div>
            <div><span style={link}>Privacy &amp; cookies</span></div>
          </div>
        </div>

        {/* sidebar */}
        <div style={{ width: 320, flex: "none" }}>
          <div style={{ border: "1px solid #ddd", borderRadius: 8, padding: "16px 18px", ...small }}>
            <b style={{ fontSize: 18, color: "#1a1a1a" }}>Order summary</b>
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 10 }}><span>Item(s):</span><span>£49.99</span></div>
            <div style={{ display: "flex", justifyContent: "space-between" }}><span>Delivery:</span><span>£0.00</span></div>
            <div style={{ display: "flex", justifyContent: "space-between" }}><span>Discount:</span><span>−£5.00</span></div>
            <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid #ddd", marginTop: 8, paddingTop: 8, fontWeight: "bold" }}>
              <span>Total:</span><span>£44.99</span>
            </div>
            <div style={{ marginTop: 10, fontSize: 15 }}><span style={link}>Applied rewards</span> · <span style={link}>Change</span></div>
          </div>
          <div style={{ border: "1px solid #ddd", borderRadius: 8, padding: "16px 18px", marginTop: 16, ...small }}>
            <b style={{ fontSize: 18, color: "#1a1a1a" }}>Delivery address</b>
            <div style={{ marginTop: 8 }}>Sam R.<br />14 Millbrook Lane<br />Leeds LS6 2QT</div>
            <div style={{ marginTop: 8, fontSize: 15 }}><span style={link}>Change address</span></div>
          </div>
        </div>
      </div>

      {/* cookie bar */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          background: "#232F3E",
          color: "#fff",
          fontSize: 15,
          display: "flex",
          alignItems: "center",
          gap: 18,
          padding: "12px 28px",
        }}
      >
        <span style={{ flex: 1 }}>
          We use cookies to make your visit better. By using this site you agree to our cookie policy.{" "}
          <span style={{ textDecoration: "underline" }}>Learn more</span>
        </span>
        <span style={{ border: "1px solid #fff", borderRadius: 20, padding: "6px 20px" }}>Accept</span>
        <span style={{ border: "1px solid #999", borderRadius: 20, padding: "6px 20px", color: "#ddd" }}>Manage</span>
      </div>

      {/* Holo's cursor */}
      {cursor && (
        <div
          style={{
            position: "absolute",
            left: cursor.x,
            top: cursor.y,
            width: 26,
            height: 26,
            marginLeft: -4,
            marginTop: -4,
            pointerEvents: "none",
            zIndex: 10,
          }}
        >
          <svg viewBox="0 0 24 24" width="26" height="26">
            <path d="M5 3l14 8-6.5 1.5L9 19z" fill={theme.ink} stroke="#fff" strokeWidth="1.5" />
          </svg>
        </div>
      )}
    </div>
  );
};
