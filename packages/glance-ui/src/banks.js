// The overlay's banks of nine answers (from PR #9), in ring order. Each bank is read row by row:
//   top row = positive (↑), middle = neutral (–), bottom = negative (↓). The row mark carries that meaning;
//   colour does NOT (colour means feeling only). Tiles that ARE feelings name their feeling family and take
//   its colour (see feelings.js).
//
// DRAFT WORDING from PR #9 — nobody who would use the board has reviewed it yet.

export const BANKS = [
  {
    id: "answer", name: "Answer", mode: "ask",
    tiles: ["Yes", "Yes, do it", "Thank you", "Not sure", "Show me", "Something else", "No", "Not that", "Stop"],
  },
  {
    id: "steer", name: "Steer", mode: "tell",
    tiles: ["Keep going", "Next step", "Read it out", "Slow down", "Wait", "Say it again", "Undo that", "Go back", "Start again"],
  },
  {
    id: "me", name: "Me", mode: "tell",
    tiles: [
      { label: "I'm happy", family: "yellow" }, { label: "I'm okay", family: "green" }, "That helped",
      "Give me a moment", { label: "I'm tired", family: "blue" }, "I'm confused",
      "Something's wrong", { label: "I'm uncomfortable", family: "red" }, "Get me a person",
    ],
  },
];

/** Normalises a tile to { label, family|null, row, tone }. */
export const tileOf = (t, i) => {
  const o = typeof t === "string" ? { label: t } : t;
  const row = Math.floor(i / 3);
  return { label: o.label, family: o.family ?? null, row, tone: ["up", "level", "down"][row] };
};

/**
 * Double-blink commands on a 3 × 3 — the same cells on every board, everywhere in Glance:
 *   3 middle-left  → previous bank      5 middle-right → next bank
 *   6 bottom-left  → Ask                7 bottom-middle → hide / show      8 bottom-right → Tell
 */
export const COMMAND_CELLS = { prev: 3, next: 5, ask: 6, hide: 7, tell: 8 };
