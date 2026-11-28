// The three banks of nine answers, in the order the top bar shows them. Each bank is read row by row:
// top row positive (green), middle row neutral (orange), bottom row negative (red).
//
// DRAFT WORDING. These labels are placeholders written for the prototype; nobody who would use the
// board has reviewed them yet.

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
    tiles: ["I'm happy", "I'm okay", "That helped", "Give me a moment", "I'm tired", "I'm confused", "Something's wrong", "I'm uncomfortable", "Get me a person"],
  },
];

// Cells are numbered 0..8 row by row, the same as react-gaze-tracker's 3 x 3 grid.
// Looking at one of these cells and blinking twice runs a command instead of choosing the tile.
export const COMMAND = { BANK_LEFT: 3, BANK_RIGHT: 5, ASK: 6, HIDE: 7, TELL: 8 };
export const isCommandCell = (cell) => cell === 3 || cell === 5 || cell === 6 || cell === 7 || cell === 8;
