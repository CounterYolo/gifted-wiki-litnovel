// Values several parts of the tracker change: the character shown, its rows, the chapter-picker entries,
// the path types at the chapter shown, and the cached status history.
export const app = {
  CHAR: null,      // CHARS entry of the character shown
  START: null,     // that character's starting state
  LOGROWS: [],     // the character's sheet rows
  POINTS: [],      // chapter-picker entries
  CUR_PT: {},      // path types at the chapter shown
  HIST: null,      // status after each row (see hist())
  HISTROWS: null,  // the rows HIST was built from
};
