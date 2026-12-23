# Tracker specification

What the tracker does today, written down so changes can be checked against it. Each section describes current behaviour; a change to the tracker starts by changing this file.

Sections: 1 Sheet, 2 Attributes, 3 Paths, 4 Skills and seeds, 5 Spells, 6 Affinities and body features, 7 AAs and boons, 8 Popups and summaries, 9 Layout and display, 10 House rules, 11 Royal Road and Patreon versions (planned).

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
- **Planned (section 11):** the tracker will get its rows from a Cloudflare Worker instead of the sheet's public link, and the Spreadsheet link becomes a page inside the tracker for patrons.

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
| `Unallocated N kept unspent for Talented` | (Early chapters) N unallocated held back on that row. |
| `unallocated kept from earlier rows put into …` | The held-back amounts above are placed on this row; the popup shows one line per row they were earned on. |

### 1.11 Details tab

Columns, found by header: Category, Name, Grade / Type, Description, Notes. Looked up by category and name (and grade when given), case-insensitive.

- **Category** values used: Skill, Spell, Advanced Attribute, Affinity, Body Feature, Path, Boon.
- **Grade / Type:** for AAs, `T3 …` gives the AA's tier; for spells, "2 circle" or "cantrip" gives the circle when the row has none; for skills, "Minor / Laundry" gives a bought seed's type.
- **Description** is the italic line in popups ("No description yet." when missing).
- **Notes** is the line under it. For spells, an "alignment: …" part is left out (the affinity is already shown).
- A skill named with "v2" is a separate Details row, not a version.

---

## 2. Attributes

### 2.1 Basic attributes

- Five, always in this order: Strength, Stamina, Coordination, Mental, Aether. Each starts at 100.
- Raised by G (`Strength +1`, or `Allocated` / `Unallocated` targets naming them) and set by K (`Strength 162`).
- The Strength / Stamina difference from Ellake's status sheets (from Ch. 140, +1 / -1) is not applied: the tracker follows the chapters.

### 2.2 Advanced attributes (AAs)

- An AA exists once it appears in F (unlocked), in a G target, or in K with a value. It starts at 100.
- **Only slotted AAs are listed** under Advanced Attributes, with the count "slotted / AA slots" in the header. Gifted / Talented come first, then the others in the order they were slotted.
- Each AA's row shows a tier tag ("T3 AA") when its tier is known:

| AA | Tier |
|---|---|
| Talented | T2 |
| Gifted | T3 |
| Aethersensing, Aether Manipulation | T1 |
| Aether / Physically / Socially Talented | T1 |
| Aether / Physically / Socially Gifted | T2 |
| any other | from the Details tab ("T2 …"), otherwise none |

- **XP bonus** (only Talented and Gifted show one): `floor(10 × 2^(tier-1) × rating / 100)` percent, shown as "(+N%)" before the value. So Gifted = rating ÷ 2.5 (100 → 40%), Talented = rating ÷ 5 (100 → 20%).
- Evolutions, slotting and AA counts are in section 7.

### 2.3 Unallocated points

- **Placed at once** (`Unallocated +3 (Aethersensing +2, …)`): added straight to the targets; no target means Gifted (or Talented).
- **Held** (`Unallocated +N (not yet allocated)`): counted in the "N unallocated" box beside the Advanced Attributes header (hidden when 0).
  - Its popup: "Unallocated, not placed yet", with a table Ch. | Change | Total | From, oldest first; each later placement is a minus line marked "(placed)".
  - `Allocated +N (…)` places them (section 1.6). The rows that earned them then show "(allocated Ch. N: X)" in their reward text.
  - The chapter summary lists held points as "Unallocated +N (not yet allocated)".

### 2.4 Step bonus from Talented / Gifted (path rewards)

- A `Path of X +N` reward gets the XP bonus in force just before that row (Talented or Gifted, whichever is slotted).
- If N equals a usual reward size plus the bonus (rounded down), N already includes it. Otherwise N is the base and the bonus is added: `floor(N × (100 + pct) / 100)`.
- Path of Exceptionalism never gets the bonus.
- Popups explain it: "reward +N = base + bonus (Gifted 233, +93%) = total".

### 2.5 Realm Paragon (attribute boost)

- Applies to the five Exceptionalism paths: Path of Exceptionalism, Aether, Physical, Social and Academic Exceptionalism. All are elite.
- Decided once, at whichever comes first:
  - the path is completed: 20%;
  - the class is gained before the path is completed: 10% at 400 to 499 steps, 5% at 300 to 399 steps, no boon below 300.
- A completion after the class is gained does not change it.
- **Closed at class:** if the class is gained before the path is completed, the path can never be slotted again. From that row on it is treated as completed: it moves to the Completed list (freeing its path slot), keeps its tier and steps, and is marked "(closed: class gained)" there and in the chapter summary's "Paths completed". It does not count as completed for the boon (which stays 10%, 5% or none).
- Bastian completed the path (Ch. 189) before gaining a class: 20%.
- Boost = `floor(pct × current Gifted (or Talented) rating / 100)`, added to every basic attribute and every AA **except Gifted itself**.
- Before Realm Paragon is gained, "How the numbers work" explains Path of the Completionist and Path of Exceptionalism. Once it is gained, those two lines are hidden (the boon's description covers it).

### 2.6 Stat display modes

Four tabs above the attributes, remembered in the browser. Default: Full. Example: base 161, boost 50.

| Mode | Shows | Gifted (no boost) |
|---|---|---|
| Full | `211 (**161** + 50)`: total, then the unboosted value in bold + boost | its value, bold, in the bracket box where the others' unboosted value sits |
| Official | `161 (211)`: as Ellake's status sheets show it | value, empty box |
| Separated | `161 (+50)` | value, empty box |
| Consolidated | `211` | value |

- All modes use the same text size and spacing. The bracket boxes have a fixed width so every value lines up, rows with no boost included.
- Hovering a bracket explains it ("Realm Paragon: 20% of Gifted 250").
- Without Realm Paragon, all four modes look the same.

### 2.7 Attribute popups

Opened by clicking a basic attribute or an AA.

- **Header:** name and value. With a boost: "161 + 50 (20% Gifted) = 211".
- Description and notes from the Details tab.
- **Gained so far** (basic attributes): "+N from paths, +N from boons (Child Warrior +N), +N other".
- **Realm Paragon line** (when boosted): "+50: 20% of Gifted 250 (rounded down)".
- **History table:** Ch. | Change | Total | From.
  - One line per row that changed the value, even within a chapter. Never merged.
  - "From" is the row's event. A change made only by a status line is credited to the row in the same chapter whose own columns name the item; if none, "status screen".
  - A boon's share is noted: "(includes Child Warrior +1)".
  - An AA gaining value on the row it's unlocked shows that gain as a line (from 100).

---

## 3. Paths

### 3.1 Types and tiers

| Type | Tag | Tiers | Colour class | Step maximums |
|---|---|---|---|---|
| Basic | (B) | I to X | t1 | see 1.8 |
| Advanced | (A) | I to V | t3 | see 1.8 |
| Elite | (E) | I to III | t4 | see 1.8 |
| Mutated | (B-M), (A-M), (E-M) | as its base type | its base type's; bar shown with the mutated pattern | as its base type |

The tag is always shown in text, so colour is never the only clue.

**How a path's type is decided** (stronger sources win):
1. The bar's maximum in J ("(…/500)") when it fits only some types.
2. A tag in E or K: `Path of X (A)`.
3. A Notes phrase naming the path: "advanced path", "elite path", "mutated path" (or the only path unlocked on the row).
4. What unlocked it: paths unlocked on a row completing a basic path (its X) are Advanced; on a row completing an advanced path (its V), Elite.
5. A built-in list, used only when nothing above says: Elite: Exceptionalism, Aether Exceptionalism, Physical Exceptionalism, Social Exceptionalism, Academic Exceptionalism (the five Exceptionalism paths; at most tier III), Infiltration, Shadowing, Thievery. Advanced: the Completionist, Stealth, Aethersensitivity, Obscuring Shadow, Aether Control, Bargaining, Lockpicking, Spying, Ambushing, Swords, the Bloody Axe, Weapon Mastery. Mutated basic: Soulstealing.
6. Otherwise Basic.

**Names:** a path is matched by name, ignoring a trailing "ing" or "e" ("Stealth" and "Stealthing" are the same path); the shorter name is kept.

### 3.2 States

Every path is in exactly one state:

| State | Meaning |
|---|---|
| Active | Slotted and not completed. Listed under Active Paths, counted "active / path slots". |
| Dormant | Not slotted, tier I or higher. |
| Completed | Reached its last tier (X, V or III), or closed (2.5). |
| Available | Unlocked, never reached tier I (or unslotted before tier I). |

- Reaching a tier in D slots the path if it wasn't.
- Made dormant: steps past the last earned tier are lost, unless "(steps kept)" (1.9).
- Exceptionalism closed at class: listed as Completed with "(closed: class gained)".
- Renamed paths keep everything; the popup shows the old name (3.6).

### 3.3 Steps

- Set by J ("Path of X VII (1777/2500)") or K ("Path of X 512"); raised by H rewards (`Path of X +N`, with the Talented / Gifted bonus, 2.4) and by reaching a tier (at least the previous tier's maximum, marked approximate).
- A reward never goes past the path's last maximum.
- **"+" after the number** (e.g. "1,777+/2,500"): the chapter shown has no progress number for that path, so the real number is at least this. Never shown for the Completionist, Exceptionalism, Soulstealing / Fate Manipulation.
- **Path of the Completionist** earns 10 steps per completed basic path, 20 per advanced, 40 per elite, plus the Talented / Gifted bonus at that moment (rounded down). Rift and dungeon paths give none.
- **Path of Exceptionalism** earns 5 per basic, 10 per advanced, 15 per elite (no bonus), plus amounts from achievements.

### 3.4 Active Paths list

- **Order:** Elite, Advanced, Basic, Mutated; then highest tier; then most steps.
- **Row:** "Path of X", tier numeral, type tag, the step number, and a bar.
- **Bar style** (dropdown in the header, remembered in the browser; default Classic view):

| Style | Number | Bar |
|---|---|---|
| Classic view | steps / this tier's maximum | whole bar, filled steps ÷ this tier's maximum |
| Current tier progress | percent through the current tier | progress since the last tier's maximum |
| Full path | steps / the path's final maximum | one segment per tier |

- No paths: "None yet".

### 3.5 Non-Active Paths drawer

One drawer with tabs Dormant, Completed, Available, each with a count (choice remembered).
- Sorted by type. Dormant and Completed rows show the chapter they entered that state ("start" if from the beginning); Completed adds "(closed: class gained)" for a closed Exceptionalism path.

### 3.5a Rift and dungeon paths (standalone)

- A separate kind of path with its own drawer, "Rift/Dungeon Paths". They can be under way at the same time as the active paths and the class path.
- **They never use active path slots** and are never in Active Paths or the Non-Active Paths drawer.
- **Unlocked:** an item in E that doesn't start with "Path of" ("Dungeon" if the row's event or notes say dungeon, else "Rift").
- **Completed:** an event "Rift Path: X" / "Dungeon Path: X" (a tier numeral at the end is allowed). Names are matched ignoring "the" and a trailing tier numeral.
- **Drawer:** tabs Active and Completed with counts (hidden when there are none; choice remembered). Row: name, "Rift" or "Dungeon", and the chapter (completed, else unlocked); oldest first.
- **Popup:** Now (Active / Completed), Unlocked Ch. N: <row>, Completed Ch. N (at tier X), Rewards (or "none in the sheet"), and any notes.
- They give no Completionist steps.

### 3.6 Path popup

Opened by clicking any path (any list).

- **Available paths:** name and tag, "Unlocked Ch. N: <cause>", then each slot change ("Slotted", "Unslotted: before reaching tier I, so back to Available").
- **Others:**
  - Header: name, tag, tier, steps.
  - Completionist / Exceptionalism: an explanation paragraph (until Realm Paragon replaces it).
  - **Now:** Active / Completed / Closed / Dormant (not slotted) / Available, not started; "at tier N".
  - **Unlocked:** Ch. N and the row that unlocked it (with the old name if renamed).
  - **Renamed:** Ch. N, from the old name.
  - **Each state change:** "Made active", "Made active again", "Made dormant" (adds "(steps kept at N)" when kept), "Completed: reached tier X", or "Closed: class gained before it was completed".
  - **Tiers table:** Ch. | Tier (a range like "V–VII" when several at once) | Rewards (the row's E–H; other paths' Completionist / Exceptionalism rewards left out; step rewards split into base + bonus).
  - **Steps table:** Ch. | Steps from | Steps | Total | Tier. One line per source, never merged, except:
    - "Path of X steps gained all at once" in that chapter's notes merges that chapter's lines with the same source into one.
  - **Sources, in this order of preference:**
    1. An H reward (`Path of X +N`), with "(Gifted added N)".
    2. For Completionist / Exceptionalism: each path completed on that row ("3 paths completed (…)" when several).
    3. A note "Path of X steps from: …" in the same chapter only. " / " splits several causes, each "(+N)"; one without an amount takes the rest; a mismatch shows a warning.
    4. A drop when made dormant: "loss when made dormant".
    5. Otherwise "unspecified progression", or a warning if the total drops.

### 3.7 Chapter summary (paths)

Lines, each listing the paths: "Tiers gained" ("Shadowing III (1 tier)", "Brewing III–V (3 tiers)"; a leading "the" is dropped), "Paths completed" (closed ones marked), "Made active", "Made dormant", "Back to available" (unslotted before tier I), "Paths unlocked", "Paths renamed" (renamed paths gain no tiers or steps from the rename).

---

## 4. Skills and skill seeds

### 4.1 Skills

- **Gained** by H `Skill: X (Grade)`. Grade defaults to Minor. A skill already held with a new grade is a grade change (skill advancement), not a new skill.
- **Slots** follow the grade (Minor 1, Lesser 2, Greater 4, Superior 8) unless the notes give "N slots"; K "[N slots]" also sets them.
- **Level** (out of 100) is unknown until a status line gives it: shown as "1+" until then. "28+" = at least 28. A level not given in the chapter shown also gets "+".
- **Removed** by: D "`<Skill> (<grade>) at end of path, evolved`" (the skill evolved into the new one in H), or K "Removed skill: X".
- **Merged:** notes "merged from: A, B" on the row the new skill is gained name the skills merged into it. With no note, the skills that left on that row are its parents; one parent named in the event text (or a single parent) is the one it evolved from.
- **Versions:** skills have none. "Spider Grip v2" is its own skill name (a different version, not an upgrade).
- **Header count:** slots used / skill slots ("18/23 slots").

### 4.2 Skills list

- **Tabs:** Available (skills held now) and Unavailable (skills held before and no longer: evolved, merged or removed). The tabs show only once there is an Unavailable skill; the choice is remembered in the browser.
- **Available order:** most slots first, then highest level.
- **Row:** name, grade chip (colour by grade, the grade word always shown), "N slot(s)", "level/100", and a bar.
- **Unavailable rows:** name, grade chip and slots as last held, and the chapters it was held.
- Grade colour scale (tier 1 to 5): Minor, Lesser, Greater, Superior, Perfect.

### 4.3 Skill popup

- Header: name, grade chip, slots, level/100 (current skills).
- Description and notes from Details, for each grade it has held.
- **Seed acquired:** for a skill from a seed, the row that gave that seed (the nth use of a seed type matches the nth time it was gained); "not found in the sheet" if none. Bought: "bought (not earned from a path)".
- **Gained:** Ch. N and the row. An evolution at the end of a path reads "<old> evolved into it: skill advancement, not a path reward".
- **Skill advancement:** each later grade change with its slots.
- **Evolved from / Merged in**, and **Ended** for former skills ("Evolved into X in Ch. N", "Upgraded into…" when the gaining row says upgrade, "Merged into…", "Removed in Ch. N").
- The parent skills' own blocks follow underneath (two levels deep).

### 4.4 Skill seeds

- **Gained:** H `Skill Seed (<Type>) (<Grade>)`; ", kept as a physical object" when not used at once.
- **Bought:** D "Bought …" with H `Skill: X (Grade)`: a seed used at once, its type from Details ("Minor / Laundry").
- **Used:** D `Skill Seed (<Type>) (<Grade>) used`, with H naming the skill. Takes the oldest matching seed. "Used immediately" if in the same chapter, else "Kept as a physical object, used Ch. N".
- **Given:** D `Skill Seed (<Type>) (<Grade>) given <to whom>`; Notes = what for. Type matches singular or plural. "given Ch. N: to Nazim (for …)".
- **Sold:** Notes `<Grade> <Type> skill seed sold` ("auction" adds "(auction house)").
- Each seed is matched to the oldest unspent seed of the same type and grade gained before that row.
- **A given row with no seed left to match** is never skipped: it shows under the list as "Not matched: <row> (Ch. N): no seed of that type and grade was left", and in the chapter summary as "Skill seed rows with no matching seed".

### 4.5 Skill Seeds drawer

- **Tabs:** Available (still held), Used, Relinquished (given or sold), each with a count. Hidden when there are no seeds. Choice remembered.
- **Header row in every tab**, two fixed-width columns: "Acquired" and then "Used" / "Relinquished" (empty in Available), so "Acquired" sits in the same place in all three.
- **Row:** "Type (Grade)", acquired chapter, end chapter. Used and relinquished names are shown in the "equipped" style.
- **Order:** Available sorted by type (A to Z), then grade (Minor, Lesser, Greater, Superior, Perfect), then oldest. Used and Relinquished: oldest first.
- **Seed popup:** type and grade chip; "Gained Ch. N: <row>" (or "Bought"); "Kept: as a physical object"; then Used / Sold / Given with the chapter and what it went to, or "Now: still has it".

### 4.6 Chapter summary (skills and seeds)

- "Skills": "X (Grade, new)", "X Lesser → Greater", "X (removed)".
- "Slots": each slot count that changed (Path, Skill, Adv. attribute, Affinity).
- "Skill seeds relinquished": "Type (Grade): given to … / sold (auction house)", sorted by type then grade.
- "Skill seed rows with no matching seed".

---

## 5. Spells

### 5.1 Reading spell rows

- Written in D: `Started learning X (2C-Shadow)`, `Started re-learning …`, `Learned …`, `Re-learned …`, `Lost …` (or the same as K status lines, 1.9).
- The bracket is circle and affinity. Circle `?` = unknown; `0C` = cantrip. With no circle on the row, the Details tab's grade ("2nd circle", "cantrip") gives it.
- Notes on spell rows: a part naming a source ("Zadia's private lessons: …", tutor, instructor, class, course, training, book) is the source; "improvements: …" / "new variant, …" says what a version changed. Parts about the circle or the Details tab are left out.

### 5.2 Versions

- A name ending "v2", "v3" is a version of the base spell (relearning or a better variant). "Shadow Copy v2" is Shadow Copy, version 2.
- `Started learning X v2` while v1 is known (or being improved) = **relearning**: the old version is still known and usable.
- `Learned X v2` after that = **relearned**: v2 becomes the current version.
- `Learned X` while relearning = relearned.
- Skills are never versioned this way (4.1).

### 5.3 Lost

A spell is lost when a row says so, or when its affinity can no longer be cast at all (own or through a combined affinity, section 6). Unaspected spells are never lost this way.

### 5.4 Spells drawer

- **Header count:** "(N)" = spells under Learned.
- **Tabs:** Learned, In-Progress, and Lost (Lost only once a spell has been lost). No tabs before the first spell. Choice remembered.
  - **Learned:** spells known now, including ones being relearned. A relearning spell shows "(RLIP)" after it, with no other change in style, and still counts.
  - **In-Progress:** spells being learned. Count = "N" brand-new spells, plus "+M*" for spells being relearned or learned in a better version (hover explains). Each row ends "(Learning)", with "*" for relearning.
  - **Lost:** lost spells; "was in progress" for one lost before it was learned.
- **Row:** name, version ("v2"; v1 not shown; In-Progress shows the version being learned), tag "(2C-Shadow)" coloured by the affinity's strength.
- **Order:** by the strength of the affinity (own or reached through a combined one alike), then circle, then name. Unaspected spells last.

### 5.5 Spell popup

- Header: name, current version (v2 and up), "(circle-Affinity)".
- Description and notes from Details (its "alignment: …" part left out).
- **Affinity:** name, "(casts as Weak 100)" for unaspected, "(cast through Shadow + Life)" for a combined one, and the circle in words ("2nd circle", "cantrip", "circle unknown").
- **Versions:** one line per version: "v1: Base version", "v2: <what changed>" (or "Improved version"), "(in progress)" while not learned. A lost spell shows "Now: Lost" (or "Lost: can no longer cast X") instead.
- **History table:** Ch. | Version | Event (Started learning / Learned / Lost) | Notes (source and what changed).

### 5.6 Counts and chapter summary

- **Misc. statistics:** "Distinct spells" (a spell counts once, from its first Learned; relearning doesn't add another) with a popup listing first-learned chapter, spell and affinity; "Distinct spell affinities" with the first spell and count for each.
- **Chapter summary:** "Spells learned", "Spells in progress", "Spells being re-learned", "Spells re-learned", "Spells lost".

---

## 6. Affinities and body features

### 6.1 Grade scales

| Tier | Core grade | Channel / affinity grade | Colour class |
|---|---|---|---|
| 1 | Minor | Weak | t1 |
| 2 | Lesser | Moderate | t2 |
| 3 | Greater | Strong | t3 |
| 4 | Superior | Potent | t4 |
| 5 | Exalted | Perfect | t5 |

The grade word is always shown in a chip, so colour is never the only clue.

### 6.2 Capacity numbers (BMC, BWC, BWA)

- **BMC** (Base Minor Cores) for the Aether Core; **BWC** (Base Weak Channels) for Aether Channels; **BWA** (Base Weak Affinity) for affinities. All use the same scale.
- Each grade is 5 times the one below: tier t at rating 100 = 5^(t-1).
- Within a grade, ratings 100 / 140 / 170 / 190 / 200 = 1 / 2 / 3 / 4 / 5 times that grade's base, straight-line between those points; below 100 it is rating ÷ 100; above 200 it stays 5 times.
- **Shown** rounded down: 3 decimals below 10, 2 below 100, 1 below 1,000, none from 1,000 up.
- Going back from a capacity to a grade and rating (for combined affinities): the highest grade whose base it reaches, then the rating by the same straight lines, rounded down. Results can fall below Weak 100.

### 6.3 Affinities

- **Own affinities:** set by H `Water (Moderate) Affinity`, raised by G `Shadow Affinity +5`, set by K `Shadow Affinity (Potent) 126`. Count "own / affinity slots".
- **Combined affinities** (author's rule):

| Combined | Parts |
|---|---|
| Dream | Shadow + Life |
| Kinetic | Wind + Lightning |
| Storm | Lightning + Wind + Water |
| Poison | Shadow + Water |
| Blood | Life + Water |

- **Reached through its parts:** someone with every part (and not the combined one itself) can cast the combined one at 25% of the parts' total capacity. Example: Shadow Potent 118 (181.25) + Life Moderate 100 (5) = 186.25; 25% = 46.56 = Strong 134 Dream.
- **Reached the other way:** someone with a combined affinity of their own can cast each part they lack at 25% of it. Example: Kinetic Moderate 140 (10) gives Wind and Lightning at 2.5 = Weak 155.
- **Unaspected** spells cast as if through Weak 100.

### 6.4 Affinity list

- **Order:** strongest first (grade, then rating), with reached affinities mixed in among own ones. A tie goes to the one whose parts add up to more, then to an own affinity. (Poison sits above Dream.)
- **Row:** name, grade chip, source tag, rating.
  - Source tag: "T1 affinity" (own), "T2 affinity" (own combined one), "T2, Shadow+Life" (reached through parts, parts listed strongest first), "T1, via Kinetic" (a part reached through a combined one).
- **Checkboxes** in the header, each remembered in the browser:
  - **BWA:** shows "(N BWA)" before each rating.
  - **Castable** (to the right of BWA): shows the reached affinities. Unticked, only own affinities show.

### 6.5 Body features

- Start (all characters): Aether Core (Minor) 100, Aether Channels (Weak) 100. Kalin and Vana's "Born" rows set their own.
- Gained by H `Body Feature: X (Grade)` at 100; set by K `Aether Core (Greater) 102`.
- **List:** name, grade chip, rating. Checkbox **"BMC & BWC"** (remembered) shows "(N BMC)" for the core and "(N BWC)" for channels.

### 6.6 Unstated increases ("+")

- K `<Body feature> increased: amount not stated` or `<X> Affinity increased: amount not stated` marks it as higher than the number shown.
- Shown as a "+" right after the rating that takes no width, so the numbers stay lined up. It also goes on the BWA / BMC / BWC figure, and on any combined affinity reached through it.
- A later row giving the value clears it; that value is credited to the earlier increase in the popup.
- Chapter summary: "(at least: amount not stated)".

### 6.7 Popups

- **Body feature:** name, grade, rating (with "+"); description; table Ch. | Grade | Rating | BMC or BWC | From. First line: "start" (starting value) or, for Kalin and Vana, Ch. 0 (born with). An unstated increase is its own line "(increased, amount not stated)"; the value given later reads "<increase row> (the Ch. N increase; amount shown on: <row>)".
- **Own affinity:** name, grade, "T1 affinity", rating; description; table Ch. | Grade | Rating | From, same "+" rules. First line "gained: <row>".
- **Reached affinity:** name, grade, source tag, rating; description; "Cast through" (each part with grade and rating); "Worked out": "25% of their total on the Aether Channels scale (a + b = total) = result"; "Reachable since Ch. N"; its spells.

### 6.8 Chapter summary

- **Affinities:** "X (new, Grade rating)", "X Moderate → Strong rating", "X increased (amount not stated)". A rating change within the same grade is listed under "Stats" instead ("Shadow affinity +5").
- **Body features:** "X (new, Grade rating)", "X Lesser → Greater rating", "X +N" (with "(at least: amount not stated)" when an unstated increase came in that range), "X increased (amount not stated)".

---

## 7. AAs, evolutions and boons

(Values, tiers and the XP bonus are in 2.2.)

### 7.1 Earning, slotting, evolving

- **Unlocked:** F lists the AA. "(evolved version of X)" / "(evolved from X)" (several parents may be listed, split by ",", "/" or "and") makes it an evolution.
- **Slotted:** notes "immediately taken", "taken immediately" or "<AA> slotted on the"; or K `Slotted: <AA>`. Unslotted by K `Unslotted: <AA>`.
- **Evolution:** the new AA takes over the old one's value and slot; the old one is gone.
- **Order on the status list:** Bastian: Gifted / Talented first, then in the order slotted (as on his sheet). Kalin and Vana: AAs Bastian also has come first in his order, then born AAs, then higher tier, then higher rating.

### 7.2 Counting (author's rules)

- **AA's earned:** every AA in F counts once, except an evolved version of an AA that hadn't evolved before (it replaces it). A second evolution from an AA that already evolved (Stealth → Third Hand after Stealth → Invisible Presence) counts as a new AA earned.
- **AA's evolved:** only the first evolution from each AA counts. Third Hand is not an evolution.
- The AA popup treats a second evolution (Third Hand) as its own AA, with no lineage.

### 7.3 AA Info drawer

- **Header count:** "(N)" = AA's earned (7.2).
- **Tabs:** Slotted, Evolved, Available (earned but not slotted), each with a count. Hidden before the first AA. Choice remembered.
- **Header row in every tab**, two fixed-width columns (same layout as Skill Seeds): "Earned" and then "Slotted" / "Evolved" (empty in Available).
- **Row:** AA name, tier tag (T1 / T2 / T3, when known), earned chapter, and the slotted or evolved chapter.
  - Slotted tab: the chapter it was last slotted, not when earned.
  - Evolved tab: lists the AA that evolved, its earned chapter and the chapter it evolved.
- **Tier shown** (when the AA isn't in the 2.2 table): Details tab first; otherwise from what earned it: a basic path's X = T1, an advanced path's V = T2, an elite path's III = T3; otherwise none.

### 7.4 AA popup

- Header: name, "T3 AA" (or "tier unknown"), value with the Realm Paragon sum when slotted.
- Description and notes from Details.
- **Unlocked:** Ch. N as <first name in its lineage> (tier): <row>.
- **Slotted:** Ch. N (and "as <old name>" if slotted before evolving). Placed before or after the evolution lines by date.
- **Evolved:** one line per evolution: "Ch. N: Old (T1) → New (T2): <row>".
- **Realm Paragon** line when slotted and boosted.
- **Cap:** Gifted: "250 until the Basic Class Path is completed". Others: the value and chapter when notes say "<AA> has reached maximum capacity".
- **History table** (2.7), covering the whole lineage. An AA only has a rating once it has been slotted.

### 7.5 Boons

- **Gained:** H `Boon: X` (or K). **Upgraded:** H `Boon Upgrade: X` replaces the most recent boon. **Removed:** K `Removed boon: X`.
- **Boons drawer:** in the 3rd column, collapsible, open by default, with a count; alphabetical. Same row and text size as the other 3rd-column drawers. No checkbox.
- **Boon popup:**
  - Name; description and notes from Details.
  - "Gained" and each "Upgraded": Ch. N: name (row). Child Warrior and Child Aether Knight are one line of boons and share a popup.
  - **Favoured Completionist:** "Path: Path of X" (the path made dormant with steps kept).
  - **Realm Paragon:** "Current bonus: +N: P% of Gifted V (rounded down)".
  - **Child Warrior / Child Aether Knight:** "Bonus stats so far: N" with a total per attribute (Unallocated bonus points counted toward where they went), and a table Ch. | Boon | Path tier | Bonus, from notes "includes Child Warrior bonus (…)".
- Chapter summary: "Boons": new ones, and "X (removed)".

### 7.6 Chapter summary (AAs)

"AA's unlocked", "AA's evolved" (counted ones only, "Old → New"), "AA's slotted" ("X (value)"), "AA's unslotted". An AA that evolved while slotted is listed as evolved, not as one unslotted and another slotted. AA value gains are in "Stats", row by row.

---

## 8. Chapter picker, popups and summaries

### 8.1 Chapter picker (what point in the story is shown)

- Everything shown is worked out from the rows up to the chosen point: nothing from later chapters appears (no spoilers).
- **Entries:**
  - Bastian's Ch. 1 has one entry per in-chapter status screen: "Ch. 1 (0 mo. gest)", "(4 mo. gest)", "(7 mo. gest)", then "Ch. 1 (newborn)" at its end. Kalin and Vana's Ch. 1 is one entry.
  - Every later chapter is one entry at its end: "Ch. N (age)", with " status" added when a status screen was shown in it. A screen recorded for a later chapter ("Status screen (chapter 65)" on a Ch. 60 row) doesn't count for its own chapter.
  - Merged chapters are one entry "Ch. A–B": 2–3, 7–9, 17–19, 27–28, 50–51, 126–127.
- **Default:** the latest entry.
- **Link to a chapter:** `tracker.html#ch-120` opens Ch. 120 (the status at its end). A chapter inside a merged entry opens that entry (`#ch-8` opens Ch. 7–9); `#ch-1` opens Ch. 1 (newborn). A chapter with no entry opens the latest entry before it. Choosing an entry writes its chapter into the address (a merged entry writes its last chapter); the latest entry writes none when going back from the comparison view.

### 8.2 Popups

- **Anything with details** is underlined and clickable, and reachable by keyboard (Tab, then Enter or Space). A whole list row opens its item. One popup is open at a time; clicking the same item again closes it.
- **Two styles**, a switch remembered in the browser:
  - **Dropdown info** (default): the details open in place, under the item. Under a header box (slot counts, Unallocated), they open under the header, not inside it.
  - **Popup info:** a floating box beside the item.
    - It stays inside the grey panel the item sits in, and is only as wide as its title and tables need (between 300 and 560 px); descriptions wrap to that width.
    - It opens below the item, or above when there's no room below. The Unallocated breakdown always opens upward.
    - Below 700 px wide, it becomes a sheet across the bottom of the screen.
    - Scrolling closes it (not the sheet). Clicking outside closes it.
- **Close:** the × button, Escape, or clicking the item again. Focus returns to the item.
- **"Full breakdown"** checkbox (remembered, default on): off hides the chapter-by-chapter tables, leaving the summary lines.
- **Content per kind** is in sections 2 to 7. Common parts: a header (name, tags, number), the italic description from Details ("No description yet." when missing), its notes, a list of facts, then the history table.
- If building a popup fails, it says "Couldn't build these details." instead of breaking the page.

### 8.3 Log (Achievements & Path Progress)

Three views, remembered in the browser (default: Age summary):

- **Age summary:** one collapsible group per year of age ("Before Birth" for Ch. 1, "Age N", and "Ages 2–3" together for the time skip). Its heading gives the chapter range, chapter count, chapters with entries and entry count. Opened, it shows the chapter summary for the whole group.
- **Chapter summary:** one collapsible group per chapter ("Chapter N (age → age)", entry count), showing that chapter's summary.
- **By entry:** one collapsible group per chapter listing each row: the event (achievements marked), then "Unlocks", "Adv. attribute", "Stats", "Reward", "Progress", "Status" from E to K, then the notes.

Only rows up to the chosen point are listed.

### 8.4 Chapter summary

Compares the status just before the group's first row with the status after its last row. A path renamed in the group is compared under its new name, so a rename never shows as an unlock, tier, or made active.

Lines, in this order (a line shows only if it has something):

1. Achievements
2. Paths renamed
3. Skill seed rows with no matching seed
4. Skill seeds relinquished
5. Paths unlocked
6. Tiers gained
7. Paths completed
8. Made active
9. Made dormant
10. Back to available
11. Stats (basic attributes, held Unallocated, AA gains row by row, affinity rating changes within a grade)
12. AA's unlocked
13. AA's evolved
14. AA's slotted
15. AA's unslotted
16. Affinities
17. Body features
18. Boons
19. Skills
20. Slots
21. Spells learned
22. Spells in progress
23. Spells being re-learned
24. Spells re-learned
25. Spells lost
26. Status screen: "shown this chapter" (or "shown in this period" for a group)

Nothing changed: "No changes to the status sheet."

---

## 9. Layout and display

### 9.1 Page

- One HTML file: markup, styles and script together; no outside scripts. It is built from source files in `src/` (see `docs/BUILD.md`); the built file is what the site serves. The only outside requests are the Google Sheet (1.1) and the Alegreya Sans font.
- Keeps `<meta name="robots" content="noindex, nofollow">`.
- **Top bar:** "Back to the Gifted Wiki" brand (its text hides below 600 px), then links: "How the numbers work" (a panel that opens under the bar), "Status" (this view), "Comparison", and "Spreadsheet" (the sheet tab of the character shown).
- **Header of the status card:** character picker (Bastian, Kalin, Vana; the name shown is the character's current name, "Unnamed" early on), class, chapter picker (8.1).
- A notice line shows when the sheet couldn't be reached and the built-in copy is used.

### 9.2 Columns

| Width | Columns |
|---|---|
| over 1180 px | 3: attributes / paths and skills / drawers (widths 0.9 : 1.2 : 1) |
| 861 to 1180 px | 2: attributes / paths and skills; the drawers go below |
| 860 px and under | 1 |

- **Column 1:** Basic Attributes (with the four stat-mode tabs), Advanced Attributes (with the Unallocated box), Affinity (BWA and Castable checkboxes), Body Features (BMC & BWC checkbox).
- **Column 2:** Active Paths (bar-style dropdown), Skills (Available / Unavailable tabs).
- **Column 3:** a control block, then drawers.
  - Controls, top row: "Full breakdown", Popup / Dropdown info. Then checkboxes to show or hide each drawer (Spells, AA Info, Skill Seeds, Achievements, Misc. Statistics, Rift Paths, Non-Active Paths), remembered.
  - Drawers, in order: Boons (open by default), Spells, Rift/Dungeon Paths, Non-Active Paths, AA Info, Skill Seeds, Achievements, Misc. Statistics. Each opens and closes (not remembered between visits); clicking one of a drawer's tabs opens it. Shown / hidden (the checkboxes) is remembered.
- **Below the card:** the log (8.3).

### 9.3 Look

- Dark theme. One font throughout: Alegreya Sans (falls back to Segoe UI / system). Base size 15 px. Numbers use lining, even-width digits so columns line up.
- **Grade colours** (tier 1 to 5): pink, orange, yellow, green, blue. Shown on chips, tier numerals, path tags and bars, **always with the grade word, tier numeral or type tag in text**: colour never carries meaning alone.
- Rows: name on the left, value on the right; values line up down each section. Bracket boxes (2.6) and the "+" for minimums (6.6) take fixed or zero width so numbers never shift.
- Headers: title on the left, controls on the right; the count sits at the far right.
- Long path names shrink (down to 66%) to fit on one line instead of wrapping.
- Reduced-motion setting: drawer and arrow animations are turned off.

### 9.4 Style rules for changes

- A new variant of something copies a sibling's markup and classes; search a class name before reusing it.
- Replaced CSS and script are deleted, not left behind.
- Check size, weight, colour and edges against the siblings at desktop and phone width.

### 9.5 Comparison view

Two characters side by side ("#compare" in the address).
- Each side picks a character and a point. **Lock** (on by default) keeps both at the same moment: "Birth" or "Songleaf Year 1" (Ch. 147); otherwise each side has its own chapter picker.
- Shows, for both, the same sections as the status card in matching rows: attributes, AAs, affinities (always with castable ones and BWA), body features, boons, paths (tabs Active, Dormant, Completed, Rift), skills (Available / Unavailable), and section counts. Popups open for that side's character and point.
- Characters, lock, shared point and tabs are remembered.
- At 1000 px and wider the view uses the full window width; at 760 px and under, paired lists stack.

### 9.6 Leftovers

- None. (The hidden, never-filled "Since this status screen" box was removed in rewrite step 5k, with its styles.)

---

## 10. House rules

### 10.1 The sheet

- **The Google Sheet is never modified** by Claude. Changes are given as paste or download files for the user to put in:
  - Bastian / Kalin / Vana rows: columns A to K only. Details rows: columns A to E.
  - Arial 10, wrap text on, no merged cells.
  - When rows are moved or overwritten in a file, every cell is set explicitly (an empty cell written as empty), and every column of every changed row is checked before sending.
- Path completion steps (Basic / Advanced / Elite) go in column J only.
- The built-in copies of the sheet (1.1) stay in the tracker (decided 2026-12-18). Planned (11.6): in the public page they only reach the Royal Road chapter.

### 10.2 Honesty and wording

- Nothing is hidden or made up. Anything not checked is labelled as not checked. Discrepancies are reported, never smoothed over.
- Never write "per the user", "according to the user" or similar anywhere.
- Use ":" instead of dashes as punctuation in text. A plain "-" marks an empty spot.
- Colour never carries meaning alone (9.3).
- Known, accepted difference: Ellake's status sheets from Ch. 140 show Strength +1 / Stamina -1 compared with the tracker. Ignored on purpose (2.1).

### 10.3 Changes show line by line

- Every change to a value shows as its own line, credited to the row or rows it came from. Changes are never folded together or skipped.
- After a data change, the popups are checked line by line, not only the totals.

### 10.4 Files and branches

- Repo: CounterYolo/gifted-wiki-litnovel.
  - `tracker`: the live tracker (`tracker.html`).
  - `main`: other, unfinished wiki work. Never touched.
  - `tracker-old`: the whole `tracker` branch as it was before the rebuild (commit 749c4ce), kept for history. Never changed.
  - `tracker-claude`: all of Claude's work. The tracker is edited only through `src/` and rebuilt into `tracker.html` (until rewrite step 5l, Claude's copy was `tracker-claude.html`).
- Changes reach `tracker` only through a pull request the user reviews and merges. Claude never merges.
- One tracker file: no test or demo material inside it. It is edited only through `src/` and rebuilt (`npm run build`); `npm run check` confirms the built file matches the sources. Test copies are separate, temporary files, deleted after use.
- `<meta name="robots" content="noindex, nofollow">` stays.

### 10.5 How changes are made

- **Spec first:** every change starts by updating this file. From step 4 on, the tests are updated next, then the code. The full routine is in `docs/PROCESS.md`.
- Style changes follow 9.4.
- Work is done in chunks. Before a chunk: what it covers and an estimated size. After it: commit, push, and update `docs/PLAN.md` (including the usage the user reports).

---

## 11. Royal Road and Patreon versions (planned; started 2026-12-22)

Not built yet. This section describes what is being built (plan chunks C to G in `docs/PLAN.md`). Ellake has agreed to it.

### 11.1 Who sees what

| Reader | Sees | Top bar |
|---|---|---|
| Not signed in | Chapters up to the latest Gifted chapter on Royal Road | The Spreadsheet link is replaced by a button: "Sign in with Patreon to get all current chapters" |
| Signed in, active patron of Ellake at $10 or more | Every chapter | The current top bar; "Spreadsheet" opens a page inside the tracker (11.7), not a link to the sheet; a "Sign out" link |
| Signed in, anything else (lower tier, former patron, not a patron) | The same as not signed in | A message: "Current chapters need Ellake's $10+ Patreon tier." and a "Sign out" link |

- "$10 or more": Patreon reports the member's status as an active patron of Ellake's campaign and a current pledge of at least $10.00 (covers the $10 and $50 tiers and any higher amount).
- Everything the tracker shows is cut the same way: the status, the chapter picker, popups, chapter summaries, the log, Misc. Statistics and the comparison view only know about the chapters the reader may see.
- Royal Road chapter numbers are the sheet's chapter numbers.

### 11.2 The parts

- **The tracker page** stays on GitHub Pages at the same address, in a public repo that holds only the built page (11.9). It contains no chapter past the Royal Road chapter at the time of its build (11.6).
- **A Cloudflare Worker** (free plan) at `https://gifted-tracker.counteryolo.workers.dev`:
  - reads the Google Sheet privately (11.4);
  - checks the latest Royal Road chapter hourly (11.5);
  - checks Patreon sign-ins and rechecks each patron daily (11.3);
  - sends each reader only the rows they may see (11.6).
- **The Google Sheet:** the user keeps editing it exactly as now. Its public link sharing is turned off at the switch (plan chunk F); after that only the Worker's own Google address can read it.
- **Secrets** (the Patreon client secret, the Worker's Google key, the key that signs sign-ins) are stored only as Cloudflare secrets. Never in a repo, never in chat.

### 11.3 Signing in with Patreon (chunk G)

- "Sign in with Patreon" goes to the Worker (`/login`), which sends the reader to Patreon. Patreon asks the reader to allow the tracker to see their name and their memberships. Patreon sends them back to the Worker (`/callback`), which asks Patreon for their membership of Ellake's campaign and sends them back to the tracker, signed in.
- The client is registered by Ellake on his creator account (Patreon only lets creators register one). The redirect address is `https://gifted-tracker.counteryolo.workers.dev/callback`.
- **Being signed in** is a pass the Worker signs: the reader's Patreon id, the result (patron $10+ or not), and when it was checked. The tracker keeps it in the browser and sends it with each request. It cannot be changed without breaking the signature.
- **Daily recheck:** when a pass is more than 24 hours old, the Worker asks Patreon again (using the refresh token Patreon gave at sign-in, stored in the Worker's storage) before sending newer chapters. If Patreon no longer reports $10+, the reader gets the Royal Road version and the message from 11.1. If Patreon can't be reached, the old result is kept for at most one more day.
- **Sign out** forgets the pass in the browser and the stored token in the Worker.
- The Worker keeps only what it needs per patron: the Patreon id, the result, when it was checked, and the refresh token. No names, emails or payment details are stored.

### 11.4 Reading the sheet (chunk C)

- The Worker reads the Bastian, Kalin, Vana and Details tabs with Google's sheet reader, using its own Google address (a service account). The user shares the sheet with that address once, as a viewer.
- What the Worker read (all tabs in one request) is reused for 30 seconds, so an edit shows in the tracker within 30 seconds and Google is read at most twice a minute however many people open the tracker (user's choice, 2026-12-22).
- If Google ever refuses a read, the Worker sends the last copy it read instead of failing.
- If the sheet can't be read, the Worker sends the last copy it read, marked with the time it was read.

### 11.5 The Royal Road chapter (chunk C)

- Every hour the Worker reads the Royal Road RSS feed of Gifted (https://www.royalroad.com/fiction/181303/gifted, the same link the tracker already has) and takes the highest chapter number in the item titles.
- If the feed can't be read or has no chapter number, the last known number is kept.
- The number can also be set by hand in the Worker's settings, in case Royal Road titles ever stop carrying it.
- The status page at the Worker's address shows the number in use and when it was last checked.

### 11.6 Cutting the data at a chapter

- **Rows** (Bastian, Kalin, Vana): only rows whose chapter is at or before the reader's last allowed chapter. A row is kept or left out by its own chapter number, also in merged chapters (126–127) and for rows that note a later chapter's status screen.
- **Details rows** (no chapter column): a row is sent only if its name appears in one of the rows the reader gets (in any column, case-insensitive; "Path of X" also matches "X"). A Details entry that only later chapters mention stays hidden.
  - Combined affinities (6.3) are reached without being named, so an Affinity row is also sent when the rows mention every part as an affinity ("Shadow Affinity", "Water (Moderate) Affinity" sends Poison), or when they mention a combined affinity its parts come from (Kinetic sends Wind and Lightning).
- **The built-in copies in the public page** are cut the same way, at the Royal Road chapter when the page is built. They are used only when the Worker can't be reached, with the notice that the tracker is showing a saved copy. Patrons get no built-in copy of newer chapters.
- **Names in the tracker's own code:** a few rules name later things (the Soulstealing to Fate Manipulation rename, Realm Paragon, the elite and mutated path lists, Poison and Blood). Before the switch, each is either moved into what the Worker sends or reviewed and accepted as harmless.

### 11.7 The spreadsheet page for patrons (chunk G)

- For signed-in $10+ patrons, "Spreadsheet" opens a page inside the tracker showing the sheet's tabs (Bastian, Kalin, Vana, Details) as read-only tables, columns A to K (A to E for Details), with a tab per sheet tab.
- It is built from the same rows the Worker sends; there is no link to the Google Sheet anywhere in the tracker.
- Patrons can still copy or screenshot what they see; no page can prevent that.

### 11.8 When something fails

| Failure | What readers see |
|---|---|
| The Worker can't be reached | The built-in copy (Royal Road chapters), with a notice |
| The sheet can't be read | The Worker's last copy, with its time |
| Royal Road feed fails | The last known Royal Road chapter |
| Patreon can't be reached at sign-in | "Patreon sign-in isn't working right now", Royal Road version |
| Patreon can't be reached at the daily recheck | The previous result, for at most one more day |

### 11.9 Repos (chunk F)

- The current repo (with its history, `main` and every branch) is renamed and made private. Private repos are free; nothing needs a paid plan.
- A new public repo with the current name holds only what the site serves: the built `tracker.html` and `.nojekyll`, on the branch GitHub Pages publishes. Its history starts clean.
- All work (sources, tests, docs, the wiki work on `main`) happens in the private repo; each release copies only the built page into the public one.
- Between making the old repo private and publishing the new one, the site is offline for a few minutes. The user is told before that step.
- Copies made before the switch (clones, forks, web archives, saved files) can't be recalled.
