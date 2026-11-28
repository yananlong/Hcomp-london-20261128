import { useState } from "react";
import { FAMILIES, Grid, Cell } from "glance-ui";
import { contrastRatio } from "../contrast.js";
import { Section } from "../App.jsx";

// The token list lives in glance.css (:root, :host); the values below are read live from the page.
const COLOUR_TOKENS = ["--paper", "--paper-2", "--ink", "--ink-2", "--rule", "--rule-strong", "--bad"];
const tokenValue = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

function Swatches() {
  return (
    <div className="tok-swatches">
      {COLOUR_TOKENS.map((name) => (
        <figure key={name} className="tok-swatch">
          <i style={{ background: `var(${name})` }} />
          <figcaption>
            <b>{name}</b>
            <code>{tokenValue(name)}</code>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

function Feelings() {
  return (
    <div className="families">
      {FAMILIES.map((f) => (
        <div key={f.id} className="family">
          <h4>{f.id} <span>base {f.base} · light {f.light}</span></h4>
          <ul>
            {f.words.map((w) => {
              const ratio = contrastRatio(w.color, w.text);
              return (
                <li key={w.word}>
                  <span className="feel-chip" style={{ background: w.color, color: w.text }}>{w.word}</span>
                  <span className="feel-meta">
                    <code>{w.color}</code> on <code>{w.text}</code> — contrast {ratio.toFixed(2)}:1 {ratio >= 4.5 ? "(AA)" : "(below AA)"}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

const TYPE_SCALE = [
  ["Inclusive Sans", "400 / 500", "the only font, weights 400 and 500"],
  ["3 × 3 labels", "30–50 px", "cell labels on a 3 × 3 grid"],
  ["2 × 2 labels", "40–68 px", "cell labels on a 2 × 2 grid"],
  ["Command tabs", "19 px in a 44 px tab", "the •• tab label"],
];
const GAPS = [["2 × 2 gap", 24], ["3 × 3 gap", 18], ["overlay gap", 12]];
const RADII = [["--radius (2 × 2)", 28], ["--radius (3 × 3, overlay)", 22]];

function Motion() {
  const [wave, setWave] = useState(0);
  return (
    <div className="motion">
      <div className="motion-row">
        <span className="tok-label">--spring</span>
        <code>{tokenValue("--spring")}</code>
        <span className="tok-label">--ease-out</span>
        <code>{tokenValue("--ease-out")}</code>
        <button type="button" className="replay" onClick={() => setWave((n) => n + 1)}>Replay entrance</button>
      </div>
      <div className="motion-box">
        <Grid key={wave} n={3} label="Entrance wave">
          {Array.from({ length: 9 }, (_, i) => <Cell key={i} n={3} cell={String(i)} onSelect={() => {}}><span className="lbl">{i}</span></Cell>)}
        </Grid>
      </div>
    </div>
  );
}

export function Tokens() {
  const code = `<Grid n={3}>
  <Cell n={3} cell="0" onSelect={choose} command={{ label: "Hide", run: hide }}>
    <span className="lbl">Back</span>
  </Cell>
</Grid>

/* tokens come from glance.css (:root, :host) */
--paper: #F2EFE8;  --ink: #141414;  --radius: 28px;  --gap: 24px;
--spring: cubic-bezier(.34, 1.45, .5, 1);`;
  return (
    <Section id="tokens" title="Tokens" code={code}
      blurb="Use the tokens for every colour, size and movement — never invent new ones.">
      <h3>Colour</h3>
      <Swatches />
      <h3>The 12 feeling colours, by family (feelings.js)</h3>
      <p className="note">Hue is the quadrant of the mood model, depth is intensity. Text colour and WCAG contrast are computed live.</p>
      <Feelings />
      <h3>Type</h3>
      <table className="scale">
        <tbody>
          {TYPE_SCALE.map(([a, b, c]) => (
            <tr key={a}><td>{a}</td><td><b>{b}</b></td><td>{c}</td></tr>
          ))}
        </tbody>
      </table>
      <h3>Gaps</h3>
      <div className="gaps">
        {GAPS.map(([label, px]) => (
          <div key={label} className="gap-demo"><i style={{ width: px }} /><span>{label} · {px}px</span></div>
        ))}
      </div>
      <h3>Radius</h3>
      <div className="gaps">
        {RADII.map(([label, px]) => (
          <div key={label} className="gap-demo"><i className="radius-demo" style={{ borderRadius: px }} /><span>{label} · {px}px</span></div>
        ))}
      </div>
      <h3>Motion</h3>
      <Motion />
    </Section>
  );
}
