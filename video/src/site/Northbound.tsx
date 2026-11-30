import React from "react";

// "Northbound": a made-up train booking site for the demo. Ordinary web density on purpose:
// small fields and a small button, the kind of page that is hard without a mouse.

const navy = "var(--navy)";
const cream = "#F6F1EA";
const font = "var(--sys)";

export function NorthboundFavicon() {
  return (
    <div style={{ width: 16, height: 16, borderRadius: 4, background: navy, display: "grid", placeItems: "center" }}>
      <svg width="10" height="10" viewBox="0 0 10 10"><path d="M5 1.5L8.5 6H6v2.5H4V6H1.5Z" fill="#F2A65A" /></svg>
    </div>
  );
}

function Header() {
  return (
    <div style={{ height: 70, display: "flex", alignItems: "center", padding: "0 56px", gap: 36, borderBottom: "1px solid #ECE6DD", background: "#fff" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{ width: 30, height: 30, borderRadius: 7, background: navy, display: "grid", placeItems: "center" }}>
          <svg width="16" height="16" viewBox="0 0 10 10"><path d="M5 1.5L8.5 6H6v2.5H4V6H1.5Z" fill="#F2A65A" /></svg>
        </div>
        <span style={{ fontSize: 22, fontWeight: 700, color: navy, letterSpacing: -0.4 }}>northbound</span>
      </div>
      <div style={{ flex: 1 }} />
      {["Live times", "Railcards", "Station help", "My tickets"].map((l) => <span key={l} style={{ fontSize: 15, color: "#3b4252" }}>{l}</span>)}
      <span style={{ fontSize: 15, color: "#fff", background: navy, padding: "8px 14px", borderRadius: 6 }}>Sign in</span>
    </div>
  );
}

function Field({ label, value, w }: { label: string; value: string; w: number }) {
  return (
    <div style={{ width: w, padding: "10px 14px", borderRadius: 8, border: "1px solid #DAD3C8", background: "#fff" }}>
      <div style={{ fontSize: 12, color: "#7a7f8a", marginBottom: 3 }}>{label}</div>
      <div style={{ fontSize: 17, color: "#1b1f29", fontWeight: 500, whiteSpace: "nowrap" }}>{value}</div>
    </div>
  );
}

export function SearchPage() {
  return (
    <div style={{ position: "absolute", inset: 0, background: cream, fontFamily: font }}>
      <Header />
      <div style={{ padding: "64px 56px 0" }}>
        <div style={{ fontSize: 60, fontWeight: 700, color: navy, letterSpacing: -1.6 }}>Where to next?</div>
        <div style={{ fontSize: 19, color: "#5b6170", marginTop: 8 }}>Tickets for every train in Britain, with no booking fee.</div>
        <div style={{ marginTop: 34, display: "flex", gap: 10, alignItems: "stretch", padding: 14, background: "#fff", borderRadius: 12, boxShadow: "0 1px 2px rgba(0,0,0,.06), 0 10px 30px -12px rgba(20,33,61,.25)", width: "fit-content" }}>
          <Field label="From" value="London King's Cross" w={250} />
          <Field label="To" value="York" w={170} />
          <Field label="Going out" value="Sat 14 Dec, after 09:00" w={240} />
          <Field label="Who's going" value="1 adult, Disabled Persons Railcard" w={330} />
          <div style={{ display: "grid", placeItems: "center", padding: "0 22px", borderRadius: 8, background: navy, color: "#fff", fontSize: 16, fontWeight: 600 }}>Find trains</div>
        </div>
        <div style={{ display: "flex", gap: 18, marginTop: 44 }}>
          <Card title="Need help at the station?" body="Book a ramp or someone to meet you. Add it when you buy your ticket." />
          <Card title="Save a third with a railcard" body="Railcard discounts are added to every fare automatically." />
          <Card title="Live departures" body="Platforms and delays for every station, updated each minute." />
        </div>
        <div style={{ marginTop: 40, fontSize: 15, color: "#5b6170", display: "flex", gap: 28 }}>
          <span style={{ fontWeight: 600, color: navy }}>Popular from London</span>
          {["Edinburgh from £39", "Manchester from £21", "Bristol from £18", "Leeds from £24", "Newcastle from £33"].map((t) => <span key={t} style={{ textDecoration: "underline" }}>{t}</span>)}
        </div>
      </div>
    </div>
  );
}

function Card({ title, body }: { title: string; body: string }) {
  return (
    <div style={{ width: 380, padding: "18px 20px", borderRadius: 10, background: "#fff", border: "1px solid #ECE6DD" }}>
      <div style={{ fontSize: 16, fontWeight: 600, color: navy }}>{title}</div>
      <div style={{ fontSize: 14, color: "#5b6170", marginTop: 6, lineHeight: 1.45 }}>{body}</div>
      <div style={{ fontSize: 14, color: navy, marginTop: 10, textDecoration: "underline" }}>Find out more</div>
    </div>
  );
}

// The checkout, after Glance has filled it in.
export function JourneyPage({ booked = false }: { booked?: boolean }) {
  return (
    <div style={{ position: "absolute", inset: 0, background: cream, fontFamily: font }}>
      <Header />
      <div style={{ padding: "44px 56px 0", display: "flex", gap: 28 }}>
        <div style={{ flex: 1, background: "#fff", borderRadius: 12, padding: "28px 32px", border: "1px solid #ECE6DD" }}>
          <div style={{ fontSize: 14, color: "#7a7f8a" }}>{booked ? "Booked. Your tickets are in My tickets." : "Check your journey"}</div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 22, marginTop: 14 }}>
            <Stop time="09:30" place="London King's Cross" />
            <div style={{ flex: 1, height: 2, background: "#DAD3C8", position: "relative", top: -8 }} />
            <Stop time="11:24" place="York" />
          </div>
          <div style={{ fontSize: 15, color: "#5b6170", marginTop: 16 }}>Saturday 14 December. Direct, 1 hour 54 minutes. Coach C, seat 12, wheelchair space.</div>
          <div style={{ marginTop: 26, padding: "16px 18px", borderRadius: 10, background: "#EFF7F3", border: "1px solid #CFE8DC", display: "flex", gap: 14, alignItems: "center" }}>
            <div style={{ width: 26, height: 26, borderRadius: 13, background: "#1F9D55", display: "grid", placeItems: "center", color: "#fff", fontSize: 15, fontWeight: 700 }}>✓</div>
            <div>
              <div style={{ fontSize: 16, fontWeight: 600, color: "#14532D" }}>Station help is booked</div>
              <div style={{ fontSize: 14, color: "#3f6b55", marginTop: 2 }}>A ramp and someone to meet you at King's Cross and at York.</div>
            </div>
          </div>
        </div>
        <div style={{ width: 380, background: "#fff", borderRadius: 12, padding: "28px 28px", border: "1px solid #ECE6DD", alignSelf: "flex-start" }}>
          <Row k="Advance single" v="£62.10" />
          <Row k="Railcard saving" v="−£20.50" />
          <Row k="Booking fee" v="£0.00" />
          <div style={{ height: 1, background: "#ECE6DD", margin: "14px 0" }} />
          <Row k="Total" v="£41.60" strong />
          <div style={{ marginTop: 18, textAlign: "center", padding: "12px 0", borderRadius: 8, background: navy, color: "#fff", fontSize: 16, fontWeight: 600 }}>{booked ? "Booked" : "Pay and book"}</div>
        </div>
      </div>
      {booked && (
        <div style={{ margin: "28px 56px 0", display: "flex", gap: 18 }}>
          <Card title="On the day" body="Staff will meet you at the King's Cross ticket office 20 minutes before the train." />
          <Card title="Arriving at York" body="Someone will be at the door of coach C with a ramp when the train stops." />
          <Card title="Change of plan?" body="Change or cancel for free until 18:00 the day before." />
        </div>
      )}
    </div>
  );
}

function Stop({ time, place }: { time: string; place: string }) {
  return (
    <div>
      <div style={{ fontSize: 40, fontWeight: 700, color: navy, letterSpacing: -1 }}>{time}</div>
      <div style={{ fontSize: 16, color: "#3b4252" }}>{place}</div>
    </div>
  );
}

function Row({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", fontSize: strong ? 20 : 15, fontWeight: strong ? 700 : 400, color: strong ? navy : "#3b4252", marginTop: 8 }}>
      <span>{k}</span><span>{v}</span>
    </div>
  );
}
