import { descPH } from "./details-tab.js";
import { cap } from "./engine.js";
import { $, CORE_PTS, CORE_TYPES, VPLUS, bmcOf, bwcOf, chip, esc, fmtBmc, row, tierOf } from "./helpers.js";
import { hist, isScreenRow, rowCh, srcTxt } from "./history.js";
import { start } from "./picker.js";
import { causeRow, ownTxt, prog, reEsc2 } from "./popups.js";
import { alignCols } from "./render.js";
import { COMBO_AFF } from "./settings.js";
import { spellsOf } from "./spells.js";
import { app } from "./state.js";
// Affinities and body features (SPEC 6): own and reached affinities, BWA, the lists, popups and checkboxes.
// Affinities Bastian can cast with: his own (T1), plus combined ones reachable through two of his affinities (T2).
// Combined affinities (author's rule): 25% of the total of the affinities it combines.
// Affinities scale the same way as Aether Channels (the BWC scale): Weak 100 = 1, each grade is 5x the one below
// (Moderate 100 = 5, Strong 100 = 25, Potent 100 = 125, Perfect 100 = 625), and within a grade 100/140/170/190/200 = 1x/2x/3x/4x/5x.
// The other way round, each part of a combined affinity someone has is 25% of that combined affinity.
// These can fall below Weak 100 (the usual floor). Ratings are rounded down to whole numbers.
export const bmaOf=a=>bmcOf(CORE_TYPES[a.tier-1],a.v)??0;
export const affAmt=a=>a.amt!=null?a.amt:(bmcOf(CORE_TYPES[a.tier-1],a.v)??0);
export const affFromAmt=x=>{ let tr=1; while(tr<5&&x>=Math.pow(5,tr)-1e-9) tr++;
  const f=x/Math.pow(5,tr-1); let v;
  if(f<=1) v=f*100; else { v=200; for(let k=1;k<CORE_PTS.length;k++){ const [a,fa]=CORE_PTS[k-1],[b,fb]=CORE_PTS[k]; if(f>=fa-1e-9&&f<=fb+1e-9){ v=a+(f-fa)/(fb-fa)*(b-a); break; } } }
  return {tier:tr,v:Math.floor(v+1e-9),amt:x}; };
// an unaspected spell needs no affinity: it casts as if through a Weak 100 affinity (the least efficient there is)
export const UNASP={rank:1100,tc:"t1",tier:1,grade:"Weak",v:100,unasp:true};
export const affFor=(aff,n)=>/^unaspected$/i.test(String(n||""))?UNASP:aff[n];
export const AFF_ORDER=(a,b)=>(b[1].rank-a[1].rank)||((b[1].total??0)-(a[1].total??0))||(!!a[1].via-!!b[1].via);
export function castableAff(S){
  const aff={}; S.affinity.items.forEach(([n,g,v,pl])=>aff[n]={rank:tierOf(g)*1000+(v||0),tc:"t"+tierOf(g),tier:tierOf(g),grade:g,v,plus:!!pl});
  Object.entries(COMBO_AFF).forEach(([n,parts])=>{
    if(!parts.every(p=>aff[p])||aff[n]) return;
    // 25% of the parts' total: Shadow Potent 118 (181.25) + Life Moderate 100 (5) = 186.25 -> 46.56 = Strong 134 Dream
    const total=parts.reduce((t,p)=>t+affAmt(aff[p]),0), {tier:tr,v}=affFromAmt(total*0.25);
    aff[n]={rank:tr*1000+(v||0),tc:"t"+tr,tier:tr,grade:GRADE_AFF[tr-1],v,via:[...parts].sort((x,y)=>(aff[y].rank-aff[x].rank)||x.localeCompare(y)),total,plus:parts.some(p=>aff[p].plus)};
  });
  // the other way round: having a combined (T2) affinity gives access to the two it's made of (Kinetic gives Wind and Lightning).
  // Each part is 25% of the combined one: Kinetic Moderate 140 (10) gives Wind and Lightning at 2.5 = Weak 155.
  Object.entries(COMBO_AFF).forEach(([n,parts])=>{ const own=aff[n]; if(!own||own.via) return;
    const total=affAmt(own), {tier:tr,v}=affFromAmt(total*0.25);
    parts.forEach(p=>{ if(!aff[p]) aff[p]={rank:tr*1000+(v||0),tc:"t"+tr,tier:tr,grade:GRADE_AFF[tr-1],v,via:[n],total,plus:own.plus}; }); });
  return aff;
}
export const GRADE_AFF=["Weak","Moderate","Strong","Potent","Perfect"];
// body changes: the row that names the feature; if only a status screen shows the new value, say so
export function bodySrc(k,name){ const re=new RegExp(reEsc2(name),"i");
  const c=causeRow(k,re);
  return re.test(ownTxt(app.LOGROWS[c-1]))?srcTxt(c):isScreenRow(c)?"natural growth through use (first shown on a status screen)":srcTxt(c); }
export function infoBody(name,cut){ const H=hist(), D=H[cut], cur=D.body.find(b=>b[0]===name); if(!cur) return '<p class="muted">Not gained yet.</p>';
  const start=H[0].body.find(b=>b[0]===name), unit=/core/i.test(name)?"BMC":/channel/i.test(name)?"BWC":null;
  const cap=(g,v)=>unit==="BMC"?bmcOf(g,v):unit==="BWC"?bwcOf(g,v):null;
  const steps=[]; let prev=start||null;
  for(let k=1;k<=cut;k++){ const b=H[k].body.find(x=>x[0]===name); if(!b) continue;
    // a value given after an unstated increase is credited to that increase
    if(!prev||b[1]!==prev[1]||b[2]!==prev[2]) steps.push({k,ch:rowCh(k),g:b[1],v:b[2],plus:b[3]===k,src:prev&&prev[3]&&!b[3]?`${srcTxt(prev[3])} (the Ch. ${rowCh(prev[3])} increase; amount shown on: ${srcTxt(k)})`:bodySrc(k,name)});
    else if(b[3]&&b[3]!==prev[3]) steps.push({k,ch:rowCh(k),g:b[1],v:b[2],plus:1,src:`${srcTxt(k)} (increased, amount not stated)`});
    prev=b; }
  // what they were born with (Ch. 0 rows) is the starting line, not a change from a default grade
  let born=null; while(steps.length&&String(app.LOGROWS[steps[0].k-1]?.ch)==="0") born=steps.shift();
  const startRow=born?`<tr><td>0</td><td>${esc(born.g)}</td><td class="num">${born.v??""}</td>${unit?`<td class="num">${born.v!=null?fmtBmc(cap(born.g,born.v)):""}</td>`:""}<td>${esc(born.src)}</td></tr>`
    :start?`<tr><td>start</td><td>${esc(start[1])}</td><td class="num">${start[2]}</td>${unit?`<td class="num">${fmtBmc(cap(start[1],start[2]))}</td>`:""}<td class="muted">starting value</td></tr>`:"";
  const fmtCap=(g,v)=>{ const c=cap(g,v); return c==null?"":` (${fmtBmc(c)} ${unit})`; };
  return `<div class="ifhead"><b>${esc(name)}</b> ${chip(cur[1])}<span class="num">${cur[2]??""}${cur[3]&&cur[2]!=null?"+":""}</span></div>
    ${descPH("Body Feature",name)}
    ${prog(`<table class="iftab"><thead><tr><th>Ch.</th><th>Grade</th><th>Rating</th>${unit?`<th>${unit}</th>`:""}<th>From</th></tr></thead><tbody>
    ${startRow}
    ${steps.map(s=>`<tr><td>${s.ch}</td><td>${esc(s.g)}</td><td class="num">${s.v??""}${s.plus?"+":""}</td>${unit?`<td class="num">${s.v!=null?fmtBmc(cap(s.g,s.v))+(s.plus?"+":""):""}</td>`:""}<td>${esc(s.src)}</td></tr>`).join("")}</tbody></table>`)}`; }
   // the sheet records spells only as status lines, so just the chapter
export function infoAff(name,cut){ const H=hist(), D=H[cut], cur=D.affinity.items.find(x=>x[0]===name); if(!cur) return '<p class="muted">Not gained yet.</p>';
  const at=S=>S.affinity.items.find(a=>a[0]===name)||null;
  const start=at(H[0]), steps=[]; let prev=start;
  for(let k=1;k<=cut;k++){ const x=at(H[k]); if(!x) continue;
    // a value given after an unstated increase is credited to that increase
    if(!prev||x[1]!==prev[1]||x[2]!==prev[2]) steps.push({k,ch:rowCh(k),g:x[1],v:x[2],plus:x[3]===k,src:prev&&prev[3]&&!x[3]?`${srcTxt(prev[3])} (the Ch. ${rowCh(prev[3])} increase; amount shown on: ${srcTxt(k)})`:(prev?"":"gained: ")+bodySrc(k,name)});
    else if(x[3]&&x[3]!==prev[3]) steps.push({k,ch:rowCh(k),g:x[1],v:x[2],plus:1,src:`${srcTxt(k)} (increased, amount not stated)`});
    prev=x; }
  return `<div class="ifhead"><b>${esc(name)}</b> ${chip(cur[1])} <span class="aatag">T1 affinity</span><span class="num">${cur[2]}${cur[3]?"+":""}</span></div>${descPH("Affinity",name)}
    ${prog(`<table class="iftab"><thead><tr><th>Ch.</th><th>Grade</th><th>Rating</th><th>From</th></tr></thead><tbody>
    ${start?`<tr><td>start</td><td>${esc(start[1])}</td><td class="num">${start[2]??""}</td><td class="muted">starting value</td></tr>`:""}
    ${steps.map(s=>`<tr><td>${s.ch}</td><td>${esc(s.g)}</td><td class="num">${s.v??""}${s.plus?"+":""}</td><td>${esc(s.src)}</td></tr>`).join("")}</tbody></table>`)}`; }
export function infoEquiv(name,cut){ const H=hist(), D=H[cut], ca=castableAff(D)[name]; if(!ca||!ca.via) return '<p class="muted">Not reachable yet.</p>';
  const parts=ca.via.map(v=>{ const x=D.affinity.items.find(a=>a[0]===v); return x?`${v} (${x[1]} ${x[2]}${x[3]?"+":""})`:v; });
  let k0=null; for(let k=1;k<=cut;k++){ const c=castableAff(H[k])[name]; if(c&&c.via){ k0=k; break; } }
  const sp=spellsOf(name,cut);
  return `<div class="ifhead ifequiv"><b>${esc(name)}</b> <span class="chip ${ca.tc}">${esc(ca.grade)}</span> <span class="aatag">${COMBO_AFF[name]?"T2, "+ca.via.map(esc).join("+"):"T1, via "+ca.via.map(esc).join("+")}</span><span class="num equivv">${ca.v??""}${ca.plus?"+":""}</span></div>${descPH("Affinity",name)}
    <dl class="ifdl"><dt>Cast through</dt><dd>${parts.map(esc).join(" + ")}</dd>
    <dt>Worked out</dt><dd>25% of ${ca.via.length>1?"their total":esc(ca.via[0])} on the Aether Channels scale (${ca.via.length>1?ca.via.map(p=>{ const x=D.affinity.items.find(a=>a[0]===p); return fmtBmc(bmcOf(CORE_TYPES[tierOf(x[1])-1],x[2])); }).join(" + ")+" = ":""}${fmtBmc(ca.total)}) = ${fmtBmc(ca.total*0.25)}, rounded down to ${esc(ca.grade)} ${ca.v??""}'s ${fmtBmc(bmaOf(ca))} BWA</dd>
    ${k0?`<dt>Reachable since</dt><dd>Ch. ${rowCh(k0)}</dd>`:""}
</dl>`; }

// the Affinity and Body Features sections (SPEC 6.4, 6.5)
export function renderAffinities(D){
  $("affCount").textContent=`${D.affinity.items.length}/${D.affinity.slots??"?"}`;
  // "Castable" checkbox: notes how each affinity is reached, and adds combined ones (e.g. Dream through Shadow + Life) as EQUIV-grade rows
  const CA=castableAff(D);
  // strongest first, castable ones mixed in among his own (they only show with "Castable" ticked);
  // a tie (same rounded rating) goes to the one whose parts add up to more BWA (Poison over Dream), then to his own
  $("affinity").innerHTML=Object.entries(CA).sort(AFF_ORDER).map(([k,a])=>{
    // own affinity: T2 if it's a combined one (Kinetic), else T1; reached ones: a combined affinity through its two parts ("T2, Life+Shadow"),
    // or a part reached through a combined one Bastian/they have ("T1, via Kinetic")
    const src=`<span class="affsrc">${!a.via?(COMBO_AFF[k]?"T2 affinity":"T1 affinity"):COMBO_AFF[k]?"T2, "+a.via.map(esc).join("+"):"T1, via "+a.via.map(esc).join("+")}</span>`;
    // BWA: the affinity against a Base Weak Affinity (Weak 100 = 1), on the Aether Channels scale; shown with the "BWA" checkbox
    const bma=`<span class="bmc bma">(${fmtBmc(bmaOf(a))}${a.plus?"+":""} BWA)</span>`;
    if(!a.via){ const r=row(k,a.v,a.grade,a.plus&&a.v!=null?VPLUS:""); return r.replace(/(<span class="chip[^>]*>[^<]*<\/span>)/,"$1"+src).replace('<span class="v">','<span class="v">'+bma); }
    return `<div class="row affequiv"><span class="name"><span class="nm">${esc(k)}</span><span class="chip ${a.tc}">${esc(a.grade)}</span>${src}</span><span class="v equivv">${bma}${a.v==null?"":esc(a.v)+(a.plus?VPLUS:"")}</span></div>`;
  }).join("");
  $("bodyCount").textContent=`(${D.body.length})`;
  $("body").innerHTML=D.body.map(([k,g,v,pl])=>{ const r=row(k,v,g,pl&&v!=null?VPLUS:""), core=/aether core/i.test(k), chan=/aether channels/i.test(k);
    const b=core?bmcOf(g,v):chan?bwcOf(g,v):null, unit=core?"BMC":"BWC";
    return b==null?r:r.replace('<span class="v">',`<span class="v"><span class="bmc">(${fmtBmc(b)} ${unit})</span>`); }).join("");
}

// start-up: run by main.js once every part is loaded, in the original order (was part of picker.js start-up):
// the BMC & BWC, Castable and BWA checkboxes, remembered in the browser
export function init(){
  (function(){ const cb=$("showBmc"); if(!cb) return; let on=false; try{ on=localStorage.getItem("showBmc")==="1"; }catch(e){}
    const apply=()=>{ $("body").classList.toggle("nobmc",!cb.checked); try{ localStorage.setItem("showBmc",cb.checked?"1":"0"); }catch(e){} };
    cb.checked=on; apply(); cb.addEventListener("change",apply); })();
  (function(){ const cb=$("showCast"); if(!cb) return; let on=false; try{ on=localStorage.getItem("showCast")==="1"; }catch(e){}
    const apply=()=>{ $("affinity").classList.toggle("castable",cb.checked); try{ localStorage.setItem("showCast",cb.checked?"1":"0"); }catch(e){} alignCols(); };
    cb.checked=on; apply(); cb.addEventListener("change",apply); })();
  (function(){ const cb=$("showBwa"); if(!cb) return; let on=false; try{ const v=localStorage.getItem("showBwa"); on=v!=null?v==="1":localStorage.getItem("showCast")==="1"; }catch(e){}
    const apply=()=>{ $("affinity").classList.toggle("bwa",cb.checked); try{ localStorage.setItem("showBwa",cb.checked?"1":"0"); }catch(e){} alignCols(); };
    cb.checked=on; apply(); cb.addEventListener("change",apply); })();
}
