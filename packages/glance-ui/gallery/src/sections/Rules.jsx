import { FAMILIES } from "glance-ui";
import { Section } from "../App.jsx";

/*
 * The two rules of the system, copied from packages/glance-ui/README.md:
 * "2. Fixed places" and "3. Colour means feeling, and nothing else".
 */

const PLACES = [
  ["0", "Back*", true], ["1", "", false], ["2", "", false],
  ["3", "•• prev", true], ["4", "", false], ["5", "•• next", true],
  ["6", "•• Ask", true], ["7", "•• Hide/Show", true], ["8", "•• Tell", true],
];

const FAMILY_MEANING = [
  ["red", "unpleasant", "high"],
  ["yellow", "pleasant", "high"],
  ["blue", "unpleasant", "low"],
  ["green", "pleasant", "low"],
];

function FixedPlaces() {
  return (
    <div className="rules">
      <div className="places" aria-label="Fixed places on a 3 × 3 grid">
        {PLACES.map(([cell, label, cmd]) => (
          <div key={cell} className={`place ${cmd ? "place-cmd" : ""}`}>
            <b>{cell}</b>{label && <span>{label}</span>}
          </div>
        ))}
      </div>
      <ul className="rule-list">
        <li><b>Bottom row, by double blink:</b> Ask on the left, <b>Hide/Show</b> in the middle, Tell on the right. The same on every screen that has them, matching Home, where Ask is left and Tell is right.</li>
        <li><b>Middle edges, by double blink:</b> previous and next (banks, pages).</li>
        <li><b>Cell 0:</b> Back, by long blink or dwell, on screens that go deeper. On the overlay it is an ordinary answer.</li>
        <li><b>The primary action</b> (Do it, Send, Home) is always on the bottom row of full-screen decision screens.</li>
        <li>When the overlay is hidden, only <b>•• Show</b> is left, in cell 7.</li>
      </ul>
    </div>
  );
}

function ColourMeansFeeling() {
  const byId = Object.fromEntries(FAMILIES.map((f) => [f.id, f]));
  return (
    <div className="rules">
      <ul className="rule-list">
        <li>Navigation and answers are <b>paper</b> (<code>--paper #F2EFE8</code>, <code>--paper-2 #F8F6F1</code>) and <b>ink</b> (<code>--ink #141414</code>).</li>
        <li><b>Feelings take their family colour</b> (feelings.js). Hue is the quadrant of the mood model, depth is intensity:</li>
      </ul>
      <table className="scale feel-table">
        <thead><tr><th>Colour</th><th>Feeling</th><th>Energy</th></tr></thead>
        <tbody>
          {FAMILY_MEANING.map(([id, feeling, energy]) => (
            <tr key={id}>
              <td><i className="feel-dot" style={{ background: byId[id].base }} />{id}</td>
              <td>{feeling}</td><td>{energy}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="rule-list">
        <li>On the overlay, a tile is coloured only if it <i>is</i> a feeling (<code>{`{ label, family }`}</code> in banks.js).</li>
        <li>Positive, neutral and negative are shown by <b>position and mark</b> (↑ top row, – middle row, ↓ bottom row), never by colour.</li>
      </ul>
    </div>
  );
}

export function Rules() {
  return (
    <Section id="rules" title="Rules"
      blurb="The two rules every Glance screen follows, from the README.">
      <h3>Fixed places</h3>
      <p className="note">A 3 × 3 grid has nine cells, numbered in reading order:</p>
      <FixedPlaces />
      <h3>Colour means feeling, and nothing else</h3>
      <ColourMeansFeeling />
    </Section>
  );
}
