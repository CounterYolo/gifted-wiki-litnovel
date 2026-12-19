import { aaEarnedCount, aaEarnedList, aaEvolvedCounted, aaTierInfo, renderAAInfo } from "./aas.js";
import { affFor, castableAff, renderAffinities } from "./affinity.js";
import { renderAttributes } from "./attributes.js";
import { ROMANS } from "./engine.js";
import { $, esc, row } from "./helpers.js";
import { curCut, hist, rowCh, srcTxt } from "./history.js";
import { colorOf, renderActivePaths, renderNonActivePaths, tagHTML } from "./paths.js";
import { sel, start } from "./picker.js";
import { SLOT_RE, rewardText } from "./popups.js";
import { renderRift, riftList } from "./rift.js";
import { renderSeedsDrawer, renderSkills, seedList, skillHistory, skillParents } from "./skills.js";
import { circ, distinctSpells, renderSpellsDrawer } from "./spells.js";
import { app } from "./state.js";
// ---------------- rendering ----------------

   // B, A, E or M
export function renderStats(D){
  { const o=$("charName").selectedOptions[0]; if(o) o.textContent=D.name; } $("charClass").textContent=D.class;
  renderAttributes(D);
  renderAffinities(D);
  // same list rows as the other drawers (Achievements, Skill Seeds…)
  fill("boons","boonCount",D.boons,b=>`<li><span class="boon">${esc(b)}</span></li>`);
  renderActivePaths(D);
  renderSkills(D);
}
// Misc. Statistics: everything is worked out from the sheet rows up to the chosen chapter
export const isExternal=t=>/\b(bought|given|gift(?:ed)?)\b/i.test(String(t||""));
export function stepLosses(cut){ const H=hist(), out=[];
  for(let k=1;k<=cut;k++){ const A=H[k-1], B=H[k];
    for(const [lst,to] of [["dormant","made dormant"],["available","unslotted back to Available"]]) for(const n of B[lst]){
      if(A[lst].includes(n)) continue; const a=(A.psteps||{})[n], b=(B.psteps||{})[n];
      if(a!=null&&b!=null&&b<a) out.push({k,n,lost:a-b,to}); } }
  return out; }
export function miscStats(cut){ const H=hist(), D=H[cut], S0=H[0];
  const ty=n=>String((D.ptypes||{})[n]||"").replace(/-M$/,"");
  const allP=new Set([...(D.paths?.items||[]).map(x=>x[0]),...D.dormant,...D.available,...D.completed]);
  const byT=list=>{ const o={B:0,A:0,E:0}; list.forEach(n=>{ const t=ty(n); if(t in o) o[t]++; }); return o; };
  const po=byT([...allP]), pc=byT(D.completed);
  // seeds
  const seeds=seedList(cut), ext=x=>isExternal(x.how);
  const sd={oE:0,oA:0,uE:0,uA:0,rel:0}; seeds.forEach(x=>{ if(ext(x)) sd.oA++; else sd.oE++; if(x.state==="used"){ if(ext(x)) sd.uA++; else sd.uE++; } else if(x.state!=="have") sd.rel++; });
  // skills: each skill counts once when first gained; an evolved, upgraded or merged result adds to "evolved" instead
  const firstAt=new Map(); for(let k=1;k<=cut;k++) H[k].skills.items.forEach(x=>{ if(!firstAt.has(x[0])&&!H[k-1].skills.items.some(y=>y[0]===x[0])) firstAt.set(x[0],k); });
  H[0].skills.items.forEach(x=>firstAt.has(x[0])||firstAt.set(x[0],0));
  const sk={oE:0,oA:0,eE:0,eA:0}, origin=new Map();
  [...firstAt].sort((a,b)=>a[1]-b[1]).forEach(([n,k])=>{ const pr=k?skillParents(n,k):{evolved:null,merged:[]};
    const parent=pr.evolved||(pr.merged&&pr.merged[0]);
    if(parent){ const ex=origin.get(parent)||false; origin.set(n,ex); if(ex) sk.eA++; else sk.eE++; return; }
    const g=k?skillHistory(n,k).gain:null, ex=isExternal(g?srcTxt(g):""); origin.set(n,ex); if(ex) sk.oA++; else sk.oE++; });
  // spells learned at least once
  const learned=distinctSpells(cut);
  const affs=new Set(learned.map(x=>x.aff).filter(Boolean));
  const rl=riftList(cut).filter(x=>x.doneK);
  const uniqAA=aaEarnedCount(cut);
  const len=x=>(x&&x.items?x.items:x||[]).length;
  return {po,pc,sd,sk,
    rift:rl.filter(x=>x.kind!=="Dungeon").length, dung:rl.filter(x=>x.kind==="Dungeon").length,
    aaE:uniqAA, aaEv:aaEvolvedCounted(cut).length,
    aaSl:(D.advanced.slots||0)-(S0.advanced.slots||0), afSl:(D.affinity.slots||0)-(S0.affinity.slots||0), skSl:(D.skills.slots||0)-(S0.skills.slots||0),
    body:len(D.body)-len(S0.body), boons:len(D.boons)-len(S0.boons),
    spells:learned.length, spAff:affs.size, lost:stepLosses(cut).reduce((t,x)=>t+x.lost,0)}; }
export function renderMiscStats(){ const box=$("statsBox"); if(!box) return; const m=miscStats(curCut());
  const grp=(name,heads,rows)=>`<div class="gn gt">${name}</div>${heads.map(x=>`<div class="hd gt">${x}</div>`).join("")}`+rows.map(r=>`<div class="sl">${r[0]}</div>${r[1].map(v=>`<div class="n${v==="-"?" na":""}">${v==null?"":v}</div>`).join("")}`).join("");
  const t=o=>Object.values(o).reduce((a,b)=>a+b,0);
  const pair=(a,b)=>[a,b].map(x=>`<div${x[2]?` data-st="${x[2]}"`:""}><i>${x[0]}</i><b>${x[1]}</b></div>`).join("");
  box.innerHTML=`<div class="stg">${grp("Paths",["Basic","Advanced","Elite","Total"],[["obtained",[m.po.B,m.po.A,m.po.E,t(m.po)]],["completed",[m.pc.B,m.pc.A,m.pc.E,t(m.pc)]]])}`+
    `${grp("Skill Seeds",["Earned","Acquired","Relinquished","Total"],[["obtained",[m.sd.oE,m.sd.oA,"-",m.sd.oE+m.sd.oA]],["used",[m.sd.uE,m.sd.uA,m.sd.rel,m.sd.uE+m.sd.uA+m.sd.rel]]])}`+
    `${grp("Skills",["Earned","Acquired","","Total"],[["obtained",[m.sk.oE,m.sk.oA,null,m.sk.oE+m.sk.oA]],["evolved",[m.sk.eE,m.sk.eA,null,m.sk.eE+m.sk.eA]]])}</div>`+
    `<div class="stp2">${pair(["AA&#39;s earned",m.aaE,"stat:aaearned"],["AA&#39;s evolved",m.aaEv,"stat:aaevolved"])}${pair(["AA slots added",m.aaSl,"added:aa"],["Affinity slots added",m.afSl,"added:affinity"])}${pair(["Skill slots added",m.skSl,"added:skill"],["Body features added",m.body])}${pair(["Distinct spells",m.spells,"stat:spells"],["Distinct spell affinities",m.spAff,"stat:spaff"])}${pair(["Steps lost",m.lost,"lost:all"],["Boons earned",m.boons])}</div>`; }
export function infoAdded(key,cut){ const H=hist(), get=D=>key==="aa"?D.advanced.slots:key==="affinity"?D.affinity.slots:D.skills.slots;
  const start=get(H[0])||0, rows=[]; let prev=start;
  for(let k=1;k<=cut;k++){ const v=get(H[k]); if(v!=null&&v!==prev){ const r=app.LOGROWS[k-1];
    const why=/^status screen/i.test(r.text||"")?"status screen":[srcTxt(k),String(r.other||"").split(/,\s*(?![^()]*\))/).find(x=>SLOT_RE[key].test(x))].filter(Boolean).join(": ");
    rows.push({k,d:v-prev,why}); prev=v; } }
  const added=(get(H[cut])||0)-start, name={aa:"AA slots added",affinity:"Affinity slots added",skill:"Skill slots added"}[key];
  return `<div class="ifhead"><b>${name}</b><span class="num">${added}</span></div>
    ${rows.length?`<table class="iftab"><thead><tr><th>Ch.</th><th>Added</th><th>From</th></tr></thead><tbody>${rows.map(x=>`<tr><td>${rowCh(x.k)}</td><td class="num">${x.d>0?"+":""}${x.d}</td><td>${esc(x.why)}</td></tr>`).join("")}</tbody></table>`:'<p class="muted">None added yet.</p>'}`; }
export function infoStatList(key,cut){ const tbl=(head,rows)=>`<table class="iftab"><thead><tr>${head.map(h=>`<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.join("")}</tbody></table>`;
  const tier=n=>{ const t=aaTierInfo(n,cut); return t?` <span class="aatier">T${t}</span>`:""; };
  if(key==="unheld"){ const D=hist()[cut], L=D.unHeldSrc||[], spent=D.unSpent||[];
    return `<div class="ifhead ifcompact"><b>Unallocated, not placed yet</b><span class="num">${D.unHeld}</span></div><p class="ifdesc"><i>Where these go hasn't been revealed yet. They'll be added once a chapter says.</i></p>`
      // same layout as a stat's table: Ch. | Change | Total | From, oldest first, placed points as minus lines
      +(()=>{ let t=0; return `<table class="iftab"><thead><tr><th style="width:1%">Ch.</th><th style="width:1%">Change</th><th style="width:1%">Total</th><th>From</th></tr></thead><tbody>`+L.map(x=>({k:x.k,d:x.n,src:srcTxt(x.k)})).concat(spent.map(x=>({k:x.k,d:-x.n,src:srcTxt(x.k)+" (placed)"}))).sort((a,b)=>a.k-b.k)
        .map(x=>{ t+=x.d; return `<tr><td>${rowCh(x.k)}</td><td class="num">${x.d>0?"+":""}${x.d}</td><td class="num">${t}</td><td>${esc(x.src)}</td></tr>`; }).join("")+`</tbody></table>`; })(); }
  if(key==="achievements"){ const L=[]; for(let k=1;k<=cut;k++){ const r=app.LOGROWS[k-1]; if(/^y/i.test(r.ach||"")) L.push({k,r}); }
    return `<div class="ifhead"><b>Achievements</b><span class="num">${L.length}</span></div>`+(L.length?tbl(["Ch.","Achievement","Rewards"],L.map(({k,r})=>`<tr><td>${rowCh(k)}</td><td>${esc(r.text||"")}</td><td>${esc(rewardText(r,r.other||"",cut)||"-")}</td></tr>`)):'<p class="muted">None yet.</p>'); }
  if(key==="aaearned"){ const L=aaEarnedList(cut);
    return `<div class="ifhead"><b>AA&#39;s earned</b><span class="num">${L.length}</span></div>`+(L.length?tbl(["Ch.","AA","From"],L.map(x=>`<tr><td>${rowCh(x.k)}</td><td class="nw">${esc(x.n)}${tier(x.n)}</td><td>${esc(srcTxt(x.k))}${x.second?" (2nd evolution of the same AA: counts as a new AA, not as an evolution)":""}</td></tr>`)):'<p class="muted">None yet.</p>'); }
  if(key==="aaevolved"){ const L=aaEvolvedCounted(cut);
    return `<div class="ifhead"><b>AA&#39;s evolved</b><span class="num">${L.length}</span></div>`+(L.length?tbl(["Ch.","Evolution","From"],L.map(x=>`<tr><td>${rowCh(x.k)}</td><td class="nw">${esc(x.from)}${tier(x.from)} → ${esc(x.to)}${tier(x.to)}</td><td>${esc(srcTxt(x.k))}</td></tr>`)):'<p class="muted">None yet.</p>'); }
  if(key==="spells"){ const L=distinctSpells(cut), caS=castableAff(hist()[cut]);
    return `<div class="ifhead"><b>Distinct spells</b><span class="num">${L.length}</span></div>`+(L.length?tbl(["First learned","Spell","Affinity"],L.map(x=>`<tr><td>Ch. ${rowCh(x.k)}</td><td>${esc(x.n)} <span class="ptype ${affFor(caS,x.aff)?.tc||"t1"}">(${circ(x.circle)}-${esc(x.aff||"?")})</span></td><td>${esc(x.aff||"?")}</td></tr>`)):'<p class="muted">None yet.</p>'); }
  if(key==="spaff"){ const L=distinctSpells(cut), by=new Map(); L.forEach(x=>{ const a=x.aff||"?"; if(!by.has(a)) by.set(a,{k:x.k,first:x.n,n:0}); by.get(a).n++; });
    return `<div class="ifhead"><b>Distinct spell affinities</b><span class="num">${by.size}</span></div>`+(by.size?tbl(["Affinity","First learned","First spell learned","Spells"],[...by].map(([a,v])=>`<tr><td>${esc(a)}</td><td>Ch. ${rowCh(v.k)}</td><td>${esc(v.first)}</td><td class="num">${v.n}</td></tr>`)):'<p class="muted">None yet.</p>'); }
  if(key==="body"||key==="boons"){ const H=hist(), nm=x=>Array.isArray(x)?x[0]:x, list=D=>((key==="body"?D.body:D.boons)||[]).map(nm);
    // a boon or feature that replaces another in the same chapter (an upgrade) stays one entry, so the count matches what he has now
    const start=new Set(list(H[0])), rows=[]; for(let k=1;k<=cut;k++){ const before=list(H[k-1]), now=list(H[k]);
      const gone=before.filter(n=>!now.includes(n)), added=now.filter(n=>!before.includes(n));
      added.forEach((n,i)=>{ const old=gone[i], r=old&&rows.find(r=>r.n===old);
        if(r){ r.up=(r.up||[]).concat({k,from:r.n}); r.n=n; } else if(!start.has(n)&&!rows.some(r=>r.n===n)) rows.push({k,n}); }); }
    const title=key==="body"?"Body features added":"Boons earned";
    return `<div class="ifhead"><b>${title}</b><span class="num">${rows.length}</span></div>`+(rows.length?tbl(["Ch.",key==="body"?"Body feature":"Boon","From"],rows.map(x=>`<tr><td>${rowCh(x.k)}</td><td>${esc(x.n)}${(x.up||[]).map(u=>`<div class="muted">upgraded from ${esc(u.from)} at Ch. ${rowCh(u.k)}</div>`).join("")}</td><td>${esc(srcTxt(x.k))}${(x.up||[]).map(u=>`<div class="muted">${esc(srcTxt(u.k))}</div>`).join("")}</td></tr>`)):'<p class="muted">None yet.</p>'); }
  return ""; }
export function infoLost(key,cut){ const L=stepLosses(cut), tot=L.reduce((t,x)=>t+x.lost,0);
  return `<div class="ifhead"><b>Steps lost</b><span class="num">${tot}</span></div>
    ${L.length?`<table class="iftab"><thead><tr><th>Ch.</th><th>Path</th><th>Lost</th><th>How</th></tr></thead><tbody>${L.map(x=>`<tr><td>${rowCh(x.k)}</td><td>Path of ${esc(x.n.replace(/^Path of /,""))}</td><td class="num">${x.lost}</td><td>${x.to}</td></tr>`).join("")}</tbody></table>`:'<p class="muted">No steps lost yet.</p>'}`; }

export function li(n,t){ return `<li><span>Path of ${esc(n)}${t?`<span class="tier ${colorOf(n)}">${ROMANS[t]}</span>`:""}${tagHTML(n)}</span></li>`; }
   // "given" rows that matched no seed the character still had (filled by seedList)

export function fill(id,cid,arr,html){ $(cid).textContent=`(${arr.length})`; $(id).innerHTML=arr.length?arr.map(html).join(""):'<li class="empty">None</li>'; }
   // the grade and rating as shown
export function renderDrawers(S){
  renderNonActivePaths(S);
  renderRift();
  renderMiscStats();
  renderAAInfo(S);
  renderSeedsDrawer(S);
  fill("achList","achCount",S.achievements,e=>`<li><span>${esc(e.text.replace(/ - .*/,""))}</span><span class="sub">Ch. ${e.ch}</span></li>`);
  renderSpellsDrawer(S);
  LASTS=S;
}
export let LASTS=null;   // the status last drawn into the drawers (tab clicks redraw from it)

// Shrink a path name just enough that name, tier, tag and progress stay on one line; line up columns
export function alignCols(){
  const same=(sel)=>{ const els=[...document.querySelectorAll(sel)]; els.forEach(e=>e.style.minWidth="");
    const w=Math.max(0,...els.map(e=>e.getBoundingClientRect().width)); els.forEach(e=>e.style.minWidth=Math.ceil(w)+"px"); };
  same("#affinity .nm"); same("#advanced .nm"); same("#body .nm"); same("#skills .chipcell"); same("#skills .slots"); same("#skills .num");
  // line up the italic type notes (T1 affinity / T2, ...) in one column, just after the widest grade oval
  const srcs=[...document.querySelectorAll("#affinity.castable .affsrc")]; srcs.forEach(e=>e.style.marginLeft="");
  const shown=srcs.filter(e=>e.offsetParent!==null).map(e=>({e,chip:e.parentElement.querySelector(".chip")})).filter(x=>x.chip);
  const same1=shown.filter(x=>Math.abs(x.e.getBoundingClientRect().top-x.chip.getBoundingClientRect().top)<8);
  const right=Math.max(0,...same1.map(x=>x.chip.getBoundingClientRect().right));
  same1.forEach(x=>{ const gap=right-x.chip.getBoundingClientRect().right; if(gap>0) x.e.style.marginLeft=(2+gap)+"px"; });
}

export function fitPaths(){
  alignCols();
  document.querySelectorAll("#paths .top, #skills .top, #stats .row").forEach(top=>{
    const nm=top.firstElementChild; if(!nm) return;
    nm.style.fontSize="";
    let size=100;
    while(nm.scrollWidth>nm.clientWidth+1&&size>66){ size-=3; nm.style.fontSize=size+"%"; }
  });
}
export let fitTimer;

// top row lines up with the row below: "Rift Paths" above "Achievements", "Non-Active Paths" above "Misc. Statistics"
// (only when both rows are on one line each, and only if the top row still fits on one line)
export function alignRift(){ const L=d=>document.querySelector(`#drawerShow input[data-d="${d}"]`)?.closest("label");
  const pairs=[[L("rift"),L("achievements")],[L("nonactive"),L("stats")]]; if(pairs.some(p=>!p[0]||!p[1])) return;
  pairs.forEach(([t])=>t.style.marginLeft=""); document.querySelector("#drawerShow .dsrow").style.flexWrap=""; const sg=document.getElementById("infoMode"); if(sg) sg.style.marginLeft="";
  const mid=x=>{ const b=x.getBoundingClientRect(); return b.top+b.height/2; }, oneLine=row=>[...row.children].every(x=>Math.abs(mid(x)-mid(row.firstElementChild))<6);
  const r1=pairs[0][0].parentElement, r2=pairs[0][1].parentElement; if(!oneLine(r1)||!oneLine(r2)) return;
  // one at a time, left to right. The top row may run a little into the column's side padding (Non-Active Paths is a bit
  // longer than Misc. Statistics), but never past the column's edge
  r1.style.flexWrap="nowrap"; const edge=document.getElementById("drawers").getBoundingClientRect().right-4;
  pairs.forEach(([t,u])=>{ const d=u.getBoundingClientRect().left-t.getBoundingClientRect().left;
    const room=edge-r1.lastElementChild.getBoundingClientRect().right;
    const m=Math.min(d,room); if(m>0) t.style.marginLeft=m+"px"; });
  // Popup/Dropdown sits halfway between "Full breakdown" and "Rift Paths" (Rift Paths stays where it is)
  const seg=document.getElementById("infoMode"), fb=seg&&seg.previousElementSibling, rp=pairs[0][0];
  if(seg&&fb){ seg.style.marginLeft=""; const gl=seg.getBoundingClientRect().left-fb.getBoundingClientRect().right, gr=rp.getBoundingClientRect().left-seg.getBoundingClientRect().right, x=(gr-gl)/2;
    if(x>0){ seg.style.marginLeft=x+"px"; rp.style.marginLeft=Math.max(0,(parseFloat(rp.style.marginLeft)||0)-x)+"px"; } } }

// start-up: run by main.js once every part is loaded, in the original order
export function init(){
  window.addEventListener("resize",()=>alignCols());
  window.addEventListener("resize",()=>{clearTimeout(fitTimer);fitTimer=setTimeout(fitPaths,100)});
  if(document.fonts&&document.fonts.ready) document.fonts.ready.then(()=>fitPaths());
}
