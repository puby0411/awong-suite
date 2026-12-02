/* CWRVC Suite — © AJWONG. All rights reserved. */
// Button and form actions (supplies, users, levels, settings, import/export)
/* ============================ 10) ACTIONS ============================ */
const UIm={};
function openModal(html,wide){$('#modalRoot').innerHTML=`<div class="modal-bg" data-act="bgClose"><div class="modal ${wide?'wide':''}">${html}</div></div>`}
function closeModal(){$('#modalRoot').innerHTML=''}
function confirmBox(title,msg,act,data={},danger,withReason){
  openModal(`<h2>${title}</h2><p>${msg}</p>${withReason?'<div class="field"><label>Reason *</label><input id="cfReason"></div>':''}<div class="row mt" style="justify-content:flex-end"><button class="btn" data-act="closeModal">Cancel</button><button class="btn ${danger?'danger':'pri'}" data-act="${act}" ${Object.entries(data).map(([k,v])=>`data-${k}="${esc(v)}"`).join(' ')}>Confirm</button></div>`);
}
function checkDate(d){if(!d)throw new Error('Date is required');if(isClosed(d))throw new Error(monthLabel(d.slice(0,7))+' is closed. Reopen it in Settings first.');}

const ACT = {
  bgClose(el,e){if(e.target===el)closeModal()},
  closeModal,
  async login(form){const fd=new FormData(form);$('#loginErr').textContent='Signing in…';try{await BE.login(fd.get('username'),fd.get('password'))}catch(e){const el=$('#loginErr');if(el)el.textContent=e.message}},
  async logout(){await BE.logout()},
  // items
  newItem(el,e){e?.preventDefault();itemModal()},
  editItem(el){itemModal(el.dataset.id)},
  async saveItem(form){
    const fd=new FormData(form);const id=form.dataset.id;const n=v=>v===''||v==null?null:+v;
    const d={name:fd.get('name').trim().replace(/\s+/g,' '),category:fd.get('category'),unit:fd.get('unit').trim()||'pc',unitCost:n(fd.get('unitCost')),reorderLevel:n(fd.get('reorderLevel')),maxLevel:n(fd.get('maxLevel')),active:fd.get('active')==='1'};
    if(!d.name)throw new Error('Description is required');
    if(list('items').some(i=>i.id!==id&&i.name.toLowerCase()===d.name.toLowerCase()&&i.category===d.category))throw new Error('An item with this name already exists in '+d.category);
    d.code=fd.get('code').trim()||(id?DB.c.items[id].code:'')||nextCode(d.category);
    if(id)await BE.patch('items',id,{...d,updatedAt:Date.now(),updatedBy:who()});else await BE.set('items',uid(),{...d,createdAt:Date.now(),createdBy:who()});
    closeModal();toast('Item saved');
  },
  async deleteItem(el){if(stockOf(el.dataset.id).entries.length)throw new Error('Item has transactions — deactivate it instead');await BE.remove('items',el.dataset.id);closeModal();toast('Item deleted')},
  itemsExport(){
    const aoa=[['Code','Description','Category','Unit','Avg Cost','On Hand','Value','Reorder Level','Max Level','Avg Use/Month','On Order','Status']];
    items().forEach(it=>{const s=stockInfo(it);aoa.push([it.code,it.name,it.category,it.unit,r2(s.avg),r2(s.qty),r2(s.value),s.rl||'',it.maxLevel||'',r2(s.use)||'',s.oo||'',it.active===false?'Inactive':s.status])});
    xlsxExport('Item_Master_'+today(),[{name:'Items',aoa,cols:[{wch:9},{wch:42},{wch:18},{wch:6},...Array(8).fill({wch:12})]}]);
  },
  // lines
  addLine(el){const f=UI.f[el.dataset.f];f.lines.push(el.dataset.f==='dr'?{itemId:'',qty:'',unitCost:''}:{itemId:'',qty:''});render()},
  delLine(el){const f=UI.f[el.dataset.f];f.lines.splice(+el.dataset.i,1);if(!f.lines.length)ACT.addLine(el);render()},
  clearForm(el){UI.f[el.dataset.f]=el.dataset.f==='dr'?newDR():newMRIS();render()},
  lineItem(el){
    const f=UI.f[el.dataset.f];const i=+el.dataset.i;const l=f.lines[i];l.itemId=el.value;
    if(el.dataset.f==='dr'&&el.value&&(l.unitCost===''||l.unitCost==null)){const s=stockOf(el.value);l.unitCost=s.lastCost?r2(s.lastCost):''}
    if(i===f.lines.length-1&&el.value)f.lines.push(el.dataset.f==='dr'?{itemId:'',qty:'',unitCost:''}:{itemId:'',qty:''});
    render();
  },
  drPickPR(el){
    const f=UI.f.dr;f.prId=el.value;if(!el.value)return render();
    const p=DB.c.prs[el.value];const rec=prReceived(p);
    f.lines=p.lines.map(l=>({itemId:l.itemId,qty:Math.max(0,l.qty-(rec[l.itemId]||0)),unitCost:l.unitCost??''})).filter(l=>l.qty>0);
    if(!f.lines.length)f.lines=[{itemId:'',qty:'',unitCost:''}];render();
  },
  async saveDR(){
    const f=UI.f.dr;checkDate(f.date);
    if(!f.refNo.trim())throw new Error('DR No. is required');
    const lines=f.lines.filter(l=>l.itemId&&+l.qty>0).map(l=>({itemId:l.itemId,qty:+l.qty,unitCost:l.unitCost===''?null:+l.unitCost}));
    if(!lines.length)throw new Error('Add at least one item with a quantity');
    const bad=lines.find(l=>l.unitCost==null||l.unitCost<0);if(bad)throw new Error('Unit cost is required for '+DB.c.items[bad.itemId].name);
    if(list('txns').some(t=>t.type==='DR'&&!t.voided&&t.refNo.trim().toLowerCase()===f.refNo.trim().toLowerCase()&&(t.supplier||'').toLowerCase()===f.supplier.trim().toLowerCase()))throw new Error('DR '+f.refNo+' from this supplier is already recorded');
    const pr=f.prId?DB.c.prs[f.prId]:null;
    const id=uid();
    if(!singleBr())throw new Error('Choose one branch in the top bar first');
    await BE.set('txns',id,{branch:singleBr(),type:'DR',date:f.date,period:f.date.slice(0,7),refNo:f.refNo.trim(),supplier:f.supplier.trim(),invoiceNo:f.invoiceNo.trim(),prId:pr?.id||null,prNo:pr?.prNo||'',remarks:f.remarks.trim(),lines,total:r2(lines.reduce((a,l)=>a+l.qty*l.unitCost,0)),createdAt:Date.now(),createdBy:who()});
    UI.f.dr=newDR();toast('Delivery '+f.refNo+' saved — stock updated');render();
  },
  async saveMRIS(){
    const f=UI.f.mris;checkDate(f.date);
    if(!f.dept)throw new Error('Select the requesting department');if(!f.requestedBy.trim())throw new Error('Requested by is required');
    const agg={};f.lines.filter(l=>l.itemId&&+l.qty>0).forEach(l=>agg[l.itemId]=(agg[l.itemId]||0)+(+l.qty));
    const lines=Object.entries(agg).map(([itemId,qty])=>({itemId,qty}));
    if(!lines.length)throw new Error('Add at least one item with a quantity');
    for(const l of lines){const avail=Math.min(stockOf(l.itemId).qty,balanceAsOf(l.itemId,f.date));if(l.qty>avail+1e-9)throw new Error(`${DB.c.items[l.itemId].name}: only ${num(avail)} available${f.date<today()?' as of '+fmtDate(f.date):''}`)}
    if(!singleBr())throw new Error('Choose one branch in the top bar first');const bc=singleBr(),bp=bc===DEFAULT_BRANCH?'':bc+'-';
    const y=f.date.slice(0,4);const n=await BE.nextNumber('MRIS-'+bp+y);const refNo=`MRIS-${bp}${y}-${String(n).padStart(4,'0')}`;
    const id=uid();
    await BE.set('txns',id,{branch:bc,type:'MRIS',date:f.date,period:f.date.slice(0,7),refNo,dept:f.dept,requestedBy:f.requestedBy.trim(),purpose:f.purpose.trim(),lines,createdAt:Date.now(),createdBy:who()});
    UI.f.mris=newMRIS();render();
    openModal(`<h2>✅ ${refNo} saved</h2><p>${lines.length} item(s) issued to ${esc(f.dept)} and deducted from stock.</p><div class="row mt" style="justify-content:flex-end"><button class="btn" data-act="closeModal">Close</button><button class="btn pri" data-act="txPrint" data-id="${id}">🖨 Print MRIS</button></div>`);
  },
  // count
  countPost(){
    const f=UI.f.count;checkDate(f.date);
    const lines=[];for(const [id,c] of Object.entries(f.counts)){if(c===''||c==null||!DB.c.items[id])continue;const v=r4(+c-stockOf(id).qty);if(v)lines.push({itemId:id,qty:v})}
    if(!lines.length)throw new Error('No variances to post — counted quantities match the system');
    const val=lines.reduce((a,l)=>a+l.qty*stockOf(l.itemId).avg,0);
    confirmBox('Post count variances?',`${lines.length} item(s) will be adjusted, net value ${peso(val)}. This creates an ADJ entry dated ${fmtDate(f.date)}.`,'countPostGo');
  },
  async countPostGo(){
    const f=UI.f.count;const lines=[];for(const [id,c] of Object.entries(f.counts)){if(c===''||c==null||!DB.c.items[id])continue;const v=r4(+c-stockOf(id).qty);if(v)lines.push({itemId:id,qty:v})}
    if(!singleBr())throw new Error('Choose one branch in the top bar first');const bc=singleBr(),bp=bc===DEFAULT_BRANCH?'':bc+'-';
    const y=f.date.slice(0,4);const n=await BE.nextNumber('ADJ-'+bp+y);const refNo=`ADJ-${bp}${y}-${String(n).padStart(4,'0')}`;
    await BE.set('txns',uid(),{branch:bc,type:'ADJ',date:f.date,period:f.date.slice(0,7),refNo,reason:f.reason.trim()||'Physical count',lines,createdAt:Date.now(),createdBy:who()});
    UI.f.count.counts={};closeModal();toast(refNo+' posted');render();
  },
  countPrint(){
    const f=UI.f.count;const arr=activeItems().filter(i=>!f.category||i.category===f.category);
    printDoc(pHead('PHYSICAL COUNT SHEET','Count date: '+longDate(f.date)+' · '+esc(curBrLabel()))+groupByCat(arr.map(it=>({it}))).map(([c,a])=>`<table><thead><tr><th colspan="6" style="text-align:left">${esc(c)}</th></tr><tr><th>No.</th><th>Code</th><th>Description</th><th>Unit</th><th>System Qty</th><th style="width:90px">Counted</th></tr></thead><tbody>${a.map((x,i)=>`<tr><td>${i+1}</td><td>${esc(x.it.code)}</td><td>${esc(x.it.name)}</td><td>${esc(x.it.unit)}</td><td style="text-align:right">${num(stockOf(x.it.id).qty)}</td><td></td></tr>`).join('')}</tbody></table>`).join('')+signs([['Counted by',{}],['Witnessed by',{}],['Verified by',DB.settings.sign?.reviewed]]));
  },
  // transactions
  txView(el){txViewModal(el.dataset.id)},
  txPrint(el){printTxn(el.dataset.id)},
  txVoid(el){const t=DB.c.txns[el.dataset.id];confirmBox('Void '+esc(t.refNo)+'?','The entry stays in the log marked VOID and its quantities stop counting toward stock.','txVoidGo',{id:t.id},true,true)},
  async txVoidGo(el){
    const reason=($('#cfReason')?.value||'').trim();if(!reason)throw new Error('Enter a reason');
    const t=DB.c.txns[el.dataset.id];checkDate(t.date);
    if(t.type==='DR'){for(const l of t.lines){const s=stockOf(l.itemId);if(s.qty-l.qty< -1e-9)throw new Error(`Cannot void: ${DB.c.items[l.itemId]?.name} would go negative (already issued). Void the related MRIS first or post an adjustment.`)}}
    await BE.patch('txns',t.id,{voided:true,voidReason:reason,voidedBy:who(),voidedAt:Date.now()});closeModal();toast(t.refNo+' voided');
  },
  stockPick(el){location.hash='#/supplies/stockcard/'+el.value},
  stockExport(el){
    const it=DB.c.items[el.dataset.id];const aoa=[[it.code+' — '+it.name],['Category: '+it.category,'','Unit: '+it.unit],[],['Date','Type','Ref No.','Supplier / Dept','In','Out','Balance','Unit Cost','Amount','Avg Cost','Balance Value']];
    stockOf(it.id).entries.forEach(e=>aoa.push([e.t.date,TYPES[e.t.type].short,e.t.refNo,partyOf(e.t),e.q>0?r2(e.q):'',e.q<0?r2(-e.q):'',r2(e.bal),r2(e.cost),r2(Math.abs(e.amt)),r2(e.avg),r2(e.val)]));
    xlsxExport('Stock_Card_'+it.code,[{name:'Stock Card',aoa,cols:[{wch:11},{wch:6},{wch:16},{wch:26},...Array(7).fill({wch:11})]}]);
  },
  // reports
  repExport(el){
    const sub=el.dataset.sub,ym=UI.f.rep.ym;
    if(sub==='inventory')return exportMonthly();
    if(sub==='dept'){const {g,lines}=deptData(ym);xlsxExport('Consumption_by_Dept_'+ym,[{name:'By Department',aoa:[['Department','MRIS count','Amount'],...g.map(([d,v])=>[d,v.n,r2(v.a)])]},{name:'Details',aoa:[['Date','MRIS No.','Department','Requested by','Item','Qty','Unit','Amount'],...lines.map(x=>[x.t.date,x.t.refNo,x.t.dept,x.t.requestedBy,x.it.name,x.l.qty,x.it.unit,r2(x.a)])]}])}
    else{const {g,lines}=delivData(ym);xlsxExport('Deliveries_'+ym,[{name:'By Supplier',aoa:[['Supplier','DR count','Amount'],...g.map(([s,v])=>[s,v.n,r2(v.a)])]},{name:'Details',aoa:[['Date','DR No.','Supplier','Invoice','PR No.','Item','Qty','Unit','Unit Cost','Amount'],...lines.map(x=>[x.t.date,x.t.refNo,x.t.supplier,x.t.invoiceNo,x.t.prNo,x.it.name,x.l.qty,x.it.unit,x.l.unitCost,r2(x.a)])]}])}
  },
  repPrint(el){
    const sub=el.dataset.sub,ym=UI.f.rep.ym;const T0='FOR THE MONTH OF '+monthLabel(ym).toUpperCase();
    if(sub==='inventory'){const {rep,rows}=repRows();const T=sumRows(rows);
      return printDoc(pHead(`INVENTORY OF OFFICE SUPPLIES & MATERIALS (${esc(curBrLabel().toUpperCase())})`,T0)+`<p style="text-align:center">Beginning ${num(T.begA)} + Deliveries ${num(T.drA)} − Withdrawals ${num(T.isA)} ± Adjustments ${num(T.adjA)} = <b>Ending ${num(T.endA)}</b></p>`+invTable(rep,rows,UI.f.rep.daily)+stdSigns(),true,UI.f.rep.daily);}
    const tbl=$('main .tbl-wrap table')?.outerHTML||'';const sum=$('main .grid.g2 table')?.outerHTML||'';
    printDoc(pHead(sub==='dept'?'CONSUMPTION BY DEPARTMENT':'DELIVERIES REPORT',T0)+sum+tbl+stdSigns(),true);
  },
  // PR
  prPickAll(){for(const [id,q] of Object.entries(UI.f.pr.qty))UI.f.pr.pick[id]=+q>0;render()},
  prCreate(){
    const P=UI.f.pr;const lines=Object.entries(P.pick).filter(([id,v])=>v&&+P.qty[id]>0&&DB.c.items[id]).map(([id])=>{const s=stockOf(id);return {itemId:id,qty:+P.qty[id],unitCost:r2(s.lastCost||s.avg)||null}});
    if(!lines.length)throw new Error('Tick at least one item with an order quantity');
    UIm.prLines=lines;const y=today().slice(0,4);
    openModal(`<h2>Create Purchase Request</h2><p class="muted">${lines.length} item(s) · est. ${peso(lines.reduce((a,l)=>a+l.qty*(l.unitCost||0),0))} · PR No. ${esc(DB.settings.prPrefix)}${y}-${String((DB.counters['PR-'+y]||0)+1).padStart(3,'0')} (assigned on save)</p>
    <form data-submit="prSave"><div class="row"><div class="field"><label>PR date</label><input type="date" name="date" value="${today()}"></div><div class="field"><label>Cost center</label><input name="costCenter" value="${esc(DB.settings.costCenter)}"></div></div>
    <div class="row mt"><div class="field"><label>Requested by</label><input name="requestedBy" value="${esc(DB.userName||DB.settings.sign?.prepared?.name||'')}"></div><div class="field" style="flex:2"><label>Purpose</label><input name="purpose" value="Replenishment of office supplies & materials"></div></div>
    <div class="row mt" style="justify-content:flex-end"><button type="button" class="btn" data-act="closeModal">Cancel</button><button class="btn pri">Create PR</button></div></form>`);
  },
  async prSave(form){
    const fd=new FormData(form);const date=fd.get('date')||today();const y=date.slice(0,4);const n=await BE.nextNumber('PR-'+y);
    const prNo=`${DB.settings.prPrefix}${y}-${String(n).padStart(3,'0')}`;const id=uid();
    if(!singleBr())throw new Error('Choose one branch in the top bar first');
    await BE.set('prs',id,{branch:singleBr(),prNo,date,costCenter:fd.get('costCenter'),requestedBy:fd.get('requestedBy'),purpose:fd.get('purpose'),lines:UIm.prLines,status:'Open',createdAt:Date.now(),createdBy:who()});
    UI.f.pr={qty:{},pick:{}};closeModal();toast('PR '+prNo+' created');render();printPR(id);
  },
  prView(el){prViewModal(el.dataset.id)},
  prPrint(el){printPR(el.dataset.id)},
  prReceive(el){UI.f.dr=newDR();location.hash='#/supplies/receive';setTimeout(()=>ACT.drPickPR({value:el.dataset.id}),0)},
  prCancel(el){confirmBox('Cancel PR?','The PR will be marked Cancelled and removed from "on order".','prCancelGo',{id:el.dataset.id},true)},
  async prCancelGo(el){await BE.patch('prs',el.dataset.id,{status:'Cancelled',cancelledBy:who(),cancelledAt:Date.now()});closeModal();toast('PR cancelled')},
  // settings
  async saveSettings(form){
    const fd=new FormData(form);const lines=k=>(fd.get(k)||'').split('\n').map(s=>s.trim()).filter(Boolean);
    const sign={};for(const k of ['prepared','reviewed','checked','approved'])sign[k]={name:fd.get(`sign.${k}.name`)||'',title:fd.get(`sign.${k}.title`)||''};
    await BE.saveSettings({hubName:fd.get('hubName'),companyName:fd.get('companyName'),costCenter:fd.get('costCenter'),prPrefix:fd.get('prPrefix'),coverMonths:+fd.get('coverMonths')||2,categories:lines('categories'),departments:lines('departments'),units:lines('units'),suppliers:lines('suppliers'),sign});
    toast('Settings saved');
  },
  async saveCounters(form){for(const [k,v] of new FormData(form).entries())await BE.setCounter(k,Math.max(0,parseInt(v)||0));toast('Numbering saved')},
  closePeriod(el){const ym=el.dataset.ym;confirmBox('Close '+monthLabel(ym)+'?','Ending balances will be snapshotted and the month locked against new or voided entries.','closePeriodGo',{ym})},
  async closePeriodGo(el){
    const ym=el.dataset.ym;const rows=monthReport(ym).rows;const snap={};rows.forEach(r=>{if(r.endQ||r.endA)snap[r.it.id]={q:r4(r.endQ),a:r2(r.endA)}});
    await BE.set('periods',ym,{ym,closed:true,closedAt:Date.now(),closedBy:who(),endValue:r2(sumRows(rows).endA),snapshot:snap});closeModal();toast(monthLabel(ym)+' closed');
  },
  async reopenPeriod(el){await BE.patch('periods',el.dataset.ym,{closed:false,reopenedAt:Date.now(),reopenedBy:who()});toast(monthLabel(el.dataset.ym)+' reopened')},
  // ---- users & levels ----
  userModal(el){
    const id=el.dataset.id;const u=id?DB.users[id]:{role:'staff',active:true};
    const levels=[['admin','Admin'],...Object.entries(DB.roles).map(([k,r])=>[k,r.name])];
    openModal(`<h2>${id?'Edit user':'Add user'}</h2><form data-submit="userSave" data-id="${id||''}">
     <div class="row"><div class="field"><label>Username *</label><input name="username" value="${esc(u.username||'')}" ${id?'disabled':'required'} autocapitalize="none" spellcheck="false" placeholder="e.g. jdelacruz"></div><div class="field" style="flex:1.5"><label>Full name *</label><input name="name" required value="${esc(u.name||'')}"></div></div>
     <div class="row mt"><div class="field"><label>Level</label><select name="role">${levels.map(([k,l])=>`<option value="${k}" ${k===u.role?'selected':''}>${esc(l)}</option>`).join('')}</select></div>
     ${id?`<div class="field"><label>Status</label><select name="active"><option value="1" ${u.active!==false?'selected':''}>Active</option><option value="0" ${u.active===false?'selected':''}>Disabled</option></select></div>`:''}</div>
     ${id?'':`<div class="row mt"><div class="field"><label>Password * (min 6)</label><input name="password" type="password" required minlength="6" autocomplete="new-password"></div><div class="field"><label>Confirm password *</label><input name="password2" type="password" required autocomplete="new-password"></div></div>`}
     <h3 class="mt">Branch access</h3><div class="row">${isMainAdmin()?`<label class="chk" style="padding:0"><input type="checkbox" name="allBr" ${!id||u.allBranches!==false?'checked':''}> All branches (main admin / company-wide)</label>`:''}</div>
     <div class="row" style="gap:10px;margin-top:6px">${myBrs().map(c=>`<label class="chk" style="padding:0"><input type="checkbox" name="br_${c}" ${(u.branches||[]).includes(c)||(!isMainAdmin()&&myBrs().length===1)?'checked':''}> ${esc(c)} — ${esc(brName(c))}</label>`).join('')}</div>
     <p class="small muted">An Admin with all branches is a <b>main admin</b>; an Admin with selected branches is a <b>branch admin</b> who only sees and manages those branches.</p>
     <h3 class="mt">Module access</h3><p class="small muted" style="margin-top:-6px">Applies to non-admin levels; Admin and Superadmin always manage every module. <b>Manage</b> = can do what the level's permissions allow; <b>View</b> = read-only; HR <b>Self-service</b> = own time clock, leave, payslips and 201 only.</p>
     <div class="row">${MODULES.map(([k,l,o])=>`<div class="field"><label>${esc(l)}</label><select name="mod_${k}">${o.map(a=>`<option value="${a}" ${((u.modules||{})[k]||MOD_DEFAULT[k])===a?'selected':''}>${MOD_LABEL[a]}</option>`).join('')}</select></div>`).join('')}</div>
     <p class="small muted">Usernames: 3–30 characters, lowercase letters, numbers, dot, dash or underscore.</p>
     <div class="row mt" style="justify-content:flex-end"><button type="button" class="btn" data-act="closeModal">Cancel</button><button class="btn pri">${id?'Save changes':'Create user'}</button></div></form>`);
  },
  async userSave(form){
    const fd=new FormData(form);const id=form.dataset.id;const name=(fd.get('name')||'').trim();const role=fd.get('role');
    if(!name)throw new Error('Full name is required');if(role==='superadmin'||!(role==='admin'||DB.roles[role]))throw new Error('Pick a valid level');
    const modules={};MODULES.forEach(([k])=>modules[k]=fd.get('mod_'+k)||MOD_DEFAULT[k]);
    const allBranches=isMainAdmin()&&!!fd.get('allBr');const branches=allBranches?[]:myBrs().filter(c=>fd.get('br_'+c));
    if(!allBranches&&!branches.length)throw new Error('Choose at least one branch (or All branches)');
    if(id&&!canManageUser(DB.users[id]))throw new Error('Only a main admin can change this user');
    if(id){await BE.updateUser(id,{name,role,modules,allBranches,branches,active:fd.get('active')==='1'});closeModal();return toast('User updated')}
    const username=normUser(fd.get('username'));
    if(!/^[a-z0-9._-]{3,30}$/.test(username))throw new Error('Username must be 3–30 characters: a–z, 0–9, dot, dash or underscore');
    if(username==='superadmin')throw new Error('That username is reserved');
    if(Object.values(DB.users).some(u=>u.username===username&&u.status!=='replaced'))throw new Error('Username "'+username+'" is already taken');
    const pw=fd.get('password');if(pw.length<6)throw new Error('Password must be at least 6 characters');if(pw!==fd.get('password2'))throw new Error('Passwords do not match');
    await BE.addUser({username,name,role,password:pw,modules,allBranches,branches});closeModal();toast('User '+username+' created');
  },
  userResetModal(el){const u=DB.users[el.dataset.id];if(!canManageUser(u))throw new Error('Not allowed');openModal(`<h2>Reset password — ${esc(u.username)}</h2><form data-submit="userReset" data-id="${u.uid}"><div class="row"><div class="field"><label>New password (min 6)</label><input name="password" type="password" required minlength="6" autocomplete="new-password"></div><div class="field"><label>Confirm</label><input name="password2" type="password" required autocomplete="new-password"></div></div><p class="small muted">The user signs in with the new password right away. Tell them to change it via 🔑 Password.</p><div class="row mt" style="justify-content:flex-end"><button type="button" class="btn" data-act="closeModal">Cancel</button><button class="btn pri">Reset password</button></div></form>`)},
  async userReset(form){const fd=new FormData(form);const pw=fd.get('password');if(pw.length<6)throw new Error('Password must be at least 6 characters');if(pw!==fd.get('password2'))throw new Error('Passwords do not match');await BE.resetPassword(form.dataset.id,pw);closeModal();toast('Password reset')},
  async userToggle(el){const u=DB.users[el.dataset.id];if(!canManageUser(u))throw new Error('Not allowed');await BE.updateUser(u.uid,{active:u.active===false});toast(u.username+(u.active===false?' enabled':' disabled'))},
  roleModal(el){
    const id=el.dataset.id;const r=id?DB.roles[id]:{name:'',perms:{}};
    openModal(`<h2>${id?'Edit level':'Add user level'}</h2><form data-submit="roleSave" data-id="${id||''}"><div class="field"><label>Level name *</label><input name="name" required value="${esc(r.name)}" placeholder="e.g. Custodian, Viewer, Branch Clerk"></div>
     <h3 class="mt">Permissions</h3><div class="grid" style="grid-template-columns:1fr 1fr;gap:8px">${PERMS.map(([k,l])=>`<label class="chk" style="padding:0"><input type="checkbox" name="p_${k}" ${r.perms?.[k]?'checked':''}> ${l}</label>`).join('')}</div>
     <p class="small muted">All levels can view dashboards, stock cards and reports. Managing users is limited to Admin and Superadmin; database import/export to the Superadmin.</p>
     <div class="row mt" style="justify-content:flex-end"><button type="button" class="btn" data-act="closeModal">Cancel</button><button class="btn pri">Save level</button></div></form>`);
  },
  async roleSave(form){
    const fd=new FormData(form);const name=(fd.get('name')||'').trim();if(!name)throw new Error('Level name is required');
    const id=form.dataset.id||('lvl_'+name.toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'')+'_'+Math.random().toString(36).slice(2,5));
    if(['superadmin','admin'].includes(id)||Object.entries(DB.roles).some(([k,r])=>k!==id&&r.name.toLowerCase()===name.toLowerCase()))throw new Error('A level with that name already exists');
    const perms={};PERMS.forEach(([k])=>{if(fd.get('p_'+k))perms[k]=true});
    await BE.saveRole(id,{name,perms,system:!!DB.roles[id]?.system,updatedAt:Date.now(),updatedBy:who()});closeModal();toast('Level saved');
  },
  roleDelete(el){confirmBox('Delete level "'+esc(DB.roles[el.dataset.id].name)+'"?','No users are assigned to it.','roleDeleteGo',{id:el.dataset.id},true)},
  async roleDeleteGo(el){if(Object.values(DB.users).some(u=>u.role===el.dataset.id&&u.status!=='replaced'))throw new Error('Level still has users');await BE.deleteRole(el.dataset.id);closeModal();toast('Level deleted')},
  changePwModal(){openModal(`<h2>Change my password</h2><form data-submit="changePw"><div class="field"><label>Current password</label><input name="cur" type="password" required autocomplete="current-password"></div><div class="row mt"><div class="field"><label>New password (min 6)</label><input name="pw" type="password" required minlength="6" autocomplete="new-password"></div><div class="field"><label>Confirm</label><input name="pw2" type="password" required autocomplete="new-password"></div></div>${isSuper()?'<p class="small muted">After changing it, the built-in superadmin password stops working — only your new password will.</p>':''}<div class="row mt" style="justify-content:flex-end"><button type="button" class="btn" data-act="closeModal">Cancel</button><button class="btn pri">Change password</button></div></form>`)},
  async changePw(form){const fd=new FormData(form);const pw=fd.get('pw');if(pw.length<6)throw new Error('Password must be at least 6 characters');if(pw!==fd.get('pw2'))throw new Error('Passwords do not match');await BE.changeOwnPassword(fd.get('cur'),pw);closeModal();toast('Password changed')},
  // ---- database import / export (superadmin) ----
  importModal(){if(!isSuper())throw new Error('Superadmin only');openModal(`<h2>Import database (JSON)</h2><p>Choose a backup made with <b>Export database</b>. Records that already exist (same ID) are skipped — nothing is overwritten or deleted. Users are not imported. Works for Office Supplies and Asset Inventory data (e.g. <b>assets_import.json</b>).</p><form data-submit="importGo"><input type="file" name="file" accept=".json,application/json" required><div class="row mt" style="justify-content:flex-end"><button type="button" class="btn" data-act="closeModal">Cancel</button><button class="btn pri">Import</button></div></form>`)},
  async importGo(form){
    if(!isSuper())throw new Error('Superadmin only');
    const f=new FormData(form).get('file');if(!f||!f.size)throw new Error('Choose a file');
    let d;try{d=JSON.parse(await f.text())}catch(e){throw new Error('Not a valid JSON backup')}
    const res=[];
    for(const col of ['items','prs','txns','periods','fa','fae']){const src=d[col]||{};const docs=Object.entries(src).filter(([id])=>!DB.c[col][id]).map(([id,v])=>({...v,id}));if(docs.length)await BE.setMany(col,docs);res.push(`${col}: ${docs.length} added`)}
    if(d.settings)await BE.saveSettings(d.settings);
    for(const [k,v] of Object.entries(d.counters||{}))if((+v||0)>(DB.counters[k]||0))await BE.setCounter(k,+v);
    for(const [k,r] of Object.entries(d.roles||{}))if(!DB.roles[k]&&!['superadmin','admin'].includes(k))await BE.saveRole(k,r);
    closeModal();toast('Import done — '+res.join(', '));
  },
  backup(){if(!isSuper())throw new Error('Superadmin only');download('cwrvc_suite_backup_'+today()+'.json',JSON.stringify({exportedAt:new Date().toISOString(),exportedBy:who(),project:FIREBASE_CONFIG.projectId,settings:DB.settings,counters:DB.counters,roles:DB.roles,...DB.c},null,1),'application/json')},
  resetLocal(){confirmBox('Reset demo data?','All data stored in this browser will be deleted.','resetLocalGo',{},true)},
  resetLocalGo(){localStorage.removeItem(LS_KEY);location.reload()}
};
