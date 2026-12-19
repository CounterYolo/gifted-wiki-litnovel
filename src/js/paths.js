import { aaPct } from "./aas.js";
import { hi } from "./compare.js";
import { MAX_TIER, RENAME_RE, REWARD_BASES, ROMANS, baseType, keptRow, pathMax, pathName, splitList } from "./engine.js";
import { $, esc, fmtN, sgn } from "./helpers.js";
import { curCut, hist, rowCh, srcTxt } from "./history.js";
import { causeRow, markInfo, ownTxt, prog, reEsc2, rewardText } from "./popups.js";
import { LASTS, fill, li, renderDrawers } from "./render.js";
import { app } from "./state.js";
// Paths (SPEC 3): path type tags and colours, the step-reward split, renamed paths, the path popup.
// Talented/Gifted bonus in force just before row k
export const bonusAt=k=>{ const B=hist()[k-1], g=B&&B.advanced.items.find(a=>/^(gifted|talented)$/i.test(a[0])); return g?{n:g[0],v:g[1],pct:aaPct(g[0],g[1])||0}:{n:null,v:null,pct:0}; };
export const fmt2=x=>+(+x).toFixed(2);
export const splitTxt=(base,b)=>{ const add=base*b.pct/100, tot=base+add, fl=Math.floor(tot+1e-9);
  return b.pct?`${base} base + ${fmt2(add)} (${esc(b.n)} ${b.v}, +${b.pct}%) = ${fmt2(tot)}${Math.abs(fl-tot)>1e-9?" → "+fl:""}`:`${base} base (no Talented/Gifted bonus yet)`; };
export const inferBase=(N,pct)=>{ if(!pct) return null; for(const b of REWARD_BASES) if(b<N&&Math.floor(b*(100+pct)/100+1e-9)===N) return b; return null; };
// an explicit "+N" reward split into the usual base and the Talented/Gifted part
export function rewardSplit(k,path,N){ const b=bonusAt(k);
  if(/Exceptionalism/i.test(path)) return {full:`reward +${N}`,short:""};
  const base=inferBase(N,b.pct);
  if(base!=null){ const add=fmt2(base*b.pct/100); return {full:`reward +${N} = ${splitTxt(base,b)}`,short:`${base} base + ${add} ${b.n}`}; }
  // the sheet's number is the base; Talented/Gifted adds on top of it
  if(b.pct){ const tot=Math.floor(N*(100+b.pct)/100+1e-9); return {full:`reward +${tot} = ${splitTxt(N,b)}`,short:`${N} base + ${tot-N} ${b.n} = ${tot}`,tot}; }
  return {full:`reward +${N} (no Talented/Gifted bonus yet)`,short:""}; }
// steps a "+N" reward really gave: N if it already includes the bonus (it splits into a usual base), else N plus the bonus
export function rewardSteps(k,path,N){ const b=bonusAt(k); if(/Exceptionalism/i.test(path)||!b.pct) return {n:N,bonus:0,bn:b.n};
  const base=inferBase(N,b.pct); if(base!=null) return {n:N,bonus:N-base,bn:b.n};
  const tot=Math.floor(N*(100+b.pct)/100+1e-9); return {n:tot,bonus:tot-N,bn:b.n}; }
// renamed paths ("Renamed: Path of A to Path of B" in Status Changes): the popup of B also covers the rows from when it was called A
export let PATH_AL=null, PATH_ALROWS=null, PATH_H={};
export function pathAliases(n){ if(PATH_ALROWS!==app.LOGROWS){ PATH_AL={}; PATH_H={}; PATH_ALROWS=app.LOGROWS;
    app.LOGROWS.forEach((r,i)=>splitList(r.status).forEach(x=>{ const m=x.match(RENAME_RE), a=m&&pathName(m[1].trim()), b=m&&pathName(m[2].trim());
      if(a&&b) PATH_AL[b.name]={k:i+1,old:[a.name,...((PATH_AL[a.name]||{}).old||[])]}; })); }
  return (PATH_AL[n]||{}).old||[]; }
export const pathRenameRow=n=>{ pathAliases(n); return (PATH_AL[n]||{}).k||null; };
export const pathRe=n=>"(?:"+[n,...pathAliases(n)].map(reEsc2).join("|")+")";
// the history with the old names shown under the new one (only for a renamed path's own popup)
export function pathHist(name){ const al=pathAliases(name), H=hist(); if(!al.length) return H; if(PATH_H[name]&&PATH_H[name].src===H) return PATH_H[name].h;
  const f=x=>al.includes(x)?name:x, ren=o=>{ if(!o) return o; const r={}; for(const k in o) r[f(k)]=o[k]; return r; };
  const h=H.map(D=>({...D,psteps:ren(D.psteps),ptiers:ren(D.ptiers),ptypes:ren(D.ptypes),paths:{...D.paths,items:D.paths.items.map(x=>[f(x[0]),...x.slice(1)])},dormant:D.dormant.map(f),available:D.available.map(f),completed:(D.completed||[]).map(f)}));
  PATH_H[name]={src:H,h}; return h; }
export const pathState=(S,n)=>S.paths.items.some(x=>x[0]===n)?"active":S.completed.includes(n)?"completed":S.dormant.includes(n)?"dormant":S.available.includes(n)?"available":null;
// where a step change for a path came from: its own tier row or reward, a status screen, or just a progress reading
export function stepFrom(k,name,d,from){ const H=pathHist(name), a=pathState(H[k-1],name), b=pathState(H[k],name);
  if(a==="active"&&(b==="dormant"||b==="available")&&!(d>0)) return b==="dormant"?"loss when made dormant":"loss when unslotted";
  const r=app.LOGROWS[k-1];
  // what earned the steps, from a note that chapter: "Path of X steps from: …"
  const re=new RegExp("Path of "+pathRe(name)+" steps from:\\s*([^;]+)","i");
  // the note on the rows of this step change first (several step changes in one chapter can have different causes), then anywhere that chapter
  for(let j=k;j>(from??k-1)&&j>=1&&app.LOGROWS[j-1].ch===r.ch;j--){ const m=String(app.LOGROWS[j-1].notes||"").match(re); if(m) return m[1].trim(); }   // only this chapter's rows: an older chapter's note is not this change's cause
  for(const q of app.LOGROWS) if(q.ch===r.ch){ const m=String(q.notes||"").match(re); if(m) return m[1].trim(); }
  return null; }
// the row that records a path's tier being earned ("Path of X III (1 tier earned)"); the tier may first show up on another row that chapter
export function tierRow(k,name,to){ const ch=app.LOGROWS[k-1].ch, re=new RegExp("^Path of "+pathRe(name)+" (?:[IVX]+ through )?"+ROMANS[to]+"(?=\\s|\\(|$)");
  let best=null; app.LOGROWS.forEach((q,i)=>{ if(q.ch===ch&&re.test(q.text||"")&&(best==null||Math.abs(i+1-k)<Math.abs(best-k))) best=i+1; }); return best??k; }
export function pathAchievements(name,cut){ const out=[], isDone=t=>/^Path of (.+?) (?:[IVX]+ through )?(X|V|III)(?=\s|\(|$)/.exec(t||"");
  for(let k=1;k<=cut;k++){ const r=app.LOGROWS[k-1]; if(!/^y/i.test(r.ach||"")||!/\bcomplete\b/i.test(r.text||"")||/placeholder|combined line/i.test(r.text||"")) continue;
    for(let j=k-1;j>=1&&app.LOGROWS[j-1].ch===r.ch;j--){ const m=isDone(app.LOGROWS[j-1].text); if(!m) continue;
      const pn=m[1].trim(), ty=(hist()[j].ptypes||{})[pn]||"", need=/basic/i.test(r.text)?"B":/advanced/i.test(r.text)?"A":/elite/i.test(r.text)?"E":null;
      const full=(ty[0]==="B"&&m[2]==="X")||(ty[0]==="A"&&m[2]==="V")||(ty[0]==="E"&&m[2]==="III"); if(!full) continue;
      if(need&&ty[0]!==need) continue;
      if(pn===name) out.push({k,text:r.text,rew:[r.paths&&("Unlocked: "+r.paths),r.other].filter(Boolean).join("; ")}); break; } }
  return out; }
// what unlocked a path: the row that lists it as a reward / unlock. A path that only appears in a status line has no known cause.
export function unlockSrc(k,name){ if(!app.LOGROWS[k-1]) return ""; const re=new RegExp("Path of "+pathRe(name)+"(?![\\w-])","i"), c=causeRow(k,re);
  return app.LOGROWS[c-1]&&re.test(ownTxt(app.LOGROWS[c-1]))?": "+esc(srcTxt(c)):""; }
export function infoAvailable(name,cut){ const H=pathHist(name); let k0=null; for(let k=1;k<=cut;k++) if(pathState(H[k],name)){ k0=k; break; }
  const ev=[]; for(let k=k0+1;k<=cut;k++){ const a=pathState(H[k-1],name), b=pathState(H[k],name); if(a!==b) ev.push(`<dt>${b==="active"?"Slotted":"Unslotted"}</dt><dd>Ch. ${rowCh(k)}${b==="available"?": before reaching tier I, so back to Available":""}</dd>`); }
  return `<div class="ifhead"><b>Path of ${esc(name)}</b> ${tagHTML(name)}</div>
    <dl class="ifdl"><dt>Unlocked</dt><dd>Ch. ${rowCh(k0)}${unlockSrc(k0,name)}</dd>${ev.join("")}</dl>`; }
// the path popup (SPEC 3.6), built from the pieces below
export function infoPath(name,cut){ const H=pathHist(name), D=H[cut], get=S=>{ const v=(S.psteps||{})[name]; return v==null?null:v; };
  if(pathState(D,name)==="available") return infoAvailable(name,cut);
  const tiers=pathTierRows(name,cut,H), firstK=pathFirstRow(name,cut,H), rows=pathStepChanges(name,cut,H), stepInfo=pathStepSources(name,H,firstK);
  const t=(D.ptiers||{})[name]||0, cur=[name,ROMANS[t]||null,get(D)], st=pathState(D,name);
  const evs=pathEvents(name,cut,H);
  // a slot change: the row about this path, else just where the sheet records the change
  // completing = reaching the last tier; slot changes are just when they happened
  const isClosed=k=>(H[k].closed||[]).includes(name);
  const evSrc=e=>{ if(e.b!=="completed"||isClosed(e.k)) return ""; const kt=tierRow(e.k,name,(H[e.k].ptiers||{})[name]); return `: reached tier ${ROMANS[(H[e.k].ptiers||{})[name]]}`+(kt!==e.k?` (final steps from ${srcTxt(e.k)})`:""); };
  let wasOn=false; const evTxt=e=>{ const t=e.b==="completed"?(isClosed(e.k)?"Closed: class gained before it was completed":"Completed"):e.b==="active"?(wasOn?"Made active again":"Made active"):"Made dormant"; if(e.b==="active") wasOn=true; return t; };
  return `<div class="ifhead"><b>Path of ${esc(name)}</b> ${tagHTML(name)}<span class="num">${cur[1]?`<span class="iftier">${cur[1]}</span>`:""}${(cur[2]??0).toLocaleString()}</span></div>
    ${/Completionist/.test(name)?`<p>Earns steps whenever another path is completed: <b>10</b> per basic, <b>20</b> per advanced, <b>40</b> per elite, plus the Talented/Gifted bonus at that moment, rounded down. Choose-a-path rewards spent on it also get the bonus. Rift &amp; dungeon paths give none. The brackets after the steps show how much of that number the bonus added.</p>`:""}
    <dl class="ifdl"><dt>Now</dt><dd>${st==="active"?"Active":st==="completed"?(isClosed(cut)?"Closed (class gained before it was completed)":"Completed"):st==="dormant"?"Dormant (not slotted)":"Available, not started"}${t?` at tier ${ROMANS[t]}`:""}</dd>
      <dt>Unlocked</dt><dd>Ch. ${rowCh(firstK)}${unlockSrc(firstK,name)}${pathAliases(name).length?` (as Path of ${esc(pathAliases(name)[pathAliases(name).length-1])})`:""}</dd>
      ${(k=>k&&k<=cut?`<dt>Renamed</dt><dd>Ch. ${rowCh(k)}: from Path of ${esc(pathAliases(name)[0])} (${esc(srcTxt(k))})</dd>`:"")(pathRenameRow(name))}
      ${evs.map(e=>`<dt>${evTxt(e)}</dt><dd>Ch. ${rowCh(e.k)}${esc(evSrc(e))}${e.b==="dormant"&&keptRow(e.k,name)?` (steps kept at ${((H[e.k].psteps||{})[name]??0).toLocaleString()})`:""}</dd>`).join("")}
</dl>
    ${tiers.length?`<table class="iftab"><thead><tr><th>Ch.</th><th>Tier</th><th>Rewards</th></tr></thead><tbody>${tiers.map(t=>`<tr><td>${rowCh(t.k)}</td><td class="nw">${t.from+1<t.to?ROMANS[t.from+1]+"–":""}${ROMANS[t.to]}</td><td>${esc(t.rew)||'<span class="muted">—</span>'}</td></tr>`).join("")}</tbody></table>`:""}
    ${prog(`<table class="iftab"><thead><tr><th>Ch.</th><th>Steps from</th><th>Steps</th><th>Total</th><th>Tier</th></tr></thead><tbody>${(()=>{ let tPrev=(H[rows[0]?.from??0]?.ptiers||{})[name]||0; return rows.map((x,i)=>{
      // a tier can be recorded a row or two after the steps that reached it: look up to the next steps change
      const end=i+1<rows.length?rows[i+1].k-1:cut, ta=tPrev, tb=Math.max(ta,(H[end].ptiers||{})[name]||0), its=stepInfo(x); tPrev=tb;
      // several sources in one chapter: one line each; the chapter, total and tier go on the last line
      let run=x.total-its.reduce((a,it)=>a+(it.n||0),0);   // each line shows the total after its own addition
      return its.map((it,j)=>{ const last=j===its.length-1; run+=it.n||0;
        return `<tr${j?' class="ifsub"':""}><td>${j?"":rowCh(x.k)}</td><td>${it.src}</td><td class="num stp"><span class="nw">${it.n==null?"":sgn(it.n)}</span>${it.bonus?` <span class="muted bon">(${esc(it.bn)} added ${it.bonus.toLocaleString()})</span>`:it.nob?` <span class="warn bon">(no ${esc(it.bn)} bonus in the sheet's total)</span>`:""}</td><td class="num">${it.n==null?"":(last?x.total:run).toLocaleString()}</td><td class="nw">${last&&tb>ta?"→ "+(tb-ta>1?ROMANS[ta+1]+"–":"")+ROMANS[tb]:""}</td></tr>`; }).join(""); }).join(""); })()}</tbody></table>`)}`; }

// tiers reached: [{k, from, to, rew}] (the row that records each tier, and its rewards without other paths' Completionist / Exceptionalism steps)
function pathTierRows(name,cut,H){
  const tiers=[]; for(let k=1;k<=cut;k++){ const a=(H[k-1].ptiers||{})[name]||0, b=(H[k].ptiers||{})[name]||0; if(b>a){ const kt=tierRow(k,name,b), r=app.LOGROWS[kt-1];
    const oth=String(r.other||"").split(/,\s*(?![^()]*\))/).filter(x=>{ const m=x.match(/^Path of (the Completionist|Exceptionalism) \+\d+/i); return !(m&&m[1].toLowerCase()!==name.toLowerCase()); }).join(", ")
      .replace(/Path of ([^,;+]+?) \+(\d+)/g,(m0,p,n)=>{ const sp=rewardSplit(kt,p.trim(),+n).short; return sp?`${m0} (${sp})`:m0; });
    tiers.push({k:kt,from:a,to:b,rew:rewardText(r,oth,cut)}); } }
  return tiers; }
// the first row the path appears on (it can be unlocked and completed in one row)
function pathFirstRow(name,cut,H){
  for(let k=1;k<=cut;k++) if([...H[k].paths.items.map(x=>x[0]),...H[k].dormant,...H[k].available,...(H[k].completed||[])].includes(name)) return k; return null;
}
// each change of the step count: [{k, d, total, from}]; changes noted as "gained all at once" in one chapter are merged
function pathStepChanges(name,cut,H){ const get=S=>{ const v=(S.psteps||{})[name]; return v==null?null:v; };
  // steps: where each increase came from (the sheet may record several completions' steps on one later row)
  const rows=[]; let prev=null, prevK=0;
  for(let k=1;k<=cut;k++){ const v=get(H[k]); if(v==null) continue;
    if(prev==null){ if(v>0) rows.push({k,d:v,total:v,from:prevK}); prev=v; prevK=k; continue; }
    if(v!==prev){ rows.push({k,d:v-prev,total:v,from:prevK}); prevK=k; } prev=v; }
  // steps gained all at once but recorded over several tier rows ("Path of X steps gained all at once" in that chapter's Notes): one line
  const onceRe=new RegExp("Path of "+pathRe(name)+" steps gained all at once","i"), once=k=>app.LOGROWS.some(q=>q.ch===app.LOGROWS[k-1].ch&&onceRe.test(String(q.notes||"")));
  for(let i=rows.length-1;i>0;i--){ const x=rows[i-1], y=rows[i];
    if(rowCh(x.k)!==rowCh(y.k)||!(x.d>0&&y.d>0)||!once(y.k)) continue;
    const sx=stepFrom(x.k,name,x.d,x.from), sy=stepFrom(y.k,name,y.d,y.from);
    if(sx&&sx===sy) rows.splice(i-1,2,{k:y.k,d:x.d+y.d,total:y.total,from:x.from}); }
  return rows; }
// stepInfo(change): its sources, one line each [{src (html), n, bonus, bn, nob}]
function pathStepSources(name,H,firstK){
  const reEsc=x=>x.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
  // what a row adds to this path that the sheet can explain: an explicit "+N" reward, or (Completionist / Exceptionalism) a completed path.
  // Each part: n = steps, bonus = the Talented/Gifted part of n (0 if none), label = where it came from
  const calcRow=k=>{ const r=app.LOGROWS[k-1], B=H[k-1], out=[];
    const done=String(r.text||"").match(/^Path of (.+?) (?:[IVX]+ through )?(X|V|III)(?=\s|\(|$)/), pn=done&&done[1].trim(), pt=pn&&((B.ptypes||{})[pn]||(H[k].ptypes||{})[pn]);   // a path unlocked and completed on the same row: take its type from after the row
    const isDone=done&&pn!==name&&/Completionist|Exceptionalism/.test(name);
    const rew=String(r.other||"").match(new RegExp("Path of "+pathRe(name)+" \\+(\\d+)","i"));
    if(rew){ let rs=rewardSteps(k,name,+rew[1]); const dRow=((H[k].psteps||{})[name]??0)-((H[k-1].psteps||{})[name]??0);
      // the sheet's own total for this row only rose by the bare number: show that, and say the bonus isn't in it
      const fullMax={B:10000,A:1000,E:500}[String((H[k].ptypes||{})[name]||"B")[0]], capped=((H[k].psteps||{})[name]??0)>=fullMax;
      if(rs.n>dRow&&+rew[1]<=dRow&&!capped) rs={n:+rew[1],bonus:0,bn:rs.bn,nob:true};
      out.push({n:rs.n,bonus:rs.bonus,bn:rs.bn,nob:rs.nob,label:isDone?`Path of ${pn} ${done[2]} completed`:srcTxt(k),done:isDone}); return out; }
    const base=done&&pn!==name?(done[2]==="X"?10:done[2]==="V"&&/^A/.test(pt||"")?20:done[2]==="III"&&/^E/.test(pt||"")?40:null):null;
    if(base&&/Completionist/.test(name)){ const b=bonusAt(k), n=Math.floor(base*(100+b.pct)/100+1e-9); out.push({n,bonus:n-base,bn:b.n,label:`Path of ${pn} ${done[2]} completed`,done:true}); }
    if(base&&/Exceptionalism/.test(name)) out.push({n:base/2+(base===40?-5:0),bonus:0,label:`Path of ${pn} ${done[2]} completed`,done:true});
    return out; };
  // one steps-table row: where the steps came from, and the Talented/Gifted part
  // one steps change, split into its sources: [{src (html), n, bonus, bn, nob}] — each source gets its own line in the table
  const stepInfo=x=>{ const parts=[]; for(let k=Math.max(x.from+1,firstK||1);k<=x.k;k++) calcRow(k).forEach(c=>parts.push(c));
    const sum=parts.reduce((a,c)=>a+c.n,0), left=x.d-sum, items=[], dn=parts.filter(c=>c.done), other=parts.filter(c=>!c.done);
    if(dn.length){ const b=dn.filter(c=>c.bonus).pop()||{};
      items.push({src:esc(dn.length===1?dn[0].label:`${dn.length} paths completed (${dn.map(c=>c.label.replace(/^Path of (the )?/i,"").replace(/ completed$/,"")).join(", ")})`),n:dn.reduce((a,c)=>a+c.n,0),bonus:dn.reduce((a,c)=>a+c.bonus,0),bn:b.bn}); }
    other.forEach(c=>items.push({src:esc(c.label),n:c.n,bonus:c.bonus,bn:c.bn,nob:c.nob}));
    // Completionist / Exceptionalism: when the sheet's total is a little under the worked-out gain, go with the sheet (the bonus was smaller)
    if(left<0&&dn.length&&/Completionist|Exceptionalism/.test(name)){ const it=items[0], c=dn[dn.length-1]; const cut2=Math.min(-left,c.bonus);
      if(cut2===-left){ it.n+=left; it.bonus=Math.max(0,(it.bonus||0)+left); return items; } }
    const full={B:10000,A:1000,E:500}[String((H[x.k].ptypes||{})[name]||"B")[0]];
    // a reward that goes past the path's maximum just completes it: show the reward in full, no extra line
    if(left<0&&x.total===full&&parts.length) return items;
    if(left){ const o=parts.length&&left<0&&/Completionist|Exceptionalism/.test(name)?null:stepFrom(x.k,name,left,x.from);
      // a note can list several causes, split by " / ", each with an amount "(+100)"; one without an amount gets the rest
      const its=o&&left>0?o.split(/\s+\/\s+/).map(t=>{ const m=t.match(/^(.*?)\s*\(\+([\d,]+)\)$/); return m?{t:m[1],n:+m[2].replace(/,/g,"")}:{t,n:null}; }):null;
      if(its&&its.length>1){ const fixed=its.reduce((a,i)=>a+(i.n||0),0), rest=its.filter(i=>i.n==null);
        its.forEach(i=>{ if(i.n==null) i.n=rest.length===1?left-fixed:null; });
        its.forEach(i=>items.push({src:esc(i.t),n:i.n}));
        if(rest.length!==1&&fixed!==left) items.push({src:`<span class="warn">the listed amounts don't add up to ${sgn(left)}</span>`,n:null}); }
      else { const before=o&&/\s*\(before [^)]*\)$/i.test(o), txt=o&&o.replace(/\s*\(before [^)]*\)$/i,"");
        // "(before …)" at the end of a cause puts it ahead of the rewards in that chapter
        items[before?"unshift":"push"]({src:o?(/^loss when /.test(txt)?`<span class="muted">${esc(txt)}</span>`:esc(txt)):left<0?`<span class="warn">the sheet's total drops by ${-left} here</span>`:`<span class="muted">unspecified progression</span>`,n:left}); } }
    return items; };
  return stepInfo; }
// state changes worth listing: made active / again, made dormant (not before first made active), completed or closed
function pathEvents(name,cut,H){
  const evs=[]; for(let k=1;k<=cut;k++){ const a=pathState(H[k-1],name), b=pathState(H[k],name); if(b&&a!==b&&b!=="available") evs.push({k,a,b}); }
  { let on=false; const keep=[]; evs.forEach(e=>{ if(e.b==="active") on=true; if(e.b==="dormant"&&!on) return; keep.push(e); }); evs.splice(0,evs.length,...keep); }
  return evs; }
export const ptOf=n=>app.CUR_PT[n]||"B";
export const pathType=n=>{const p=ptOf(n); return p.endsWith("-M")?"M":p;};
export const colorOf=n=>"t"+({B:1,A:3,E:4}[baseType(ptOf(n))]||1);
export const tagHTML=n=>`<span class="ptype ${colorOf(n)}">(${esc(ptOf(n))})</span>`;

// Active Paths (SPEC 3.4): elite first, then advanced, basic, mutated; then highest tier, most steps. Each row has the three bar styles; CSS shows the chosen one.
export function renderActivePaths(D){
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
}

// the Non-Active Paths drawer (SPEC 3.5): tabs Dormant, Completed, Available; rows show the chapter each path went into that state
export let PATHTAB="dormant";
export function renderNonActivePaths(S){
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
}

// start-up: run by main.js once every part is loaded, in the original order (was part of render.js start-up)
export function init(){
  (function(){ try{ const v=localStorage.getItem("pathTab"); if(["dormant","completed","available"].includes(v)) PATHTAB=v; }catch(e){} })();
  document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("#pathTabs button"); if(!b) return;
    e.preventDefault(); const dd=b.closest("details"); if(dd&&!dd.open) dd.open=true; PATHTAB=b.dataset.t; try{ localStorage.setItem("pathTab",PATHTAB); }catch(e){} if(LASTS){ renderDrawers(LASTS); markInfo(); } });
}
