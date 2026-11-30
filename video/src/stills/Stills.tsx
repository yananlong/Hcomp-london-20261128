import React from "react";
import { AbsoluteFill } from "remotion";
import { Dock, MenuBar, Notification, Wallpaper } from "../mac/Desktop";
import { ChromeWindow } from "../mac/ChromeWindow";
import { GlanceMark } from "../mac/icons";
import { JourneyPage, NorthboundFavicon, SearchPage } from "../site/Northbound";
import { Board, EyesLight, GlanceChip, LooseTile, TRAIN_TILES } from "../glance/Glance";
// @ts-ignore plain JS from the extension
import { confirmTiles } from "glance-overlay/layouts.js";

// Window placement on the 1920 × 1080 screen: wallpaper shows on every side, like the reference.
const WIN = { x: 150, y: 62, w: 1620, h: 870 };
const URL = "go-northbound.co.uk";

// Whole Mac, optionally with the camera pushed in (scale around a point on screen).
function Mac({ children, cam }: { children: React.ReactNode; cam?: { s: number; cx: number; cy: number } }) {
  // Clamp so a push-in never shows past the edge of the screen.
  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
  const t = cam
    ? `translate(${clamp(960 - cam.cx * cam.s, 1920 - 1920 * cam.s, 0)}px, ${clamp(540 - cam.cy * cam.s, 1080 - 1080 * cam.s, 0)}px) scale(${cam.s})`
    : undefined;
  return (
    <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: t, transformOrigin: "0 0" }}>{children}</AbsoluteFill>
    </AbsoluteFill>
  );
}

function Train({ children }: { children?: React.ReactNode }) {
  return <ChromeWindow {...WIN} url={URL} title="Northbound: train tickets" favicon={<NorthboundFavicon />}>{children}</ChromeWindow>;
}

// 1. The whole Mac. A message from Mum, a train site that needs a mouse.
export function S1() {
  return (
    <Mac>
      <Wallpaper />
      <MenuBar />
      <Train><SearchPage /></Train>
      <Notification from="Mum" text="Still coming up on Saturday? 🙂" />
      <Dock badge="1" running={["finder", "chrome"]} />
      <GlanceChip text="Booking a train usually means asking someone to do it." fresh={3} />
    </Mac>
  );
}

// 2. Two blinks: the page becomes four big choices.
export function S2() {
  return (
    <Mac>
      <Wallpaper />
      <MenuBar />
      <Train><SearchPage /><Board tiles={TRAIN_TILES} /></Train>
      <Dock badge="1" />
      <GlanceChip text="Glance turns any page into four big choices." />
    </Mac>
  );
}

// 3. The window steps away and the choices float on the desktop, like notes on a table.
// 4 is the same table with the camera pushed into one card.
function Collage({ picked, focus, wall = true }: { picked?: boolean; focus?: boolean; wall?: boolean }) {
  const [find, date, help, tickets] = TRAIN_TILES;
  const soft = focus ? { filter: "blur(10px)" } : undefined;
  return (
    <>
      {wall && <Wallpaper />}
      <MenuBar />
      <LooseTile tile={find} x={90} y={330} w={470} h={290} rotate={-3.5} style={soft} />
      <LooseTile tile={date} x={1365} y={160} w={470} h={290} rotate={3} style={soft} />
      <LooseTile tile={tickets} x={1375} y={540} w={450} h={280} rotate={-2.5} style={soft} />
      <LooseTile tile={help} x={610} y={250} w={720} h={440} rotate={-1.2} state={picked ? "picked" : "looking"} tag={picked ? "Station help added" : undefined} />
      <Dock badge="1" />
    </>
  );
}

export function S3() {
  return (
    <Mac>
      <Collage />
      <GlanceChip text="Look at one. It turns green." />
    </Mac>
  );
}

// 4. Close-up, like the Finder reference: the camera pushes into the card's words, the desktop goes soft.
export function S4() {
  return (
    <>
      {/* The wallpaper stays outside the camera so its grain and lines keep their real size. */}
      <Wallpaper blur={18} scale={1.3} />
      <AbsoluteFill style={{ transform: "translate(-1281px,-972px) scale(2.7)", transformOrigin: "0 0" }}><Collage picked focus wall={false} /></AbsoluteFill>
      <GlanceChip text="Close your eyes to pick it. A flash tells you it worked." open={0} />
    </>
  );
}

// 4a to 4d: picking with closed eyes, exactly as the extension does it, on the page in Chrome.
// Station help is tile 2 (bottom left). The chip's eye closes with the user's.
function PickBeat({ beat }: { beat: "look" | "closed" | "flash" | "picked" }) {
  const picked = beat === "picked";
  const chip = {
    look: "Look at Station help. It turns green.",
    closed: "Close your eyes on it. The screen goes dark, so you feel it start.",
    flash: "One warm flash: it's picked. Open your eyes.",
    picked: "Station help added.",
  }[beat];
  return (
    <Mac>
      <Wallpaper />
      <MenuBar />
      <Train>
        <SearchPage />
        <Board
          tiles={TRAIN_TILES}
          looking={picked ? -1 : 2}
          progress={beat === "closed" ? 0.15 : 0}
          closed={beat === "closed"}
          selection={picked ? { cell: 2, state: "picked", tag: "Station help added" } : undefined}
        />
        <EyesLight dim={beat === "closed"} p={0.15} flash={beat === "flash" ? 1 : 0} />
      </Train>
      <Dock badge="1" />
      <GlanceChip text={chip} open={beat === "closed" || beat === "flash" ? 0 : 1} />
    </Mac>
  );
}
export const S4a = () => <PickBeat beat="look" />;
export const S4b = () => <PickBeat beat="closed" />;
export const S4c = () => <PickBeat beat="flash" />;
export const S4d = () => <PickBeat beat="picked" />;

// 5. Back in the window. Glance filled the booking in; one question left.
export function S5() {
  return (
    <Mac>
      <Wallpaper />
      <MenuBar />
      <Train>
        <JourneyPage />
        <Board tiles={confirmTiles(2, 1, "Book the 09:30 to York for £41.60?")} cols={2} rows={1} looking={0} />
      </Train>
      <Dock badge="1" />
      <GlanceChip text="Glance does the clicking. You just say yes." />
    </Mac>
  );
}

// 6. Result: booked, in Chrome, where Glance works. The tickets arrive as a notification.
export function S6() {
  return (
    <Mac>
      <Wallpaper />
      <MenuBar />
      <Train><JourneyPage booked /></Train>
      <Notification
        from="Northbound"
        text="Your tickets for Saturday are ready. Station help is booked at King's Cross and York."
        icon={<div style={{ width: 44, height: 44, borderRadius: 10, background: "var(--navy)", display: "grid", placeItems: "center" }}><svg width="22" height="22" viewBox="0 0 10 10"><path d="M5 1.5L8.5 6H6v2.5H4V6H1.5Z" fill="#F2A65A" /></svg></div>}
      />
      <Dock badge="1" />
      <GlanceChip text="Booked with only a look." />
    </Mac>
  );
}

// 7. End card: the accent colour, full bleed, like the reference's last beat.
export function S7() {
  return (
    <AbsoluteFill style={{ background: "#29A383", alignItems: "center", justifyContent: "center", fontFamily: "var(--font-sans)", color: "#000" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 34 }}>
        <GlanceMark size={150} />
        <span style={{ fontSize: 150, fontWeight: 700, letterSpacing: -6, lineHeight: 1 }}>Glance</span>
      </div>
      <div style={{ marginTop: 48, fontSize: 40, fontWeight: 500, textAlign: "center", lineHeight: 1.3, letterSpacing: -0.5 }}>
        Use the web with only your eyes.<br />No hands or voice needed.
      </div>
    </AbsoluteFill>
  );
}
