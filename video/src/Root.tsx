import React from "react";
import { Still, continueRender, delayRender, staticFile } from "remotion";
import "./styles.css";
import { S1, S2, S3, S4, S4a, S4b, S4c, S4d, S5, S6, S7 } from "./stills/Stills";

// Hyperlegible Sans, the extension's own font, loaded before any frame is drawn.
const fontsReady = delayRender("Hyperlegible Sans");
Promise.all(
  ([[400, "Regular"], [500, "Medium"], [700, "Bold"]] as const).map(async ([weight, file]) => {
    const face = new FontFace("Hyperlegible Sans", `url(${staticFile(`fonts/HyperlegibleSans-${file}.woff2`)})`, { weight: String(weight) });
    await face.load();
    document.fonts.add(face);
  }),
).then(() => continueRender(fontsReady));

const size = { width: 1920, height: 1080 };

export function Root() {
  return (
    <>
      <Still id="s1-mac" component={S1} {...size} />
      <Still id="s2-board" component={S2} {...size} />
      <Still id="s3-collage" component={S3} {...size} />
      <Still id="s4-closeup" component={S4} {...size} />
      <Still id="s4a-look" component={S4a} {...size} />
      <Still id="s4b-closed" component={S4b} {...size} />
      <Still id="s4c-flash" component={S4c} {...size} />
      <Still id="s4d-picked" component={S4d} {...size} />
      <Still id="s5-confirm" component={S5} {...size} />
      <Still id="s6-result" component={S6} {...size} />
      <Still id="s7-end" component={S7} {...size} />
    </>
  );
}
