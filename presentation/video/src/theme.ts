import { loadFont } from "@remotion/google-fonts/InclusiveSans";

/**
 * Glance theme tokens — copied from drafts/glance-demo/src/glance.css and content.js.
 * Paper + ink for navigation; colour only for feelings.
 */

export const { fontFamily: FONT_FAMILY } = loadFont("normal", {
  weights: ["400", "500", "600"],
  subsets: ["latin"],
});

export const theme = {
  paper: "#F2EFE8",
  paper2: "#F8F6F1",
  ink: "#141414",
  ink2: "#3F3C38",
  rule: "rgba(20, 20, 20, 0.16)",
  ruleStrong: "rgba(20, 20, 20, 0.5)",
  bad: "#A72A22",
  radius: 28,
  radiusSm: 22,
  gap: 24,
  gapSm: 18,
  head: 88,
  fontFamily: FONT_FAMILY,
} as const;

export type FeelingWord = { word: string; color: string; text: string };
export type Family = { id: string; q: number; base: string; light: string; words: FeelingWord[] };

/** The four feeling families, exact hex values from drafts/glance-demo/src/content.js. */
export const FAMILIES: Family[] = [
  {
    id: "red",
    q: 0,
    base: "#EC5D4F",
    light: "#F7B0A6",
    words: [
      { word: "Angry", color: "#A72A22", text: "#FFFFFF" },
      { word: "Stressed", color: "#EC5D4F", text: "#141414" },
      { word: "Frustrated", color: "#F7B0A6", text: "#141414" },
    ],
  },
  {
    id: "yellow",
    q: 1,
    base: "#FFC233",
    light: "#FFE48A",
    words: [
      { word: "Excited", color: "#E89B00", text: "#141414" },
      { word: "Delighted", color: "#FFC233", text: "#141414" },
      { word: "Happy", color: "#FFE48A", text: "#141414" },
    ],
  },
  {
    id: "blue",
    q: 2,
    base: "#5B8CEB",
    light: "#B4CBF5",
    words: [
      { word: "Sad", color: "#1F4FB8", text: "#FFFFFF" },
      { word: "Disappointed", color: "#5B8CEB", text: "#141414" },
      { word: "Fed up", color: "#B4CBF5", text: "#141414" },
    ],
  },
  {
    id: "green",
    q: 3,
    base: "#3DB46E",
    light: "#B2E3C3",
    words: [
      { word: "Grateful", color: "#1A6B42", text: "#FFFFFF" },
      { word: "Content", color: "#3DB46E", text: "#141414" },
      { word: "Calm", color: "#B2E3C3", text: "#141414" },
    ],
  },
];

/** The feeling the story lands on (scene 4). */
export const CHOSEN_FEELING: FeelingWord = FAMILIES[0].words[2]; // Frustrated

/** The message the agent drafts from page facts; the feeling word is inserted verbatim. */
export const DRAFT_BEFORE = "Order KH-48213 — Sage ceramic table lamp — arrived damaged on 25 November. I am ";
export const DRAFT_AFTER = " and I would like a return.";

/** Holo's steps in scene 5. */
export const HOLO_STEPS = [
  "Opening the returns page",
  "Filling in order KH-48213",
  "Ready to submit",
];

/** Shared motion constants. */
export const EASE_GAZE = [0.33, 0, 0.2, 1] as const; // Easing.bezier for the gaze light path
export const ENTRANCE = { damping: 13, mass: 0.8 } as const; // spring config for entrances
