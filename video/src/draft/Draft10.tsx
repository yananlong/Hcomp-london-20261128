import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import "glance-overlay/overlay.css";
import { GazeGrid } from "glance-overlay/components/GazeGrid.jsx";
import { Dock, MenuBar, Wallpaper } from "../mac/Desktop";
import { ChromeWindow } from "../mac/ChromeWindow";
import { GlanceMark } from "../mac/icons";
import { GlanceChip, TRAIN_TILES } from "../glance/Glance";
import { FILLED, HomePage, ResultsPage, STRAINLINE_TITLE, STRAINLINE_URL, StrainlineFavicon } from "../site/Strainline";

// The 10-second draft: Glance used for real, on the page, the way it actually works.
// Nothing leaves the screen. The camera only zooms, Screen Studio style, onto the part that matters.
//   two blinks → the board opens over the page → the highlight moves to Station help (tick, tick)
//   → eyes close: the page goes dark, a soft tone rises → one warm flash with the click and chime
//   → the card shows it's picked ("Starting") → the board closes and Glance does the clicking:
//   the search fills in and the results open with Passenger Assist added → hard cut to the end card.

const WIN = { x: 150, y: 62, w: 1620, h: 870 };
const HELP = 2;

// Frames at 30 fps.
const F = {
  type1: 6, blink1: 40, blink2: 48, open: 56,
  look1: 70, type2: 74, look2: 84, zoomIn: 80,
  type3: 132, close: 150, flash: 186, type4: 192,
  hide: 206, zoomOut: 208, fill: 218, results: 240,
  cut: 262,
};

const ramp = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
const smooth = (t: number) => t * t * (3 - 2 * t);

// The caption chip types each line on at ~42 letters a second; the newest letters glow.
const LINES: [number, string][] = [
  [F.type1, "Two blinks bring up Glance."],
  [F.type2, "Look at a choice. It turns green."],
  [F.type3, "Close your eyes to pick it."],
  [F.type4, "A flash tells you it worked."],
];
function chipLine(f: number) {
  let cur = LINES[0];
  for (const l of LINES) if (f >= l[0]) cur = l;
  const typed = Math.max(0, Math.min(cur[1].length, Math.floor((f - cur[0]) * 1.4)));
  return { text: cur[1], typed, fresh: f < cur[0] + cur[1].length / 1.4 + 4 ? 3 : 0 };
}

// Glance's own pick styling, driven per frame (the stills stylesheet turns CSS animations off):
// --press is the commit press on the picked card, --rest is how far the other cards fade.
const PICK_CSS = `
.draft .gaze-grid[data-committed] .tile[data-state="picked"] { scale: var(--press, 1); }
.draft .gaze-grid[data-committed] .tile:not([data-state="picked"]) { opacity: var(--rest, .28) !important; scale: 1 !important; }
`;

export function Draft10() {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();

  if (f >= F.cut) {
    const blink = f >= 280 && f < 285 ? 0 : 1;
    return (
      <AbsoluteFill style={{ background: "#000", alignItems: "center", justifyContent: "center", color: "#fff", fontFamily: "var(--font-sans)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 34 }}>
          <GlanceMark size={150} mono="#fff" open={blink} />
          <span style={{ fontSize: 150, fontWeight: 700, letterSpacing: -6, lineHeight: 1 }}>Glance</span>
        </div>
      </AbsoluteFill>
    );
  }

  // Board open / closed, with the overlay's own timings: tiles .22 s, veil .25 s, a slight scale-up.
  const shown = smooth(ramp(f, F.open, F.open + 7)) * (1 - smooth(ramp(f, F.hide, F.hide + 7)));
  const veil = smooth(ramp(f, F.open, F.open + 8)) * (1 - smooth(ramp(f, F.hide, F.hide + 8)));

  // Where the eyes are, and the pick.
  const looking = f >= F.look2 ? HELP : f >= F.look1 ? 0 : -1;
  const holding = f >= F.close && f < F.flash;
  const hold = holding ? (f - F.close) / (F.flash - F.close) : 0;
  const picked = f >= F.flash;
  const pt = (f - F.flash) / (0.22 * fps);
  const press = picked && pt <= 1 ? interpolate(pt, [0, 0.3, 0.7, 1], [1, 0.96, 1.008, 1]) : 1;
  const rest = interpolate(f, [F.flash, F.flash + 4], [1, 0.28], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  // Eyes closed: the page drops to 95 % black in .12 s, then brightens with the timer to 72 %.
  const dim = holding ? Math.min(1, (f - F.close) / 4) * (0.95 - 0.23 * hold) : 0;
  // One warm flash, .34 s: 0 → full at 5 % → full to 25 % → 0.
  const ft = (f - F.flash) / (0.34 * fps);
  const flash = ft >= 0 && ft <= 1 ? interpolate(ft, [0, 0.05, 0.25, 1], [0, 1, 1, 0]) : 0;

  // Glance does the clicking: the search fills in, then the results open.
  const typedOf = (s: string, start: number) => s.slice(0, Math.max(0, Math.floor((f - start) * 2.2)));
  const search = f >= F.fill
    ? { from: typedOf(FILLED.from!, F.fill) || undefined, to: f >= F.fill + 9 ? typedOf(FILLED.to!, F.fill + 9) : undefined, out: FILLED.out, who: f >= F.fill + 12 ? FILLED.who : undefined, railcard: f >= F.fill + 12 ? FILLED.railcard : undefined }
    : {};
  const onResults = f >= F.results;
  const resultsIn = smooth(ramp(f, F.results, F.results + 6));

  // Camera: a smooth zoom onto Station help while you look and pick, and back out when Glance acts.
  const zIn = spring({ frame: f - F.zoomIn, fps, config: { damping: 22, stiffness: 70, mass: 1 } });
  const zOut = spring({ frame: f - F.zoomOut, fps, config: { damping: 22, stiffness: 70, mass: 1 } });
  const z = Math.max(0, zIn - zOut);
  const cs = 1 + 0.32 * z, cx = 640, cy = 680; // towards Station help, keeping the board and page in view
  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
  const cam = `translate(${clamp(960 - cx * cs, 1920 - 1920 * cs, 0)}px, ${clamp(540 - cy * cs, 1080 - 1080 * cs, 0)}px) scale(${cs})`;

  // The caption's eye: two quick blinks, then shut with the user until just after the flash.
  const shut = (f >= F.blink1 && f < F.blink1 + 4) || (f >= F.blink2 && f < F.blink2 + 4) || (f >= F.close && f < F.flash + 6);
  const line = chipLine(f);

  return (
    <AbsoluteFill className="draft" style={{ background: "#000", overflow: "hidden" }}>
      <style>{PICK_CSS}</style>
      <AbsoluteFill style={{ transform: cam, transformOrigin: "0 0" }}>
        <Wallpaper />
        <MenuBar />
        <ChromeWindow {...WIN} url={onResults ? `${STRAINLINE_URL}/book/results` : STRAINLINE_URL} title={STRAINLINE_TITLE} favicon={<StrainlineFavicon />}>
          <HomePage search={search} />
          {onResults && <div style={{ position: "absolute", inset: 0, opacity: resultsIn }}><ResultsPage /></div>}
          {veil > 0 && <div className="layer veil" data-on="" style={{ opacity: veil }} />}
          {shown > 0 && (
            <div style={{ position: "absolute", inset: 0, opacity: shown, transform: `scale(${0.985 + 0.015 * shown})`, ["--press" as string]: press, ["--rest" as string]: rest }}>
              <GazeGrid
                cols={2} rows={2} tiles={TRAIN_TILES} visible skin="glass"
                looking={picked ? -1 : looking} progress={hold} closed={holding}
                selection={picked ? { cell: HELP, state: "picked", tag: "Starting" } : undefined}
              />
            </div>
          )}
          {/* Glance's eyes-closed light, on the page like the real overlay. */}
          {dim > 0 && <div className="layer" style={{ background: "#000", opacity: dim }} />}
          {flash > 0 && <div className="layer" style={{ background: "#FFFDF9", opacity: flash }} />}
        </ChromeWindow>
        <Dock badge="1" />
      </AbsoluteFill>
      <GlanceChip text={line.text} typed={line.typed} fresh={line.fresh} open={shut ? 0 : 1} />

      {/* Glance's own sounds (sim/look/states.js): a tick when the highlight moves, a soft rising tone
          while the eyes are closed, then the click and chime on the pick. No music. */}
      <Sequence from={F.look1}><Audio src={staticFile("sfx/tick.wav")} /></Sequence>
      <Sequence from={F.look2}><Audio src={staticFile("sfx/tick.wav")} /></Sequence>
      <Sequence from={F.close}><Audio src={staticFile("sfx/hold.wav")} /></Sequence>
      <Sequence from={F.flash}><Audio src={staticFile("sfx/chime.wav")} /></Sequence>
    </AbsoluteFill>
  );
}
