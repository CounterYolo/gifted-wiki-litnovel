import { app } from "./state.js";
import { COMBO_AFF } from "./settings.js";
import { $, CORE_PTS, CORE_TYPES, VPLUS, bmcOf, bwcOf, chip, esc, fmtBmc, fmtN, row, tierOf } from "./helpers.js";
import { MAX_TIER, ROMANS, aaOrder, baseType, pathMax, splitList } from "./engine.js";
import { SLOT_RE, STATMODE, aaLineage, aaTierFromDetails, circ, curCut, detail, excBoon, hist, markInfo, pathHist, rewardText, rowCh, skillHistory, skillParents, spellCircle, spellHist, srcTxt, xbFor, xbFull, xbFullPlain, xbHTML, xbOff, xbPad } from "./details.js";
import { render, sel, start } from "./picker.js";
import { hi } from "./compare.js";
// ---------------- rendering ----------------

export const ptOf=n=>app.CUR_PT[n]||"B";
export const pathType=n=>{const p=ptOf(n); return p.endsWith("-M")?"M":p;};   // B, A, E or M
export const colorOf=n=>"t"+({B:1,A:3,E:4}[baseType(ptOf(n))]||1);
export const tagHTML=n=>`<span class="ptype ${colorOf(n)}">(${esc(ptOf(n))})</span>`;
export function renderStats(D){
  { const o=$("charName").selectedOptions[0]; if(o) o.textContent=D.name; } $("charClass").textContent=D.class;
  // with the boon shown apart, rows without it (Gifted) keep the same space so all the values line up
  const XB=excBoon(curCut()), pad=XB&&XB.amt&&STATMODE!=="consolidated"?xbPad():"",
    sv=(k,v)=>{ const b=xbFor(k,XB); if(!b||v==null||!isFinite(+v)) return STATMODE==="full"&&XB&&XB.amt&&v!=null&&v!==""?["",xbFullPlain(v),""]:[v,v==null||v===""?"":pad,""];
      return STATMODE==="separated"?[v,xbHTML(b),""]:STATMODE==="official"?[v,xbOff(v,b),""]:STATMODE==="full"?[+v+b.amt,xbFull(v,b),""]:[+v+b.amt,"",""]; };
  // Unallocated stats earned but not placed yet: shown by the title until a later chapter says where they went
  // "How the numbers work": the Completionist / Exceptionalism lines only until Realm Paragon is gained (the boon's own description covers it after)
  { const rp=(D.boons||[]).includes("Realm Paragon"); document.querySelectorAll("[data-howpre]").forEach(x=>x.hidden=rp); }
  { const u=$("unHeld"); if(u){ u.hidden=!D.unHeld; u.innerHTML=D.unHeld?`<span class="hasinfo" data-info="stat|unheld" tabindex="0" role="button" aria-expanded="false">${D.unHeld} unallocated</span>`:""; } }
  $("basic").innerHTML=D.basic.map(([k,v])=>{ const [a,x,pr]=sv(k,v); return row(k,a,null,x,pr); }).join("");
  $("advCount").textContent=`${D.advanced.items.length}/${D.advanced.slots??"?"}`;
  // Bonus XP, whole percent, rounded down: Gifted = rating ÷ 2.5 (100 → 40%, 233 → 93%);
  // Talented is half as effective = rating ÷ 5 (100 → 20%, 150 → 30%)
  // AA tiers: T1 base +10%, each tier doubles (T2 +20%, T3 +40%...), scaled by rating / 100, rounded down.
  // Talented T2 and Gifted T3 are known; any other AA's tier comes from the Details tab ("T1", "T2"…).
  const AA_TIER={talented:2,gifted:3,aethersensing:1,"aether manipulation":1,
    // per the author: the narrow Talented AAs are T1; their Gifted upgrades are taken as T2
    "aether talented":1,"physically talented":1,"socially talented":1,"aether gifted":2,"physically gifted":2,"socially gifted":2};
  const advItems=aaOrder(D.advanced.items, n=>AA_TIER[String(n).trim().toLowerCase()]||aaTierFromDetails(n)||aaTierInfo(n,curCut())||0);
  $("advanced").innerHTML=advItems.length?advItems.map(([k,v0])=>{ const [v,xh,xp]=sv(k,v0), r=row(k,v,null,xh,xp), key=String(k).trim().toLowerCase(), t=AA_TIER[key]||aaTierFromDetails(k);
    if(!t) return r;
    const r2=r.replace('</span></span><span class="v">',`</span><span class="aatier">T${t} AA</span></span><span class="v">`);
    if(v0===""||v0==null||!isFinite(+v0)) return r2;   // the row's own value (in Full, Gifted's shown value sits in the bracket box)
    // only Talented and Gifted have known percentages; other AA's show none until the story clarifies
    if(key!=="talented"&&key!=="gifted") return r2;
    const pct=Math.floor(10*Math.pow(2,t-1)*(+v0)/100+1e-9);
    const gx=`<span class="gxp">(+${pct}%)</span>`;
    // Full, Gifted in the bracket box: the note sits just before the value, with the usual gap
    if(r2.includes('<span class="xbh">(</span><b class="xbb">')) return r2.replace('<span class="xbh">(</span><b class="xbb">',`<span class="xbh">(</span><b class="xbb"><span class="gxw">${gx}</span>`);
    return r2.replace('<span class="v">',`<span class="v">${gx}`); }).join(""):'<div class="row empty">Empty</div>';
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
  // same list rows as the other drawers (Achievements, Skill Seeds…)
  fill("boons","boonCount",D.boons,b=>`<li><span class="boon">${esc(b)}</span></li>`);
  $("pathCount").textContent=`${D.paths.items.length}/${D.paths.slots??"?"}`;
  const PORDER={E:0,A:1,B:2,M:4};
  const RN=r=>ROMANS.indexOf(r||"");
  $("paths").innerHTML=D.paths.items.length?[...D.paths.items].sort((x,y)=>(PORDER[pathType(x[0])]-PORDER[pathType(y[0])])||(RN(y[1])-RN(x[1]))||((y[2]||0)-(x[2]||0))).map(([n,t,c,m,p])=>{
    const tc=colorOf(n);
    const name=`<span>Path of ${esc(n)}${t?`<span class="tier ${tc}">${esc(t)}</span>`:""}${tagHTML(n)}</span>`;
    if(c==null||!m) return `<div class="path"><div class="top">${name}</div></div>`;
    // Segmented bar: one segment per tier, sized by its share of the whole path (with a minimum width), separated by gaps.
    const pt=ptOf(n), bt=baseType(pt), nT=MAX_TIER[bt]||10, mut=pathType(n)==="M";
    const ths=[0]; for(let k=0;k<nT;k++) ths.push(pathMax(pt,k));
    const segs=ths.slice(1).map((hi,k)=>{ const lo=ths[k]; const f=Math.max(0,Math.min(1,(c-lo)/(hi-lo)));
      return `<i><b class="${mut?"mut":""}" style="width:${(f*100).toFixed(1)}%"></b></i>`; }).join("");
    const pctAll=Math.min(100,c/m*100);
    // progress inside the current tier only (e.g. 7,838/10,000 on IX = 2,838 of the 5,000 needed since VIII→IX)
    const ki=ths.indexOf(m), lo=ki>0?ths[ki-1]:0, pctTier=m>lo?Math.max(0,Math.min(100,(c-lo)/(m-lo)*100)):100;
    return `<div class="path"><div class="top">${name}<span class="num nabs">${fmtN(c,m,p)}</span><span class="num nfull">${fmtN(c,ths[nT],p)}</span><span class="num npct">${Math.floor(pctTier)}%</span></div>
      <div class="sbar" data-th="${ths.join(",")}" style="--c:var(--${tc})">${segs}</div>
      <div class="bar classic"><i class="${mut?"mut":tc}" style="--c:var(--${tc});width:${pctAll}%"></i></div>
      <div class="bar tierbar"><i class="${mut?"mut":tc}" style="--c:var(--${tc});width:${pctTier.toFixed(1)}%"></i></div></div>`}).join(""):'<div class="row empty">None yet</div>';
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
export function distinctSpells(cut){ const sh=spellHist(cut);
  return Object.entries(sh).map(([n,o])=>{ const e=o.ev.find(e=>e.st==="learned"||e.st==="relearned"); return e?{n,k:e.k,circle:spellCircle(n,o.circle),aff:o.aff}:null; }).filter(Boolean).sort((a,b)=>a.k-b.k); }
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
export function formerSkills(cut){ const H=hist(), D=H[cut], cur=new Set(D.skills.items.map(x=>x[0])), seen=new Map();
  for(let k=1;k<=cut;k++){ const now=new Set(H[k].skills.items.map(x=>x[0]));
    H[k-1].skills.items.forEach(x=>{ if(!now.has(x[0])&&!cur.has(x[0])) seen.set(x[0],{name:x[0],g:x[1],sl:x[5],k,from:skillHistory(x[0],k).first}); }); }
  return [...seen.values()].sort((a,b)=>a.k-b.k); }
export let SKILLTAB="available";

export function li(n,t){ return `<li><span>Path of ${esc(n)}${t?`<span class="tier ${colorOf(n)}">${ROMANS[t]}</span>`:""}${tagHTML(n)}</span></li>`; }
// every skill seed earned or bought up to row `cut`, and what became of it
export let SEED_UNMATCHED=[];   // "given" rows that matched no seed the character still had (filled by seedList)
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
// Rift and dungeon paths, read the plain way from the sheet:
//  unlocked = an item in Unlocked Paths that doesn't start with "Path of";
//  completed = an event "Rift Path: <name>" or "Dungeon Path: <name>" (a tier numeral at the end is allowed)
export const riftKey=n=>String(n).toLowerCase().replace(/\s+(i|ii|iii|iv|v|vi|vii|viii|ix|x)$/,"").replace(/\bthe\b/g," ").replace(/\s+/g," ").trim();
export function riftList(cut){ const out=[], by={}, rows=app.LOGROWS.slice(0,cut);
  rows.forEach((r,i)=>{ const k=i+1;
    splitList(r.paths).forEach(n=>{ if(/^path of /i.test(n)) return; const key=riftKey(n); if(by[key]) return;
      by[key]={name:n,key,kind:/dungeon/i.test(r.text+" "+r.notes)?"Dungeon":"Rift",unlockK:k,doneK:null,tier:null}; out.push(by[key]); });
    const m=String(r.text||"").match(/^(rift|dungeon) path:\s*(.+)$/i); if(m){ const key=riftKey(m[2]);
      let x=by[key]; if(!x){ x=by[key]={name:m[2].replace(/\s+(I|II|III|IV|V|VI|VII|VIII|IX|X)$/,""),key,kind:m[1][0].toUpperCase()+m[1].slice(1).toLowerCase(),unlockK:null,doneK:null,tier:null}; out.push(x); }
      x.kind=m[1][0].toUpperCase()+m[1].slice(1).toLowerCase(); x.doneK=k; x.tier=(m[2].match(/\s(I|II|III|IV|V|VI|VII|VIII|IX|X)$/)||[])[1]||null; } });
  return out; }
export let RIFTTAB="active";

export function renderRift(){ const all=riftList(curCut()), groups={active:all.filter(x=>!x.doneK),completed:all.filter(x=>x.doneK)};
  const tabs=$("riftTabs"); if(tabs) tabs.hidden=!all.length;
  document.querySelectorAll("#riftTabs button").forEach(b=>{ b.querySelector("i").textContent=groups[b.dataset.t].length; b.setAttribute("aria-pressed",b.dataset.t===RIFTTAB?"true":"false"); });
  $("riftCount").textContent=`(${all.length})`;
  const list=[...groups[RIFTTAB]].sort((a,b)=>((a.doneK||a.unlockK||0)-(b.doneK||b.unlockK||0)));   // oldest first: by completion, else by unlock
  $("riftList").innerHTML=list.length?list.map(x=>`<li><span data-rk="${esc(x.key)}">${esc(x.name)}</span><span class="sub">${x.kind} · Ch. ${rowCh(x.doneK||x.unlockK)}</span></li>`).join(""):'<li class="empty">None</li>'; }
export function infoRift(key,cut){ const x=riftList(cut).find(r=>r.key===key); if(!x) return '<p class="muted">Not unlocked yet.</p>';
  const R=k=>app.LOGROWS[k-1]||{}, rew=k=>{ const r=R(k); return [r.paths,r.aa?("AA: "+r.aa):"",r.attr,r.other].filter(Boolean).join("; "); };
  const notes=[...new Set([x.unlockK,x.doneK].filter(Boolean).map(k=>R(k).notes).filter(Boolean))];
  return `<div class="ifhead"><b>${esc(x.name)}</b> <span class="aatag">${x.kind} path</span><span class="num">${x.tier||""}</span></div>
    <dl class="ifdl"><dt>Now</dt><dd>${x.doneK?"Completed":"Active"}</dd>
      ${x.unlockK?`<dt>Unlocked</dt><dd>Ch. ${rowCh(x.unlockK)}: ${esc(srcTxt(x.unlockK))}</dd>`:""}
      ${x.doneK?`<dt>Completed</dt><dd>Ch. ${rowCh(x.doneK)}${x.tier?` at tier ${x.tier}`:""}</dd><dt>Rewards</dt><dd>${esc(rew(x.doneK))||'<span class="muted">none in the sheet</span>'}</dd>`:""}
      ${notes.map(n=>`<dt>Note</dt><dd>${esc(n)}</dd>`).join("")}</dl>`; }
export function fill(id,cid,arr,html){ $(cid).textContent=`(${arr.length})`; $(id).innerHTML=arr.length?arr.map(html).join(""):'<li class="empty">None</li>'; }
// Affinities Bastian can cast with: his own (T1), plus combined ones reachable through two of his affinities (T2).
// Combined affinities (author's rule): 25% of the total of the affinities it combines.
// Affinities scale the same way as Aether Channels (the BWC scale): Weak 100 = 1, each grade is 5x the one below
// (Moderate 100 = 5, Strong 100 = 25, Potent 100 = 125, Perfect 100 = 625), and within a grade 100/140/170/190/200 = 1x/2x/3x/4x/5x.
// The other way round, each part of a combined affinity someone has is 25% of that combined affinity.
// These can fall below Weak 100 (the usual floor). Ratings are rounded down to whole numbers.
export const bmaOf=a=>bmcOf(CORE_TYPES[a.tier-1],a.v)??0;   // the grade and rating as shown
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
export function renderDrawers(S){
  const tier=S.ptiers, PO={E:0,A:1,B:2,M:4};
  const byType=(a,b)=>(PO[pathType(a)]-PO[pathType(b)])||((tier[b]||0)-(tier[a]||0))||a.localeCompare(b);
  // the chapter each path went into its current state (dormant or completed; available paths show none)
  const H=hist(), cutP=curCut(), since=(list,n)=>{ const PH=pathHist(n); let k=cutP; while(k>0&&(PH[k-1][list]||[]).includes(n)) k--; return k?`Ch. ${rowCh(k)}`:"start"; };
  const withCh=(html,ch)=>html.replace(/<\/li>$/,`<span class="sub">${ch}</span></li>`);
  fill("dormant","dormCount",[...S.dormant].sort(byType),n=>withCh(li(n,tier[n]),since("dormant",n)));
  fill("completed","compCount",[...S.completed].sort(byType),n=>withCh(li(n,tier[n]),since("completed",n)+((S.closed||[]).includes(n)?" (closed: class gained)":"")));
  fill("available","availCount",[...S.available].sort(byType),n=>li(n,0));
  // one drawer, three tabs: only the chosen list shows
  const pc={dormant:S.dormant.length,completed:S.completed.length,available:S.available.length};
  document.querySelectorAll("#pathTabs button").forEach(b=>{ b.querySelector("i").textContent=pc[b.dataset.t]; b.setAttribute("aria-pressed",b.dataset.t===PATHTAB?"true":"false"); });
  ["dormant","completed","available"].forEach(t=>{ $(t).hidden=t!==PATHTAB; });
  renderRift();
  renderMiscStats();
  const slotted=new Set(S.advanced.items.map(i=>i[0]));
  // Slotted: in an AA slot now; Evolved: AA's that turned into another one; Available: earned but not slotted
  const evo=aaEvolvedCounted(curCut());
  const cutA=curCut(), when=n=>aaWhen(n,cutA), tg=n=>{ const t=aaTierInfo(n,cutA); return t?`<span class="aatier">T${t}</span>`:""; }, tt=n=>{ const t=aaTierInfo(n,cutA); return t?`: <i class="aat">T${t}</i>`:""; };
  const ag={slotted:S.advanced.items.map(i=>({n:i[0],key:i[0],line:when(i[0])})),evolved:evo.map(e=>({n:e.from,key:e.to,firstK:(()=>{ for(let k=1;k<=cutA;k++) if(String(app.LOGROWS[k-1].aa||"").split(/;\s*/).some(a=>a.replace(/\s*\(.*$/,"").trim()===e.from)) return k; return null; })(),sub:`Ch. ${rowCh(e.k)}${srcTxt(e.k)?": "+srcTxt(e.k):""}`,to:e.to})),available:S.aaEarned.filter(n=>!slotted.has(n)).map(n=>({n,key:n,line:when(n)}))};
  const atabs=$("aaTabs"); if(atabs) atabs.hidden=!S.aaEarned.length;
  // unique AA's obtained: every AA in the Unlocked AA's column counts once, except one marked as an evolved version
  // of others (it replaces them, so it adds nothing new; several merging into one still count as their originals)
  const uniq=aaEarnedCount(cutA);
  const ue=$("aaUniq"); if(ue) ue.textContent=S.aaEarned.length?`(${uniq})`:"";
  document.querySelectorAll("#aaTabs button").forEach(b=>{ b.querySelector("i").textContent=ag[b.dataset.t].length; b.setAttribute("aria-pressed",b.dataset.t===AATAB?"true":"false"); });
  // two chapter columns under a header, like Skill Seeds: Earned, then Slotted / Evolved (Available leaves the 2nd empty)
  const chOf=t=>((String(t||"").match(/Ch\. (\d+)/)||[])[1]||"");
  const aaRow=x=>{ if(AATAB==="evolved") return {n:x.to,key:x.key,a:x.firstK?rowCh(x.firstK):"",b:chOf(x.sub)};
    const a=chOf(x.line&&x.line[0]); return {n:x.n,key:x.key,a,b:AATAB==="slotted"?(chOf(x.line&&x.line[1])||a):""}; };
  fill("aaList","aaCount",ag[AATAB],x=>{ const r=aaRow(x); return `<li><span data-aa="${esc(r.key)}">${esc(r.n)}${tg(r.n)}</span><span class="sub seedchs"><span>${r.a?`Ch. ${r.a}`:""}</span><span>${r.b?`Ch. ${r.b}`:""}</span></span></li>`; });
  if(ag[AATAB].length) $("aaList").insertAdjacentHTML("afterbegin",`<li class="seedhead"><span></span><span class="seedchs"><span>Earned</span><span>${AATAB==="slotted"?"Slotted":AATAB==="evolved"?"Evolved":""}</span></span></li>`);
  const seeds=seedList(curCut());
  // Available: seeds he still has (kept as physical objects); Used: used on himself; Relinquished: sold, given away or lost
  const sg={available:[],used:[],relinquished:[]}; seeds.forEach((x,i)=>sg[x.state==="have"?"available":x.state==="used"?"used":"relinquished"].push({...x,i}));
  // Available: alphabetical by seed type, then by grade (Minor, Lesser, Greater, …); Used and Relinquished stay oldest first
  const GRADE_RANK={minor:0,lesser:1,greater:2,superior:3,perfect:4};
  const seedType=x=>String(x.type||x.label||"").trim().toLowerCase(), seedRank=x=>GRADE_RANK[String(x.grade||"").trim().toLowerCase()]??9;
  sg.available.sort((a,b)=>seedType(a).localeCompare(seedType(b))||(seedRank(a)-seedRank(b))||(a.k-b.k));
  const stabs=$("seedTabs"); if(stabs) stabs.hidden=!seeds.length;
  document.querySelectorAll("#seedTabs button").forEach(b=>{ b.querySelector("i").textContent=sg[b.dataset.t].length; b.setAttribute("aria-pressed",b.dataset.t===SEEDTAB?"true":"false"); });
  // every tab has a header; Available: the chapter it was acquired. Used / Relinquished: acquired, then used or relinquished
  const seedEnd=x=>{ const m=String(x.res||"").match(/Ch\. (\d+)/); return m?m[1]:x.ch; };
  fill("seedList","seedCount",sg[SEEDTAB],x=>`<li><span data-si="${x.i}"${x.state==="have"?"":' class="equipped"'}>${esc(x.label)}</span><span class="sub seedchs"><span>Ch. ${x.ch}</span><span>${SEEDTAB==="available"?"":`Ch. ${seedEnd(x)}`}</span></span></li>`);
  if(sg[SEEDTAB].length) $("seedList").insertAdjacentHTML("afterbegin",`<li class="seedhead"><span></span><span class="seedchs"><span>Acquired</span><span>${SEEDTAB==="available"?"":SEEDTAB==="used"?"Used":"Relinquished"}</span></span></li>`);   // Available keeps the empty 2nd column so "Acquired" sits in the same spot
  // a "given" row that matched no seed: said under the list, never skipped silently
  { const um=SEED_UNMATCHED.slice(); seedList(curCut()); const U=SEED_UNMATCHED; if(U.length) $("seedList").insertAdjacentHTML("beforeend",U.map(u=>`<li><span class="warn">Not matched: ${esc(u.text)} (Ch. ${u.ch}): no seed of that type and grade was left</span></li>`).join("")); SEED_UNMATCHED=um; }
  fill("achList","achCount",S.achievements,e=>`<li><span>${esc(e.text.replace(/ - .*/,""))}</span><span class="sub">Ch. ${e.ch}</span></li>`);
  const aff=castableAff(S);
  // order: by how strong the affinity is (own or reached through a combined one alike: Shadow, then Dream, then Life),
  // then circle, then name; unaspected spells always last
  const grp=a=>/^unaspected$/i.test(a||"")?1:0;
  const order=(x,y)=>(grp(x.affinity)-grp(y.affinity))||((affFor(aff,y.affinity)?.rank||0)-(affFor(aff,x.affinity)?.rank||0))||((spellCircle(x.name,x.circle)||0)-(spellCircle(y.name,y.circle)||0))||x.name.localeCompare(y.name);
  // tab "learned": the version he knows (v1 isn't shown; v2, v3… are); one being improved stays listed, greyed, with (RLIP)
  // tab "progress": the version being learned, then (Learning)
  const spellLi=(s,tab)=>{ const rl=s.status==="relearning";
    const tail=tab==="progress"?`<span class="splbl">(Learning)${rl?'<span title="re-learning or learning a better version">*</span>':""}</span>`:tab==="learned"&&rl?'<span class="splbl rlip">(RLIP)</span>':"";
    const vn=tab==="progress"?s.next:s.ver, ver=vn>1?`<span class="spv">v${vn}</span>`:"";
    return `<li><span${tab==="learned"&&rl?' class="sprl" title="being re-learned"':""}>${esc(s.name)}${ver}<span class="ptype ${affFor(aff,s.affinity)?.tc||"t1"}">(${circ(spellCircle(s.name,s.circle))}-${esc(s.affinity||"?")})</span>${tail}</span>${s.wasLearning?'<span class="sub">was in progress</span>':""}</li>`; };
  // a spell is lost when the sheet says so, or when Bastian can no longer cast its affinity at all
  const lost=sp=>sp.status==="lost"||(sp.affinity&&!/^unaspected$/i.test(sp.affinity)&&!aff[sp.affinity]);
  // a spell being re-learned is listed and counted under Learned (greyed, with RLIP), and under In-Progress as +N*
  const groups={learned:S.spells.filter(x=>!lost(x)&&(x.status==="learned"||x.status==="relearning")),progress:S.spells.filter(x=>!lost(x)&&(x.status==="learning"||x.status==="relearning")),
    lost:S.spells.filter(lost).map(x=>({...x,wasLearning:x.status==="learning"}))};
  // tabs: none before his first spell; Learned and In-Progress once he has one; Lost only once a spell has been lost
  const anySpell=S.spells.length>0, anyLost=groups.lost.length>0;
  const tabsEl=$("spellTabs"); if(tabsEl) tabsEl.hidden=!anySpell;
  const lostBtn=document.querySelector('#spellTabs button[data-t="lost"]'); if(lostBtn) lostBtn.hidden=!anyLost;
  const tab=(SPELLTAB==="lost"&&!anyLost)?"learned":SPELLTAB;
  const list=groups[tab]||[];
  $("spellCount").textContent=`(${groups.learned.length})`;
  // In-Progress: brand new spells, then +N* for spells being re-learned or learned in a better version
  const nNew=groups.progress.filter(x=>x.status==="learning").length, nRe=groups.progress.filter(x=>x.status==="relearning").length;
  document.querySelectorAll("#spellTabs button").forEach(b=>{ const t=b.dataset.t, i=b.querySelector("i");
    if(t==="progress"){ i.textContent=nNew+(nRe?` +${nRe}*`:""); i.title=nRe?`${nNew} new; ${nRe} being re-learned or learned in a better version`:""; } else { i.textContent=groups[t].length; i.title=""; } b.setAttribute("aria-pressed",b.dataset.t===tab?"true":"false"); });
  $("spells").innerHTML=list.length?[...list].sort(order).map(x=>spellLi(x,tab)).join(""):'<li class="empty">None</li>';
  LASTS=S;
}
export let SPELLTAB="learned", LASTS=null, SEEDTAB="available", PATHTAB="dormant", AATAB="available";

// when an AA was earned (and how) and, if slotted, when it was last slotted
// an AA that is a 2nd+ evolution of an already-evolved AA counts as newly earned on its own row
export function aaIsSecondEvo(name,cut){ const used=new Set(); let res=false;
  app.LOGROWS.slice(0,cut).forEach(r=>String(r.aa||"").split(/;\s*/).forEach(a=>{ const m=a.match(/^(.+?)\s*\((?:evolved version of|evolved from)\s+(.+?)\)/i); if(!m) return;
    const from=m[2].split(/\s*(?:,|\/|\band\b)\s*/i).map(x=>x.trim().toLowerCase()).filter(Boolean);
    if(m[1].trim()===name&&from.every(f=>used.has(f))) res=true; from.forEach(f=>used.add(f)); })); return res; }
export function aaWhen(name,cut){ const chain=aaIsSecondEvo(name,cut)?[name]:aaLineage(name), H=hist(); let ek=null, as=null;
  for(let k=1;k<=cut&&!ek;k++) String(app.LOGROWS[k-1].aa||"").split(/;\s*/).forEach(a=>{ const n=a.replace(/\s*\(.*$/,"").trim(); if(!ek&&chain.includes(n)){ ek=k; as=n; } });
  let sk=null; for(let k=1;k<=cut;k++){ const on=H[k].advanced.items.some(i=>chain.includes(i[0])), was=H[k-1].advanced.items.some(i=>chain.includes(i[0])); if(on&&!was) sk=k; }
  const slotNow=H[cut].advanced.items.some(i=>i[0]===name);
  const how=ek?srcTxt(ek):""; const parts=[];
  if(ek) parts.push(`Earned Ch. ${rowCh(ek)}${as!==name?` as ${as}`:""}${how?`: ${how}`:""}`);
  if(slotNow&&sk) parts.push(`Slotted Ch. ${rowCh(sk)}`);
  return parts; }
// tier shown in AA Info: the Details tab first; otherwise from what earned it —
// a basic path at X = T1, an advanced path at V = T2, an elite path at III = T3; otherwise none shown
export function aaTierInfo(name,cut){ const d=aaTierFromDetails(name); if(d) return d;
  let src=null; for(let k=1;k<=cut&&!src;k++) if(String(app.LOGROWS[k-1].aa||"").split(/;\s*/).some(a=>a.replace(/\s*\(.*$/,"").trim()===name)) src=srcTxt(k);
  const m=String(src||"").match(/^(Path of .+?)\s+(?:[IVX]+\s+through\s+)?([IVX]+)$/); if(!m) return null;
  const t=(hist()[cut].ptypes||{})[m[1]]||(hist()[cut].ptypes||{})[m[1].replace(/^Path of /,"")];
  return t==="B"&&m[2]==="X"?1:t==="A"&&m[2]==="V"?2:t==="E"&&m[2]==="III"?3:null; }
// AA's earned (per the author): every AA in the Unlocked AA's column counts once, except an evolved version of
// an AA that hadn't evolved before (it replaces that AA, so it adds nothing new). A 2nd+ AA evolved from an AA that
// already evolved earlier (e.g. Sleight of Hand from Stealth after Invisible Presence) counts as a new AA too.
// the Unlocked AA's column can list several, split by ";" or "," (a comma inside brackets stays: "(evolved from A, B)")
export const splitAAs=v=>String(v||"").split(/\s*[;,]\s*(?![^()]*\))/);
export function aaEarnedList(cut){ const used=new Set(), out=[];
  app.LOGROWS.slice(0,cut).forEach((r,i)=>splitAAs(r.aa).forEach(a=>{ if(!a.trim()) return; const nm=a.replace(/\s*\(.*$/,"").trim();
    const m=a.match(/\((?:evolved version of|evolved from)\s+(.+?)\)/i); if(!m){ out.push({k:i+1,n:nm}); return; }
    const from=m[1].split(/\s*(?:,|\/|\band\b)\s*/i).map(x=>x.trim().toLowerCase()).filter(Boolean);
    if(from.every(f=>used.has(f))) out.push({k:i+1,n:nm,second:true}); from.forEach(f=>used.add(f)); }));
  return out; }
export function aaEarnedCount(cut){ return aaEarnedList(cut).length; }
// AA evolutions up to this point, from "X (evolved version of Y)" in the Unlocked AA's column; oldest first
export function aaEvolved(cut){ const out=[]; app.LOGROWS.slice(0,cut).forEach((r,i)=>splitAAs(r.aa).forEach(a=>{ const m=a.match(/^(.+?)\s*\((?:evolved version of|evolved from)\s+(.+?)\)/i); if(m) out.push({from:m[2].trim(),to:m[1].trim(),k:i+1}); })); return out; }
// the evolutions that count: only the first from each AA (the author's rule: a second evolution of the same AA, e.g. Stealth → Third Hand
// after Stealth → Invisible Presence, is not counted as an evolution; it still counts as a new AA earned)
export function aaEvolvedCounted(cut){ const seen=new Set(); return aaEvolved(cut).filter(e=>{ const f=e.from.toLowerCase(); if(seen.has(f)) return false; seen.add(f); return true; }); }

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

// start-up: run by main.js once every part is loaded, in the original order
export function init(){
  (function(){ try{ const v=localStorage.getItem("skillTab"); if(["available","unavailable"].includes(v)) SKILLTAB=v; }catch(e){} })();
  document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("#skillTabs button"); if(!b) return;
    e.preventDefault(); SKILLTAB=b.dataset.t; try{ localStorage.setItem("skillTab",SKILLTAB); }catch(e){} render(+sel.value); });
  (function(){ try{ const v=localStorage.getItem("riftTab"); if(["active","completed"].includes(v)) RIFTTAB=v; }catch(e){} })();
  document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("#riftTabs button"); if(!b) return;
    e.preventDefault(); const dd=b.closest("details"); if(dd&&!dd.open) dd.open=true; RIFTTAB=b.dataset.t; try{ localStorage.setItem("riftTab",RIFTTAB); }catch(e){} if(LASTS){ renderDrawers(LASTS); markInfo(); } });
  (function(){ try{ const v=localStorage.getItem("aaTab"); if(["slotted","evolved","available"].includes(v)) AATAB=v; }catch(e){} })();
  document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("#aaTabs button"); if(!b) return;
    e.preventDefault(); const dd=b.closest("details"); if(dd&&!dd.open) dd.open=true; AATAB=b.dataset.t; try{ localStorage.setItem("aaTab",AATAB); }catch(e){} if(LASTS){ renderDrawers(LASTS); markInfo(); } });
  (function(){ try{ const v=localStorage.getItem("pathTab"); if(["dormant","completed","available"].includes(v)) PATHTAB=v; }catch(e){} })();
  document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("#pathTabs button"); if(!b) return;
    e.preventDefault(); const dd=b.closest("details"); if(dd&&!dd.open) dd.open=true; PATHTAB=b.dataset.t; try{ localStorage.setItem("pathTab",PATHTAB); }catch(e){} if(LASTS){ renderDrawers(LASTS); markInfo(); } });
  (function(){ try{ let v=localStorage.getItem("seedTab"); if(v==="unavailable") v="used"; if(["available","used","relinquished"].includes(v)) SEEDTAB=v; }catch(e){} })();
  document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("#seedTabs button"); if(!b) return;
    e.preventDefault(); const dd=b.closest("details"); if(dd&&!dd.open) dd.open=true; SEEDTAB=b.dataset.t; try{ localStorage.setItem("seedTab",SEEDTAB); }catch(e){} if(LASTS){ renderDrawers(LASTS); markInfo(); } });
  (function(){ try{ const v=localStorage.getItem("spellTab"); if(["learned","progress","lost"].includes(v)) SPELLTAB=v; }catch(e){} })();
  document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("#spellTabs button"); if(!b) return;
    e.preventDefault(); const dd=b.closest("details"); if(dd&&!dd.open) dd.open=true; SPELLTAB=b.dataset.t; try{ localStorage.setItem("spellTab",SPELLTAB); }catch(e){} if(LASTS){ renderDrawers(LASTS); markInfo(); } });
  window.addEventListener("resize",()=>alignCols());
  window.addEventListener("resize",()=>{clearTimeout(fitTimer);fitTimer=setTimeout(fitPaths,100)});
  if(document.fonts&&document.fonts.ready) document.fonts.ready.then(()=>fitPaths());
}
