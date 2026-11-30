import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";

// The Mac: brown wallpaper (the user's reference, darkened in the middle so white UI stands out),
// film grain and faint scan lines like the reference, a menu bar with the notch, and a floating Dock.

const grain = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='320' height='320'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`,
)}`;

// Which wallpaper file the Mac uses. A context so test stills can try other colours.
export const WallContext = React.createContext("wallpaper.jpg");

export function Wallpaper({ blur = 0, scale = 1 }: { blur?: number; scale?: number }) {
  const file = React.useContext(WallContext);
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: "#3a1d16" }}>
      <Img
        src={staticFile(file)}
        style={{ width: "100%", height: "100%", objectFit: "cover", filter: blur ? `blur(${blur}px)` : undefined, transform: `scale(${scale})` }}
      />
      <AbsoluteFill style={{ backgroundImage: `url("${grain}")`, opacity: 0.2, mixBlendMode: "overlay" }} />
      <AbsoluteFill style={{ background: "repeating-linear-gradient(0deg, rgba(255,236,220,.035) 0 1px, transparent 1px 4px)" }} />
    </AbsoluteFill>
  );
}

const MENUS: Record<string, string[]> = {
  Chrome: ["File", "Edit", "View", "History", "Bookmarks", "Profiles", "Tab", "Window", "Help"],
  Messages: ["File", "Edit", "View", "Conversations", "Window", "Help"],
  Finder: ["File", "Edit", "View", "Go", "Window", "Help"],
};

export function MenuBar({ app = "Chrome", time = "Sat 14 Dec  09:41" }: { app?: string; time?: string }) {
  return (
    <div
      style={{
        position: "absolute", left: 0, top: 0, right: 0, height: 36, display: "flex", alignItems: "center", gap: 24,
        padding: "0 22px", color: "#fff", fontFamily: "var(--sys)", fontSize: 15, fontWeight: 500, letterSpacing: 0,
        textShadow: "0 1px 2px rgba(0,0,0,.18)", background: "rgba(60,40,130,.16)", backdropFilter: "blur(24px)",
      }}
    >
      <svg width="16" height="19" viewBox="0 0 22 26" fill="#fff" style={{ marginRight: 2 }}>
        <path d="M18.1 13.9c0-2.9 2.3-4.2 2.4-4.3-1.3-1.9-3.4-2.2-4.1-2.2-1.7-.2-3.4 1-4.3 1s-2.2-1-3.7-1c-1.9 0-3.6 1.1-4.6 2.8-2 3.4-.5 8.4 1.4 11.2 1 1.4 2.1 2.9 3.5 2.8 1.4-.1 1.9-.9 3.6-.9s2.1.9 3.6.9c1.5 0 2.4-1.4 3.3-2.7 1.1-1.5 1.5-3 1.5-3.1 0 0-2.6-1-2.6-4.5zM15.4 5.4c.8-.9 1.3-2.2 1.2-3.4-1.1 0-2.5.7-3.3 1.7-.7.8-1.4 2.1-1.2 3.3 1.3.1 2.5-.6 3.3-1.6z" />
      </svg>
      <span style={{ fontWeight: 700 }}>{app}</span>
      {(MENUS[app] ?? MENUS.Finder).map((m) => <span key={m} style={{ opacity: 0.95 }}>{m}</span>)}
      <div style={{ flex: 1 }} />
      <StatusIcons />
      <span style={{ whiteSpace: "pre" }}>{time}</span>
      {/* The notch */}
      <div style={{ position: "absolute", left: "50%", top: 0, width: 220, height: 36, marginLeft: -110, background: "#000", borderRadius: "0 0 14px 14px" }} />
    </div>
  );
}

function StatusIcons() {
  const s = { stroke: "#fff", strokeWidth: 1.8, fill: "none", strokeLinecap: "round" as const };
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
      <svg width="28" height="14" viewBox="0 0 28 14"><rect x="1" y="1" width="23" height="12" rx="3.5" {...s} strokeWidth={1.3} opacity={0.9} /><rect x="3" y="3" width="17" height="8" rx="2" fill="#fff" /><path d="M26 5v4" {...s} /></svg>
      <svg width="20" height="15" viewBox="0 0 20 15"><path d="M2 5.5a11.5 11.5 0 0 1 16 0" {...s} /><path d="M5 8.6a7 7 0 0 1 10 0" {...s} /><circle cx="10" cy="12.2" r="1.6" fill="#fff" /></svg>
      <svg width="17" height="17" viewBox="0 0 17 17"><circle cx="7" cy="7" r="5.2" {...s} /><path d="M11 11l4.5 4.5" {...s} /></svg>
      <svg width="20" height="16" viewBox="0 0 20 16"><rect x="1" y="1.5" width="18" height="5.5" rx="2.75" {...s} strokeWidth={1.4} /><circle cx="15.5" cy="4.25" r="1.6" fill="#fff" /><rect x="1" y="9" width="18" height="5.5" rx="2.75" {...s} strokeWidth={1.4} /><circle cx="4.5" cy="11.75" r="1.6" fill="#fff" /></svg>
    </div>
  );
}

// The real macOS icons, rendered from the installed apps (NSWorkspace), so the Dock is one-to-one Apple.
export function AppIcon({ id, size }: { id: string; size: number }) {
  return <Img src={staticFile(`dock/${id}.png`)} style={{ width: size, height: size, display: "block" }} />;
}

const APPS = ["finder", "messages", "chrome", "settings"];

export function Dock({ running = ["finder", "chrome"], badge }: { running?: string[]; badge?: string }) {
  return (
    <div
      style={{
        position: "absolute", left: "50%", bottom: 12, transform: "translateX(-50%)", display: "flex", gap: 10, padding: "9px 12px 12px",
        borderRadius: 26, background: "rgba(255,255,255,.17)", border: "1px solid rgba(255,255,255,.3)",
        backdropFilter: "blur(30px) saturate(1.4)", boxShadow: "0 12px 34px rgba(48,32,110,.28)",
      }}
    >
      {APPS.map((id) => (
        <div key={id} style={{ position: "relative", width: 70, height: 70 }}>
          <AppIcon id={id} size={70} />
          {badge && id === "messages" && (
            <div style={{ position: "absolute", right: -4, top: -4, minWidth: 24, height: 24, borderRadius: 12, background: "#FF3B30", color: "#fff", fontFamily: "var(--sys)", fontSize: 14, fontWeight: 600, display: "grid", placeItems: "center", padding: "0 6px" }}>{badge}</div>
          )}
          {running.includes(id) && <div style={{ position: "absolute", left: "50%", bottom: -8, width: 5, height: 5, marginLeft: -2.5, borderRadius: 3, background: "rgba(255,255,255,.85)" }} />}
        </div>
      ))}
    </div>
  );
}

// A macOS notification banner, top right under the menu bar.
export function Notification({ from, text, icon, style }: { from: string; text: string; icon?: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <div
      style={{
        position: "absolute", top: 50, right: 18, width: 400, display: "flex", gap: 14, alignItems: "center", padding: "14px 16px",
        borderRadius: 20, background: "rgba(246,244,242,.86)", backdropFilter: "blur(30px) saturate(1.6)",
        boxShadow: "0 0 0 1px rgba(0,0,0,.08), 0 14px 34px rgba(48,32,110,.3)", fontFamily: "var(--sys)", color: "#1d1d1f", ...style,
      }}
    >
      {icon ?? <AppIcon id="messages" size={44} />}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 15, fontWeight: 600 }}>
          <span>{from}</span><span style={{ fontWeight: 400, fontSize: 13, color: "#86868b" }}>now</span>
        </div>
        <div style={{ fontSize: 15, lineHeight: 1.3, marginTop: 2 }}>{text}</div>
      </div>
    </div>
  );
}
