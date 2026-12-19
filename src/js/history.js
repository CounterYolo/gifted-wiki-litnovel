import { applyRow, newState, snapshot } from "./engine.js";
import { sel } from "./picker.js";
import { app } from "./state.js";
// The status at each row (hist), the chapter shown (curCut), and small helpers about rows.
    // default: Full
export function hist(){ if(app.HIST&&app.HISTROWS===app.LOGROWS) return app.HIST;
  const S=newState(); app.HIST=[snapshot(S)]; app.LOGROWS.forEach(r=>{ applyRow(S,r); app.HIST.push(snapshot(S)); }); app.HISTROWS=app.LOGROWS; return app.HIST; }
export let CUT_OVERRIDE=null;
export function setCutOverride(k){ CUT_OVERRIDE=k; }
export const curCut=()=>{ if(CUT_OVERRIDE!=null) return CUT_OVERRIDE; const P=app.POINTS[+sel.value]; return P?P.cut:app.LOGROWS.length; };
export const rowCh=k=>app.LOGROWS[k-1]?.ch;
export const srcTxt=k=>{ const r=app.LOGROWS[k-1]; if(!r) return ""; const t=String(r.text||"").replace(/\s*\((\d+) tiers? earned\)/,""); return /status screen/i.test(r.status||"")&&!t?"status screen":t; };
export const isScreenRow=k=>/(^|;)\s*status screen/i.test(app.LOGROWS[k-1]?.status||"");
