# Tracker specification

What the tracker does today, written down so changes can be checked against it. Each section describes current behaviour; a change to the tracker starts by changing this file.

Sections: 1 Sheet (this part). Later: 2 Attributes, 3 Paths, 4 Skills and seeds, 5 Spells, 6 Affinities and body features, 7 AAs and boons, 8 Popups and summaries, 9 Layout and display, 10 House rules.

---

## 1. The sheet

### 1.1 Where the data comes from

- **Google Sheet** `1gzd7jRoDzpaww3hXswxCaZoNXeBKsRHsLPJjdZnG6I0`, read as CSV through the `gviz/tq?tqx=out:csv` address, one request per tab.

| Tab | gid | Used for |
|---|---|---|
| Bastian | 0 | Bastian's rows (the default character) |
| Kalin | 1138860894 | Kalin's rows |
| Vana | 1465028385 | Vana's rows |
| Details | 1786957453 | Descriptions, grades and notes shown in popups |

- **Built-in copies:** the tracker carries a copy of each of the four tabs (`EMBEDDED_TABLE`, `EMBEDDED_KALIN`, `EMBEDDED_VANA`, `EMBEDDED_DETAILS`). They are used only when the sheet can't be reached. They are refreshed by hand from a download of the sheet; they are never the source of truth.
- **The sheet is never written to.** Changes are given to the user as paste files (see section 10).
- The "Spreadsheet" link opens the sheet at the tab of the character shown.

### 1.2 Starting state (before a character's first row)

| | Bastian | Kalin | Vana |
|---|---|---|---|
| Name | "Unnamed" | Kalin | Vana |
| Class | Locked | Locked | Locked |
| Each basic attribute | 100 | 100 | 100 |
| Path / skill / AA / affinity slots | 10 / 3 / 2 / 1 | 10 / 3 / 2 / 1 | 10 / 3 / 3 / 2 |
| Affinities | Shadow (Strong) 100 | none | none |
| Body features | Aether Core (Minor) 100, Aether Channels (Weak) 100 | same | same |

Kalin and Vana start at birth: their "Born" row sets core, channels, affinity and born AAs. Bastian's sheet also covers time before birth (`gest`: negative ages show as "Unborn").

### 1.3 Columns (Bastian, Kalin and Vana tabs)

Columns are found by their header text (case doesn't matter), not by position:

| Key | Header matches | Sheet column (Bastian) | Holds |
|---|---|---|---|
| ch | starts with "Chapter" | A | Chapter number. Rows with no chapter are skipped. |
| age | starts with "Age" | B | Age in years as a decimal (9.58 = 9 yrs 7 mo; months = age × 12, rounded). 0 = Newborn. Negative = before birth. |
| ach | "Achievement?" or "System Achievement?" | C | "Yes" marks the row as an achievement. |
| text | "Achievements" … "Progress" | D | The event: achievement name, path tier, status screen, skill evolution, seed use, spell change. |
| paths | "Unlocked Paths" | E | Paths (and rift / dungeon paths) unlocked. |
| aa | "Unlocked Advanced" / "Unlocked AA" | F | AAs unlocked. |
| attr | "Attribute Increases" | G | Stat changes. |
| other | "Other Rewards" | H | Skills, slots, seeds, boons, body features, step rewards, name, class. |
| notes | "Notes" | I | Free text; a few set phrases are read (1.10). |
| prog | starts with "Path Progress" | J | Path steps: "Path of X VII (1777/2500)". |
| status | starts with "Status" | K | Status changes and status-screen values. |

A row is used only if it has a chapter and at least one of: event, unlocked paths, AAs, attributes, other rewards, path progress, status.

Lists inside a cell are split on "," or ";" that are not inside brackets.

### 1.4 Event column (D)

| Written | Read as |
|---|---|
| `Path of X VII` or `Path of X V through VII` (optionally followed by "(…)") | Path X reached that tier. Steps rise to at least the previous tier's maximum (marked approximate). The path is slotted if it wasn't. |
| `Path of X` ending in **X** (basic) or **V** (advanced) | Paths unlocked on the same row get type Advanced (after X) or Elite (after an advanced path's V). |
| `Status screen …` | Starts that row's status line (as if written first in K). |
| `Started learning`, `Started re-learning`, `Learned`, `Re-learned`, `Lost` + spell + `(1C-Shadow)` | A spell change (section 5). The bracket is circle-affinity; circle may be `?`; 0C means cantrip. Not repeated in K. |
| `<Skill> (<grade>) at end of path, evolved` | Removes that skill (matched by name, or by its last word). |
| `Skill Seed (<Type>) (<Grade>) used` | Uses the oldest matching seed the character still has. The skill it became is read from H ("Skill: …"). |
| `Skill Seed (<Type>) (<Grade>) given <to whom>` | Gives away the oldest matching seed. Type matches singular or plural ("Swords" finds "Sword"). Notes = what for. A row that matches no seed is listed as "Not matched", never skipped. |
| `Bought …` with `Skill: <name> (<grade>)` in H | A seed bought and used at once; its type comes from the Details tab ("Minor / Laundry"). |
| `Rift Path: <name>` / `Dungeon Path: <name>` (optional tier numeral) | That rift / dungeon path completed. |
| `Born …` | (Kalin, Vana) the AAs in F are born AAs. |

### 1.5 Unlocked Paths (E) and AAs (F)

- **E:** `Path of X` or `Path of X (B|A|E|B-M|A-M|E-M)`. The bracket sets the type. An item not starting with "Path of" is a rift or dungeon path ("Dungeon" if the event or notes say so).
- **F:** an AA name, or `<New> (evolved version of <Old>)` / `(evolved from <Old>)`: the new AA takes over the old one's value and slot. A new AA starts at 100, unslotted, unless the notes say "immediately taken", "taken immediately" or "<AA> slotted on the".

### 1.6 Attribute Increases (G)

Each item is `<Name> +<n>` with an optional bracket.

| Written | Read as |
|---|---|
| `Strength +1` (any basic attribute) | That attribute +n. |
| `Mental +1 (includes …)` | Same; the bracket is a note. |
| `Unallocated +6 (not yet allocated)` (also "unallocated for now", "held") | Held: counted in the Unallocated box until placed. Each one is remembered with its row. |
| `Allocated +5 (Aethersensing +3, Strength +2)` | Places held points. Held total drops by n. Targets may be basic attributes or AAs. Held entries are matched to it: one of exactly n first, otherwise two or three that add up to n, otherwise oldest first. |
| `Unallocated +3 (Aethersensing +2, Aether Manipulation +1)` | Placed at once into those targets. |
| `Unallocated +2 (Gifted)` | All n into that target. With no target found, it goes to Gifted (or Talented). |
| `Shadow Affinity +5` | Affinity value +n. |
| any other name | An AA's value +n (created at 100 if new). |

### 1.7 Other Rewards (H)

| Written | Read as |
|---|---|
| `Name: X` / `Class: X` | Name / class. |
| `Skill: X (Grade)` | New skill, or a grade change for an existing one. Level unknown (shown 1+). Slots follow the grade: Minor 1, Lesser 2, Greater 4, Superior 8, unless the notes give "N slots". `Spider Grip v2` is a plain skill name (skills have no versions). |
| `extra +N skill slot(s)` (also advanced attribute, affinity, path) | Slot count +N (N defaults to 1). |
| `Boon: X` | Boon gained. |
| `Boon Upgrade: X` | Replaces the most recent boon with X. |
| `Body Feature: X (Grade)` | New body feature at 100. |
| `Water (Moderate) Affinity` | Sets that affinity's grade. |
| `Path of X +N` | N steps to path X, plus the Talented / Gifted bonus unless N already includes it (N equals a usual reward size plus the bonus). Exceptionalism gets no bonus. Never past the path's last tier. |
| `Skill Seed (<Type>) (<Grade>)` optionally `, kept as a physical object` | A seed gained. |
| `… switched out for Path of X` (here or in Notes) | This row's path is made dormant and X is slotted. |

Usual reward sizes (before the bonus): 5, 10, 20, 25, 40, 50, 100, 150, 200, 250, 300, 400, 500, 750, 1000, 2000, 2500, 4000, 5000.

### 1.8 Path Progress (J)

`Path of X VII (1777/2500)`; the tier is optional; `1777+` marks a minimum.
- Sets the tier and steps, and marks the path as seen in that chapter (no "+" marker).
- The second number also settles the path's type when the notes and tags haven't (Basic, Advanced and Elite tiers have different maximums).
- When the book shows the threshold of the tier just reached ("Grasping Shadow I (40/10)"), the bar measures toward the next tier.

Step maximums per tier:

| Type | I | II | III | IV | V | VI | VII | VIII | IX | X |
|---|---|---|---|---|---|---|---|---|---|---|
| Basic (B) | 10 | 25 | 50 | 100 | 250 | 500 | 1000 | 2500 | 5000 | 10000 |
| Advanced (A) | 10 | 50 | 200 | 500 | 1000 | | | | | |
| Elite (E) | 10 | 100 | 500 | | | | | | | |

### 1.9 Status (K)

Read item by item, in order:

| Written | Read as |
|---|---|
| `Status screen …` | Marks a status screen (no value change). |
| `Slotted: Path of X` / `Unslotted: Path of X` (also slot in / slot out / equipped / unequipped) | Path made active / dormant. Made dormant: steps past the last earned tier are lost (a path with no tier goes back to 0, to Available). |
| `Unslotted (steps kept): Path of X` | Made dormant without losing steps (Favoured Completionist). |
| `Slotted: <AA>` / `Unslotted: <AA>` | AA slotted / unslotted. |
| `Learning spell: …`, `Learned spell: …`, `Relearning`, `Relearned`, `Lost` | Spell changes (normally written in D instead). |
| `Removed skill / boon / path / advanced attribute: X` | Removes it. |
| `Renamed: Path of A to Path of B` | Same path, new name; tier, steps, type and slot carry over. |
| `<Body feature> increased: amount not stated` / `<X> Affinity increased: amount not stated` | Shown with "+" until a later row gives the value. |
| `Unlocked: Path of X (B)` | Path made available (type from the bracket). |
| `Boon: X`, `Name: X`, `Class: X` | As in H. |
| `Strength 162` (basic attribute) | Sets the value. |
| `Path / Skill / Advanced attribute / AA / Affinity slots 23` | Sets that slot count. |
| `Shadow Affinity (Potent) 126` | Sets grade and value; clears a "+". |
| `Aether Core (Greater) 102`, other body features | Sets grade and value; clears a "+". |
| `Path of X 512` | Sets steps. |
| `Quick Step (Lesser) 28/100 [2 slots]` (any known skill, or any item with "/100" or "[N slots]") | Sets grade, level, slots. `28+` = minimum. |
| anything else with a value | An AA's value. |

### 1.10 Phrases read from Notes (I)

| Phrase | Effect |
|---|---|
| `basic / advanced / elite / mutated … path` | The path's type (for the path named in that part of the note, or the only path unlocked on the row). |
| `N slots` / `N skill slots` | Slot count for the skill in H. |
| `immediately taken`, `taken immediately`, `<AA> slotted on the` | The new AA is slotted at once. |
| `switched out for Path of X` | See H. |
| `Path of X steps from: <source>` | The cause shown for X's step change in that chapter only. |
| `Path of X steps gained all at once` | X's step lines in that chapter merge into one popup line. |
| `<AA> has reached maximum capacity` | The AA's cap note. |
| `includes Child Warrior bonus (…)` / `includes Child Aether Knight bonus (+1 Aether Manipulation)` | Credited to that boon in its popup ("Unallocated" items take the target from G). |
| `<Grade> <Type> skill seed sold …` ("auction" adds "(auction house)") | Sells the oldest matching seed. |
| `dungeon` (with an unlocked non-"Path of" item) | It's a dungeon path, not a rift. |

### 1.11 Details tab

Columns, found by header: Category, Name, Grade / Type, Description, Notes. Looked up by category and name (and grade when given), case-insensitive.

- **Category** values used: Skill, Spell, Advanced Attribute, Affinity, Body Feature, Path, Boon.
- **Grade / Type:** for AAs, `T3 …` gives the AA's tier; for spells, "2 circle" or "cantrip" gives the circle when the row has none; for skills, "Minor / Laundry" gives a bought seed's type.
- **Description** is the italic line in popups ("No description yet." when missing).
- **Notes** is the line under it. For spells, an "alignment: …" part is left out (the affinity is already shown).
- A skill named with "v2" is a separate Details row, not a version.
