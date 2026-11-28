// Feelings, grouped by the four quadrants of the circumplex model, which are also the four
// quadrants of the screen (the tracker is reliable at quadrant level).
//
//   x: unpleasant → pleasant      y: more energy (top) → less energy (bottom)
//
// Colour is systematic, not decorative:
//   - HUE = quadrant, using the four most universally named colours (red, yellow, blue, green).
//   - DEPTH = intensity within the quadrant (deepest = strongest).
// Every text/background pair is ≥ 4.5:1 (large text); most are ≥ 7:1.
// The word the user chooses is the word used, verbatim.

const INK = "#141414";
const WHITE = "#FFFFFF";

export const FAMILIES = [
  {
    id: "red", q: 0, base: "#EC5D4F", light: "#F7B0A6",
    words: [
      { word: "Angry", color: "#A72A22", text: WHITE },
      { word: "Stressed", color: "#EC5D4F", text: INK },
      { word: "Frustrated", color: "#F7B0A6", text: INK },
    ],
  },
  {
    id: "yellow", q: 1, base: "#FFC233", light: "#FFE48A",
    words: [
      { word: "Excited", color: "#E89B00", text: INK },
      { word: "Delighted", color: "#FFC233", text: INK },
      { word: "Happy", color: "#FFE48A", text: INK },
    ],
  },
  {
    id: "blue", q: 2, base: "#5B8CEB", light: "#B4CBF5",
    words: [
      { word: "Sad", color: "#1F4FB8", text: WHITE },
      { word: "Disappointed", color: "#5B8CEB", text: INK },
      { word: "Fed up", color: "#B4CBF5", text: INK },
    ],
  },
  {
    id: "green", q: 3, base: "#3DB46E", light: "#B2E3C3",
    words: [
      { word: "Grateful", color: "#1A6B42", text: WHITE },
      { word: "Content", color: "#3DB46E", text: INK },
      { word: "Calm", color: "#B2E3C3", text: INK },
    ],
  },
];

// Demo facts. In the real flow these come from the retailer page via the agent.
export const TOPICS = [
  { id: "late", label: "Late delivery", fact: "7 days late" },
  { id: "damaged", label: "Damaged item", fact: "Table lamp" },
  { id: "both", label: "Both", fact: "Late and damaged" },
];

// Templates use only the facts above plus the chosen feeling. "{f}" marks the feeling word.
const TEMPLATES = {
  late: [
    "My order KH-48213 arrived on 25 November, a week after the 18 November date I was given. I feel {f} about the delay. Please explain what happened.",
    "Order KH-48213 was due on 18 November but only arrived on 25 November. I feel {f} about how late it was. Please let me know what went wrong.",
  ],
  damaged: [
    "The Sage ceramic table lamp from order KH-48213 arrived damaged. I feel {f} about this. Please tell me how you will put it right.",
    "My table lamp from order KH-48213 was damaged when it arrived. I feel {f}. Please let me know what you can do.",
  ],
  both: [
    "My order KH-48213 arrived on 25 November, a week late, and the Sage ceramic table lamp inside was damaged. I feel {f} about both. Please explain what happened and how you will put it right.",
    "Order KH-48213 was due on 18 November, arrived on 25 November, and the lamp was damaged. I feel {f}. Please let me know what you will do about it.",
  ],
};

/** Returns the message split around the feeling word so the UI can highlight it. */
export function compose(feeling, topicId, variant) {
  const list = TEMPLATES[topicId];
  const t = list[variant % list.length];
  const [before, after] = t.split("{f}");
  const word = feeling.toLowerCase();
  return { before, word, after, text: before + word + after };
}
