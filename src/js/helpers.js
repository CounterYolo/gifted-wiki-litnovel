// ============================================

export const $=id=>document.getElementById(id);
// shown text: tier ranges read "I-X", not "I through X" (display only: the sheet's wording is unchanged)
export const esc=s=>String(s).replace(/\b([IVX]+) through ([IVX]+)\b/g,"$1-$2").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
// Five-step grade scale shared by paths, classes, affinities, aether body and skills
export const GRADE_TIER={Basic:1,Minor:1,Weak:1,Lesser:2,Adept:2,Moderate:2,Greater:3,Advanced:3,Strong:3,Superior:4,Elite:4,Potent:4,Exalted:5,Master:5,Perfect:5};
export const tierOf=g=>GRADE_TIER[g]||1;
export const chip=(g)=>g?`<span class="chip t${tierOf(g)}">${esc(g)}</span>`:"";
// "+" after a number that is only a minimum: it hangs in the space to the right, so the number stays lined up with the rest
export const VPLUS='<span class="vplus">+</span>';
export const row=(label,val,grade,extra,pre)=>`<div class="row"><span class="name"><span class="nm">${esc(label)}</span>${chip(grade)}</span><span class="v">${pre||""}${val==null?"":esc(val)}${extra||""}</span></div>`;
// Aether Core capacity in Base Minor Cores, from the table in "How the numbers work":
// each core type is 5x the one before; ratings 100/140/170/190/200 = 1/2/3/4/5x the type's base, linear between those points.
export const CORE_TYPES=["Minor","Lesser","Greater","Superior","Exalted"], CORE_PTS=[[100,1],[140,2],[170,3],[190,4],[200,5]];
// Aether Channels are assumed to scale the same way, in Base Weak Channels (BWC): Weak 100 = 1, grades Weak→Perfect.
export const CHAN_TYPES=["Weak","Moderate","Strong","Potent","Perfect"];
export function bwcOf(g,v){ const t=CHAN_TYPES.indexOf(String(g||"").trim()); return t<0?null:bmcOf(CORE_TYPES[t],v); }
export function bmcOf(g,v){ const t=CORE_TYPES.indexOf(String(g||"").trim()); if(t<0||v==null||v===""||!isFinite(+v)) return null; v=+v;
  let f=v<=100?v/100:5; for(let k=1;k<CORE_PTS.length;k++){ const [a,x]=CORE_PTS[k-1],[b,y]=CORE_PTS[k]; if(v>=a&&v<=b){ f=x+(v-a)/(b-a)*(y-x); break; } }
  return Math.pow(5,t)*f; }
// BMC shown with 3 decimals below 10, 2 below 100, 1 below 1,000, none from 1,000 up; always rounded down
export function fmtBmc(b){ const d=b<10?3:b<100?2:b<1000?1:0, f=10**d, v=Math.floor(b*f+1e-7)/f;
  return v.toLocaleString(undefined,{minimumFractionDigits:0,maximumFractionDigits:d}); }
export const fmtN=(c,m,p)=>`${c.toLocaleString()}${p?"+":""}/${m.toLocaleString()}`;
export function fmtAge(a){
  if(a==null) return "";
  if(Math.abs(a)<0.01) return "Newborn";
  const mo=Math.round(Math.abs(a)*12);
  if(a<0) return `Unborn · ${mo} month${mo===1?"":"s"} before birth`;
  const y=Math.floor(mo/12), m=mo%12;
  return `Age ${y?y+" yr"+(y>1?"s":""):""}${y&&m?" ":""}${m?m+" mo":""}`;
}

export function parseCSV(text){
  const out=[]; let rowA=[], f="", q=false;
  for(let i=0;i<text.length;i++){ const c=text[i];
    if(q){ if(c=='"'){ if(text[i+1]=='"'){f+='"';i++;} else q=false; } else f+=c; }
    else if(c=='"') q=true; else if(c==','){rowA.push(f);f="";}
    else if(c=='\n'||c=='\r'){ if(c=='\r'&&text[i+1]=='\n') i++; rowA.push(f); out.push(rowA); rowA=[]; f=""; }
    else f+=c; }
  if(f!==""||rowA.length){rowA.push(f);out.push(rowA);}
  return out;
}
export const isNum=v=>typeof v==="number"&&!isNaN(v);
   // set while building a comparison column's details panel
export const sgn=n=>(n>0?"+":"")+n.toLocaleString();
