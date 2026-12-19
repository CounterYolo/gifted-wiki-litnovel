import { app } from "./state.js";
import { EMBEDDED_TABLE } from "../data/bastian.js";
import { EMBEDDED_KALIN } from "../data/kalin.js";
import { EMBEDDED_VANA } from "../data/vana.js";
import { tierOf } from "./helpers.js";
// ===== Bastian tab → Bastian's status. Reads the sheet exactly as written. =====
// Starting status (before the first row): every basic attribute 100, 10 path slots, 3 skill slots,
// 2 advanced attribute slots, 1 affinity slot, Shadow (Strong) 100, Minor Aether Core, Weak Aether Channels.
export const START_BASTIAN = {name:"Unnamed", class:"Locked", stats:100, slots:{path:10,skill:3,aa:2,affinity:1},
  affinity:[["Shadow","Strong",100]], body:[["Aether Core","Minor",100],["Aether Channels","Weak",100]]};
// Each character: the tab it reads (gid), its built-in copy, and what it had before its first row.
// Kalin and Vana start at birth (their born row sets core, channels, affinity and born AA's); their born slot counts
// are worked out from their Ch. 147 totals (see the notes on their Born rows).
export const CHARS = {
  bastian:{gid:0,          table:()=>EMBEDDED_TABLE, gest:true,  start:START_BASTIAN},
  kalin:  {gid:1138860894, table:()=>EMBEDDED_KALIN, gest:false, start:{name:"Kalin", class:"Locked", stats:100, slots:{path:10,skill:3,aa:2,affinity:1}, affinity:[], body:[["Aether Core","Minor",100],["Aether Channels","Weak",100]]}},
  vana:   {gid:1465028385, table:()=>EMBEDDED_VANA,  gest:false, start:{name:"Vana",  class:"Locked", stats:100, slots:{path:10,skill:3,aa:3,affinity:2}, affinity:[], body:[["Aether Core","Minor",100],["Aether Channels","Weak",100]]}}};
 
// AA order on the status sheet. Bastian: the order on his sheet (Gifted first, then as slotted).
// Anyone else: AA's that are on Bastian's list come first, in his order (so the lines match his); the rest go
// (1) AA's they were born with, (2) higher tier first, (3) higher rating first.
export let BASTIAN_AA_ORDER=null;
export function bastianAAOrder(){ if(BASTIAN_AA_ORDER) return BASTIAN_AA_ORDER;
  const keep=app.START; app.START=START_BASTIAN; const S=newState(); rowsFromTable(EMBEDDED_TABLE).forEach(r=>applyRow(S,r)); app.START=keep;
  return BASTIAN_AA_ORDER=[...S.aas.entries()].filter(([,e])=>e.slotted).sort((a,b)=>(/^(gifted|talented)$/i.test(b[0])-/^(gifted|talented)$/i.test(a[0]))||a[1].slotted-b[1].slotted).map(([n])=>n.toLowerCase()); }
export function aaOrder(items,tierOf){ if(app.CHAR===CHARS.bastian) return items;
  const bo=bastianAAOrder(), born=new Set();
  app.LOGROWS.filter(r=>/^born/i.test(r.text||"")).forEach(r=>splitList(r.aa).forEach(a=>born.add(a.replace(/\s*\(.*$/,"").trim().toLowerCase())));
  const bi=n=>{ const i=bo.indexOf(String(n).toLowerCase()); return i<0?1e9:i; };
  return [...items].sort((a,b)=>(bi(a[0])-bi(b[0]))||(born.has(b[0].toLowerCase())-born.has(a[0].toLowerCase()))||((tierOf(b[0])||0)-(tierOf(a[0])||0))||((+b[1]||0)-(+a[1]||0))); }
// Used only when neither the progress numbers nor the Notes say what kind of path it is
export const KNOWN_TYPES = {E:["Exceptionalism","Aether Exceptionalism","Physical Exceptionalism","Social Exceptionalism","Academic Exceptionalism","Infiltration","Shadowing","Thievery"],
  A:["the Completionist","Stealth","Aethersensitivity","Obscuring Shadow","Aether Control","Bargaining","Lockpicking","Spying",
     "Ambushing","Swords","the Bloody Axe","Weapon Mastery"], "B-M":["Soulstealing"]};
export const STEP_MAX = {B:[10,25,50,100,250,500,1000,2500,5000,10000,10000], A:[10,50,200,500,1000,1000], E:[10,100,500,500]};
export const MAX_TIER = {B:10, A:5, E:3};
export const ROMANS = ["","I","II","III","IV","V","VI","VII","VIII","IX","X"];
export const ROM = "(X|IX|VIII|VII|VI|V|IV|III|II|I)";
export const BASIC = ["Strength","Stamina","Coordination","Mental","Aether"];
export const GRADES = ["Minor","Lesser","Greater","Superior","Exalted","Basic","Adept","Advanced","Elite","Master","Weak","Moderate","Strong","Potent","Perfect"];
export const cap = s => s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : s;
export const baseType = t => (t || "B").split("-")[0];
export const pathMax = (t, tier) => { const tab = STEP_MAX[baseType(t)] || STEP_MAX.B; return tab[Math.min(tier, tab.length - 1)]; };

// Column finder: matches the tab's headers, case-insensitive
export const COLS = {ch:/^chapter/i, age:/^age/i, text:/^achievements?\b.*progress/i, paths:/unlocked paths/i, aa:/unlocked (advanced|aa)/i,
  attr:/attribute increases/i, other:/other rewards/i, notes:/^notes?$/i, prog:/^path progress/i, status:/^status/i,
  ach:/^(system )?achievement\??$/i};
export function rowsFromTable(table){
  const head = table[0].map(h => String(h || "").trim()), idx = {};
  for (const k in COLS) idx[k] = head.findIndex(h => COLS[k].test(h));
  return table.slice(1).map(r => { const o = {}; for (const k in idx) o[k] = idx[k] >= 0 ? String(r[idx[k]] ?? "").trim() : "";
    o.ch = o.ch === "" ? null : +o.ch; o.age = o.age === "" ? null : +o.age;
    // rows written the plain way: "Status screen (…)" in the event column counts as the status line's start,
    // and "Started learning / Learned / Lost <spell> (1C-Shadow)" as a spell change, so they needn't be repeated in Status Changes
    if (/^status screen/i.test(o.text) && !/^status screen/i.test(o.status)) o.status = o.text + (o.status ? "; " + o.status : "");
    const sp = o.text.match(/^(started learning|started re-learning|learned|re-learned|lost)\s+(.+\((?:\d+|\?)C-[\w ]+\))$/i);
    if (sp){ const line = {"started learning":"Learning", "started re-learning":"Relearning", learned:"Learned", "re-learned":"Relearned", lost:"Lost"}[sp[1].toLowerCase()] + " spell: " + sp[2];
      if (!o.status.toLowerCase().includes(sp[2].toLowerCase())) o.status = o.status ? line + "; " + o.status : line; }
    return o; })
    .filter(o => o.ch !== null && !isNaN(o.ch) && (o.text || o.paths || o.aa || o.attr || o.other || o.prog || o.status));
}
export const splitList = s => (s || "").split(/[,;](?![^()]*\))/).map(x => x.trim()).filter(Boolean);
// where an Unallocated reward went: "Aethersensing" (all of it) or "Aethersensing +2, Aether Manipulation +1"
export function unParts(tgt, v){ const ps = String(tgt || "").split(/\s*,\s*/).map(x => x.match(/^(.+?)\s*\+\s*(\d+)$/)).filter(Boolean);
  return ps.length ? ps.map(m => [m[1].trim(), +m[2]]) : [[String(tgt || "").trim(), v]]; }
export const num = s => +String(s).replace(/,/g, "");

export const GRADE_SLOTS = {Minor:1, Lesser:2, Greater:4, Superior:8};
export function newState(){
  const S = {name:app.START.name, cls:app.START.class, stats:Object.fromEntries(BASIC.map(b => [b, app.START.stats])), slots:{...app.START.slots},
    paths:new Map(), aas:new Map(), aff:new Map(), body:new Map(), boons:[], skills:new Map(), spells:new Map(), ach:[], seq:0};
  app.START.affinity.forEach(([n,g,v]) => S.aff.set(n, {grade:g, value:v}));
  app.START.body.forEach(([n,g,v]) => S.body.set(n, {grade:g, value:v}));
  return S;
}
export function typeFromNotes(name, notes, single){
  const segs = (notes || "").toLowerCase().split(/[,;]/);
  const first = name.replace(/^the /i, "").split(/[\s-]/)[0].toLowerCase();
  for (const sg of segs){ const m = sg.match(/\b(basic|advanced|elite|mutated)\b[^,;]*\bpaths?\b/); if (!m) continue;
    if (single || sg.includes(first)) return {basic:"B", advanced:"A", elite:"E", mutated:"B-M"}[m[1]]; }
  return null;
}
export function knownType(n){ for (const t in KNOWN_TYPES) if (KNOWN_TYPES[t].includes(n)) return t; return null; }
export const stem = n => n.toLowerCase().replace(/(ing|e)$/, "");
export function getPath(S, n){
  let p = S.paths.get(n);
  if (!p){ for (const [k, v] of S.paths) if (stem(k) === stem(n)){ if (n.length < k.length){ S.paths.delete(k); v.name = n; S.paths.set(n, v); } return v; } }
  if (!p){ p = {name:n, tier:0, steps:0, approx:false, type:null, typeSrc:0, slotted:0, maxo:null, first:++S.seq, seenCh:S.curCh}; S.paths.set(n, p); }
  return p;
}
export function setType(p, t, strength){ if (t && strength >= p.typeSrc){ p.type = t; p.typeSrc = strength; } }
export function pathName(s){ const m = s.match(/^Path of (.+?)(?:\s*\((B|A|E|B-M|A-M|E-M)\))?$/i); return m ? {name:m[1].trim(), tag:m[2] ? m[2].toUpperCase() : null} : null; }
export function findKey(map, n){ for (const k of map.keys()) if (k.toLowerCase() === n.toLowerCase()) return k; return null; }
// unslotting a path loses the progress past its last earned tier (VIII earned at 2500 with 2504 -> 2500);
// a path with no tier yet goes back to 0 (and so to Available, not Dormant)
// a "+N" steps reward: Talented/Gifted adds its bonus on top, unless N already includes it
// (N splits into a usual reward amount plus the bonus, e.g. +12 = 10 + 20%). Exceptionalism gets no bonus.
export const REWARD_BASES = [5,10,20,25,40,50,100,150,200,250,300,400,500,750,1000,2000,2500,4000,5000];   // usual reward sizes before the Talented/Gifted bonus
export function stepBonusPct(S){ for (const [n, t] of [["Gifted",3],["Talented",2]]){ const k = findKey(S.aas, n); const e = k && S.aas.get(k); if (e && e.slotted) return Math.floor(10 * 2 ** (t - 1) * e.value / 100 + 1e-9); } return 0; }
export function rewardStepsE(S, path, N){ if (/Exceptionalism/i.test(path)) return N; const pct = stepBonusPct(S); if (!pct) return N;
  if (REWARD_BASES.some(b => b < N && Math.floor(b * (100 + pct) / 100 + 1e-9) === N)) return N;
  return Math.floor(N * (100 + pct) / 100 + 1e-9); }
// row k made path n dormant with its steps kept ("Unslotted (steps kept): Path of n")
export const keptRow=(k,n)=>{ const r=(typeof app.LOGROWS!=="undefined"&&app.LOGROWS[k-1])||{}; return splitList(r.status).some(x=>{ const m=String(x).match(/^unslotted\s*\(steps kept\):?\s*(.+)$/i), pn=m&&pathName(m[1].trim()); return pn&&pn.name===n; }); };
// keep: made dormant with its steps kept (Favoured Completionist boon), so nothing past the last tier is lost
export function slotPath(S, p, on, keep){
  if (!on && p.slotted && !keep){ const tab = STEP_MAX[baseType(p.type || "B")] || STEP_MAX.B; p.steps = p.tier > 0 ? tab[Math.min(p.tier - 1, tab.length - 1)] : 0; p.approx = false; }
  p.slotted = on ? ++S.seq : 0; }

// "+" on a path's or skill's number when the chapter shown has no progress callout for it (the real number is at least that).
// Completionist, Exceptionalism and Soulstealing (renamed Fate Manipulation in Ch. 190) never get it.
export const staleSteps = (S, p) => !/^(the )?Completionist$|^Exceptionalism$|^Soulstealing$|^Fate Manipulation$/i.test(p.name) && p.seenCh !== S.curCh;
// spell versions: "Shadow Copy v2" -> ["Shadow Copy", 2]; "Shadow Copy" -> ["Shadow Copy", null]
export const splitVer = n => { const m = String(n).trim().match(/^(.+?)\s+v(\d+)$/i); return m ? [m[1].trim(), +m[2]] : [String(n).trim(), null]; };
// "Started learning X v2" when v1 is known = learning an improved version; "Learned X v2" then = the improved version learned
export const verStatus = (word, vv, prev) => { let st = String(word).toLowerCase();
  if (vv && vv > 1){ if (st === "learning" && (prev === "learned" || prev === "relearning")) st = "relearning";
    else if (st === "learned" && (prev === "relearning" || prev === "learned")) st = "relearned"; }
  else if (st === "learned" && prev === "relearning") st = "relearned";   // "Learned X" while an improved version was being learned
  return st; };
export function applyRow(S, r){
  const notes = r.notes || "";
  S.curCh = String(r.ch ?? "");   // the chapter of this row: steps stated in it are exact for that chapter
  S.rowK = (S.rowK || 0) + 1;     // this row's number (1 = first row)
  // 1. unlocked paths
  const unl = splitList(r.paths).map(pathName).filter(Boolean);
  // paths unlocked by completing a basic path (its X) are advanced; by completing an advanced path (its V), elite
  const done = (r.text || "").match(/^Path of (.+?) (?:[IVX]+ through )?(X|V)(?=\s|\(|$)/);
  let unlType = null;
  if (done){ if (done[2] === "X") unlType = "A"; else { const cp = findKey(S.paths, done[1].trim()); const ct = cp && (S.paths.get(cp).type || knownType(cp)); if (ct === "A") unlType = "E"; } }
  unl.forEach(u => { const p = getPath(S, u.name); if (u.tag) setType(p, u.tag, 3); setType(p, typeFromNotes(u.name, notes, unl.length === 1), 2); if (unlType) setType(p, unlType, 1); });
  // 2. advanced attributes
  splitList(r.aa).forEach(a => {
    const m = a.match(/^(.+?)(?:\s*\((?:evolved version of|evolved from)\s+(.+?)\))?$/i), n = m[1].trim();
    let e = {value:100, slotted:0, first:++S.seq};
    if (m[2]){ const old = findKey(S.aas, m[2].trim()); if (old){ e = {...S.aas.get(old)}; S.aas.delete(old); } }
    if (/immediately taken|taken immediately/i.test(notes) || new RegExp(n.replace(/[.*+?^${}()|[\]\\]/g,"\\$&") + " slotted on the", "i").test(notes)) e.slotted = e.slotted || ++S.seq;
    S.aas.set(n, e);
  });
  // 3. the event text: path tiers and evolved skills
  const t = r.text || "";
  let rowPath = null;
  const pm = t.match(new RegExp("^Path of (.+?) " + ROM + "(?: through " + ROM + ")?(?=\\s|\\(|$)"));
  if (pm){
    const p = getPath(S, pm[1].trim()), tier = ROMANS.indexOf(pm[3] || pm[2]); rowPath = p;
    if (tier > p.tier){ const floor = pathMax(p.type || knownType(p.name) || "B", tier - 1);
      if (p.steps < floor){ p.steps = floor; p.approx = true; } p.tier = tier; p.maxo = null; }
    if (!p.slotted) slotPath(S, p, true);
  }
  const ev = t.match(/^(.+?)\s*\((\w+)\)\s*at end of path,?\s*evolved/i);
  if (ev){ const nm = ev[1].trim(), last = nm.split(" ").pop().toLowerCase();
    const k = findKey(S.skills, nm) || [...S.skills.keys()].find(x => x.split(" ").pop().toLowerCase() === last); if (k) S.skills.delete(k); }
  // 4. attribute increases
  splitList(r.attr).forEach(x => {
    const m = x.match(/^(.+?)\s*\+\s*(\d+)\s*(?:\((.+?)\))?$/); if (!m) return;
    const n = m[1].trim(), v = +m[2], tgt = (m[3] || "").trim();
    if (BASIC.includes(cap(n)) && n.split(" ").length === 1) S.stats[cap(n)] += v;
    else if (/^unallocated$/i.test(n) && /not yet allocated|unallocated for now|held/i.test(tgt)){ S.unHeld = (S.unHeld || 0) + v; (S.unHeldSrc = S.unHeldSrc || []).push({k:S.rowK, n:v}); }
    else if (/^allocated$/i.test(n)){   // "Allocated +5 (Aethersensing +3, Strength +2)": puts held Unallocated stats in place
      S.unHeld = Math.max(0, (S.unHeld || 0) - v); (S.unSpent = S.unSpent || []).push({k:S.rowK, n:v});
      unParts(tgt, v).forEach(([t, q]) => { if (BASIC.includes(cap(t))) S.stats[cap(t)] += q; else { const k = findKey(S.aas, t); if (k) S.aas.get(k).value += q; } }); }
    else if (/^unallocated$/i.test(n)){ const parts = unParts(tgt, v);
      parts.forEach(([t, q]) => { const k = findKey(S.aas, t) || findKey(S.aas, "Gifted") || findKey(S.aas, "Talented"); if (k) S.aas.get(k).value += q; }); }
    else if (/ affinity$/i.test(n)){ const a = S.aff.get(n.replace(/ affinity$/i, "")) || {grade:null, value:100}; a.value += v; S.aff.set(n.replace(/ affinity$/i, ""), a); }
    else { const k = findKey(S.aas, n) || n; const e = S.aas.get(k) || {value:100, slotted:0, first:++S.seq}; e.value += v; S.aas.set(k, e); }
  });
  // 5. other rewards
  splitList(r.other).forEach(x => {
    let m;
    if ((m = x.match(/^Name:\s*(.+)$/i))) S.name = m[1];
    else if ((m = x.match(/^Class:\s*(.+)$/i))) S.cls = m[1];
    else if ((m = x.match(/^Skill:\s*(.+?)(?:\s*\((\w+)\))?$/i))){
      const sl = notes.match(/(\d+)\s*(?:skill\s*)?slots?/i);
      const old = S.skills.get(m[1]);
      // skill slots follow the grade (Minor 1, Lesser 2, Greater 4, Superior 8) unless the notes say otherwise
      if (old){ if (m[2]){ old.grade = cap(m[2]); if (!sl) old.slots = GRADE_SLOTS[old.grade] || old.slots; } if (sl) old.slots = +sl[1]; }
      else { const g = m[2] ? cap(m[2]) : "Minor"; S.skills.set(m[1], {grade:g, value:null, approx:true, slots:sl ? +sl[1] : (GRADE_SLOTS[g] || 1), first:++S.seq}); }
    }
    else if ((m = x.match(/^extra\s*\+?(\d*)\s*(skill|advanced attribute|affinity|path)\s*slots?/i))){
      const k = {skill:"skill", "advanced attribute":"aa", affinity:"affinity", path:"path"}[m[2].toLowerCase()]; S.slots[k] += +(m[1] || 1);
    }
    else if ((m = x.match(/^Boon Upgrade:\s*(.+)$/i))){ if (S.boons.length) S.boons.pop(); S.boons.push(m[1]); }
    else if ((m = x.match(/^Boon:\s*(.+)$/i))) S.boons.push(m[1]);
    else if ((m = x.match(/^Body Feature:\s*(.+?)(?:\s*\((\w+)\))?$/i))) S.body.set(m[1], {grade:m[2] ? cap(m[2]) : null, value:100});
    else if ((m = x.match(/^(\w+)\s*\((\w+)\)\s*Affinity$/i))){ const a = S.aff.get(m[1]) || {value:100}; a.grade = cap(m[2]); S.aff.set(m[1], a); }
    else if ((m = x.match(/^Path of (.+?)\s*\+\s*([\d,]+)/i))){ const p = getPath(S, m[1].trim()); const tab = STEP_MAX[baseType(p.type || "B")] || STEP_MAX.B;
      p.steps = Math.min(p.steps + rewardStepsE(S, m[1].trim(), num(m[2])), tab[tab.length - 1]); }   // a reward past the path's last tier just completes it
  });
  // "*switched out for Path of X" (in Other Rewards or Notes): this row's path comes out, X goes in
  { const m = ((r.other || "") + " " + notes).match(/switched out for Path of ([^;,.*]+)/i);
    if (m && rowPath){ slotPath(S, rowPath, false); slotPath(S, getPath(S, m[1].trim()), true); } }
  // 6. path progress: "Path of X VII (1777/2500)"
  splitList(r.prog).forEach(x => {
    const m = x.match(new RegExp("^Path of (.+?)(?:\\s+" + ROM + ")?\\s*\\(\\s*([\\d,]+)(\\+?)\\s*\\/\\s*([\\d,]+)\\s*\\)"));
    if (!m) return;
    const p = getPath(S, m[1].trim()), tier = m[2] ? ROMANS.indexOf(m[2]) : p.tier, mx = num(m[5]);
    p.tier = tier; p.steps = num(m[3]); p.approx = !!m[4]; p.seenCh = S.curCh;
    // the book sometimes shows the threshold of the tier just reached ("Grasping Shadow I (40/10)"): then the bar is towards the next tier
    const ty0 = p.type || knownType(p.name) || "";
    if (tier > 0 && ty0 && p.steps >= mx && pathMax(ty0, tier - 1) === mx && pathMax(ty0, tier) > mx){ p.maxo = null; return; }
    if (tier > 0){ const fits = ["E","A","B"].filter(k => (STEP_MAX[k][Math.min(tier, STEP_MAX[k].length - 1)]) === mx);
      const mut = (p.type || "").endsWith("-M");
      if (p.typeSrc < 4 && fits.length){ if (!fits.includes(baseType(p.type))) setType(p, fits[fits.length - 1] + (mut ? "-M" : ""), 4); else p.typeSrc = 4; }
      p.maxo = pathMax(p.type || knownType(p.name) || "B", tier) === mx ? null : mx; }
  });
  // 7. status changes / status screen values
  splitList(r.status).forEach(x => applyStatus(S, x));
  if (/^y/i.test(r.ach || "")) S.ach.push({text:t, ch:r.ch});
}
export const RENAME_RE = /^renamed:?\s*(.+?)\s+(?:to|→)\s+(.+)$/i;
export function applyStatus(S, x){
  let m;
  if (/^status screen/i.test(x)) return;
  // "Unslotted (steps kept): Path of X" = made dormant without losing steps (Favoured Completionist boon)
  if ((m = x.match(/^(slotted|unslotted|slot in|slot out|equipped|unequipped)(\s*\(steps kept\))?:?\s*(.+)$/i))){
    const on = /^(slotted|slot in|equipped)/i.test(m[1]), keep = !!m[2]; m[2] = m[3]; const pn = pathName(m[2].trim());
    if (pn) slotPath(S, getPath(S, pn.name), on, keep);
    else { const k = findKey(S.aas, m[2].trim()) || m[2].trim(); const e = S.aas.get(k) || {value:100, slotted:0, first:++S.seq}; e.slotted = on ? ++S.seq : 0; S.aas.set(k, e); }
    return;
  }
  if ((m = x.match(/^(learning|learned|relearning|relearned|lost)\s+spell:?\s*(.+?)(?:\s*\((\d+|\?)C-([\w ]+)\))?$/i))){
    const [base, vv] = splitVer(m[2]), old = S.spells.get(base) || {first:++S.seq, ver:0}, st = verStatus(m[1], vv, old.status);
    // versions: v1 is the first version learned; v2, v3… are improved versions from other sources (books, instructors, tutors).
    // While a new version is being learned, the old one is still known ("relearning"); "learned" the new one makes it the current version.
    const ver = st === "learned" ? (vv || 1) : st === "relearned" ? (vv || (old.ver || 1) + 1) : (old.ver || 0);
    const next = st === "learning" ? (vv || 1) : st === "relearning" ? (vv || (old.ver || 1) + 1) : null;
    S.spells.set(base, {...old, status:st === "relearned" ? "learned" : st, ver, next, circle:m[3] != null && m[3] !== "?" ? +m[3] : old.circle, affinity:m[4] || old.affinity}); return;
  }
  if ((m = x.match(/^removed?\s+(skill|boon|path|attribute|advanced attribute)s?:?\s*(.+)$/i))){
    const n = m[2].trim(), kind = m[1].toLowerCase();
    if (kind === "skill"){ const k = findKey(S.skills, n); if (k) S.skills.delete(k); }
    else if (kind === "boon") S.boons = S.boons.filter(b => b.toLowerCase() !== n.toLowerCase());
    else if (kind === "path"){ const pn = pathName(n); if (pn) S.paths.delete(pn.name); }
    else { const k = findKey(S.aas, n); if (k) S.aas.delete(k); }
    return;
  }
  // "Renamed: Path of A to Path of B": the same path under a new name (tier, steps, type and slot carry over)
  if ((m = x.match(RENAME_RE))){ const a = pathName(m[1].trim()), b = pathName(m[2].trim());
    if (a && b){ const k = findKey(S.paths, a.name); if (k){ const p = S.paths.get(k); S.paths.delete(k); p.name = b.name; p.seenCh = S.curCh; S.paths.set(b.name, p); } } return; }
  // "Spirit Masking increased: amount not stated": the chapter says it went up but not by how much; shown with "+" until a value is given
  //   (body features and affinities: "Shadow Affinity increased: amount not stated")
  if ((m = x.match(/^(.+?)\s+increased(?:\s*[:,-]?\s*amount not stated)?$/i))){ const bk = findKey(S.body, m[1].trim());
    if (bk){ const b = S.body.get(bk); b.plus = S.rowK; S.body.set(bk, b); return; }
    const ak = findKey(S.aff, m[1].trim().replace(/ affinity$/i, ""));
    if (ak){ const a = S.aff.get(ak); a.plus = S.rowK; S.aff.set(ak, a); return; } }
  if ((m = x.match(/^unlocked:?\s*(.+)$/i))){ const pn = pathName(m[1].trim()); if (pn){ const p = getPath(S, pn.name); if (pn.tag) setType(p, pn.tag, 3); } return; }
  if ((m = x.match(/^boon:\s*(.+)$/i))){ if (!S.boons.includes(m[1])) S.boons.push(m[1]); return; }
  if ((m = x.match(/^(Name|Class):\s*(.+)$/i))){ if (/^name/i.test(m[1])) S.name = m[2]; else S.cls = m[2]; return; }
  m = x.match(/^(.+?)(?:\s*\((\w+)\))?(?:\s+([\d,]+)(\+?)(?:\s*\/\s*(\d+))?)?(?:\s*\[(\d+)\s*slots?\])?$/i);
  if (!m) return;
  const n = m[1].trim(), g = m[2] ? cap(m[2]) : null, v = m[3] != null ? num(m[3]) : null, ap = !!m[4], sl = m[6] ? +m[6] : null;
  let k;
  if (BASIC.includes(n)) { if (v != null) S.stats[n] = v; }
  else if ((k = n.match(/^(path|skill|advanced attribute|aa|affinity) slots$/i))){ const key = {path:"path", skill:"skill", "advanced attribute":"aa", aa:"aa", affinity:"affinity"}[k[1].toLowerCase()]; if (v != null) S.slots[key] = v; }
  else if (/ affinity$/i.test(n)){ const an = n.replace(/ affinity$/i, ""), a = S.aff.get(an) || {grade:null, value:100}; if (g) a.grade = g; if (v != null){ a.value = v; a.plus = null; } S.aff.set(an, a); }
  else if (S.body.has(n) || /^aether (core|channels)$/i.test(n)){ const b = S.body.get(n) || {grade:null, value:null}; if (g) b.grade = g; if (v != null){ b.value = v; b.plus = null; } S.body.set(n, b); }
  else if (pathName(n)){ const pn = pathName(n), p = getPath(S, pn.name); if (v != null){ p.steps = v; p.approx = ap; p.seenCh = S.curCh; } }
  else if ((k = findKey(S.skills, n)) || m[5] || sl){ k = k || n; const s = S.skills.get(k) || {grade:"Minor", value:null, approx:true, slots:1, first:++S.seq};
    if (g) s.grade = g; if (v != null){ s.value = v; s.approx = ap; s.seenCh = S.curCh; } if (sl) s.slots = sl; S.skills.set(k, s); }
  else { k = findKey(S.aas, n) || n; const e = S.aas.get(k) || {value:100, slotted:0, first:++S.seq}; if (v != null) e.value = v; S.aas.set(k, e); }
}
export function snapshot(S){
  const D = {name:S.name, class:S.cls, basic:BASIC.map(b => [b, S.stats[b]])};
  const aas = [...S.aas.entries()];
  D.advanced = {slots:S.slots.aa, items:aas.filter(([, e]) => e.slotted).sort((a, b) => (/^(gifted|talented)$/i.test(b[0]) - /^(gifted|talented)$/i.test(a[0])) || a[1].slotted - b[1].slotted).map(([n, e]) => [n, e.value])};
  D.aaEarned = aas.sort((a, b) => a[1].first - b[1].first).map(([n]) => n);
  D.aaVal = Object.fromEntries(aas.map(([n, e]) => [n, e.value]));
  D.affinity = {slots:S.slots.affinity, items:[...S.aff.entries()].map(([n, a]) => [n, a.grade, a.value, a.plus || null])};   // 4th: row that raised it by an unstated amount
  D.body = [...S.body.entries()].map(([n, b]) => [n, b.grade, b.value, b.plus || null]);   // [name, grade, value, row that raised it by an unstated amount]
  D.boons = [...S.boons].sort((a, b) => a.localeCompare(b));   // alphabetical
  D.paths = {slots:S.slots.path, items:[]}; D.dormant = []; D.available = []; D.completed = []; D.ptypes = {}; D.ptiers = {};
  [...S.paths.values()].sort((a, b) => a.first - b.first).forEach(p => {
    const t = p.type || knownType(p.name) || "B", done = p.tier >= MAX_TIER[baseType(t)];
    D.ptypes[p.name] = t; D.ptiers[p.name] = p.tier; (D.psteps = D.psteps || {})[p.name] = p.steps;
    // Path of Exceptionalism (or a variant) not completed when the class is gained can't be slotted again: listed as completed
    const closed = !done && /Exceptionalism/i.test(p.name) && S.cls && !/^locked$/i.test(S.cls);
    if (closed) (D.closed = D.closed || []).push(p.name);
    if (p.slotted && !done && !closed) D.paths.items.push([p.name, ROMANS[p.tier] || null, p.steps, p.maxo || pathMax(t, p.tier), p.approx || staleSteps(S, p)]);
    else if (done || closed) D.completed.push(p.name); else if (p.tier > 0) D.dormant.push(p.name); else D.available.push(p.name);
  });
  D.unHeld = S.unHeld || 0; D.unHeldSrc = [...(S.unHeldSrc || [])]; D.unSpent = [...(S.unSpent || [])];
  D.skills = {slots:S.slots.skill, items:[...S.skills.entries()].map(([n, s]) => [n, s.grade, s.value ?? 1, 100, s.approx || s.value == null || s.seenCh !== S.curCh, s.slots])};
  D.spells = [...S.spells.entries()].map(([n, s]) => ({name:n, circle:s.circle, affinity:s.affinity, status:s.status === "learned" ? "learned" : s.status === "lost" ? "lost" : s.status === "relearning" ? "relearning" : "learning", ver:s.ver || 0, next:s.next || null}));
  D.achievements = [...S.ach];
  return D;
}
export function computeStatus(rows, cut){ const S = newState(); rows.slice(0, cut).forEach(r => applyRow(S, r)); return snapshot(S); }

// start-up: run by main.js once every part is loaded, in the original order
export function init(){
  app.CHAR = CHARS.bastian;
  app.START = START_BASTIAN;
}
