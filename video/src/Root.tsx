import React from "react";
import { Composition, Still, continueRender, delayRender, staticFile } from "remotion";
import "./styles.css";
import { Draft10 } from "./draft/Draft10";
import { FILM_FRAMES, Film } from "./film/Film";
import { S1, S2, S3, S4, S4a, S4b, S4c, S4d, S5, S5a, S6, S7 } from "./stills/Stills";

// Fonts, loaded before any frame is drawn: Hyperlegible Sans (the extension's own font) and
// TL Circular Bold (the parody site's headline face, from the local-only strainline folder).
const fontsReady = delayRender("fonts");
const load = async (family: string, file: string, weight: number) => {
  const face = new FontFace(family, `url(${staticFile(file)})`, { weight: String(weight) });
  await face.load();
  document.fonts.add(face);
};
Promise.all([
  load("Hyperlegible Sans", "fonts/HyperlegibleSans-Regular.woff2", 400),
  load("Hyperlegible Sans", "fonts/HyperlegibleSans-Medium.woff2", 500),
  load("Hyperlegible Sans", "fonts/HyperlegibleSans-Bold.woff2", 700),
  load("TLCircular", "strainline/TLCircular-Bold.woff2", 700),
]).then(() => continueRender(fontsReady));

const size = { width: 1920, height: 1080 };

export function Root() {
  return (
    <>
      <Composition id="film" component={Film} durationInFrames={FILM_FRAMES} fps={30} {...size} />
      <Composition id="draft10" component={Draft10} durationInFrames={300} fps={30} {...size} />
      <Still id="s1-mac" component={S1} {...size} />
      <Still id="s2-board" component={S2} {...size} />
      <Still id="s3-collage" component={S3} {...size} />
      <Still id="s4-closeup" component={S4} {...size} />
      <Still id="s4a-look" component={S4a} {...size} />
      <Still id="s4b-closed" component={S4b} {...size} />
      <Still id="s4c-flash" component={S4c} {...size} />
      <Still id="s4d-picked" component={S4d} {...size} />
      <Still id="s5-confirm" component={S5} {...size} />
      <Still id="s5a-results" component={S5a} {...size} />
      <Still id="s6-result" component={S6} {...size} />
      <Still id="s7-end" component={S7} {...size} />
    </>
  );
}
