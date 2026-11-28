// Draws the toolbar icon (a glassy eye on a violet-to-teal tile) as PNGs without image libraries.
import { writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import path from "node:path";

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
  return Buffer.concat([len, td, c]);
};

function png(size) {
  const ss = 4; // supersampling
  const rows = [];
  const mix = (a, b, t) => a + (b - a) * t;
  for (let y = 0; y < size; y++) {
    const row = [0];
    for (let x = 0; x < size; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < ss; sy++) for (let sx = 0; sx < ss; sx++) {
        const u = (x + (sx + 0.5) / ss) / size, v = (y + (sy + 0.5) / ss) / size;
        // rounded square
        const rad = 0.22, dx = Math.max(Math.abs(u - 0.5) - (0.5 - rad), 0), dy = Math.max(Math.abs(v - 0.5) - (0.5 - rad), 0);
        if (Math.hypot(dx, dy) > rad) continue;
        const t = (u + v) / 2;
        let pr = mix(124, 20, t), pg = mix(92, 184, t), pb = mix(255, 196, t);
        // specular sheen on the top half
        if (v < 0.45) { const s = (0.45 - v) * 0.5; pr = mix(pr, 255, s); pg = mix(pg, 255, s); pb = mix(pb, 255, s); }
        // eye: almond = intersection of two circles
        const cy = 0.5, w = 0.36, k = Math.hypot(u - 0.5, Math.abs(v - cy) + 0.42) ;
        const inEye = Math.abs(u - 0.5) < w && k < 0.62 && Math.hypot(u - 0.5, (v - cy) * 1.0) < 0.4;
        if (inEye) { pr = 250; pg = 252; pb = 255; }
        const d = Math.hypot(u - 0.5, v - cy);
        if (d < 0.15) { pr = 40; pg = 30; pb = 90; }
        if (d < 0.07) { pr = 10; pg = 10; pb = 25; }
        if (Math.hypot(u - 0.545, v - cy + 0.05) < 0.035) { pr = 255; pg = 255; pb = 255; }
        r += pr; g += pg; b += pb; a += 255;
      }
      const n = ss * ss, cov = a / 255;
      row.push(cov ? Math.round(r / cov) : 0, cov ? Math.round(g / cov) : 0, cov ? Math.round(b / cov) : 0, Math.round(a / n));
    }
    rows.push(Buffer.from(row));
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr), chunk("IDAT", deflateSync(Buffer.concat(rows))), chunk("IEND", Buffer.alloc(0)),
  ]);
}

const dir = path.resolve(import.meta.dirname, "..", "public", "icons");
for (const s of [16, 32, 48, 128]) writeFileSync(path.join(dir, `icon${s}.png`), png(s));
console.log("icons written");
