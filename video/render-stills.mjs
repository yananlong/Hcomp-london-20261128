// Bundles once and renders every still to out/. Usage: node render-stills.mjs [id ...]
import { bundle } from "@remotion/bundler";
import { getCompositions, renderStill } from "@remotion/renderer";
import path from "node:path";

const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), webpackOverride: (await import("./webpack-override.mjs")).default });
const comps = await getCompositions(serveUrl);
const only = process.argv.slice(2);
for (const c of comps) {
  if (only.length ? !only.includes(c.id) : c.durationInFrames > 1) continue;
  await renderStill({ serveUrl, composition: c, output: `out/${c.id}.png` });
  console.log("rendered", c.id);
}
