import { affFor, castableAff } from "./affinity.js";
import { hist } from "./details.js";
import { RENAME_RE, ROMANS, SEED_GRADE_RANK, computeStatus, keptRow, pathName, splitList } from "./engine.js";
import { esc, isNum } from "./helpers.js";
import { render, sel } from "./picker.js";
import { aaEvolved, aaEvolvedCounted } from "./render.js";
import { seedList, unmatchedSeeds } from "./skills.js";
import { spellCircle } from "./spells.js";
import { app } from "./state.js";
// ---------------- log list ----------------
export function entryHTML(r){
  const rw=[], add=(l,v)=>{ if(v) rw.push(`<span><b>${l}</b>${esc(v)}</span>`); };
  add("Unlocks",r.paths); add("Adv. attribute",r.aa); add("Stats",r.attr); add("Reward",r.other); add("Progress",r.prog); add("Status",r.status);
  return `<li class="entry${/^y/i.test(r.ach||"")?" ach":""}"><div class="t">${esc(r.text||"")}</div>${rw.length?`<div class="rw">${rw.join("")}</div>`:""}${r.notes?`<div class="n">${esc(r.notes)}</div>`:""}</li>`;
}
// ---------------- chapter summary (log "Summary" mode) ----------------
// Compares the status before the chapter's first row with the status after its last shown row.
export let LOGMODE="age"; export const SNAPCACHE=new Map();
export function snapAt(cut){ if(!SNAPCACHE.has(cut)) SNAPCACHE.set(cut,computeStatus(app.LOGROWS,cut)); return SNAPCACHE.get(cut); }
export function chapterSummaryHTML(first,last,es){
  let A=snapAt(first); const B=snapAt(last), out=[], add=(l,items)=>{ if(items&&items.length) out.push(`<li><b>${l}</b><span>${items.map(esc).join(", ")}</span></li>`); };
  const sg=n=>(n>0?"+":"")+n;
  // a path renamed this chapter is the same path: compare it under its new name (so it isn't listed as unlocked, tiered and made active)
  const renamed=[]; app.LOGROWS.forEach((r,i)=>{ if(i+1>first&&i+1<=last) splitList(r.status).forEach(x=>{ const m=x.match(RENAME_RE), o=m&&pathName(m[1].trim()), n=m&&pathName(m[2].trim()); if(o&&n) renamed.push([o.name,n.name]); }); });
  renamed.forEach(([o,n])=>{ const f=x=>x===o?n:x, ren=v=>{ if(!v) return v; const r={}; for(const k in v) r[f(k)]=v[k]; return r; };
    A={...A,ptiers:ren(A.ptiers),psteps:ren(A.psteps),ptypes:ren(A.ptypes),paths:{...A.paths,items:A.paths.items.map(x=>[f(x[0]),...x.slice(1)])},dormant:A.dormant.map(f),available:A.available.map(f),completed:(A.completed||[]).map(f)}; });
  // achievements
  add("Achievements",es.filter(e=>/^y/i.test(e.ach||"")).map(e=>e.text));
  add("Paths renamed",renamed.map(([o,n])=>`Path of ${o} → Path of ${n}`));
  // skill seeds given away or sold in these rows, each on its own
  { add("Skill seed rows with no matching seed",unmatchedSeeds(last).filter(u=>u.k>first&&u.k<=last).map(u=>`${u.text}: no seed of that type and grade was left to give`)); }
  add("Skill seeds relinquished",seedList(last).filter(x=>(x.state==="given"||x.state==="sold")&&x.relK>first&&x.relK<=last).sort((a,b)=>{ const R=SEED_GRADE_RANK; return String(a.type).localeCompare(String(b.type))||((R[String(a.grade).toLowerCase()]??9)-(R[String(b.grade).toLowerCase()]??9)); }).map(x=>`${x.label}: ${x.res.replace(/^Kept as a physical object, /,"").replace(/ Ch\. \d+:?/,"")}`));
  // paths
  const known=S=>new Set([...S.paths.items.map(p=>p[0]),...S.dormant,...S.available,...S.completed]);
  const kA=known(A); add("Paths unlocked",[...known(B)].filter(n=>!kA.has(n)).map(n=>"Path of "+n));
  const tiers=[]; Object.entries(B.ptiers||{}).forEach(([n,t])=>{ const f=(A.ptiers||{})[n]||0; if(t>f){ const lo=f+1; tiers.push(`${n.replace(/^the\s+/i,"")} ${lo===t?`${ROMANS[t]} (1 tier)`:`${ROMANS[lo]}–${ROMANS[t]} (${t-f} tiers)`}`); } });
  add("Tiers gained",tiers);
  const cA=new Set(A.completed); add("Paths completed",B.completed.filter(n=>!cA.has(n)).map(n=>"Path of "+n+((B.closed||[]).includes(n)?" (closed: class gained)":"")));
  const actA=new Set(A.paths.items.map(p=>p[0])), actB=new Set(B.paths.items.map(p=>p[0])), cB=new Set(B.completed);
  add("Made active",[...actB].filter(n=>!actA.has(n)).map(n=>"Path of "+n));
  // an unslotted path with no tier yet resets to 0 and goes back to the available list instead of going dormant
  const dB=new Set(B.dormant), avB=new Set(B.available), left=[...actA].filter(n=>!actB.has(n)&&!cB.has(n));
  add("Made dormant",left.filter(n=>dB.has(n)).map(n=>`Path of ${n} ${ROMANS[(B.ptiers||{})[n]]||""}`.trim()+(app.LOGROWS.some((r,i)=>i+1>first&&i+1<=last&&keptRow(i+1,n))?` (steps kept at ${((B.psteps||{})[n]??0).toLocaleString()})`:"")));
  add("Back to available",left.filter(n=>avB.has(n)).map(n=>`Path of ${n} (no tier yet, progress reset)`));
  // attributes
  // Stats: basic attributes, slotted AA's and affinity ratings that went up or down (a new grade or a new affinity is listed under Affinities)
  const bA=Object.fromEntries(A.basic), aA=Object.fromEntries(A.advanced.items), fA=Object.fromEntries(A.affinity.items.map(x=>[x[0],x]));
  // AA's: row by row, so an AA slotted this chapter counts what it gained after (from its 100 start), and an AA that evolved
  // this chapter counts what went into it before and after the evolution, each under the name it went to
  const evos=aaEvolved(last).filter(e=>e.k>first&&e.k<=last), aaGain=new Map(), HH=hist();
  for(let k=first+1;k<=last;k++){ const P=HH[k-1], Q=HH[k], pv=Object.fromEntries(P.advanced.items);
    Q.advanced.items.forEach(([n,v])=>{ const ev=evos.find(e=>e.k===k&&e.to===n&&e.from in pv);
      const was=n in pv?pv[n]:ev?pv[ev.from]:((P.aaVal||{})[n]!=null&&(P.aaEarned||[]).includes(n)&&P.aaVal[n]>=100?P.aaVal[n]:100);
      const who=ev&&!(n in pv)?ev.from:n; if(v!==was) aaGain.set(who,(aaGain.get(who)||0)+(v-was)); }); }
  const dHeld=(B.unHeld||0)-(A.unHeld||0);   // Unallocated points gained but not placed yet (placing them shows as the attribute's own increase)
  add("Stats",[...B.basic.map(([n,v])=>[n,v-(bA[n]||0)]).filter(x=>x[1]).map(([n,d])=>`${n} ${sg(d)}`),
    ...(dHeld>0?[`Unallocated +${dHeld} (not yet allocated)`]:[]),
    ...[...aaGain].filter(([,d])=>d).sort((x,y)=>{ const ix=n=>{ const t=(evos.find(e=>e.from===n)||{}).to||n, i=B.advanced.items.findIndex(z=>z[0]===t); return i<0?99:i; }; return ix(x[0])-ix(y[0]); }).map(([n,d])=>`${n} ${sg(d)}`),
    ...B.affinity.items.filter(([n,g,v])=>fA[n]&&fA[n][1]===g&&v!=null&&fA[n][2]!=null&&v!==fA[n][2]).map(([n,g,v])=>`${n} affinity ${sg(v-fA[n][2])}`)]);
  const eA=new Set(A.aaEarned||[]); add("AA's unlocked",(B.aaEarned||[]).filter(n=>!eA.has(n)));
  // an AA that evolved while slotted is the same slot: listed as evolved, not as one unslotted and another slotted
  const aB=Object.fromEntries(B.advanced.items), evSlot=evos.filter(e=>(e.from in aA)&&(e.to in aB));
  add("AA's evolved",aaEvolvedCounted(last).filter(e=>e.k>first&&e.k<=last).map(e=>`${e.from} → ${e.to}`));
  add("AA's slotted",B.advanced.items.filter(([n])=>!(n in aA)&&!evSlot.some(e=>e.to===n)).map(([n,v])=>`${n} (${v})`));
  add("AA's unslotted",A.advanced.items.filter(([n])=>!(n in aB)&&!evSlot.some(e=>e.from===n)).map(([n])=>n));
  add("Affinities",B.affinity.items.map(([n,g,v,pl])=>{ const o=fA[n]; if(!o) return `${n} (new, ${g}${v!=null?" "+v:""})`;
    if(o[1]!==g) return `${n} ${o[1]} → ${g}${v!=null?" "+v:""}`; if(pl&&pl>first&&pl<=last) return `${n} increased (amount not stated)`; return null; }).filter(Boolean));
  // affinities, body, boons
  const yA=Object.fromEntries(A.body.map(x=>[x[0],x])); add("Body features",B.body.map(([n,g,v,pl])=>{ const o=yA[n]; if(!o) return `${n} (new, ${g}${v!=null?" "+v:""})`;
    if(o[1]!==g) return `${n} ${o[1]} → ${g}${v!=null?" "+v:""}`; const unst=pl&&pl>first&&pl<=last; if(v!=null&&o[2]!=null&&v!==o[2]) return `${n} ${sg(v-o[2])}${unst?" (at least: amount not stated)":""}`; if(v!=null&&o[2]==null) return `${n} ${v}`; if(unst) return `${n} increased (amount not stated)`; return null; }).filter(Boolean));
  const boA=new Set(A.boons), boB=new Set(B.boons); add("Boons",[...B.boons.filter(b=>!boA.has(b)),...A.boons.filter(b=>!boB.has(b)).map(b=>b+" (removed)")]);
  // skills and slots
  const sA=Object.fromEntries(A.skills.items.map(x=>[x[0],x])), sB=Object.fromEntries(B.skills.items.map(x=>[x[0],x]));
  add("Skills",[...B.skills.items.map(([n,g])=>!sA[n]?`${n} (${g}, new)`:(sA[n][1]!==g?`${n} ${sA[n][1]} → ${g}`:null)).filter(Boolean),
    ...A.skills.items.filter(x=>!sB[x[0]]).map(x=>`${x[0]} (removed)`)]);
  add("Slots",[["Path",A.paths.slots,B.paths.slots],["Skill",A.skills.slots,B.skills.slots],["Adv. attribute",A.advanced.slots,B.advanced.slots],["Affinity",A.affinity.slots,B.affinity.slots]]
    .filter(x=>x[1]!==x[2]).map(([n,a,b])=>`${n} slots ${sg(b-a)}`));
  // spells
  const spA=new Map((A.spells||[]).map(x=>[x.name,x.status])); const spl=x=>{ const c=spellCircle(x.name,x.circle); return `${x.name} (${x.affinity}${c!=null&&c!==""?(+c===0?", cantrip":`, circle ${c}`):""})`; };
  add("Spells learned",(B.spells||[]).filter(x=>x.status==="learned"&&spA.get(x.name)!=="learned"&&spA.get(x.name)!=="relearning").map(spl));
  add("Spells in progress",(B.spells||[]).filter(x=>x.status==="learning"&&!spA.has(x.name)).map(spl));
  add("Spells being re-learned",(B.spells||[]).filter(x=>x.status==="relearning"&&spA.get(x.name)!=="relearning").map(spl));
  add("Spells re-learned",(B.spells||[]).filter(x=>x.status==="learned"&&spA.get(x.name)==="relearning").map(spl));
  const caA=castableAff(A), caB=castableAff(B), isLost=(x,c)=>x.status==="lost"||(x.affinity&&!affFor(c,x.affinity));
  add("Spells lost",(B.spells||[]).filter(x=>isLost(x,caB)&&!(A.spells||[]).some(y=>y.name===x.name&&isLost(y,caA))).map(spl));
  if(es.some(e=>{ const m=(e.status||"").match(/(?:^|;)\s*status screen(?:\s*\(chapter (\d+)\))?/i); return !!m&&(!m[1]||+m[1]===e.ch); })) out.push(`<li><b>Status screen</b><span>${es.some(e=>e.ch!==es[0].ch)?"shown in this period":"shown this chapter"}</span></li>`);
  return `<ul class="sumlist">${out.join("")||'<li><span class="muted">No changes to the status sheet.</span></li>'}</ul>`;
}
// Age summary: chapter 1 (up to birth) on its own, then one group per year of Bastian's age; ages 2 and 3 share a group (2-year time skip)
export function ageGroups(rows){ const G=[]; let age=null;
  rows.forEach((r,i)=>{ if(isNum(r.age)) age=+r.age;
    let key,label; if(r.ch===1){ key="birth"; label="Before Birth"; }
    else { let y=Math.floor((age??0)+1e-9); if(y<0) y=0; if(y===2||y===3){ key="y2"; label="Ages 2–3"; } else { key="y"+y; label="Age "+y; } }
    const g=G[G.length-1]; if(g&&g.key===key) g.last=i+1; else G.push({key,label,first:i,last:i+1}); });
  return G; }
// Log view switch in the "Achievements & Path Progress" header: by row / chapter summary (remembered per browser)

export function setLogMode(m){ LOGMODE=m; try{ localStorage.setItem("logMode",m); }catch(e){}
  document.querySelectorAll("#logMode button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.m===m?"true":"false"));
  render(+sel.value); }

// start-up: run by main.js once every part is loaded, in the original order
export function init(){
  (function(){ try{ const v=localStorage.getItem("logMode"); if(v==="summary"||v==="rows"||v==="age") LOGMODE=v; }catch(e){} })();
}
