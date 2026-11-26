/* CWRVC Hub — © AJWONG. All rights reserved. */
// Excel export
/* ============================ 9) EXCEL EXPORT ============================ */
async function xlsxExport(filename,sheets){
  try{
    await loadScript('https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js');
    const wb=XLSX.utils.book_new();
    for(const s of sheets){const ws=XLSX.utils.aoa_to_sheet(s.aoa);if(s.cols)ws['!cols']=s.cols;if(s.merges)ws['!merges']=s.merges;XLSX.utils.book_append_sheet(wb,ws,s.name.slice(0,31))}
    XLSX.writeFile(wb,filename+'.xlsx');
  }catch(e){
    const csv=sheets[0].aoa.map(r=>r.map(v=>`"${String(v??'').replace(/"/g,'""')}"`).join(',')).join('\r\n');
    download(filename+'.csv','﻿'+csv,'text/csv');toast('Excel library could not load — exported CSV instead');
  }
}
function exportMonthly(){
  const {rep,rows}=repRows();const days=Array.from({length:rep.dim},(_,i)=>i+1);const md=monthLabel(rep.ym).split(' ')[0].slice(0,3);
  const H=['No.','Code','Description','Unit','Beg Qty','Beg Amount','DR Qty','DR Amount',...days.map(d=>md+' '+d),'Qty Consumed','Consumed Amount','Adj Qty','Ending Qty/Bal','Unit Cost (avg)','Ending Amount'];
  const aoa=[[DB.settings.companyName.toUpperCase()],[`INVENTORY OF OFFICE SUPPLIES & MATERIALS (${DB.settings.branchName.toUpperCase()})`],['FOR THE MONTH OF '+monthLabel(rep.ym).toUpperCase()],[],H];
  const tl=(label,T,arr)=>['',label,'','',r2(T.begQ),r2(T.begA),r2(T.drQ),r2(T.drA),...days.map(d=>r2(arr.reduce((a,r)=>a+r.days[d-1],0))||''),r2(T.isQ),r2(T.isA),r2(T.adjQ),r2(T.endQ),'',r2(T.endA)];
  for(const [c,arr] of groupByCat(rows)){aoa.push(['',c.toUpperCase()]);arr.forEach((r,i)=>aoa.push([i+1,r.it.code,r.it.name,r.it.unit,r2(r.begQ),r2(r.begA),r2(r.drQ)||'',r2(r.drA)||'',...r.days.map(v=>v?r2(v):''),r2(r.isQ)||'',r2(r.isA)||'',r2(r.adjQ)||'',r2(r.endQ),r2(r.cost),r2(r.endA)]));aoa.push(tl('Total '+c,sumRows(arr),arr));aoa.push([])}
  aoa.push(tl('GRAND TOTAL',sumRows(rows),rows));
  const s=DB.settings.sign||{};aoa.push([],[],['','Prepared by:','','','','Reviewed:','','','Checked:','','','','Approved:'],[],['',s.prepared?.name,'','','',s.reviewed?.name,'','','',s.checked?.name,'','','',s.approved?.name],['',s.prepared?.title,'','','',s.reviewed?.title,'','','',s.checked?.title,'','','',s.approved?.title]);
  xlsxExport('Office_Supplies_Inventory_'+rep.ym,[{name:'Inventory '+rep.ym,aoa,cols:[{wch:5},{wch:9},{wch:42},{wch:6},...Array(H.length-4).fill({wch:10})]}]);
}
