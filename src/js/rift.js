import { splitList } from "./engine.js";
import { $, esc } from "./helpers.js";
import { curCut, rowCh, srcTxt } from "./history.js";
import { markInfo } from "./popups.js";
import { LASTS, renderDrawers } from "./render.js";
import { app } from "./state.js";
// Rift and dungeon paths (SPEC 3.5a): standalone, no path slots; their own drawer and popup.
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

// start-up: run by main.js once every part is loaded, in the original order
export function init(){
  (function(){ try{ const v=localStorage.getItem("riftTab"); if(["active","completed"].includes(v)) RIFTTAB=v; }catch(e){} })();
  document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("#riftTabs button"); if(!b) return;
    e.preventDefault(); const dd=b.closest("details"); if(dd&&!dd.open) dd.open=true; RIFTTAB=b.dataset.t; try{ localStorage.setItem("riftTab",RIFTTAB); }catch(e){} if(LASTS){ renderDrawers(LASTS); markInfo(); } });
}
