import React from "react";
// The real overlay: same components and CSS as the extension ships.
import "glance-overlay/overlay.css";
import { GazeGrid } from "glance-overlay/components/GazeGrid.jsx";
import { Tile } from "glance-overlay/components/Tile.jsx";
import { GlanceMark } from "../mac/icons";

export type TileData = { title: string; detail?: string; variant?: string };

export const TRAIN_TILES: TileData[] = [
  { title: "Find trains", detail: "London to York on Saturday 14 December" },
  { title: "Change date", detail: "Now Saturday 14 December, after 09:00" },
  { title: "Station help", detail: "A ramp and someone to meet you" },
  { title: "My tickets", detail: "Two journeys coming up" },
];

// The board on a page: veil plus the 2 × 2 (or any shape) grid, inside a ChromeWindow page.
export function Board({
  tiles, cols = 2, rows = 2, looking = -1, progress = 0, closed = false, selection, veil = true,
}: {
  tiles: TileData[]; cols?: number; rows?: number; looking?: number; progress?: number; closed?: boolean;
  selection?: { cell: number; state: string; tag?: string }; veil?: boolean;
}) {
  return (
    <>
      {veil && <div className="layer veil" data-on="" />}
      <GazeGrid cols={cols} rows={rows} tiles={tiles} visible looking={looking} progress={progress} closed={closed} selection={selection} skin="glass" />
    </>
  );
}

// The eyes-closed light, with the extension's own classes (EyesClosedLight.jsx).
// dim: the hold has started, p is the timer (0 to 1). flash: the peak of the one warm flash (0 to 1).
// Stills have animations off, so the flash's opacity is set here instead of by its keyframes.
export function EyesLight({ dim, p = 0, flash = 0 }: { dim?: boolean; p?: number; flash?: number }) {
  return (
    <>
      <div className="layer eyes-dim" data-on={dim || undefined} style={{ ["--p" as string]: dim ? p : 0 }} />
      {flash > 0 && <div className="layer eyes-flash" style={{ opacity: flash }} />}
    </>
  );
}

// One tile on its own, out of the page: for the collage and the close-up.
// The light backing stands in for the veiled page the glass normally sits on.
export function LooseTile({
  tile, state = "idle", tag, w, h, x, y, rotate = 0, style,
}: {
  tile: TileData; state?: string; tag?: string; w: number; h: number; x: number; y: number; rotate?: number; style?: React.CSSProperties;
}) {
  return (
    <div
      className="gaze-grid"
      data-visible=""
      data-skin="glass"
      data-density="2"
      style={{
        position: "absolute", inset: "auto", left: x, top: y, width: w, height: h, padding: 0, display: "grid",
        borderRadius: 22, background: "rgba(246,245,242,.96)", transform: `rotate(${rotate}deg)`,
        boxShadow: "0 30px 60px -20px rgba(48,32,110,.55), 0 8px 18px rgba(48,32,110,.22)", ...style,
      }}
    >
      <Tile title={tile.title} detail={tile.detail} state={state} tag={tag} h="start" v="end" />
    </div>
  );
}

// The thread that runs through the whole film, like the voice pill in the Granola reference:
// Glance's eye and the line being said. New letters show in the accent colour for a moment.
export function GlanceChip({
  text, typed, fresh = 0, open = 1, x = 960, y = 952, look, eye = 50,
}: {
  text: string; typed?: number; fresh?: number; open?: number; x?: number; y?: number; look?: [number, number]; eye?: number;
}) {
  const n = typed ?? text.length;
  const settled = text.slice(0, Math.max(0, n - fresh));
  const glowing = text.slice(Math.max(0, n - fresh), n);
  return (
    <div
      style={{
        position: "absolute", left: x, top: y, transform: "translate(-50%, -100%)", display: "flex", alignItems: "center", gap: 16,
        padding: "12px 26px 12px 12px", borderRadius: 18, background: "#141414", color: "#fff",
        boxShadow: "0 0 0 1px rgba(255,255,255,.08), 0 18px 40px -10px rgba(30,20,70,.6)", whiteSpace: "nowrap",
      }}
    >
      <GlanceMark size={eye} open={open} look={look} />
      <span style={{ fontFamily: "var(--font-sans)", fontSize: 30, fontWeight: 500, letterSpacing: -0.3 }}>
        {settled}
        <span style={{ color: "#4FD1AC" }}>{glowing}</span>
      </span>
    </div>
  );
}
