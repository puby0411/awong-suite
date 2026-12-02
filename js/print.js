/* CWRVC Suite — © AJWONG. All rights reserved. */
// Printable documents (MRIS, DR, PR, reports)
/* ============================== 8) PRINT ============================== */
function printDoc(html,landscape,tiny){$('#pageStyle').textContent=`@page{size:A4 ${landscape?'landscape':'portrait'};margin:8mm}`;$('#printArea').innerHTML=`<div class="p-doc ${tiny?'tiny':''}">${html}</div>`;setTimeout(()=>window.print(),60)}
const pHead=(title,sub)=>`<div class="co">${esc(DB.settings.companyName.toUpperCase())}</div><h1>${title}</h1>${sub?`<h2>${sub}</h2>`:''}`;
const signs=(arr)=>`<div class="p-sign" style="grid-template-columns:repeat(${arr.length},1fr)">${arr.map(([l,p])=>`<div><div>${l}:</div><div class="line">${esc(p?.name||'')}</div><div class="t">${esc(p?.title||'')}</div></div>`).join('')}</div>`;
const stdSigns=()=>{const s=DB.settings.sign||{};return signs([['Prepared by',s.prepared],['Reviewed',s.reviewed],['Checked',s.checked],['Approved',s.approved]])};
function printTxn(id){
  const t=DB.c.txns[id];const LA=ledger().LA[id]||[];
  const title=t.type==='MRIS'?'MATERIALS REQUISITION & ISSUANCE SLIP (MRIS)':t.type==='DR'?'RECEIVING REPORT (DELIVERY)':t.type==='ADJ'?'INVENTORY ADJUSTMENT':'BEGINNING INVENTORY';
  const meta=[['Ref No.',t.refNo],['Date',longDate(t.date)],...(t.type==='MRIS'?[['Department',t.dept],['Requested by',t.requestedBy],['Purpose',t.purpose]]:[]),...(t.type==='DR'?[['Supplier',t.supplier],['Invoice / SI No.',t.invoiceNo],['PR No.',t.prNo]]:[]),...(t.type==='ADJ'?[['Reason',t.reason]]:[]),['Branch / Office',brName(brCode(t.branch))]];
  let tot=0;
  const html=pHead(title+(t.voided?' — VOID':''))+`<div class="meta">${meta.map(([k,v])=>`<div><b>${k}:</b> ${esc(v||'')}</div>`).join('')}</div>
  <table><thead><tr><th>No.</th><th>Item code</th><th>Description</th><th>Unit</th><th>Qty</th><th>Unit cost</th><th>Amount</th></tr></thead><tbody>
  ${t.lines.map((l,i)=>{const it=DB.c.items[l.itemId]||{};const a=Math.abs(LA[i]||0);tot+=a;return `<tr><td>${i+1}</td><td>${esc(it.code)}</td><td>${esc(it.name)}</td><td>${esc(it.unit)}</td><td style="text-align:right">${num(l.qty)}</td><td style="text-align:right">${l.qty?num(a/Math.abs(l.qty)):''}</td><td style="text-align:right">${num(a)}</td></tr>`}).join('')}
  <tr><td colspan="6" style="text-align:right"><b>TOTAL</b></td><td style="text-align:right"><b>${num(tot)}</b></td></tr></tbody></table>${t.remarks?`<p><b>Remarks:</b> ${esc(t.remarks)}</p>`:''}
  ${t.type==='MRIS'?signs([['Requested by',{name:t.requestedBy,title:t.dept}],['Approved by',{}],['Issued by',{name:'',title:'Admin / Custodian'}],['Received by',{}]]):t.type==='DR'?signs([['Received by',{}],['Checked by',{}],['Noted by',DB.settings.sign?.reviewed]]):stdSigns()}`;
  printDoc(html);
}
function printPR(id){
  const p=DB.c.prs[id];let grand=0;
  const groups=groupByCat(p.lines.map(l=>({...l,it:DB.c.items[l.itemId]||{name:'?',category:'Other'}})));
  const html=pHead('PURCHASE REQUEST')+`<div style="text-align:right;font-style:italic">Purchasing Copy</div>
  <div class="meta"><div><b>PR No.:</b> ${esc(p.prNo)}</div><div><b>Date Requested:</b> ${longDate(p.date)}</div><div><b>PR Date:</b> ${longDate(p.date)}</div><div><b>Branch/Office:</b> ${esc(brName(brCode(p.branch)).toUpperCase())}</div><div><b>Cost Center:</b> ${esc(p.costCenter)}</div><div><b>Requested by:</b> ${esc(p.requestedBy)}</div>${p.purpose?`<div><b>Purpose:</b> ${esc(p.purpose)}</div>`:''}</div>
  <table><thead><tr><th>No.</th><th>Description</th><th>Qty</th><th>Vol</th><th>Unit Cost</th><th>Total Amount</th></tr></thead><tbody>
  ${groups.map(([c,arr])=>{const t=arr.reduce((a,l)=>a+l.qty*(+l.unitCost||0),0);grand+=t;return `<tr><td colspan="6"><b>${esc(c)}</b></td></tr>${arr.map((l,i)=>`<tr><td>${i+1}</td><td>${esc(l.it.name)}</td><td style="text-align:right">${num(l.qty)}</td><td>${esc(l.it.unit)}</td><td style="text-align:right">${l.unitCost?num(l.unitCost):''}</td><td style="text-align:right">${l.unitCost?num(l.qty*l.unitCost):''}</td></tr>`).join('')}<tr><td colspan="5"><b>Total</b></td><td style="text-align:right"><b>${num(t)}</b></td></tr>`}).join('')}
  <tr><td colspan="5"><b>Grand Total</b></td><td style="text-align:right"><b>${num(grand)}</b></td></tr></tbody></table>${stdSigns()}`;
  printDoc(html);
}
