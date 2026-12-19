import { EMBEDDED_DETAILS } from "../data/details.js";
import { esc } from "./helpers.js";
// The Details tab (SPEC 1.11): descriptions, grades and notes looked up by category and name.
// Details tab rows, looked up by Category + Name (+ grade for skills: "Minor / Stealth" -> Minor)
export let DETAILS=new Map();
export function loadDetails(table){ const head=(table[0]||[]).map(h=>String(h).trim().toLowerCase()), m=new Map();
  const ci=re=>head.findIndex(h=>re.test(h)), C=ci(/^category/), N=ci(/^name/), G=ci(/^grade/), D=ci(/^description/), O=ci(/^notes/);
  if(C<0||N<0) return; table.slice(1).forEach(r=>{ const cat=String(r[C]||"").trim().toLowerCase(), name=String(r[N]||"").trim().toLowerCase(); if(!cat||!name) return;
    const g=String(r[G]||"").split("/")[0].trim().toLowerCase(), v={desc:String(r[D]||"").trim(),notes:O>=0?String(r[O]||"").trim():"",grade:String(r[G]||"").trim()};
    m.set(cat+"|"+name+"|"+g,v); if(!m.has(cat+"|"+name)) m.set(cat+"|"+name,v); });
  DETAILS=m; }
export const detail=(cat,name,grade)=>{ const k=cat.toLowerCase()+"|"+String(name).toLowerCase(); return (grade&&DETAILS.get(k+"|"+String(grade).toLowerCase()))||DETAILS.get(k)||null; };
// the description line (italic) and the notes line under it
export const descPH=(cat,name,grade)=>{ const d=detail(cat,name,grade);
  // spells already show their affinity in brackets, so their "alignment: …" note is left out
  const notes=d?(cat==="Spell"?d.notes.replace(/(^|;\s*)alignment:[^;]*/i,"").replace(/^;\s*/,"").trim():d.notes):"";
  return `<p class="ifdesc">${d&&d.desc?`<i>${esc(d.desc)}</i>`:`<i>No description yet.</i>`}</p>${notes?`<p class="ifnotes">${esc(notes)}</p>`:""}`; };

// start-up: run by main.js once every part is loaded (was part of details.js start-up): the built-in copy until the sheet loads
export function init(){
  loadDetails(EMBEDDED_DETAILS);
}
