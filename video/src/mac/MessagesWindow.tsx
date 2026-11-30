import React from "react";

// A small Messages window: one conversation, macOS bubbles.
export type Msg = { me?: boolean; text: string };

export function MessagesWindow({ x, y, w = 600, h = 560, contact, messages }: { x: number; y: number; w?: number; h?: number; contact: string; messages: Msg[] }) {
  return (
    <div
      style={{
        position: "absolute", left: x, top: y, width: w, height: h, borderRadius: 14, overflow: "hidden", background: "#fff",
        fontFamily: "var(--sys)", display: "flex", flexDirection: "column",
        boxShadow: "0 0 0 1px rgba(30,20,70,.28), 0 34px 90px rgba(48,32,110,.5), 0 10px 24px rgba(48,32,110,.28)",
      }}
    >
      <div style={{ height: 64, display: "flex", alignItems: "center", gap: 14, padding: "0 18px", borderBottom: "1px solid #ECECEC", background: "#F6F6F6" }}>
        <div style={{ display: "flex", gap: 9 }}>
          {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => <div key={c} style={{ width: 13, height: 13, borderRadius: 7, background: c }} />)}
        </div>
        <div style={{ flex: 1, textAlign: "center", marginRight: 60 }}>
          <div style={{ width: 34, height: 34, borderRadius: 17, margin: "0 auto", background: "linear-gradient(#B9A18E,#8D725F)", color: "#fff", fontSize: 15, fontWeight: 600, display: "grid", placeItems: "center" }}>{contact[0]}</div>
          <div style={{ fontSize: 12, color: "#1d1d1f", marginTop: 2 }}>{contact}</div>
        </div>
      </div>
      <div style={{ flex: 1, padding: "22px 20px", display: "flex", flexDirection: "column", gap: 10, justifyContent: "flex-end" }}>
        {messages.map((m, i) => (
          <div
            key={i}
            style={{
              alignSelf: m.me ? "flex-end" : "flex-start", maxWidth: "76%", padding: "10px 15px", borderRadius: 20, fontSize: 18, lineHeight: 1.35,
              background: m.me ? "#0A84FF" : "#E9E9EB", color: m.me ? "#fff" : "#1d1d1f",
            }}
          >
            {m.text}
          </div>
        ))}
        <div style={{ alignSelf: "flex-end", fontSize: 12, color: "#8e8e93", marginRight: 4 }}>Delivered</div>
      </div>
      <div style={{ height: 54, borderTop: "1px solid #ECECEC", display: "flex", alignItems: "center", padding: "0 18px" }}>
        <div style={{ flex: 1, height: 32, borderRadius: 16, border: "1px solid #DCDCDC", fontSize: 15, color: "#9a9aa0", display: "flex", alignItems: "center", padding: "0 14px" }}>iMessage</div>
      </div>
    </div>
  );
}
