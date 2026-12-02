/* CWRVC Suite — © AJWONG. All rights reserved. */
// Office Supplies Inventory screens
const NAV=[['overview','📊','Overview'],['items','🗂️','Item Master'],['__','','Transactions'],['receive','📥','Receive (DR)'],['issue','📤','Issue (MRIS)'],['count','🧮','Physical Count'],['transactions','🧾','Transaction Log'],['__','','Monitoring'],['stockcard','📇','Stock Card'],['reports','📑','Reports'],['pr','🛒','Reorder & PR'],['__','','Admin'],['settings','⚙️','Settings']];
function viewSupplies(r){
  const pages={overview:pgOverview,items:pgItems,receive:pgReceive,issue:pgIssue,count:pgCount,transactions:pgTx,stockcard:pgStock,reports:pgReports,pr:pgPR,settings:pgSettings};
  const fn=pages[r.page]||pgOverview;
  const body=(!items().length&&!['settings','overview'].includes(r.page))?emptyStart():fn(r);
  return `<div class="module"><nav class="side">${NAV.map(([k,ic,l])=>k==='__'?`<div class="grp">${l}</div>`:`<a href="#/supplies/${k}" class="${(r.page||'overview')===k?'on':''}"><span>${ic}</span>${l}</a>`).join('')}</nav><main>${body}</main></div>`;
}
function emptyStart(){
  return `<div class="card empty"><div style="font-size:42px">📦</div><h2>No items yet</h2><p>Add your supplies in Item Master, or (Superadmin) import a backup in Settings → Import database.</p>
  ${perm('items')?'<a class="btn pri" href="#/supplies/items" data-act="newItem">+ Add item</a>':''}</div>`;
}
const FORMULA = `<div class="formula"><b>Beginning Inventory</b> + <b>Deliveries (DR)</b> − <b>Withdrawals (MRIS)</b> ± <b>Adjustments</b> = <b>Ending Inventory</b> &nbsp;·&nbsp; balances are computed automatically from transactions, valued at weighted-average cost.</div>`;

// ---------- Overview ----------
function pgOverview(){
  if(!items().length)return emptyStart();
  const ym=today().slice(0,7);const T=sumRows(monthReport(ym).rows);
  const infos=activeItems().map(i=>({it:i,...stockInfo(i)}));
  const val=infos.reduce((a,x)=>a+x.value,0);
  const out=infos.filter(x=>x.status==='Out'),low=infos.filter(x=>x.status==='Low');
  const cats=DB.settings.categories.map(c=>{const a=infos.filter(x=>x.it.category===c);return {c,n:a.length,v:a.reduce((s,x)=>s+x.value,0),att:a.filter(x=>x.status!=='OK').length}}).filter(x=>x.n);
  const recent=list('txns').filter(t=>inView(t.branch)).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0)).slice(0,8);
  const top=monthReport(ym).rows.filter(r=>r.isQ>0).sort((a,b)=>b.isA-a.isA).slice(0,8);
  const attn=[...low,...out].slice(0,12);
  return `${head('Office Supplies Inventory',esc(curBrLabel())+' · '+monthLabel(ym),(perm('receive')?'<a class="btn" href="#/supplies/receive">📥 Receive (DR)</a>':'')+(perm('issue')?'<a class="btn pri" href="#/supplies/issue">📤 Issue (MRIS)</a>':''))}
  ${FORMULA}
  <div class="grid g4">
   <div class="card kpi"><div class="l">Total stock value</div><div class="v">${peso(val)}</div></div>
   <div class="card kpi"><div class="l">Deliveries this month</div><div class="v" style="color:var(--ok)">+${peso(T.drA)}</div></div>
   <div class="card kpi"><div class="l">Withdrawals this month</div><div class="v" style="color:var(--warn)">−${peso(T.isA)}</div></div>
   <div class="card kpi"><div class="l">Low stock / Out of stock</div><div class="v"><span style="color:var(--warn)">${low.length}</span> / <span style="color:var(--bad)">${out.length}</span></div></div>
  </div>
  <div class="grid g2 mt">
   <div class="card"><h3>By category</h3><table><thead><tr><th>Category</th><th class="n">Items</th><th class="n">Needs attention</th><th class="n">Value</th></tr></thead><tbody>
    ${cats.map(c=>`<tr><td>${esc(c.c)}</td><td class="n">${c.n}</td><td class="n">${c.att}</td><td class="n">${peso(c.v)}</td></tr>`).join('')}
    <tr class="tot"><td>Total</td><td class="n">${infos.length}</td><td class="n">${low.length+out.length}</td><td class="n">${peso(val)}</td></tr></tbody></table></div>
   <div class="card"><div class="row" style="justify-content:space-between"><h3>Needs reorder</h3><a href="#/supplies/pr" class="small">Open Reorder & PR →</a></div>
    ${attn.length?`<table><thead><tr><th>Item</th><th class="n">On hand</th><th class="n">On order</th><th>Status</th></tr></thead><tbody>${attn.map(x=>`<tr><td>${esc(x.it.name)}</td><td class="n">${num(x.qty)} ${esc(x.it.unit)}</td><td class="n">${x.oo?num(x.oo):'—'}</td><td>${statusBadge(x.status)}</td></tr>`).join('')}</tbody></table>${low.length+out.length>12?`<p class="small muted">+${low.length+out.length-12} more</p>`:''}`:'<p class="muted">All items are above reorder level.</p>'}</div>
   <div class="card"><h3>Most used this month</h3>${top.length?`<table><thead><tr><th>Item</th><th class="n">Qty</th><th class="n">Amount</th></tr></thead><tbody>${top.map(r=>`<tr><td>${esc(r.it.name)}</td><td class="n">${num(r.isQ)} ${esc(r.it.unit)}</td><td class="n">${peso(r.isA)}</td></tr>`).join('')}</tbody></table>`:'<p class="muted">No withdrawals yet this month.</p>'}</div>
   <div class="card"><div class="row" style="justify-content:space-between"><h3>Recent transactions</h3><a href="#/supplies/transactions" class="small">View all →</a></div>
    <table><tbody>${recent.map(t=>`<tr class="${t.voided?'void':''}"><td>${fmtDate(t.date)}</td><td>${typeBadge(t.type)}</td><td>${esc(t.refNo)}</td><td class="muted">${esc(partyOf(t))}</td><td class="n">${peso(Math.abs(ledger().TXA[t.id]||0))}</td></tr>`).join('')||'<tr><td class="muted">None yet</td></tr>'}</tbody></table></div>
  </div>`;
}

// ---------- Item master ----------
function pgItems(){
  const f=UI.f.items;let arr=items();
  if(f.show==='active')arr=arr.filter(i=>i.active!==false);if(f.show==='inactive')arr=arr.filter(i=>i.active===false);
  if(f.category)arr=arr.filter(i=>i.category===f.category);
  let lastCat=null;
  const rows=arr.map(it=>{const s=stockInfo(it);let sec='';if(it.category!==lastCat){lastCat=it.category;sec=`<tr class="sec"><td colspan="11">${esc(it.category)}</td></tr>`}
    const noCost=!(+it.unitCost)&&!(+s.avg);
    return sec+`<tr><td>${esc(it.code)}</td><td>${esc(it.name)}${noCost?' <span class="badge b-warn" title="No unit cost — enter it on the next DR or edit the item">no cost</span>':''}${it.active===false?' <span class="badge">inactive</span>':''}</td><td>${esc(it.unit)}</td>
    <td class="n">${peso(s.avg)}</td><td class="n"><b>${num(s.qty)}</b></td><td class="n">${peso(s.value)}</td><td class="n">${s.rl?num(s.rl):'—'}${it.reorderLevel==null||it.reorderLevel===''?(s.rl?' <span class="muted small">auto</span>':''):''}</td><td class="n">${s.use?num(s.use):'—'}</td><td class="n">${s.oo?num(s.oo):'—'}</td><td>${statusBadge(s.status)}</td>
    <td class="n"><a class="btn sm" href="#/supplies/stockcard/${it.id}">Card</a> ${perm('items')?`<button class="btn sm" data-act="editItem" data-id="${it.id}">Edit</button>`:''}</td></tr>`}).join('');
  return `${head('Item Master',arr.length+' items · categories group automatically in reports',`${perm('items')?'<button class="btn pri" data-act="newItem">+ New Item</button>':''}<button class="btn" data-act="itemsExport">⬇ Export</button>`)}
  <div class="toolbar"><div class="field" style="flex:1 1 260px"><label>Search</label><input placeholder="Type to filter…" data-filter="#itemsTbl"></div>
  <div class="field"><label>Category</label><select data-bind="items.category" data-rr>${opts(DB.settings.categories,f.category,'All categories')}</select></div>
  <div class="field"><label>Show</label><select data-bind="items.show" data-rr>${opts(['active','inactive','all'],f.show)}</select></div></div>
  <div class="tbl-wrap"><table id="itemsTbl"><thead><tr><th>Code</th><th>Description</th><th>Unit</th><th class="n">Avg cost</th><th class="n">On hand</th><th class="n">Value</th><th class="n">Reorder lvl</th><th class="n">Avg use/mo</th><th class="n">On order</th><th>Status</th><th></th></tr></thead><tbody>${rows||'<tr><td colspan="11" class="empty">No items</td></tr>'}</tbody></table></div>`;
}
function itemModal(id){
  const it=id?DB.c.items[id]:{category:UI.f.items.category||DB.settings.categories[0],unit:'pc',active:true};
  const hasTx=id&&stockOf(id).entries.length>0;
  openModal(`<h2>${id?'Edit':'New'} Item</h2><form data-submit="saveItem" data-id="${id||''}">
   <div class="row"><div class="field"><label>Item code</label><input name="code" value="${esc(it.code||'')}" placeholder="auto"></div><div class="field" style="flex:2.5"><label>Description *</label><input name="name" required value="${esc(it.name||'')}"></div></div>
   <div class="row mt"><div class="field"><label>Category</label><select name="category">${opts(DB.settings.categories,it.category)}</select></div><div class="field"><label>Unit</label><input name="unit" list="unitList" value="${esc(it.unit||'pc')}"></div><div class="field"><label>Standard / initial unit cost</label><input name="unitCost" type="number" step="0.01" min="0" value="${it.unitCost??''}"></div></div>
   <div class="row mt"><div class="field"><label>Reorder level (min)</label><input name="reorderLevel" type="number" min="0" step="any" value="${it.reorderLevel??''}" placeholder="auto"></div><div class="field"><label>Max level (order up to)</label><input name="maxLevel" type="number" min="0" step="any" value="${it.maxLevel??''}" placeholder="auto"></div><div class="field"><label>Status</label><select name="active"><option value="1" ${it.active!==false?'selected':''}>Active</option><option value="0" ${it.active===false?'selected':''}>Inactive</option></select></div></div>
   <p class="muted small">Blank reorder/max levels are computed from average consumption (reorder at ½ month of use, order up to ${DB.settings.coverMonths} months). Cost changes apply to future deliveries; recorded transactions keep their cost.</p>
   <datalist id="unitList">${DB.settings.units.map(u=>`<option value="${esc(u)}">`).join('')}</datalist>
   <div class="row mt" style="justify-content:space-between"><div>${id&&!hasTx?`<button type="button" class="btn danger" data-act="deleteItem" data-id="${id}">Delete</button>`:''}</div><div class="row"><button type="button" class="btn" data-act="closeModal">Cancel</button><button class="btn pri">Save item</button></div></div></form>`);
}

// ---------- Receive (DR) ----------
function linesTotal(f){return f.lines.reduce((a,l)=>a+(+l.qty||0)*(+l.unitCost||0),0)}
function pgReceive(){if(!singleBr())return head('Receive Deliveries (DR)','')+brNeed();
  const f=UI.f.dr;const openPRs=list('prs').filter(p=>inView(p.branch)&&['Open','Partial'].includes(prState(p))).sort((a,b)=>b.date.localeCompare(a.date));
  const suppliers=[...new Set([...DB.settings.suppliers,...list('txns').filter(t=>inView(t.branch)).filter(t=>t.type==='DR'&&t.supplier).map(t=>t.supplier)])].sort();
  const recent=list('txns').filter(t=>inView(t.branch)).filter(t=>t.type==='DR').sort((a,b)=>(b.createdAt||0)-(a.createdAt||0)).slice(0,6);
  return `${head('Receive Deliveries (DR)','Each delivered line is added (+) to stock and updates the weighted-average cost.')}${perm('receive')?'':ro()}
  <div class="card">
   <div class="row">
    <div class="field" style="flex:0 1 160px"><label>DR date *</label><input type="date" data-bind="dr.date" value="${esc(f.date)}"></div>
    <div class="field"><label>DR No. *</label><input data-bind="dr.refNo" value="${esc(f.refNo)}" placeholder="Supplier's DR number"></div>
    <div class="field" style="flex:1.5"><label>Supplier</label><input list="supList" data-bind="dr.supplier" value="${esc(f.supplier)}"><datalist id="supList">${suppliers.map(s=>`<option value="${esc(s)}">`).join('')}</datalist></div>
    <div class="field"><label>Invoice / SI No.</label><input data-bind="dr.invoiceNo" value="${esc(f.invoiceNo)}"></div>
    <div class="field"><label>Against PR (optional)</label><select data-bind="dr.prId" data-change="drPickPR"><option value="">— None —</option>${openPRs.map(p=>`<option value="${p.id}" ${p.id===f.prId?'selected':''}>${esc(p.prNo)} · ${fmtDate(p.date)} (${prState(p)})</option>`).join('')}</select></div>
   </div>
   <div class="tbl-wrap mt" style="max-height:none"><table><thead><tr><th>#</th><th style="min-width:300px">Item</th><th>Unit</th><th class="n">Qty</th><th class="n">Unit cost</th><th class="n">Amount</th><th></th></tr></thead><tbody>
    ${f.lines.map((l,i)=>{const it=DB.c.items[l.itemId];return `<tr><td>${i+1}</td><td><select data-bind="dr.lines.${i}.itemId" data-change="lineItem" data-f="dr" data-i="${i}">${itemOptions(l.itemId)}</select></td><td>${esc(it?.unit||'')}</td>
     <td><input type="number" min="0" step="any" class="right" style="width:100px" data-bind="dr.lines.${i}.qty" value="${esc(l.qty)}"></td><td><input type="number" min="0" step="0.01" class="right" style="width:120px" data-bind="dr.lines.${i}.unitCost" value="${esc(l.unitCost)}"></td>
     <td class="n" id="dr-amt-${i}">${peso((+l.qty||0)*(+l.unitCost||0))}</td><td><button class="btn sm danger" data-act="delLine" data-f="dr" data-i="${i}" title="Remove line">✕</button></td></tr>`}).join('')}
    <tr class="tot"><td colspan="5" class="right">Total</td><td class="n" id="dr-total">${peso(linesTotal(f))}</td><td></td></tr></tbody></table></div>
   <div class="field mt"><label>Remarks</label><input data-bind="dr.remarks" value="${esc(f.remarks)}"></div>
   <div class="row mt" style="justify-content:space-between"><button class="btn" data-act="addLine" data-f="dr">+ Add line</button><div class="row"><button class="btn" data-act="clearForm" data-f="dr">Clear</button><button class="btn pri" data-act="saveDR" ${perm('receive')?'':'disabled'}>Save delivery</button></div></div>
  </div>
  <div class="card mt"><h3>Recent deliveries</h3>${txMiniTable(recent)}</div>`;
}
function txMiniTable(arr){
  if(!arr.length)return '<p class="muted">None yet.</p>';
  return `<table><thead><tr><th>Date</th><th>Ref No.</th><th>Party</th><th class="n">Lines</th><th class="n">Amount</th><th></th></tr></thead><tbody>${arr.map(t=>`<tr class="${t.voided?'void':''}"><td>${fmtDate(t.date)}</td><td>${esc(t.refNo)}</td><td>${esc(partyOf(t))}</td><td class="n">${t.lines.length}</td><td class="n">${peso(Math.abs(ledger().TXA[t.id]||0))}</td><td class="n"><button class="btn sm" data-act="txView" data-id="${t.id}">View</button> <button class="btn sm" data-act="txPrint" data-id="${t.id}">Print</button></td></tr>`).join('')}</tbody></table>`;
}

// ---------- Issue (MRIS) ----------
function pgIssue(){if(!singleBr())return head('Issue / Withdrawal (MRIS)','')+brNeed();
  const f=UI.f.mris;
  const recent=list('txns').filter(t=>inView(t.branch)).filter(t=>t.type==='MRIS').sort((a,b)=>(b.createdAt||0)-(a.createdAt||0)).slice(0,6);
  const year=(f.date||today()).slice(0,4);const nextNo=`MRIS-${year}-${String((DB.counters['MRIS-'+year]||0)+1).padStart(4,'0')}`;
  let total=0;
  const rows=f.lines.map((l,i)=>{const it=DB.c.items[l.itemId];const s=stockOf(l.itemId);const amt=(+l.qty||0)*s.avg;total+=amt;const over=(+l.qty||0)>s.qty;
    return `<tr id="mris-row-${i}" class="${over&&l.itemId?'over':''}"><td>${i+1}</td><td><select data-bind="mris.lines.${i}.itemId" data-change="lineItem" data-f="mris" data-i="${i}">${itemOptions(l.itemId,true)}</select></td><td>${esc(it?.unit||'')}</td>
    <td class="n">${l.itemId?num(s.qty):''}</td><td><input type="number" min="0" step="any" class="right" style="width:100px" data-bind="mris.lines.${i}.qty" value="${esc(l.qty)}"></td><td class="n" id="mris-amt-${i}">${peso(amt)}</td>
    <td><button class="btn sm danger" data-act="delLine" data-f="mris" data-i="${i}" title="Remove line">✕</button></td></tr>`}).join('');
  return `${head('Issue / Withdrawal (MRIS)','Each issued line is deducted (−) from stock. Quantities above the available balance are blocked.')}${perm('issue')?'':ro()}
  <div class="card">
   <div class="row">
    <div class="field" style="flex:0 1 160px"><label>Date *</label><input type="date" data-bind="mris.date" value="${esc(f.date)}"></div>
    <div class="field" style="flex:0 1 170px"><label>MRIS No.</label><input value="${nextNo}" disabled title="Assigned automatically when saved"></div>
    <div class="field"><label>Department *</label><select data-bind="mris.dept">${opts(DB.settings.departments,f.dept,'— Select —')}</select></div>
    <div class="field"><label>Requested by *</label><input data-bind="mris.requestedBy" value="${esc(f.requestedBy)}"></div>
    <div class="field" style="flex:1.5"><label>Purpose</label><input data-bind="mris.purpose" value="${esc(f.purpose)}"></div>
   </div>
   <div class="tbl-wrap mt" style="max-height:none"><table><thead><tr><th>#</th><th style="min-width:320px">Item (available)</th><th>Unit</th><th class="n">Available</th><th class="n">Qty to issue</th><th class="n">Est. amount</th><th></th></tr></thead><tbody>
    ${rows}<tr class="tot"><td colspan="5" class="right">Total (at avg cost)</td><td class="n" id="mris-total">${peso(total)}</td><td></td></tr></tbody></table></div>
   <div class="row mt" style="justify-content:space-between"><button class="btn" data-act="addLine" data-f="mris">+ Add line</button><div class="row"><button class="btn" data-act="clearForm" data-f="mris">Clear</button><button class="btn pri" data-act="saveMRIS" ${perm('issue')?'':'disabled'}>Save & issue</button></div></div>
  </div>
  <div class="card mt"><h3>Recent withdrawals</h3>${txMiniTable(recent)}</div>`;
}

// ---------- Physical count ----------
function pgCount(){if(!singleBr())return head('Physical Count','')+brNeed();
  const f=UI.f.count;const arr=activeItems().filter(i=>!f.category||i.category===f.category);
  let lastCat=null;
  const rows=arr.map(it=>{const s=stockOf(it.id);const c=f.counts[it.id];const v=(c===''||c==null)?null:(+c-s.qty);let sec='';if(it.category!==lastCat){lastCat=it.category;sec=`<tr class="sec"><td colspan="7">${esc(it.category)}</td></tr>`}
    return sec+`<tr><td>${esc(it.code)}</td><td>${esc(it.name)}</td><td>${esc(it.unit)}</td><td class="n">${num(s.qty)}</td>
    <td><input type="number" min="0" step="any" class="right" style="width:100px" data-bind="count.counts.${it.id}" data-count="${it.id}" data-sys="${s.qty}" data-avg="${s.avg}" value="${c??''}"></td>
    <td class="n" id="var-${it.id}">${v==null?'':(v>0?'+':'')+num(v)}</td><td class="n" id="varv-${it.id}">${v==null||!v?'':peso(v*s.avg)}</td></tr>`}).join('');
  return `${head('Physical Count','Enter the actual counted quantity. Differences are posted as adjustment (ADJ) entries so the books match the shelf.')}${perm('count')?'':ro()}
  <div class="toolbar"><div class="field" style="flex:0 1 170px"><label>Count date</label><input type="date" data-bind="count.date" value="${esc(f.date)}"></div>
  <div class="field"><label>Category</label><select data-bind="count.category" data-rr>${opts(DB.settings.categories,f.category,'All categories')}</select></div>
  <div class="field" style="flex:1 1 260px"><label>Reason / reference</label><input data-bind="count.reason" value="${esc(f.reason)}"></div>
  <button class="btn" data-act="countPrint">🖨 Print count sheet</button><button class="btn pri" data-act="countPost" ${perm('count')?'':'disabled'}>Post variances</button></div>
  <div class="tbl-wrap"><table><thead><tr><th>Code</th><th>Item</th><th>Unit</th><th class="n">System qty</th><th class="n">Counted</th><th class="n">Variance</th><th class="n">Variance value</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

// ---------- Transaction log ----------
function pgTx(){
  const f=UI.f.tx;let arr=list('txns');
  if(!f.showVoid)arr=arr.filter(t=>!t.voided);if(f.type)arr=arr.filter(t=>t.type===f.type);if(f.ym)arr=arr.filter(t=>t.date.slice(0,7)===f.ym);
  arr.sort((a,b)=>b.date.localeCompare(a.date)||(b.createdAt||0)-(a.createdAt||0));
  const TXA=ledger().TXA;
  return `${head('Transaction Log','Every stock movement. Entries are never deleted — admins can void them with a reason (audit trail).')}
  <div class="toolbar"><div class="field" style="flex:1 1 240px"><label>Search</label><input placeholder="Ref no., supplier, department…" data-filter="#txTbl"></div>
  <div class="field"><label>Type</label><select data-bind="tx.type" data-rr><option value="">All types</option>${Object.entries(TYPES).map(([k,v])=>`<option value="${k}" ${f.type===k?'selected':''}>${v.label}</option>`).join('')}</select></div>
  <div class="field"><label>Month</label><select data-bind="tx.ym" data-rr>${opts(monthsAvailable(),f.ym,'All months').replace(/>(\d{4}-\d{2})</g,(m,ym)=>'>'+monthLabel(ym)+'<')}</select></div>
  <label class="chk"><input type="checkbox" data-bind="tx.showVoid" data-rr ${f.showVoid?'checked':''}> Show voided</label></div>
  <div class="tbl-wrap"><table id="txTbl"><thead><tr><th>Date</th><th>Type</th><th>Ref No.</th><th>Supplier / Department / Reason</th><th class="n">Lines</th><th class="n">Amount</th><th>By</th><th></th></tr></thead><tbody>
   ${arr.map(t=>`<tr class="${t.voided?'void':''}"><td>${fmtDate(t.date)}</td><td>${typeBadge(t.type)}</td><td>${esc(t.refNo)}${t.prNo?` <span class="muted small">PR ${esc(t.prNo)}</span>`:''}</td><td>${esc(partyOf(t))}</td><td class="n">${t.lines.length}</td><td class="n">${t.voided?'void':peso(TXA[t.id]||0)}</td><td class="small muted">${esc((t.createdBy||'').split('@')[0])}</td>
   <td class="n"><button class="btn sm" data-act="txView" data-id="${t.id}">View</button> <button class="btn sm" data-act="txPrint" data-id="${t.id}">Print</button>${perm('void')&&!t.voided&&!isClosed(t.date)?` <button class="btn sm danger" data-act="txVoid" data-id="${t.id}">Void</button>`:''}</td></tr>`).join('')||'<tr><td colspan="8" class="empty">No transactions</td></tr>'}
  </tbody></table></div>`;
}
function txViewModal(id){
  const t=DB.c.txns[id];const LA=ledger().LA[id]||[];
  openModal(`<div class="row" style="justify-content:space-between"><h2>${TYPES[t.type].label} — ${esc(t.refNo)}</h2>${t.voided?'<span class="badge b-bad">VOIDED</span>':''}</div>
  <div class="grid g4 small"><div><div class="muted">Date</div>${fmtDate(t.date)}</div><div><div class="muted">${t.type==='DR'?'Supplier':t.type==='MRIS'?'Department':'Reason'}</div>${esc(t.type==='DR'?t.supplier:t.type==='MRIS'?t.dept:t.reason||t.remarks)}</div>
  ${t.type==='MRIS'?`<div><div class="muted">Requested by</div>${esc(t.requestedBy)}</div><div><div class="muted">Purpose</div>${esc(t.purpose)}</div>`:''}
  ${t.type==='DR'?`<div><div class="muted">Invoice / PR</div>${esc(t.invoiceNo||'—')} / ${esc(t.prNo||'—')}</div>`:''}<div><div class="muted">Recorded by</div>${esc(t.createdBy)}<br>${t.createdAt?new Date(t.createdAt).toLocaleString():''}</div></div>
  ${t.voided?`<p class="warnline">Voided by ${esc(t.voidedBy)} — ${esc(t.voidReason)}</p>`:''}
  <table class="mt"><thead><tr><th>#</th><th>Item</th><th class="n">Qty</th><th>Unit</th><th class="n">Unit cost</th><th class="n">Amount</th></tr></thead><tbody>
  ${t.lines.map((l,i)=>{const it=DB.c.items[l.itemId]||{};const a=LA[i];return `<tr><td>${i+1}</td><td>${esc(it.name||'(deleted item)')}</td><td class="n">${(t.type==='ADJ'&&l.qty>0?'+':'')+num(l.qty)}</td><td>${esc(it.unit)}</td><td class="n">${a!=null&&l.qty?peso(Math.abs(a/l.qty)):'—'}</td><td class="n">${a!=null?peso(Math.abs(a)):'—'}</td></tr>`}).join('')}
  </tbody></table>${t.remarks&&t.type!=='ADJ'?`<p class="small"><b>Remarks:</b> ${esc(t.remarks)}</p>`:''}
  <div class="row mt" style="justify-content:flex-end"><button class="btn" data-act="txPrint" data-id="${id}">🖨 Print</button><button class="btn pri" data-act="closeModal">Close</button></div>`,true);
}

// ---------- Stock card ----------
function pgStock(r){
  const id=r.arg&&DB.c.items[r.arg]?r.arg:'';const it=DB.c.items[id];
  const pick=`<div class="toolbar"><div class="field" style="flex:1 1 380px"><label>Item</label><select data-change="stockPick">${itemOptions(id).replace('— Select item —','— Choose an item —')}</select></div>${it?`<button class="btn" data-act="stockExport" data-id="${id}">⬇ Export</button>`:''}</div>`;
  if(!it)return head('Stock Card','Full movement history (ledger) of one item with running balance.')+pick;
  const s=stockInfo(it);
  return `${head('Stock Card — '+esc(it.name),esc(it.code)+' · '+esc(it.category)+' · unit: '+esc(it.unit))}${pick}
  <div class="grid g4"><div class="card kpi"><div class="l">On hand</div><div class="v">${num(s.qty)} ${esc(it.unit)}</div></div><div class="card kpi"><div class="l">Weighted avg cost</div><div class="v">${peso(s.avg)}</div></div>
  <div class="card kpi"><div class="l">Value</div><div class="v">${peso(s.value)}</div></div><div class="card kpi"><div class="l">Avg use / month</div><div class="v">${s.use?num(s.use):'—'}</div><div class="small muted">${s.daysLeft!=null?'≈ '+Math.floor(s.daysLeft)+' days of stock':''}</div></div></div>
  <div class="tbl-wrap mt"><table><thead><tr><th>Date</th><th>Type</th><th>Ref No.</th><th>Supplier / Dept</th><th class="n">In</th><th class="n">Out</th><th class="n">Balance</th><th class="n">Unit cost</th><th class="n">Amount</th><th class="n">Avg cost</th><th class="n">Balance value</th></tr></thead><tbody>
  ${s.entries.map(e=>`<tr><td>${fmtDate(e.t.date)}</td><td>${typeBadge(e.t.type)}</td><td><a href="javascript:void 0" data-act="txView" data-id="${e.t.id}">${esc(e.t.refNo)}</a></td><td>${esc(partyOf(e.t))}</td><td class="n">${e.q>0?num(e.q):''}</td><td class="n">${e.q<0?num(-e.q):''}</td><td class="n"><b>${num(e.bal)}</b></td><td class="n">${peso(e.cost)}</td><td class="n">${peso(Math.abs(e.amt))}</td><td class="n">${peso(e.avg)}</td><td class="n">${peso(e.val)}</td></tr>`).join('')||'<tr><td colspan="11" class="empty">No movements yet</td></tr>'}
  </tbody></table></div>`;
}

// ---------- Reports ----------
function repRows(){
  const f=UI.f.rep;const rep=monthReport(f.ym);
  let rows=rep.rows.filter(x=>x.it.active!==false||x.begQ||x.drQ||x.isQ||x.adjQ||x.endQ);
  if(f.category)rows=rows.filter(x=>x.it.category===f.category);
  if(f.hideZero)rows=rows.filter(x=>x.begQ||x.drQ||x.isQ||x.adjQ||x.endQ);
  return {rep,rows};
}
function groupByCat(rows){const cats=[...DB.settings.categories];rows.forEach(r=>{if(!cats.includes(r.it.category))cats.push(r.it.category)});return cats.map(c=>[c,rows.filter(r=>r.it.category===c)]).filter(g=>g[1].length)}
function invTable(rep,rows,daily){
  const days=daily?Array.from({length:rep.dim},(_,i)=>i+1):[];
  const cols=13+days.length;
  const line=(r,i)=>`<tr><td>${i+1}</td><td class="desc">${esc(r.it.name)}</td><td>${esc(r.it.unit)}</td><td class="n">${num(r.begQ)}</td><td class="n">${num(r.begA)}</td><td class="n">${r.drQ?num(r.drQ):''}</td><td class="n">${r.drA?num(r.drA):''}</td>${days.map(d=>`<td class="n">${r.days[d-1]?num(r.days[d-1]):''}</td>`).join('')}<td class="n">${r.isQ?num(r.isQ):''}</td><td class="n">${r.isA?num(r.isA):''}</td><td class="n">${r.adjQ?num(r.adjQ):''}</td><td class="n"><b>${num(r.endQ)}</b></td><td class="n">${num(r.cost)}</td><td class="n"><b>${num(r.endA)}</b></td></tr>`;
  const tot=(label,T,dsum)=>`<tr class="tot"><td></td><td>${label}</td><td></td><td class="n">${num(T.begQ)}</td><td class="n">${num(T.begA)}</td><td class="n">${num(T.drQ)}</td><td class="n">${num(T.drA)}</td>${days.map(d=>`<td class="n">${dsum[d-1]?num(dsum[d-1]):''}</td>`).join('')}<td class="n">${num(T.isQ)}</td><td class="n">${num(T.isA)}</td><td class="n">${num(T.adjQ)}</td><td class="n">${num(T.endQ)}</td><td></td><td class="n">${num(T.endA)}</td></tr>`;
  const dsum=arr=>days.map(d=>arr.reduce((a,r)=>a+r.days[d-1],0));
  const md=monthLabel(rep.ym).split(' ')[0].slice(0,3);
  return `<table><thead><tr><th rowspan="2">No.</th><th rowspan="2">Description</th><th rowspan="2">Unit</th><th colspan="2" class="n" style="text-align:center">Beginning</th><th colspan="2" style="text-align:center">Deliveries (DR) +</th>${days.length?`<th colspan="${days.length}" style="text-align:center">Issued (Qty) per day — ${md}</th>`:''}<th colspan="2" style="text-align:center">MRIS / Consumed −</th><th rowspan="2" class="n">Adj ±</th><th colspan="3" style="text-align:center">Ending</th></tr>
  <tr><th class="n">Qty</th><th class="n">Amount</th><th class="n">Qty</th><th class="n">Amount</th>${days.map(d=>`<th class="n">${d}</th>`).join('')}<th class="n">Qty</th><th class="n">Amount</th><th class="n">Qty/Bal</th><th class="n">Unit cost</th><th class="n">Amount</th></tr></thead><tbody>
  ${groupByCat(rows).map(([c,arr])=>`<tr class="sec"><td colspan="${cols}">${esc(c)}</td></tr>${arr.map(line).join('')}${tot('Total '+esc(c),sumRows(arr),dsum(arr))}`).join('')}
  ${tot('GRAND TOTAL',sumRows(rows),dsum(rows))}</tbody></table>`;
}
function reconLine(T){return `<div class="formula">Beginning <b>${peso(T.begA)}</b> + Deliveries <b>${peso(T.drA)}</b> − Withdrawals <b>${peso(T.isA)}</b> ${T.adjA<0?'−':'+'} Adjustments <b>${peso(Math.abs(T.adjA))}</b> = Ending <b>${peso(T.endA)}</b></div>`}
function deptData(ym){
  const LA=ledger().LA;const mris=txnsSorted().filter(t=>t.type==='MRIS'&&t.date.slice(0,7)===ym);
  const g={};const lines=[];
  for(const t of mris){const d=t.dept||'(none)';g[d]=g[d]||{n:0,q:0,a:0};g[d].n++;t.lines.forEach((l,i)=>{const a=-(LA[t.id][i]||0);g[d].q+=+l.qty;g[d].a+=a;lines.push({t,l,a,it:DB.c.items[l.itemId]||{}})})}
  return {g:Object.entries(g).sort((a,b)=>b[1].a-a[1].a),lines};
}
function delivData(ym){
  const LA=ledger().LA;const drs=txnsSorted().filter(t=>t.type==='DR'&&t.date.slice(0,7)===ym);
  const g={};const lines=[];
  for(const t of drs){const s=t.supplier||'(none)';g[s]=g[s]||{n:0,a:0};g[s].n++;t.lines.forEach((l,i)=>{const a=LA[t.id][i]||0;g[s].a+=a;lines.push({t,l,a,it:DB.c.items[l.itemId]||{}})})}
  return {g:Object.entries(g).sort((a,b)=>b[1].a-a[1].a),lines};
}
function pgReports(r){
  if(['period','pdept'].includes(r.arg))return supPeriod(r.arg);
  const sub=r.arg||'inventory';const f=UI.f.rep;const months=monthsAvailable();if(!months.includes(f.ym))f.ym=months[0];
  const closed=DB.c.periods[f.ym]?.closed;
  const tabs=`<div class="tabs">${SUP_REP_TABS.map(([k,l])=>`<a href="#/supplies/reports/${k}" class="${sub===k?'on':''}">${l}</a>`).join('')}</div>`;
  const tb=`<div class="toolbar"><div class="field"><label>Month</label><select data-bind="rep.ym" data-rr>${months.map(m=>`<option value="${m}" ${m===f.ym?'selected':''}>${monthLabel(m)}${DB.c.periods[m]?.closed?' (closed)':''}</option>`).join('')}</select></div>
   ${sub==='inventory'?`<div class="field"><label>Category</label><select data-bind="rep.category" data-rr>${opts(DB.settings.categories,f.category,'All categories')}</select></div><label class="chk"><input type="checkbox" data-bind="rep.hideZero" data-rr ${f.hideZero?'checked':''}> Hide zero rows</label><label class="chk"><input type="checkbox" data-bind="rep.daily" data-rr ${f.daily?'checked':''}> Show daily issue columns</label>`:''}
   <span class="spacer"></span><button class="btn" data-act="repExport" data-sub="${sub}">⬇ Export Excel</button><button class="btn" data-act="repPrint" data-sub="${sub}">🖨 Print</button></div>`;
  let body='';
  if(sub==='inventory'){const {rep,rows}=repRows();body=`${reconLine(sumRows(rows))}<div class="tbl-wrap">${invTable(rep,rows,f.daily)}</div>`}
  else if(sub==='dept'){const {g,lines}=deptData(f.ym);const tot=g.reduce((a,[,v])=>a+v.a,0);
    body=`<div class="grid g2"><div class="card"><h3>Summary by department</h3><table><thead><tr><th>Department</th><th class="n">MRIS</th><th class="n">Amount</th><th class="n">Share</th></tr></thead><tbody>${g.map(([d,v])=>`<tr><td>${esc(d)}</td><td class="n">${v.n}</td><td class="n">${peso(v.a)}</td><td class="n">${tot?Math.round(v.a/tot*100):0}%</td></tr>`).join('')||'<tr><td colspan="4" class="muted">No withdrawals this month</td></tr>'}<tr class="tot"><td>Total</td><td></td><td class="n">${peso(tot)}</td><td></td></tr></tbody></table></div></div>
    <div class="tbl-wrap mt"><table><thead><tr><th>Date</th><th>MRIS No.</th><th>Department</th><th>Requested by</th><th>Item</th><th class="n">Qty</th><th class="n">Amount</th></tr></thead><tbody>${lines.map(x=>`<tr><td>${fmtDate(x.t.date)}</td><td>${esc(x.t.refNo)}</td><td>${esc(x.t.dept)}</td><td>${esc(x.t.requestedBy)}</td><td>${esc(x.it.name)}</td><td class="n">${num(x.l.qty)} ${esc(x.it.unit)}</td><td class="n">${peso(x.a)}</td></tr>`).join('')}</tbody></table></div>`}
  else {const {g,lines}=delivData(f.ym);const tot=g.reduce((a,[,v])=>a+v.a,0);
    body=`<div class="grid g2"><div class="card"><h3>Summary by supplier</h3><table><thead><tr><th>Supplier</th><th class="n">DRs</th><th class="n">Amount</th></tr></thead><tbody>${g.map(([s,v])=>`<tr><td>${esc(s)}</td><td class="n">${v.n}</td><td class="n">${peso(v.a)}</td></tr>`).join('')||'<tr><td colspan="3" class="muted">No deliveries this month</td></tr>'}<tr class="tot"><td>Total</td><td></td><td class="n">${peso(tot)}</td></tr></tbody></table></div></div>
    <div class="tbl-wrap mt"><table><thead><tr><th>Date</th><th>DR No.</th><th>Supplier</th><th>PR No.</th><th>Item</th><th class="n">Qty</th><th class="n">Unit cost</th><th class="n">Amount</th></tr></thead><tbody>${lines.map(x=>`<tr><td>${fmtDate(x.t.date)}</td><td>${esc(x.t.refNo)}</td><td>${esc(x.t.supplier)}</td><td>${esc(x.t.prNo||'')}</td><td>${esc(x.it.name)}</td><td class="n">${num(x.l.qty)} ${esc(x.it.unit)}</td><td class="n">${peso(x.l.unitCost)}</td><td class="n">${peso(x.a)}</td></tr>`).join('')}</tbody></table></div>`}
  return `${head('Reports',monthLabel(f.ym)+(closed?' · <span class="badge">Closed period</span>':''))}${tabs}${tb}${body}`;
}

// ---------- Reorder & PR ----------
function pgPR(){
  const P=UI.f.pr;
  const sug=activeItems().map(i=>({it:i,...stockInfo(i)})).filter(x=>x.status!=='OK'||x.suggest>0).sort((a,b)=>(a.status==='Out'?0:a.status==='Low'?1:2)-(b.status==='Out'?0:b.status==='Low'?1:2)||catIdx(a.it.category)-catIdx(b.it.category));
  sug.forEach(x=>{if(P.qty[x.it.id]===undefined)P.qty[x.it.id]=x.suggest||''});
  const prs=list('prs').filter(p=>inView(p.branch)).sort((a,b)=>b.date.localeCompare(a.date)||(b.createdAt||0)-(a.createdAt||0));
  const est=x=>(+P.qty[x.it.id]||0)*(x.lastCost||x.avg||0);
  return `${head('Reorder & Purchase Requests','Suggested order = target level − on hand − already on order. Target = Max level, or average monthly use × '+DB.settings.coverMonths+' months.')}
  <div class="card"><div class="row" style="justify-content:space-between;align-items:center"><h3 style="margin:0">Reorder suggestions (${sug.length})</h3><div class="row"><button class="btn sm" data-act="prPickAll">Select all with qty</button><button class="btn pri" data-act="prCreate" ${perm('pr')?'':'disabled'}>Create PR from selected</button></div></div>
  <div class="tbl-wrap mt"><table><thead><tr><th></th><th>Item</th><th>Category</th><th class="n">On hand</th><th class="n">Avg use/mo</th><th class="n">Days left</th><th class="n">On order</th><th class="n">Target</th><th>Status</th><th class="n">Order qty</th><th class="n">Last cost</th><th class="n">Est. amount</th></tr></thead><tbody>
  ${sug.map(x=>`<tr><td><input type="checkbox" data-bind="pr.pick.${x.it.id}" ${P.pick[x.it.id]?'checked':''}></td><td>${esc(x.it.name)}</td><td class="small muted">${esc(x.it.category)}</td><td class="n">${num(x.qty)} ${esc(x.it.unit)}</td><td class="n">${x.use?num(x.use):'—'}</td><td class="n">${x.daysLeft!=null?Math.floor(x.daysLeft):'—'}</td><td class="n">${x.oo?num(x.oo):'—'}</td><td class="n">${x.target?num(x.target):'—'}</td><td>${statusBadge(x.status)}</td>
   <td><input type="number" min="0" step="any" class="right" style="width:90px" data-bind="pr.qty.${x.it.id}" value="${esc(P.qty[x.it.id])}"></td><td class="n">${peso(x.lastCost||x.avg)}</td><td class="n">${peso(est(x))}</td></tr>`).join('')||'<tr><td colspan="12" class="empty">Nothing to reorder 🎉</td></tr>'}
  </tbody></table></div><p class="small muted">Tip: items with no consumption history and no reorder/max level show 0 — set levels in Item Master, or type the quantity yourself. Deactivate items you no longer stock.</p></div>
  <div class="card mt"><h3>Purchase requests</h3><table><thead><tr><th>PR No.</th><th>Date</th><th>Requested by</th><th class="n">Items</th><th class="n">Est. amount</th><th>Status</th><th></th></tr></thead><tbody>
  ${prs.map(p=>{const st=prState(p);return `<tr><td>${esc(p.prNo)}</td><td>${fmtDate(p.date)}</td><td>${esc(p.requestedBy)}</td><td class="n">${p.lines.length}</td><td class="n">${peso(p.lines.reduce((a,l)=>a+l.qty*(+l.unitCost||0),0))}</td><td>${prBadge(st)}</td>
   <td class="n"><button class="btn sm" data-act="prView" data-id="${p.id}">View</button> <button class="btn sm" data-act="prPrint" data-id="${p.id}">Print</button>${['Open','Partial'].includes(st)&&perm('receive')?` <button class="btn sm" data-act="prReceive" data-id="${p.id}">Receive</button>`:''}${st==='Open'&&perm('void')?` <button class="btn sm danger" data-act="prCancel" data-id="${p.id}">Cancel</button>`:''}</td></tr>`}).join('')||'<tr><td colspan="7" class="muted">No purchase requests yet</td></tr>'}
  </tbody></table></div>`;
}
function prViewModal(id){
  const p=DB.c.prs[id];const rec=prReceived(p);
  openModal(`<div class="row" style="justify-content:space-between"><h2>Purchase Request ${esc(p.prNo)}</h2>${prBadge(prState(p))}</div>
  <p class="small muted">${fmtDate(p.date)} · ${esc(p.costCenter)} · requested by ${esc(p.requestedBy)}${p.purpose?' · '+esc(p.purpose):''}</p>
  <table><thead><tr><th>Item</th><th class="n">Qty</th><th>Unit</th><th class="n">Unit cost</th><th class="n">Amount</th><th class="n">Received</th></tr></thead><tbody>
  ${p.lines.map(l=>{const it=DB.c.items[l.itemId]||{};return `<tr><td>${esc(it.name)}</td><td class="n">${num(l.qty)}</td><td>${esc(it.unit)}</td><td class="n">${peso(l.unitCost)}</td><td class="n">${peso(l.qty*(+l.unitCost||0))}</td><td class="n">${num(rec[l.itemId]||0)}</td></tr>`}).join('')}</tbody></table>
  <div class="row mt" style="justify-content:flex-end"><button class="btn" data-act="prPrint" data-id="${id}">🖨 Print</button><button class="btn pri" data-act="closeModal">Close</button></div>`,true);
}

// ---------- Settings ----------
function pgSettings(){
  const S=DB.settings,a=perm('settings'),dis=a?'':'disabled';const y=today().slice(0,4);
  const months=monthsAvailable();
  const ta=(name,arr,label)=>`<div class="field"><label>${label} (one per line)</label><textarea name="${name}" rows="6" ${dis}>${esc((arr||[]).join('\n'))}</textarea></div>`;
  const sg=(k,label)=>`<div class="field"><label>${label}</label><input name="sign.${k}.name" value="${esc(S.sign?.[k]?.name)}" ${dis} placeholder="Name"><input name="sign.${k}.title" value="${esc(S.sign?.[k]?.title)}" ${dis} placeholder="Position" style="margin-top:4px"></div>`;
  return `${head('Settings',a?'':'View only — your level cannot change settings.')}
  <form data-submit="saveSettings" class="card"><h3>General</h3>
   <div class="row"><div class="field"><label>Suite name</label><input name="hubName" value="${esc(S.hubName)}" ${dis}></div><div class="field" style="flex:2"><label>Company name</label><input name="companyName" value="${esc(S.companyName)}" ${dis}></div></div>
   <div class="row mt"><div class="field"><label>Cost center (PR)</label><input name="costCenter" value="${esc(S.costCenter)}" ${dis}></div><div class="field"><label>PR number prefix</label><input name="prPrefix" value="${esc(S.prPrefix)}" ${dis}></div><div class="field"><label>Months of stock to order (cover)</label><input name="coverMonths" type="number" min="0.5" step="0.5" value="${esc(S.coverMonths)}" ${dis}></div></div>
   <h3 class="mt">Lists</h3><div class="row" style="align-items:flex-start">${ta('categories',S.categories,'Categories')}${ta('departments',S.departments,'Departments')}${ta('units',S.units,'Units')}${ta('suppliers',S.suppliers,'Suppliers')}</div>
   <h3 class="mt">Report signatories</h3><div class="row" style="align-items:flex-start">${sg('prepared','Prepared by')}${sg('reviewed','Reviewed by')}${sg('checked','Checked by')}${sg('approved','Approved by')}</div>
   ${a?'<div class="row mt" style="justify-content:flex-end"><button class="btn pri">Save settings</button></div>':''}</form>
  <form data-submit="saveCounters" class="card mt"><h3>Document numbering (${y})</h3><p class="small muted">Enter the <b>last number already used</b>. The next document gets +1.</p>
   <div class="row"><div class="field"><label>Last MRIS no. (MRIS-${y}-####)</label><input type="number" min="0" name="MRIS-${y}" value="${DB.counters['MRIS-'+y]||0}" ${dis}></div><div class="field"><label>Last PR no. (${esc(S.prPrefix)}${y}-###)</label><input type="number" min="0" name="PR-${y}" value="${DB.counters['PR-'+y]||0}" ${dis}></div><div class="field"><label>Last ADJ no. (ADJ-${y}-####)</label><input type="number" min="0" name="ADJ-${y}" value="${DB.counters['ADJ-'+y]||0}" ${dis}></div>${a?'<button class="btn">Save numbering</button>':''}</div></form>
  <div class="card mt"><h3>Month-end closing</h3><p class="small muted">Closing a month saves a snapshot of ending balances and locks it — no new, back-dated or voided entries for that month. The next month's beginning inventory is that ending inventory.</p>
   <table><thead><tr><th>Month</th><th class="n">Ending value</th><th>Status</th><th></th></tr></thead><tbody>${months.map(m=>{const p=DB.c.periods[m];const T=sumRows(monthReport(m).rows);return `<tr><td>${monthLabel(m)}</td><td class="n">${peso(T.endA)}</td><td>${p?.closed?`<span class="badge">Closed</span> <span class="small muted">${esc(p.closedBy)} · ${new Date(p.closedAt).toLocaleDateString()}</span>`:'<span class="badge b-ok">Open</span>'}</td>
   <td class="n">${perm('close')?(p?.closed?`<button class="btn sm" data-act="reopenPeriod" data-ym="${m}">Reopen</button>`:`<button class="btn sm" data-act="closePeriod" data-ym="${m}">Close month</button>`):''}</td></tr>`}).join('')}</tbody></table></div>
  <div class="card mt"><h3>Data</h3><div class="row">
   ${isSuper()?'<button class="btn" data-act="backup">⬇ Export database (JSON)</button><button class="btn" data-act="importModal">⬆ Import database (JSON)</button>':'<span class="small muted">Database import/export is available to the Superadmin only.</span>'}
   ${!FIREBASE_ON?'<button class="btn danger" data-act="resetLocal">Reset demo data</button>':''}</div>
   <p class="small muted">${FIREBASE_ON?'Connected to Firebase project <b>'+esc(FIREBASE_CONFIG.projectId)+'</b>.':'Demo mode: data is stored in this browser only. Add your Firebase config at the top of index.html to go live.'}</p></div>`;
}
