// ================= SETTINGS =================
// The Bastian tab of the Google Sheet (formerly "Achievements"). The page reads it on every load and works everything out from it.
// If the sheet can't be reached, the page uses the copy saved below instead.
export const SHEET_CSV = "https://docs.google.com/spreadsheets/d/1gzd7jRoDzpaww3hXswxCaZoNXeBKsRHsLPJjdZnG6I0/gviz/tq?tqx=out:csv&headers=1&gid=0";   // Bastian tab
// Chapters shown as one picker entry
export const MERGE = [[2,3],[7,9],[17,19],[27,28],[50,51],[126,127]];
// Combination affinities he can cast once he has every part
export const COMBO_AFF = {Dream:["Shadow","Life"], Kinetic:["Wind","Lightning"], Storm:["Lightning","Wind","Water"], Poison:["Shadow","Water"], Blood:["Life","Water"]};
