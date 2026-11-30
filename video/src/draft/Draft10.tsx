import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import "glance-overlay/overlay.css";
import { Tile } from "glance-overlay/components/Tile.jsx";
import { Dock, MenuBar, Wallpaper } from "../mac/Desktop";
import { ChromeWindow } from "../mac/ChromeWindow";
import { GlanceMark } from "../mac/icons";
import { GlanceChip, TRAIN_TILES } from "../glance/Glance";
import { HomePage, ResultsPage, STRAINLINE_TITLE, STRAINLINE_URL, StrainlineFavicon } from "../site/Strainline";

// The 10-second draft: the heart of the film, in one continuous take like the Granola reference.
// Two blinks bring up the board → the window steps away and the same four cards fly onto the desktop →
// look (green) → eyes close (dark) → one warm flash with the chime → picked → the cards fly home → hard cut to the end card.
// The four cards are the hero objects: the very same elements move from the board to the desktop and back.

const WIN = { x: 150, y: 62, w: 1620, h: 870 };
const PAGE = { x: 150, y: 150, w: 1620, h: 782 }; // under the tab strip and toolbar

// Board cells: the glass grid has 12 px padding and 10 px gaps (overlay.css).
const cw = (PAGE.w - 24 - 10) / 2, ch = (PAGE.h - 24 - 10) / 2;
type Rect = { x: number; y: number; w: number; h: number; r: number };
const GRID: Rect[] = [0, 1, 2, 3].map((i) => ({ x: PAGE.x + 12 + (i % 2) * (cw + 10), y: PAGE.y + 12 + Math.floor(i / 2) * (ch + 10), w: cw, h: ch, r: 0 }));
// Desktop collage, same as still 3. Order follows TRAIN_TILES: find, date, help, tickets.
const DESK: Rect[] = [
  { x: 90, y: 330, w: 470, h: 290, r: -3.5 },
  { x: 1365, y: 160, w: 470, h: 290, r: 3 },
  { x: 610, y: 250, w: 720, h: 440, r: -1.2 },
  { x: 1375, y: 540, w: 450, h: 280, r: -2.5 },
];
const EDGE: [string, string][] = [["start", "start"], ["end", "start"], ["start", "end"], ["end", "end"]];
const HELP = 2;

// Timeline, in frames at 30 fps.
const F = {
  type1: 6, blink1: 44, blink2: 53, board: 62,
  morph: 82, type2: 88,
  look: 116, push: 116,
  type3: 146, close: 158, flash: 196, type4: 206,
  back: 236, cut: 270, end: 300,
};

const ease = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: (t) => 1 - Math.pow(1 - t, 3) });
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

// One card, flying between rects. Blur grows with speed, like the reference's fly-ins.
function FlyTile({ i, rect, blur, state, tag, opacity = 1, scale = 1 }: { i: number; rect: Rect; blur: number; state: string; tag?: string; opacity?: number; scale?: number }) {
  const t = TRAIN_TILES[i];
  return (
    <div
      className="gaze-grid"
      data-visible=""
      data-skin="glass"
      data-density="2"
      style={{
        position: "absolute", inset: "auto", left: rect.x, top: rect.y, width: rect.w, height: rect.h, padding: 0, display: "grid",
        borderRadius: 22, background: "rgba(246,245,242,.96)", transform: `rotate(${rect.r}deg) scale(${scale})`, opacity,
        filter: blur > 0.3 ? `blur(${blur}px)` : undefined,
        boxShadow: "0 30px 60px -20px rgba(48,32,110,.5), 0 8px 18px rgba(48,32,110,.18)",
      }}
    >
      <Tile title={t.title} detail={t.detail} state={state} tag={tag} h={EDGE[i][0]} v={EDGE[i][1]} />
    </div>
  );
}

// The chip's line for each beat, typed on at about 30 letters a second; the newest three glow.
function chipLine(f: number) {
  const lines: [number, string][] = [
    [F.type1, "Two blinks bring up Glance."],
    [F.type2, "Look at one. It turns green."],
    [F.type3, "Close your eyes to pick it."],
    [F.type4, "A flash tells you it worked."],
  ];
  let cur = lines[0];
  for (const l of lines) if (f >= l[0]) cur = l;
  const typed = Math.max(0, Math.min(cur[1].length, Math.floor((f - cur[0]) * 1.1)));
  const settledAt = cur[0] + cur[1].length / 1.1 + 4;
  return { text: cur[1], typed, fresh: f < settledAt ? 3 : 0 };
}

export function Draft10() {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();

  if (f >= F.cut) {
    // Hard cut, like the reference's last beat: black, the eye and the name, all white.
    const blink = f >= 284 && f < 289 ? 0 : 1;
    return (
      <AbsoluteFill style={{ background: "#000", alignItems: "center", justifyContent: "center", color: "#fff", fontFamily: "var(--font-sans)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 34 }}>
          <GlanceMark size={150} mono="#fff" open={blink} />
          <span style={{ fontSize: 150, fontWeight: 700, letterSpacing: -6, lineHeight: 1 }}>Glance</span>
        </div>
      </AbsoluteFill>
    );
  }

  // Window: present, steps away for the collage, comes back with the results.
  const away = ease(f, F.morph, F.morph + 18);
  const home = ease(f, F.back + 8, F.back + 24);
  const winShown = f < F.back ? 1 - away : home;
  const winScale = mix(0.93, 1, winShown);

  // Board veil on the page.
  const veilIn = ease(f, F.board, F.board + 8);
  const veilOut = f < F.back ? 1 - away : 1 - ease(f, F.back + 22, F.back + 32);
  const veil = f < F.back ? veilIn * veilOut : home * veilOut;

  // Cards: fly in (springs with a little overshoot), to the desk, back to the board, then fade into the page.
  const cards = [0, 1, 2, 3].map((i) => {
    const s = (start: number) => spring({ frame: f - start - i * 3, fps, config: { damping: 14, stiffness: 140, mass: 0.7 } });
    const inP = s(F.board), toDesk = s(F.morph), toHome = s(F.back);
    const pos = (p: number) => {
      const a = f < F.back ? GRID[i] : DESK[i];
      const b = f < F.back ? DESK[i] : GRID[i];
      return { x: mix(a.x, b.x, p), y: mix(a.y, b.y, p), w: mix(a.w, b.w, p), h: mix(a.h, b.h, p), r: mix(a.r, b.r, p) };
    };
    const p = f < F.back ? toDesk : toHome;
    const pPrev = f < F.back ? s(F.morph + 1) : s(F.back + 1); // the previous frame
    let rect = pos(p);
    let blur = Math.min(14, Math.abs(p - pPrev) * 160);
    let opacity = 1;
    if (f < F.morph) {
      // Fly up from below into the board.
      const dy = (1 - inP) * 140;
      rect = { ...GRID[i], y: GRID[i].y + dy };
      blur = Math.min(14, Math.abs(inP - s(F.board + 1)) * 160);
      opacity = Math.min(1, Math.max(0, (f - F.board - i * 3) / 4));
    }
    if (f >= F.back) opacity = 1 - ease(f, F.back + 22, F.back + 32);
    return { rect, blur, opacity };
  });

  // States: Station help looks green, then is picked with its tag; the rest fade like data-committed.
  const picked = f >= F.flash;
  const looking = f >= F.look && !picked;
  const fadeOthers = picked && f < F.back ? mix(1, 0.28, ease(f, F.flash, F.flash + 4)) : 1;
  // commit-press: 1 → .96 → 1.008 → 1 over .22 s.
  const pt = (f - F.flash) / (0.22 * fps);
  const press = picked && pt <= 1 ? interpolate(pt, [0, 0.3, 0.7, 1], [1, 0.96, 1.008, 1]) : 1;

  // Camera: push into Station help while looking, pull back before the cards fly home.
  const push = ease(f, F.push, F.push + 34) * (1 - ease(f, F.back - 4, F.back + 12));
  const cs = 1 + 0.22 * push, cx = 970, cy = 470;
  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
  const camT = `translate(${clamp(960 - cx * cs, 1920 - 1920 * cs, 0)}px, ${clamp(540 - cy * cs, 1080 - 1080 * cs, 0)}px) scale(${cs})`;

  // Eyes closed: the screen drops to 95 % black in .12 s, then brightens with the timer to 72 %.
  const holding = f >= F.close && f < F.flash;
  const p = (f - F.close) / (F.flash - F.close);
  const dim = holding ? Math.min(1, (f - F.close) / 4) * (0.95 - 0.23 * p) : 0;
  // One warm flash, .34 s: 0 → full at 5 % → full to 25 % → 0.
  const ft = (f - F.flash) / (0.34 * fps);
  const flash = ft >= 0 && ft <= 1 ? interpolate(ft, [0, 0.05, 0.25, 1], [0, 1, 1, 0]) : 0;

  // The chip's eye: two quick blinks, then closed with the user, open again after the flash.
  const blinkAt = (s: number) => f >= s && f < s + 4;
  const eyeOpen = blinkAt(F.blink1) || blinkAt(F.blink2) || (f >= F.close && f < F.flash + 8) ? 0 : 1;
  const line = chipLine(f);

  return (
    <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: camT, transformOrigin: "0 0" }}>
        <Wallpaper />
        <MenuBar />
        {winShown > 0.01 && (
          <div style={{ position: "absolute", inset: 0, opacity: winShown, transform: `scale(${winScale})`, transformOrigin: "960px 500px", filter: winShown < 0.98 ? `blur(${(1 - winShown) * 8}px)` : undefined }}>
            <ChromeWindow {...WIN} url={STRAINLINE_URL} title={STRAINLINE_TITLE} favicon={<StrainlineFavicon />}>
              {f < F.back ? <HomePage /> : <ResultsPage />}
              <div className="layer veil" data-on="" style={{ opacity: veil }} />
            </ChromeWindow>
          </div>
        )}
        {f >= F.board && cards.map((c, i) => (
          <FlyTile
            key={i}
            i={i}
            rect={c.rect}
            blur={c.blur}
            opacity={c.opacity * (i === HELP ? 1 : fadeOthers)}
            scale={i === HELP ? press : 1}
            state={i === HELP ? (picked ? "picked" : looking ? "looking" : "idle") : "idle"}
            tag={i === HELP && picked ? "Station help added" : undefined}
          />
        ))}
        <Dock badge="1" />
      </AbsoluteFill>
      {dim > 0 && <AbsoluteFill style={{ background: "#000", opacity: dim }} />}
      {flash > 0 && <AbsoluteFill style={{ background: "#FFFDF9", opacity: flash }} />}
      <GlanceChip text={line.text} typed={line.typed} fresh={line.fresh} open={eyeOpen} />

      {/* Glance's own cues (voice.js), plus a soft whoosh for the cards. No music. */}
      <Sequence from={F.board}><Audio src={staticFile("sfx/start.wav")} /></Sequence>
      <Sequence from={F.morph}><Audio src={staticFile("sfx/whoosh.wav")} volume={0.6} /></Sequence>
      <Sequence from={F.look}><Audio src={staticFile("sfx/tick.wav")} /></Sequence>
      <Sequence from={F.flash}><Audio src={staticFile("sfx/done.wav")} /></Sequence>
      <Sequence from={F.back}><Audio src={staticFile("sfx/whoosh.wav")} volume={0.5} /></Sequence>
    </AbsoluteFill>
  );
}
