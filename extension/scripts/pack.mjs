// Packs dist/ into release/glance.zip (Load unpacked / drag-and-drop) and release/glance.crx.
// The CRX signing key lives in extension/key.pem (gitignored). It is created on first run;
// keep it to keep the same extension ID across builds.
import crx3 from "crx3";
import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const dist = path.join(root, "dist");
const out = path.join(root, process.env.PACK_OUT || "release");
mkdirSync(out, { recursive: true });
const { version } = JSON.parse(readFileSync(path.join(dist, "manifest.json"), "utf8"));

await crx3([dist], {
  keyPath: path.join(root, "key.pem"),
  crxPath: path.join(out, "glance.crx"),
  zipPath: path.join(out, "glance.zip"),
});
console.log(`Packed v${version} -> release/glance.zip, release/glance.crx`);
