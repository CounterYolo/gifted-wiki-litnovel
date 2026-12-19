import { descPH, detail } from "./details-tab.js";
import { SEED_GRADE_RANK } from "./engine.js";
import { $, chip, esc, fmtN, tierOf } from "./helpers.js";
import { curCut, hist, rowCh, srcTxt } from "./history.js";
import { render, sel } from "./picker.js";
import { causeRow, markInfo, reEsc2 } from "./popups.js";
import { LASTS, fill, renderDrawers } from "./render.js";
import { app } from "./state.js";
// Skills and skill seeds (SPEC 4): the Skills list (Available / Unavailable), skill history and popup, seeds and their popup.
// skills: history of the skill, plus whatever evolved or merged into it ("merged from: A, B" in the Notes of the row it was gained on)
export function skillHistory(name,cut){ const H=hist(); let first=null, steps=[], prev=null, last=null;
  for(let k=1;k<=cut;k++){ const s=H[k].skills.items.find(x=>x[0]===name); const p=H[k-1].skills.items.find(x=>x[0]===name);
    if(s&&!p&&first==null) first=k; if(p&&!s){ last={k,lvl:p[2],g:p[1],ap:p[4],sl:p[5]}; }
    if(s&&(!prev||prev[1]!==s[1]||prev[5]!==s[5])) steps.push({k,g:s[1],sl:s[5]}); if(s) prev=s; }
  const gain=first?causeRow(first,new RegExp(reEsc2(name),"i")):null;
  return {first,gain,steps,last}; }
// what became of a skill that left the list at row k: evolved into, merged into, or removed
export function skillFate(name,k){ const H=hist(), before=new Set(H[k-1].skills.items.map(x=>x[0]));
  for(const x of H[k].skills.items){ if(before.has(x[0])) continue; const {evolved,merged}=skillParents(x[0],k);
    if(evolved===name) return `${/upgrad/i.test(srcTxt(skillHistory(x[0],k).gain))?"Upgraded":"Evolved"} into ${x[0]} in Ch. ${rowCh(k)}`;
    if(merged.includes(name)) return `Merged into ${x[0]} in Ch. ${rowCh(k)}`; }
  return `Removed in Ch. ${rowCh(k)}`; }
export function skillParents(name,cut){ const h=skillHistory(name,cut); if(!h.first) return {h,evolved:null,merged:[]};
  const r=app.LOGROWS[h.gain-1], m=String(r.notes||"").match(/merged from:\s*([^;]+)/i);
  let parents=m?m[1].split(/,\s*|\s+&\s+|\s+and\s+/).map(x=>x.trim()).filter(Boolean):[];
  if(!parents.length){ const H=hist(), a=new Set(H[h.first].skills.items.map(x=>x[0])); parents=H[h.first-1].skills.items.map(x=>x[0]).filter(x=>!a.has(x)); }
  // the parent named in the row text evolved into it; with no merge note, a single parent is an evolution too
  const evolved=parents.find(p=>new RegExp(p.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"),"i").test(r.text||""))||(!m&&parents.length===1?parents[0]:null);
  return {h,evolved,merged:parents.filter(p=>p!==evolved)}; }
// for a skill gained by using a seed: the row that gave that seed (the nth use of a seed type matches the nth time it was gained)
export function seedSource(k){ const t=srcTxt(k), m=t.match(/^Skill Seed \((.+?)\) \((.+?)\) used/i);
  if(m){ const key=`skill seed (${m[1]}) (${m[2]})`.toLowerCase(); let uses=0, got=0;
    for(let j=1;j<k;j++) if(srcTxt(j).toLowerCase().startsWith(key+" used")) uses++;
    for(let j=1;j<k;j++) if(String(app.LOGROWS[j-1].other||"").toLowerCase().includes(key)){ if(got===uses) return {dt:"Seed acquired",dd:`Ch. ${rowCh(j)}: ${srcTxt(j)}`}; got++; }
    return {dt:"Seed acquired",dd:"not found in the sheet"}; }
  if(/^bought/i.test(t)) return {dt:"Acquired",dd:`Ch. ${rowCh(k)}: bought (not earned from a path)`};
  return null; }
export function gainTxt(k,evolved,merged){ const t=srcTxt(k);
  if(evolved&&/at end of path/i.test(t)) return `${evolved} evolved into it${merged.length?` (with ${merged.join(", ")} merged in)`:""}: skill advancement, not a path reward`;
  return t; }
export function skillBlock(name,cut,depth,lead){ const {h,evolved,merged}=skillParents(name,cut); if(!h.first) return "";
  const lvl=h.last?skillFate(name,h.last.k):"";
  // grade, slots and level: now for a current skill, last recorded for a former one
  const D=hist()[cut], cur=D.skills.items.find(x=>x[0]===name);
  const g=cur?cur[1]:h.last?h.last.g:(h.steps[h.steps.length-1]?.g||""), sl=cur?cur[5]:h.last?h.last.sl:null;
  const lv=cur?(cur[2]==null?null:cur[2]+(cur[4]?"+":"")):h.last?(h.last.ap&&h.last.lvl<=1?null:h.last.lvl+(h.last.ap?"+":"")):null;
  const kids=[evolved,...merged].filter(Boolean);
  return `<div class="ifskill${depth?" sub":""}"><div class="ifhead"><b>${esc(name)}</b> ${chip(g)}${sl?`<span class="ifsl">${sl} slot${sl>1?"s":""}</span>`:""}${cur?`<span class="iflv">${lv==null?"?":lv}/100</span>`:""}</div>
    ${lead||""}${(h.steps.map(s=>s.g).filter((g,i,a)=>a.indexOf(g)===i)).map(g=>descPH("Skill",name,g)).join("")}
    <dl class="ifdl">${(sd=>sd?`<dt>${sd.dt}</dt><dd>${esc(sd.dd)}</dd>`:"")(seedSource(h.gain))}<dt>Gained</dt><dd>Ch. ${rowCh(h.gain)}: ${esc(gainTxt(h.gain,evolved,merged))}</dd>
    ${h.steps.length>1?`<dt>Skill advancement</dt><dd>${h.steps.slice(1).map(s=>`Ch. ${rowCh(s.k)}: ${esc(s.g)}, ${s.sl} slot${s.sl>1?"s":""}`).join("; ")}</dd>`:""}
    ${evolved?`<dt>Evolved from</dt><dd>${esc(evolved)}</dd>`:""}${merged.length?`<dt>Merged in</dt><dd>${merged.map(esc).join(", ")}</dd>`:""}
    ${lvl?`<dt>Ended</dt><dd>${esc(lvl)}</dd>`:""}</dl>
    ${depth<2?kids.map(c=>skillBlock(c,cut,depth+1)).join(""):""}</div>`; }
export function infoSkill(name,cut){ const b=skillBlock(name,cut,0); return b||'<p class="muted">Not gained yet.</p>'; }
// achievements: i = position in the Achievements list (the sheet's rows marked Achievement? = Yes, in order)
// a skill seed: where it came from and what became of it
export function infoSeed(i,cut){ const x=seedList(cut)[+i]; if(!x) return '<p class="muted">Not gained yet.</p>';
  const m=x.res.match(/^(.*?)(?:,\s*)?(used|sold|given)\b(.*)$/i), kept=/physical object/i.test(x.res);
  return `<div class="ifhead"><b>${esc(x.type?`Skill Seed (${x.type})`:"Skill Seed")}</b> ${chip(x.grade)}</div>
    <dl class="ifdl"><dt>${x.how==="bought"?"Bought":"Gained"}</dt><dd>Ch. ${x.ch}${x.how==="bought"?"":`: ${esc(x.how)}`}</dd>
    ${kept?`<dt>Kept</dt><dd>as a physical object</dd>`:""}
    <dt>${x.state==="used"?"Used":x.state==="sold"?"Sold":x.state==="given"?"Given":"Now"}</dt><dd>${esc(x.state==="have"?"still has it":(m?(m[2]+m[3]).replace(/^(used|sold|given)\s*/i,"").replace(/^immediately:\s*/i,`immediately (Ch. ${x.ch}): `).replace(/^Ch\. (\d+):\s*/,"Ch. $1 → "):x.res))}</dd></dl>`; }
export function formerSkills(cut){ const H=hist(), D=H[cut], cur=new Set(D.skills.items.map(x=>x[0])), seen=new Map();
  for(let k=1;k<=cut;k++){ const now=new Set(H[k].skills.items.map(x=>x[0]));
    H[k-1].skills.items.forEach(x=>{ if(!now.has(x[0])&&!cur.has(x[0])) seen.set(x[0],{name:x[0],g:x[1],sl:x[5],k,from:skillHistory(x[0],k).first}); }); }
  return [...seen.values()].sort((a,b)=>a.k-b.k); }
export let SKILLTAB="available";
// every skill seed earned or bought up to row `cut`, and what became of it
export let SEED_UNMATCHED=[];
// "given" rows up to cut that matched no seed: listed as "Not matched", never skipped
export function unmatchedSeeds(cut){ seedList(cut); return SEED_UNMATCHED.slice(); }
export function seedList(cut){ const out=[], rows=app.LOGROWS.slice(0,cut); SEED_UNMATCHED=[];
  rows.forEach((r,i)=>{ const k=i+1, txt=String(r.text||"");
    if(/^skill seed .* used/i.test(txt)) return;
    (String(r.other||"").match(/Skill Seed \([^)]+\) \([^)]+\)(, kept as a physical object)?/gi)||[]).forEach(m=>{ const t=m.match(/Skill Seed \(([^)]+)\) \(([^)]+)\)/i);
      out.push({k,ch:r.ch,type:t[1],grade:t[2],label:`${t[1]} (${t[2]})`,how:srcTxt(k),kept:/physical object/i.test(m)}); });
    if(/^bought/i.test(txt)) (String(r.other||"").match(/Skill: [^,;]+/g)||[]).forEach(m=>{ const sk=m.replace(/^Skill:\s*/,""), g=(sk.match(/\((Minor|Lesser|Greater|Superior)\)/i)||[])[1]||"";
      const nm=sk.replace(/\s*\((Minor|Lesser|Greater|Superior)\)$/i,""), dt=detail("Skill",nm,g), ty=dt&&String(dt.grade).split("/")[1]?String(dt.grade).split("/")[1].trim():null;   // seed type from the Details tab ("Minor / Laundry")
      out.push({k,ch:r.ch,type:ty,grade:g,label:ty?`${ty} (${g})`:`${g?g+" ":""}skill seed (bought)`,how:"bought",state:"used",res:`Used immediately: ${sk.replace(/\s*\((Minor|Lesser|Greater|Superior)\)$/i,"")}`}); }); });
  rows.forEach((r,i)=>{ const m=String(r.text||"").match(/^Skill Seed \(([^)]+)\) \(([^)]+)\) used/i);
    if(m){ const s=out.find(x=>!x.state&&x.type&&x.type.toLowerCase()===m[1].toLowerCase()&&x.grade.toLowerCase()===m[2].toLowerCase()&&x.k<i+1);
      if(s){ const sk=(String(r.other||"").match(/Skill: ([^,;]+)/)||[])[1]||"a skill"; s.state="used";
        s.res=`${s.ch===r.ch?"Used immediately":"Kept as a physical object, used Ch. "+r.ch}: ${sk.replace(/\s*\((Minor|Lesser|Greater|Superior)\)$/i,"")}`; } }
    // "Skill Seed (Claws) (Lesser) given to Nazim": relinquished (the Notes say what for)
    const gv=String(r.text||"").match(/^Skill Seed \(([^)]+)\) \(([^)]+)\) given\s+(.+)$/i);
    // the type matches singular or plural ("Swords" finds a "Sword" seed); a row that finds no seed is listed as unmatched, not skipped
    const sing=t=>String(t||"").toLowerCase().trim().replace(/s$/,"");
    if(gv){ const s=out.find(x=>!x.state&&x.type&&sing(x.type)===sing(gv[1])&&x.grade.toLowerCase()===gv[2].toLowerCase()&&x.k<i+1);
      if(!s) SEED_UNMATCHED.push({k:i+1,ch:r.ch,text:r.text});
      if(s){ s.state="given"; s.relK=i+1; const why=String(r.notes||"").trim(); s.res=`${s.ch===r.ch?"":"Kept as a physical object, "}given Ch. ${r.ch}: ${gv[3].trim()}${why?` (${why})`:""}`; } }
    const sold=String(r.notes||"").match(/(Minor|Lesser|Greater|Superior) (\w[\w -]*?) skill seed sold/i);
    if(sold){ const s=out.find(x=>!x.state&&x.type&&x.type.toLowerCase()===sold[2].toLowerCase()&&x.grade.toLowerCase()===sold[1].toLowerCase());
      if(s){ s.state="sold"; s.relK=i+1; s.res=`${s.ch===r.ch?"Sold":"Kept as a physical object, sold"} Ch. ${r.ch}${/auction/i.test(r.notes)?" (auction house)":""}`; } } });
  out.forEach(x=>{ if(!x.state){ x.state="have"; x.res="Still has it as a physical object"; } });
  return out; }

// the Skills section (SPEC 4.1, 4.2): slots used / skill slots, tabs, rows (most slots first, then highest level)
export function renderSkills(D){
  const used=D.skills.items.reduce((s,x)=>s+(x[5]||0),0);
  $("skillCount").textContent=`${used}/${D.skills.slots??"?"} slots`;
  // Unavailable: skills he had earlier but no longer has (removed, merged or evolved), oldest first by when they left
  const former=formerSkills(curCut());
  const stb=$("skillTabs"); if(stb) stb.hidden=!former.length;
  const sktab=former.length?SKILLTAB:"available";
  document.querySelectorAll("#skillTabs button").forEach(b=>{ b.querySelector("i").textContent=b.dataset.t==="available"?D.skills.items.length:former.length; b.setAttribute("aria-pressed",b.dataset.t===sktab?"true":"false"); });
  if(sktab==="unavailable"){ $("skills").innerHTML=former.map(f=>`<div class="path former"><div class="top"><span class="name">${esc(f.name)}</span><span class="skmeta"><span class="chipcell">${chip(f.g)}</span><span class="slots">${f.sl?`${f.sl} slot${f.sl>1?"s":""}`:""}</span></span><span class="num">${(a=>a===rowCh(f.k)?`Ch. ${a}`:`Ch. ${a}–${rowCh(f.k)}`)(rowCh(f.from))}</span></div></div>`).join(""); return; }
  $("skills").innerHTML=D.skills.items.length?[...D.skills.items].sort((x,y)=>((y[5]||0)-(x[5]||0))||(((y[2]||0)/(y[3]||100))-((x[2]||0)/(x[3]||100)))).map(([k,g,c,m,p,sl])=>{
    const pct=c!=null&&m?Math.min(100,c/m*100):null;
    return `<div class="path"><div class="top"><span class="name">${esc(k)}</span><span class="skmeta"><span class="chipcell">${chip(g)}</span><span class="slots">${sl?`${sl} slot${sl>1?"s":""}`:""}</span></span>
      ${pct!=null?`<span class="num">${fmtN(c,m,p)}</span>`:""}</div>
      ${pct!=null?`<div class="bar"><i class="skill" style="--c:var(--t${tierOf(g)});width:${pct}%"></i></div>`:""}</div>`}).join(""):'<div class="row empty">None yet</div>';
}

// the Skill Seeds drawer (SPEC 4.5): tabs Available, Used, Relinquished; "Not matched" rows under the list
export let SEEDTAB="available";
export function renderSeedsDrawer(S){
  const seeds=seedList(curCut());
  // Available: seeds he still has (kept as physical objects); Used: used on himself; Relinquished: sold, given away or lost
  const sg={available:[],used:[],relinquished:[]}; seeds.forEach((x,i)=>sg[x.state==="have"?"available":x.state==="used"?"used":"relinquished"].push({...x,i}));
  // Available: alphabetical by seed type, then by grade (Minor, Lesser, Greater, …); Used and Relinquished stay oldest first
  const seedType=x=>String(x.type||x.label||"").trim().toLowerCase(), seedRank=x=>SEED_GRADE_RANK[String(x.grade||"").trim().toLowerCase()]??9;
  sg.available.sort((a,b)=>seedType(a).localeCompare(seedType(b))||(seedRank(a)-seedRank(b))||(a.k-b.k));
  const stabs=$("seedTabs"); if(stabs) stabs.hidden=!seeds.length;
  document.querySelectorAll("#seedTabs button").forEach(b=>{ b.querySelector("i").textContent=sg[b.dataset.t].length; b.setAttribute("aria-pressed",b.dataset.t===SEEDTAB?"true":"false"); });
  // every tab has a header; Available: the chapter it was acquired. Used / Relinquished: acquired, then used or relinquished
  const seedEnd=x=>{ const m=String(x.res||"").match(/Ch\. (\d+)/); return m?m[1]:x.ch; };
  fill("seedList","seedCount",sg[SEEDTAB],x=>`<li><span data-si="${x.i}"${x.state==="have"?"":' class="equipped"'}>${esc(x.label)}</span><span class="sub seedchs"><span>Ch. ${x.ch}</span><span>${SEEDTAB==="available"?"":`Ch. ${seedEnd(x)}`}</span></span></li>`);
  if(sg[SEEDTAB].length) $("seedList").insertAdjacentHTML("afterbegin",`<li class="seedhead"><span></span><span class="seedchs"><span>Acquired</span><span>${SEEDTAB==="available"?"":SEEDTAB==="used"?"Used":"Relinquished"}</span></span></li>`);   // Available keeps the empty 2nd column so "Acquired" sits in the same spot
  // a "given" row that matched no seed: said under the list, never skipped silently
  { const U=unmatchedSeeds(curCut()); if(U.length) $("seedList").insertAdjacentHTML("beforeend",U.map(u=>`<li><span class="warn">Not matched: ${esc(u.text)} (Ch. ${u.ch}): no seed of that type and grade was left</span></li>`).join("")); }
}

// start-up: run by main.js once every part is loaded, in the original order (was part of render.js start-up)
export function init(){
  (function(){ try{ const v=localStorage.getItem("skillTab"); if(["available","unavailable"].includes(v)) SKILLTAB=v; }catch(e){} })();
  document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("#skillTabs button"); if(!b) return;
    e.preventDefault(); SKILLTAB=b.dataset.t; try{ localStorage.setItem("skillTab",SKILLTAB); }catch(e){} render(+sel.value); });
  (function(){ try{ let v=localStorage.getItem("seedTab"); if(v==="unavailable") v="used"; if(["available","used","relinquished"].includes(v)) SEEDTAB=v; }catch(e){} })();
  document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("#seedTabs button"); if(!b) return;
    e.preventDefault(); const dd=b.closest("details"); if(dd&&!dd.open) dd.open=true; SEEDTAB=b.dataset.t; try{ localStorage.setItem("seedTab",SEEDTAB); }catch(e){} if(LASTS){ renderDrawers(LASTS); markInfo(); } });
}
