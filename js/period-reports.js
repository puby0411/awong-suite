/* CWRVC Suite — © AJWONG. All rights reserved. */
// Period-based reports (monthly · quarterly · annual · date range) for Office Supplies, Assets and HR
const SUP_REP_TABS=[['inventory','Monthly Inventory'],['dept','Consumption by Department'],['deliveries','Deliveries'],['period','Any Period: Movement'],['pdept','Any Period: Consumption']];
function supPeriodData(k,P){
  const items=list('items').filter(it=>!UI.f.ppSupCat||it.category===UI.f.ppSupCat);
  if(k==='period'){const rows=items.map(it=>{const E=stockOf(it.id).entries;let bq=0,bv=0,eq=0,ev=0;const m={DR:[0,0],MRIS:[0,0],ADJ:[0,0]};
      for(const e of E){if(e.t.date<P.from){bq=e.bal;bv=e.val}if(e.t.date<=P.to){eq=e.bal;ev=e.val}if(inPeriod(e.t.date,P)){const x=m[e.t.type]||m.ADJ;x[0]+=e.q;x[1]+=e.amt}}
      return [it.code||'',it.name,it.category||'',it.unit||'',bq,bv,m.DR[0],m.DR[1],-m.MRIS[0],-m.MRIS[1],m.ADJ[0],m.ADJ[1],eq,ev]}).filter(r=>r.slice(4).some(v=>Math.abs(v)>1e-9)).sort((a,b)=>a[2].localeCompare(b[2])||a[1].localeCompare(b[1]));
    return {cols:[{h:'Code'},{h:'Item',w:30},{h:'Category',w:18},{h:'Unit'},{h:'Beg. qty',n:1},{h:'Beg. value',n:1,peso:1},{h:'DR qty',n:1},{h:'DR value',n:1,peso:1},{h:'MRIS qty',n:1},{h:'MRIS value',n:1,peso:1},{h:'ADJ qty',n:1},{h:'ADJ value',n:1,peso:1},{h:'End qty',n:1},{h:'End value',n:1,peso:1}],rows,totals:['Total','','','','',sumCol(rows,5),'',sumCol(rows,7),'',sumCol(rows,9),'',sumCol(rows,11),'',sumCol(rows,13)]}}
  if(k==='pdept'){const {LA}=ledger();const g={};for(const t of txnsSorted())if(t.type==='MRIS'&&inPeriod(t.date,P))(t.lines||[]).forEach((ln,i)=>{const it=DB.c.items[ln.itemId];if(!it||(UI.f.ppSupCat&&it.category!==UI.f.ppSupCat))return;const key=(t.dept||'—')+'|'+ln.itemId;const r=g[key]=g[key]||[t.dept||'—',it.name,it.unit||'',0,0];r[3]+=Math.abs(+ln.qty||0);r[4]+=Math.abs(LA[t.id]?.[i]||0)});
    const rows=Object.values(g).sort((a,b)=>a[0].localeCompare(b[0])||b[4]-a[4]);return {cols:[{h:'Department',w:22},{h:'Item',w:30},{h:'Unit'},{h:'Qty issued',n:1},{h:'Amount',n:1,peso:1}],rows,totals:['Total','','',sumCol(rows,3),sumCol(rows,4)]}}
}
function supPeriod(k){
  const P=periodOf('ppSup'),D=supPeriodData(k,P);
  return `${head('Inventory Reports',esc(curBrLabel()))}<div class="tabs">${SUP_REP_TABS.map(([kk,l])=>`<a href="#/supplies/reports/${kk}" class="${k===kk?'on':''}">${l}</a>`).join('')}</div>
  <div class="toolbar">${periodPicker('ppSup')}<div class="field"><label>Category</label><select data-bind="ppSupCat" data-rr>${opts(DB.settings.categories,UI.f.ppSupCat||'','All categories')}</select></div><span class="spacer"></span><button class="btn" data-act="supPX" data-k="${k}">⬇ Excel</button><button class="btn" data-act="supPP" data-k="${k}">🖨 Print</button></div>
  <h3>${k==='period'?'Inventory movement':'Consumption by department & item'} <span class="small muted">· ${esc(P.label)}</span></h3>
  ${k==='period'?'<div class="formula">Beginning + DR − MRIS ± ADJ = Ending (weighted-average cost)</div>':''}${rptTable('supPRpt',D.cols,D.rows,D.totals)}`;
}
/* Assets: activity and depreciation for a period */
function faPeriodData(P){
  const before=addDays(P.from,-1);const arr=assets();const g={};
  for(const a of arr){const key=a.category||'—';const r=g[key]=g[key]||[key,0,0,0,0,0,0,0];const d0=dep(a,before),d1=dep(a,P.to);
    if(a.dateAcquired<P.from&&!(a.status==='Disposed'&&a.disposedDate&&a.disposedDate<P.from))r[1]+=+a.cost||0;
    if(inPeriod(a.dateAcquired,P)){r[2]+=+a.cost||0;r[3]++}
    if(a.status==='Disposed'&&inPeriod(a.disposedDate,P)&&a.dateAcquired<=P.to){r[4]+=+a.cost||0}
    r[5]+=Math.max(0,d1.acc-d0.acc);if(!(a.status==='Disposed'&&a.disposedDate&&a.disposedDate<=P.to)&&a.dateAcquired<=P.to){r[6]+=d1.acc;r[7]+=d1.nbv}}
  const rows=Object.values(g).filter(r=>r.slice(1).some(v=>v)).sort((a,b)=>a[0].localeCompare(b[0]));
  return {cols:[{h:'Category',w:28},{h:'Cost, beginning',n:1,peso:1},{h:'Acquisitions',n:1,peso:1},{h:'No. acquired',n:1},{h:'Disposals (cost)',n:1,peso:1},{h:'Depreciation for period',n:1,peso:1},{h:'Accum. depreciation, end',n:1,peso:1},{h:'Net book value, end',n:1,peso:1}],rows,totals:['Total',...[1,2,3,4,5,6,7].map(i=>sumCol(rows,i))]};
}
function faPeriodSection(){
  const P=periodOf('ppFa'),D=faPeriodData(P);
  return `<div class="card mt"><h3 style="margin-top:0">Asset activity & depreciation for a period</h3><div class="toolbar">${periodPicker('ppFa')}<span class="spacer"></span><button class="btn" data-act="faPX">⬇ Excel</button><button class="btn" data-act="faPP">🖨 Print</button></div>
  <p class="small muted">${esc(P.label)} · ${esc(curBrLabel())} · straight-line, by category</p>${rptTable('faPRpt',D.cols,D.rows,D.totals)}</div>`;
}
Object.assign(ACT,{
  supPX(el){const k=el.dataset.k,P=periodOf('ppSup'),D=supPeriodData(k,P),t=k==='period'?'Inventory Movement':'Consumption by Department';rptExport(t,t,P,D.cols,D.rows,D.totals)},
  supPP(el){const k=el.dataset.k;rptPrint(k==='period'?'Inventory Movement':'Consumption by Department',periodOf('ppSup'),'supPRpt',true)},
  faPX(){const P=periodOf('ppFa'),D=faPeriodData(P);rptExport('Asset Activity','Asset Activity & Depreciation',P,D.cols,D.rows,D.totals)},
  faPP(){rptPrint('Asset Activity & Depreciation',periodOf('ppFa'),'faPRpt',true)},
  hrRemitPrint(){rptPrint('Contributions & Withholding Tax',periodOf('hrr'),'remitTbl',true)}
});
