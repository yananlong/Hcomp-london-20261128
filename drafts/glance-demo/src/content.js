// Fixed vocabulary: the word the user locks is the word used, verbatim.
// 4 columns (unpleasant → pleasant) × 3 rows (more energy → less energy).
export const FEELINGS = [
  { word: "Angry", color: "#F08A5D" },
  { word: "Stressed", color: "#F2A08F" },
  { word: "Excited", color: "#F4D58F" },
  { word: "Delighted", color: "#F5C565" },
  { word: "Frustrated", color: "#F29A72" },
  { word: "Worried", color: "#EDB0D2" },
  { word: "Hopeful", color: "#F4D58F" },
  { word: "Happy", color: "#F5C565" },
  { word: "Disappointed", color: "#C3C6E4" },
  { word: "Sad", color: "#BBD0DC" },
  { word: "Calm", color: "#BBD0DC" },
  { word: "Content", color: "#B2DABD" },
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
