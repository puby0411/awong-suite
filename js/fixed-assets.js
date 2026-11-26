/* CWRVC Hub — © AJWONG. All rights reserved. */
// Asset Inventory Management module
/* ===================== ASSET INVENTORY MANAGEMENT =====================
   Straight-line depreciation, same formula as the Excel register:
   months used = ROUND(MIN((asOf − dateAcquired)/365×12, life×12))
   accumulated = cost ÷ (life×12) × months used ;  NBV = cost − accumulated
   ===================================================================== */
const FA_CONDITIONS=['Good','Fair','Needs Repair','Unserviceable','For Verification'];
const FA_STATUSES=['In Use','Spare','Under Repair','For Disposal','Disposed','Missing','Transferred'];
const faCfg=()=>({...DEFAULT_SETTINGS.fa,...(DB.settings.fa||{})});
const branchName=c=>(faCfg().branches.find(b=>b[0]===c)||[c,c])[1];
const faCat=n=>faCfg().categories.find(c=>c.name===n);
const assets=()=>memo('fa',()=>list('fa').sort((a,b)=>(a.tag||'').localeCompare(b.tag||'')));
const faActive=()=>assets().filter(a=>a.status!=='Disposed');
function dep(a,asOf){
  asOf=asOf||today();const cost=+a.cost||0,lifeM=(+a.life||0)*12;let end=asOf;
  if(a.status==='Disposed'&&a.disposedDate&&a.disposedDate<end)end=a.disposedDate;
  if(!a.dateAcquired||!lifeM||a.dateAcquired>end)return {cost,lifeM,months:0,monthly:lifeM?cost/lifeM:0,acc:0,nbv:cost,remaining:lifeM,full:false};
  const months=Math.round(Math.min(daysBetween(a.dateAcquired,end)/365*12,lifeM));const monthly=cost/lifeM;const acc=Math.min(cost,monthly*months);
  return {cost,lifeM,months,monthly,acc,nbv:Math.max(0,cost-acc),remaining:lifeM-months,full:months>=lifeM};
}
const faTotals=(arr,asOf)=>arr.reduce((t,a)=>{const d=dep(a,asOf);t.n++;t.cost+=d.cost;t.acc+=d.acc;t.nbv+=d.nbv;t.monthly+=d.full?0:d.monthly;return t},{n:0,cost:0,acc:0,nbv:0,monthly:0});
function nextTag(branch,code){const pre=`${faCfg().tagPrefix}-${branch}-${code}-`;let n=0;for(const a of list('fa'))if((a.tag||'').startsWith(pre)){const k=parseInt(a.tag.slice(pre.length));if(k>n)n=k}return pre+String(n+1).padStart(3,'0')}
const condBadge=c=>`<span class="badge ${c==='Good'?'b-ok':c==='Fair'?'b-brand':c==='For Verification'||!c?'':'b-warn'}">${esc(c||'—')}</span>`;
const statBadge=s=>`<span class="badge ${s==='In Use'?'b-ok':['Missing','Disposed'].includes(s)?'b-bad':['For Disposal','Under Repair'].includes(s)?'b-warn':''}">${esc(s||'—')}</span>`;
const verifyDue=a=>a.status!=='Disposed'&&(!a.lastVerified||daysBetween(a.lastVerified,today())>365);
async function faEvent(assetId,tag,type,details,date){await BE.set('fae',uid(),{assetId,tag,type,details,date:date||today(),createdAt:Date.now(),by:who()})}
function faFiltered(){const f=UI.f.fa;return assets().filter(a=>(!f.branch||a.branch===f.branch)&&(!f.cat||a.category===f.cat)&&(!f.status||a.status===f.status)&&(!f.cond||a.condition===f.cond))}
const branchOpts=(sel,blank)=>(blank!==undefined?`<option value="">${esc(blank)}</option>`:'')+faCfg().branches.map(([c,n])=>`<option value="${esc(c)}" ${c===sel?'selected':''}>${esc(c)} — ${esc(n)}</option>`).join('');

const FA_NAV=[['overview','📊','Overview'],['register','🗂️','Asset Register'],['new','➕','Add Asset'],['__','','Monitoring'],['verify','✅','Physical Verification'],['reports','📑','Depreciation & Reports'],['history','🕘','Activity Log'],['__','','Admin'],['settings','⚙️','Asset Settings']];
function viewAssets(r){
  const pages={overview:faOverview,register:faRegister,new:faForm,edit:faForm,asset:faDetail,verify:faVerify,reports:faReports,history:faHistory,settings:faSettings};
  const fn=pages[r.page]||faOverview;const on=r.page==='asset'||r.page==='edit'?'register':r.page;
  return `<div class="module"><nav class="side">${FA_NAV.map(([k,ic,l])=>k==='__'?`<div class="grp">${l}</div>`:`<a href="#/assets/${k}" class="${on===k?'on':''}"><span>${ic}</span>${l}</a>`).join('')}</nav><main>${fn(r)}</main></div>`;
}
function faOverview(){
  const A=faActive(),T=faTotals(A);
  if(!assets().length)return `${head('Asset Inventory Management','')}<div class="card empty"><div style="font-size:42px">🏷️</div><h2>No assets yet</h2><p>Add assets one by one, or (Superadmin) import <b>assets_import.json</b> in Office Supplies → Settings → Import database.</p>${perm('fa_manage')?'<a class="btn pri" href="#/assets/new">+ Add asset</a>':''}</div>`;
  const cnt=s=>assets().filter(a=>a.status===s).length;
  const group=(key,label)=>{const g={};for(const a of A)(g[key(a)]=g[key(a)]||[]).push(a);return Object.entries(g).map(([k,arr])=>({k,label:label(k),...faTotals(arr)})).sort((a,b)=>b.cost-a.cost)};
  const tbl=(rows,h,link)=>`<table><thead><tr><th>${h}</th><th class="n">Assets</th><th class="n">Acquisition cost</th><th class="n">Accum. depreciation</th><th class="n">Net book value</th></tr></thead><tbody>${rows.map(x=>`<tr><td>${link(x)}</td><td class="n">${x.n}</td><td class="n">${peso(x.cost)}</td><td class="n">${peso(x.acc)}</td><td class="n">${peso(x.nbv)}</td></tr>`).join('')}<tr class="tot"><td>Total</td><td class="n">${T.n}</td><td class="n">${peso(T.cost)}</td><td class="n">${peso(T.acc)}</td><td class="n">${peso(T.nbv)}</td></tr></tbody></table>`;
  const kpi=(l,v,c,href)=>`<a class="card kpi" ${href?`href="${href}"`:''} style="color:inherit"><div class="l">${l}</div><div class="v" ${c?`style="color:${c}"`:''}>${v}</div></a>`;
  const due=A.filter(verifyDue).length,full=A.filter(a=>a.status==='In Use'&&dep(a).full).length;
  return `${head('Asset Inventory Management',esc(DB.settings.companyName)+' · as of '+fmtDate(today()),perm('fa_manage')?'<a class="btn pri" href="#/assets/new">+ Add asset</a>':'')}
  <div class="formula">Straight-line depreciation: <b>Cost ÷ (useful life × 12)</b> per month, up to the useful life · <b>Net Book Value = Cost − Accumulated Depreciation</b> (same formula as your Excel register).</div>
  <div class="grid g4">${kpi('Total assets (excl. disposed)',num(T.n))}${kpi('Acquisition cost',peso(T.cost))}${kpi('Accumulated depreciation',peso(T.acc))}${kpi('Net book value',peso(T.nbv),'var(--brand)')}</div>
  <div class="grid g4 mt">${kpi('Missing',cnt('Missing'),'var(--bad)','#/assets/register')}${kpi('Needs repair / Under repair',assets().filter(a=>a.condition==='Needs Repair'||a.status==='Under Repair').length,'var(--warn)')}${kpi('For disposal',cnt('For Disposal'),'var(--warn)')}${kpi('Verification due (>12 mos)',due,due?'var(--warn)':'','#/assets/verify')}</div>
  <p class="small muted">${full} asset(s) are fully depreciated but still in use · Monthly depreciation now: <b>${peso(T.monthly)}</b></p>
  <div class="card mt"><h3>By branch</h3>${tbl(group(a=>a.branch,k=>k+' — '+branchName(k)),'Branch',x=>`<a href="#/assets/register" data-act="faGo" data-branch="${esc(x.k)}">${esc(x.label)}</a>`)}</div>
  <div class="card mt"><h3>By category</h3>${tbl(group(a=>a.category,k=>k),'Category',x=>`<a href="#/assets/register" data-act="faGo" data-cat="${esc(x.k)}">${esc(x.label)}</a>`)}</div>`;
}
function faRegister(){
  const f=UI.f.fa;const arr=faFiltered();const T=faTotals(arr);
  return `${head('Asset Register',arr.length+' assets shown',`${perm('fa_manage')?'<a class="btn pri" href="#/assets/new">+ Add asset</a>':''}<button class="btn" data-act="faExport">⬇ Export Excel</button><button class="btn" data-act="faPrintTags">🏷 Print tags</button>`)}
  <div class="toolbar"><div class="field" style="flex:1 1 240px"><label>Search</label><input placeholder="Tag, description, location, custodian…" data-filter="#faTbl"></div>
   <div class="field"><label>Branch</label><select data-bind="fa.branch" data-rr>${branchOpts(f.branch,'All branches')}</select></div>
   <div class="field"><label>Category</label><select data-bind="fa.cat" data-rr>${opts(faCfg().categories.map(c=>c.name),f.cat,'All categories')}</select></div>
   <div class="field" style="flex:0 1 160px"><label>Status</label><select data-bind="fa.status" data-rr>${opts(FA_STATUSES,f.status,'All')}</select></div>
   <div class="field" style="flex:0 1 160px"><label>Condition</label><select data-bind="fa.cond" data-rr>${opts(FA_CONDITIONS,f.cond,'All')}</select></div></div>
  <div class="formula" style="margin-bottom:10px">Cost <b>${peso(T.cost)}</b> · Accumulated <b>${peso(T.acc)}</b> · NBV <b>${peso(T.nbv)}</b></div>
  <div class="tbl-wrap"><table id="faTbl"><thead><tr><th>Tag</th><th>Description</th><th>Category</th><th>Branch / Location</th><th>Acquired</th><th class="n">Cost</th><th class="n">NBV</th><th>Condition</th><th>Status</th></tr></thead><tbody>
  ${arr.map(a=>{const d=dep(a);return `<tr><td style="white-space:nowrap"><a href="#/assets/asset/${a.id}"><b>${esc(a.tag)}</b></a></td><td style="max-width:380px">${esc(a.description)}${a.custodian?`<div class="small muted">👤 ${esc(a.custodian)}</div>`:''}</td><td class="small">${esc(a.category)}</td><td class="small"><b>${esc(a.branch)}</b> ${esc(a.location)}</td><td class="small" style="white-space:nowrap">${fmtDate(a.dateAcquired)}${a.dateApprox?' ~':''}</td><td class="n">${peso(d.cost)}</td><td class="n">${peso(d.nbv)}</td><td>${condBadge(a.condition)}</td><td>${statBadge(a.status)}</td></tr>`}).join('')||'<tr><td colspan="9" class="empty">No assets match</td></tr>'}
  </tbody></table></div>`;
}
function faDetail(r){
  const a=DB.c.fa[r.arg];if(!a)return '<div class="card empty">Asset not found. <a href="#/assets/register">Back to register</a></div>';
  const d=dep(a);const ev=list('fae').filter(e=>e.assetId===a.id).sort((x,y)=>(y.createdAt||0)-(x.createdAt||0));
  const y0=+a.dateAcquired.slice(0,4),y1=+addDays(a.dateAcquired,Math.ceil((+a.life||0)*365.25)).slice(0,4);const sched=[];let prev=0;
  for(let y=y0;y<=Math.min(y1,y0+60);y++){const x=dep({...a,status:'In Use'},y+'-12-31');sched.push({y,dep:x.acc-prev,acc:x.acc,nbv:x.nbv});prev=x.acc}
  const row=(l,v)=>`<div><div class="muted small">${l}</div><div>${v||'—'}</div></div>`;
  const mv=perm('fa_move'),mg=perm('fa_manage');
  return `${head(esc(a.tag),esc(a.description),`${mg?`<a class="btn" href="#/assets/edit/${a.id}">✏️ Edit</a>`:''}${mv?`<button class="btn" data-act="faTransfer" data-id="${a.id}">🔁 Transfer</button><button class="btn" data-act="faVerifyOne" data-id="${a.id}">✅ Verify</button><button class="btn" data-act="faStatus" data-id="${a.id}">Status</button>`:''}<button class="btn" data-act="faTagOne" data-id="${a.id}">🏷 Tag</button>`)}
  <div class="row" style="gap:8px;margin:-6px 0 14px">${statBadge(a.status)} ${condBadge(a.condition)} ${verifyDue(a)?'<span class="badge b-warn">Verification due</span>':''} ${d.full?'<span class="badge">Fully depreciated</span>':''}</div>
  <div class="grid g2"><div class="card"><h3>Details</h3><div class="grid" style="grid-template-columns:1fr 1fr;gap:12px">
   ${row('Category',esc(a.category)+' ('+esc(a.code)+')')}${row('Branch',esc(a.branch)+' — '+esc(branchName(a.branch)))}${row('Location',esc(a.location))}${row('Department',esc(a.department))}
   ${row('Person accountable',esc(a.custodian))}${row('Supplier',esc(a.supplier))}${row('Serial no.',esc(a.serialNo))}${row('Plate / engine no.',esc(a.plateNo))}
   ${row('Date acquired',fmtDate(a.dateAcquired)+(a.dateApprox?' <span class="small muted">(month only in source)</span>':''))}${row('Last physical verification',a.lastVerified?fmtDate(a.lastVerified):'<span class="warnline">Never</span>')}
   ${a.status==='Disposed'?row('Disposed',fmtDate(a.disposedDate)+' · '+esc(a.disposalMethod||'')+(a.disposalProceeds?' · '+peso(a.disposalProceeds):'')):''}${row('Remarks',esc(a.remarks))}</div></div>
  <div class="card"><h3>Depreciation (as of ${fmtDate(today())})</h3><div class="grid" style="grid-template-columns:1fr 1fr;gap:12px">
   ${row('Acquisition cost','<b>'+peso(d.cost)+'</b>')}${row('Useful life',(+a.life||0)+' years ('+d.lifeM+' months)')}${row('Monthly depreciation',peso(d.monthly))}${row('Months used / remaining',d.months+' / '+d.remaining)}
   ${row('Accumulated depreciation',peso(d.acc))}${row('Net book value','<b style="color:var(--brand)">'+peso(d.nbv)+'</b>')}</div>
   <div class="tbl-wrap mt" style="max-height:260px"><table><thead><tr><th>Year</th><th class="n">Depreciation</th><th class="n">Accumulated</th><th class="n">Book value (Dec 31)</th></tr></thead><tbody>${sched.map(s=>`<tr><td>${s.y}</td><td class="n">${peso(s.dep)}</td><td class="n">${peso(s.acc)}</td><td class="n">${peso(s.nbv)}</td></tr>`).join('')}</tbody></table></div></div></div>
  <div class="card mt"><h3>History</h3>${ev.length?`<table><thead><tr><th>Date</th><th>Activity</th><th>Details</th><th>By</th></tr></thead><tbody>${ev.map(e=>`<tr><td>${fmtDate(e.date)}</td><td><span class="badge b-brand">${esc(e.type)}</span></td><td>${esc(e.details)}</td><td class="small muted">${esc(e.by)}</td></tr>`).join('')}</tbody></table>`:'<p class="muted">No activity recorded yet.</p>'}</div>`;
}
function faForm(r){
  const id=r.page==='edit'?r.arg:'';const a=id?DB.c.fa[id]:{branch:faCfg().branches[0]?.[0],category:'',condition:'Good',status:'In Use',dateAcquired:today()};
  if(id&&!a)return '<div class="card empty">Asset not found.</div>';
  if(!perm('fa_manage'))return '<div class="card empty">Your level cannot add or edit assets.</div>';
  const locs=[...new Set(list('fa').map(x=>x.location).filter(Boolean))].sort(),sups=[...new Set(list('fa').map(x=>x.supplier).filter(Boolean))].sort(),custs=[...new Set(list('fa').map(x=>x.custodian).filter(Boolean))].sort();
  const dl=(id,arr)=>`<datalist id="${id}">${arr.map(v=>`<option value="${esc(v)}">`).join('')}</datalist>`;
  const f=(label,name,val,extra='')=>`<div class="field"><label>${label}</label><input name="${name}" value="${esc(val??'')}" ${extra}></div>`;
  return `${head(id?'Edit '+esc(a.tag):'Add Asset',id?'Tag stays the same when details change.':'The tag is assigned automatically: '+esc(faCfg().tagPrefix)+'-BRANCH-CODE-###')}
  <form class="card" data-submit="faSave" data-id="${id}">
   <div class="row">${f('Description *','description',a.description,'required style="min-width:320px"')}</div>
   <div class="row mt"><div class="field"><label>Category *</label><select name="category" required>${opts(faCfg().categories.map(c=>c.name),a.category,'— Select —')}</select></div>
    <div class="field"><label>Branch *</label><select name="branch">${branchOpts(a.branch)}</select></div>${f('Location / site','location',a.location,'list="dlLoc"')}${f('Department','department',a.department)}</div>
   <div class="row mt">${f('Person accountable','custodian',a.custodian,'list="dlCust"')}${f('Supplier','supplier',a.supplier,'list="dlSup"')}${f('Serial no.','serialNo',a.serialNo)}${f('Plate / engine no.','plateNo',a.plateNo)}</div>
   <div class="row mt">${f('Date acquired *','dateAcquired',a.dateAcquired,'type="date" required')}${f('Acquisition cost (₱) *','cost',a.cost,'type="number" step="0.01" min="0" required')}${f('Useful life (years)','life',a.life,'type="number" min="1" step="1" placeholder="category default"')}
    <div class="field"><label>Condition</label><select name="condition">${opts(FA_CONDITIONS,a.condition)}</select></div><div class="field"><label>Status</label><select name="status">${opts(FA_STATUSES.filter(s=>s!=='Disposed'||a.status==='Disposed'),a.status)}</select></div></div>
   ${id?'':`<div class="row mt">${f('Tag (optional override)','tag','','placeholder="auto"')}</div>`}
   <div class="field mt"><label>Remarks</label><input name="remarks" value="${esc(a.remarks||'')}"></div>${dl('dlLoc',locs)}${dl('dlSup',sups)}${dl('dlCust',custs)}
   <div class="row mt" style="justify-content:flex-end"><a class="btn" href="${id?'#/assets/asset/'+id:'#/assets/register'}">Cancel</a><button class="btn pri">${id?'Save changes':'Add asset'}</button></div></form>`;
}
function faVerify(){
  const f=UI.f.fav;const br=f.branch;
  const arr=br?faActive().filter(a=>a.branch===br&&(!f.loc||a.location===f.loc)):[];const locs=[...new Set(faActive().filter(a=>a.branch===br).map(a=>a.location||''))].sort();
  const done=Object.values(f.rows).filter(x=>x.res).length;
  return `${head('Physical Verification','Walk the site, mark each asset Found / Not found and its condition, then post. Not found → status Missing.')}${perm('fa_move')?'':ro()}
  <div class="toolbar"><div class="field"><label>Branch</label><select data-bind="fav.branch" data-change="favBranch">${branchOpts(br,'— Choose branch —')}</select></div>
   <div class="field"><label>Location</label><select data-bind="fav.loc" data-rr>${opts(locs,f.loc,'All locations')}</select></div>
   <div class="field" style="flex:0 1 170px"><label>Verification date</label><input type="date" data-bind="fav.date" value="${esc(f.date)}"></div>
   ${br?`<button class="btn" data-act="favPrint">🖨 Print checklist</button><button class="btn" data-act="favAllFound">Mark all found</button><button class="btn pri" data-act="favPost" ${perm('fa_move')?'':'disabled'}>Post verification</button>`:''}</div>
  ${br?`<div class="tbl-wrap"><table><thead><tr><th>Tag</th><th>Description</th><th>Location</th><th>Custodian</th><th>Last verified</th><th>Result</th><th>Condition</th><th>Notes</th></tr></thead><tbody>
  ${arr.map(a=>{const x=f.rows[a.id]||{};return `<tr><td style="white-space:nowrap"><a href="#/assets/asset/${a.id}">${esc(a.tag)}</a></td><td style="max-width:320px" class="small">${esc(a.description)}</td><td class="small">${esc(a.location)}</td><td class="small">${esc(a.custodian)}</td><td class="small ${verifyDue(a)?'warnline':''}">${a.lastVerified?fmtDate(a.lastVerified):'Never'}</td>
   <td><select data-bind="fav.rows.${a.id}.res" style="width:120px">${opts(['Found','Not found'],x.res,'—')}</select></td><td><select data-bind="fav.rows.${a.id}.cond" style="width:150px">${opts(FA_CONDITIONS,x.cond||a.condition)}</select></td><td><input data-bind="fav.rows.${a.id}.notes" value="${esc(x.notes||'')}" style="width:160px"></td></tr>`}).join('')||'<tr><td colspan="8" class="empty">No assets here</td></tr>'}
  </tbody></table></div><p class="small muted">${arr.length} assets · ${done} marked</p>`:'<div class="card empty">Choose a branch to start.</div>'}`;
}
function faReports(){
  const f=UI.f.far;const arr=f.inclDisposed?assets():faActive();
  const key=f.group==='branch'?a=>a.branch:f.group==='category'?a=>a.category:a=>a.branch+' · '+a.category;
  const g={};arr.forEach(a=>(g[key(a)]=g[key(a)]||[]).push(a));
  const rows=Object.entries(g).map(([k,v])=>({k,...faTotals(v,f.asOf)})).sort((a,b)=>a.k.localeCompare(b.k));const T=faTotals(arr,f.asOf);
  return `${head('Depreciation & Reports','Net book value as of any date, grouped by branch or category.')}
  <div class="toolbar"><div class="field" style="flex:0 1 170px"><label>As of</label><input type="date" data-bind="far.asOf" data-rr value="${esc(f.asOf)}"></div>
   <div class="field"><label>Group by</label><select data-bind="far.group" data-rr>${[['branch','Branch'],['category','Category'],['both','Branch & category']].map(([v,l])=>`<option value="${v}" ${f.group===v?'selected':''}>${l}</option>`).join('')}</select></div>
   <label class="chk"><input type="checkbox" data-bind="far.inclDisposed" data-rr ${f.inclDisposed?'checked':''}> Include disposed</label><span class="spacer"></span>
   <button class="btn" data-act="faRepExport">⬇ Export Excel (summary + full register)</button><button class="btn" data-act="faRepPrint">🖨 Print</button></div>
  <div class="tbl-wrap"><table id="faRepTbl"><thead><tr><th>${f.group==='category'?'Category':f.group==='branch'?'Branch':'Branch · Category'}</th><th class="n">Assets</th><th class="n">Acquisition cost</th><th class="n">Monthly depreciation</th><th class="n">Accumulated depreciation</th><th class="n">Net book value</th></tr></thead><tbody>
  ${rows.map(x=>`<tr><td>${esc(f.group==='branch'?x.k+' — '+branchName(x.k):x.k)}</td><td class="n">${x.n}</td><td class="n">${peso(x.cost)}</td><td class="n">${peso(x.monthly)}</td><td class="n">${peso(x.acc)}</td><td class="n">${peso(x.nbv)}</td></tr>`).join('')}
  <tr class="tot"><td>Total</td><td class="n">${T.n}</td><td class="n">${peso(T.cost)}</td><td class="n">${peso(T.monthly)}</td><td class="n">${peso(T.acc)}</td><td class="n">${peso(T.nbv)}</td></tr></tbody></table></div>`;
}
function faHistory(){
  const f=UI.f.fah;let ev=list('fae');if(f.type)ev=ev.filter(e=>e.type===f.type);ev.sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
  const types=[...new Set(list('fae').map(e=>e.type))].sort();
  return `${head('Activity Log','Every add, edit, transfer, verification and status change.')}
  <div class="toolbar"><div class="field" style="flex:1 1 240px"><label>Search</label><input data-filter="#faeTbl" placeholder="Tag, details, user…"></div><div class="field"><label>Activity</label><select data-bind="fah.type" data-rr>${opts(types,f.type,'All')}</select></div></div>
  <div class="tbl-wrap"><table id="faeTbl"><thead><tr><th>Date</th><th>Tag</th><th>Activity</th><th>Details</th><th>By</th></tr></thead><tbody>
  ${ev.slice(0,1000).map(e=>`<tr><td style="white-space:nowrap">${fmtDate(e.date)}</td><td style="white-space:nowrap"><a href="#/assets/asset/${e.assetId}">${esc(e.tag)}</a></td><td><span class="badge b-brand">${esc(e.type)}</span></td><td>${esc(e.details)}</td><td class="small muted">${esc(e.by)}</td></tr>`).join('')||'<tr><td colspan="5" class="empty">No activity yet</td></tr>'}</tbody></table></div>`;
}
function faSettings(){
  const c=faCfg(),a=perm('settings'),dis=a?'':'disabled';
  return `${head('Asset Settings',a?'':'View only — your level cannot change settings.')}
  <form class="card" data-submit="faSettingsSave"><div class="row"><div class="field" style="flex:0 1 220px"><label>Tag prefix</label><input name="tagPrefix" value="${esc(c.tagPrefix)}" ${dis}></div></div>
   <div class="row mt" style="align-items:flex-start"><div class="field"><label>Branches — one per line: <b>CODE | Name</b></label><textarea name="branches" rows="10" ${dis}>${esc(c.branches.map(b=>b.join(' | ')).join('\n'))}</textarea></div>
   <div class="field" style="flex:1.6"><label>Categories — one per line: <b>Name | TAG CODE | useful life (years)</b></label><textarea name="categories" rows="10" ${dis}>${esc(c.categories.map(x=>[x.name,x.code,x.life].join(' | ')).join('\n'))}</textarea></div></div>
   <p class="small muted">Changing a category's useful life here only sets the default for new assets. Existing assets keep their own useful life (edit an asset to change it).</p>
   ${a?'<div class="row mt" style="justify-content:flex-end"><button class="btn pri">Save asset settings</button></div>':''}</form>`;
}
function faTagsHTML(arr){
  return `<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px">${arr.map(a=>`<div style="border:1.5px solid #000;border-radius:6px;padding:6px 8px;page-break-inside:avoid;height:30mm;overflow:hidden"><div style="font-size:8px">${esc(DB.settings.companyName.toUpperCase())} · PROPERTY TAG</div><div style="font-size:13px;font-weight:bold;margin:2px 0">${esc(a.tag)}</div><div style="font-size:8.5px;line-height:1.2;max-height:21px;overflow:hidden">${esc(a.description)}</div><div style="font-size:8px;margin-top:2px">${esc(a.branch)} · ${esc(a.location||'')} · Acq. ${esc((a.dateAcquired||'').slice(0,7))}</div></div>`).join('')}</div>`;
}
const FA_ACT={
  faGo(el,e){UI.f.fa={branch:el.dataset.branch||'',cat:el.dataset.cat||'',status:'',cond:''}},
  async faSave(form){
    const fd=new FormData(form);const id=form.dataset.id;const g=k=>(fd.get(k)||'').toString().trim();
    const cat=faCat(g('category'));if(!g('description'))throw new Error('Description is required');if(!cat)throw new Error('Choose a category');
    const cost=+g('cost');if(!g('dateAcquired'))throw new Error('Date acquired is required');if(!(cost>=0))throw new Error('Enter the acquisition cost');
    const d={description:g('description'),category:cat.name,code:cat.code,branch:g('branch'),location:g('location'),department:g('department'),custodian:g('custodian'),supplier:g('supplier'),serialNo:g('serialNo'),plateNo:g('plateNo'),dateAcquired:g('dateAcquired'),cost:r2(cost),life:+g('life')||+cat.life||5,condition:g('condition'),status:g('status'),remarks:g('remarks')};
    if(id){
      const o=DB.c.fa[id];const ch=Object.keys(d).filter(k=>String(o[k]??'')!==String(d[k]??''));if(!ch.length)return void(location.hash='#/assets/asset/'+id);
      if(d.dateAcquired!==o.dateAcquired)d.dateApprox=false;
      await BE.patch('fa',id,{...d,updatedAt:Date.now(),updatedBy:who()});
      await faEvent(id,o.tag,'Edited',ch.map(k=>`${k}: ${o[k]??''} → ${d[k]}`).join('; ').slice(0,500));toast('Asset updated');location.hash='#/assets/asset/'+id;
    }else{
      const tag=g('tag')||nextTag(d.branch,d.code);if(list('fa').some(a=>a.tag===tag))throw new Error('Tag '+tag+' already exists');
      const nid=uid();await BE.set('fa',nid,{...d,tag,lastVerified:null,createdAt:Date.now(),createdBy:who()});
      await faEvent(nid,tag,'Added',`${d.description} · ${peso(d.cost)} · ${d.branch} ${d.location}`);toast('Asset '+tag+' added');location.hash='#/assets/asset/'+nid;
    }
  },
  faTransfer(el){const a=DB.c.fa[el.dataset.id];openModal(`<h2>Transfer ${esc(a.tag)}</h2><p class="small muted">Currently: ${esc(a.branch)} · ${esc(a.location||'—')} · ${esc(a.department||'—')} · ${esc(a.custodian||'—')}</p><form data-submit="faTransferGo" data-id="${a.id}">
   <div class="row"><div class="field"><label>To branch</label><select name="branch">${branchOpts(a.branch)}</select></div><div class="field"><label>Location / site</label><input name="location" value="${esc(a.location)}"></div></div>
   <div class="row mt"><div class="field"><label>Department</label><input name="department" value="${esc(a.department)}"></div><div class="field"><label>Person accountable</label><input name="custodian" value="${esc(a.custodian)}"></div><div class="field"><label>Date</label><input type="date" name="date" value="${today()}"></div></div>
   <div class="field mt"><label>Reason / notes</label><input name="notes"></div><div class="row mt" style="justify-content:flex-end"><button type="button" class="btn" data-act="closeModal">Cancel</button><button class="btn pri">Transfer</button></div></form>`)},
  async faTransferGo(form){const fd=new FormData(form);const a=DB.c.fa[form.dataset.id];const to={branch:fd.get('branch'),location:fd.get('location').trim(),department:fd.get('department').trim(),custodian:fd.get('custodian').trim()};
   const fmt=x=>[x.branch,x.location,x.department,x.custodian].filter(Boolean).join(' · ');
   await BE.patch('fa',a.id,{...to,updatedAt:Date.now(),updatedBy:who()});await faEvent(a.id,a.tag,'Transfer',`${fmt(a)} → ${fmt(to)}${fd.get('notes')?' — '+fd.get('notes'):''}`,fd.get('date'));closeModal();toast('Transferred')},
  faVerifyOne(el){const a=DB.c.fa[el.dataset.id];openModal(`<h2>Verify ${esc(a.tag)}</h2><form data-submit="faVerifyGo" data-id="${a.id}"><div class="row"><div class="field"><label>Result</label><select name="res"><option>Found</option><option>Not found</option></select></div><div class="field"><label>Condition</label><select name="cond">${opts(FA_CONDITIONS,a.condition)}</select></div><div class="field"><label>Date</label><input type="date" name="date" value="${today()}"></div></div><div class="field mt"><label>Notes</label><input name="notes"></div><div class="row mt" style="justify-content:flex-end"><button type="button" class="btn" data-act="closeModal">Cancel</button><button class="btn pri">Save</button></div></form>`)},
  async faVerifyGo(form){const fd=new FormData(form);await faApplyVerify(DB.c.fa[form.dataset.id],fd.get('res'),fd.get('cond'),fd.get('notes'),fd.get('date'));closeModal();toast('Verification saved')},
  faStatus(el){const a=DB.c.fa[el.dataset.id];openModal(`<h2>Change status — ${esc(a.tag)}</h2><form data-submit="faStatusGo" data-id="${a.id}"><div class="row"><div class="field"><label>New status</label><select name="status">${opts(FA_STATUSES,a.status)}</select></div><div class="field"><label>Effective date</label><input type="date" name="date" value="${today()}"></div></div>
   <div class="row mt"><div class="field"><label>If disposed: method</label><select name="method">${opts(['Sold','Scrapped','Donated','Lost / written off','Traded in'],'', '—')}</select></div><div class="field"><label>Proceeds (₱)</label><input type="number" step="0.01" min="0" name="proceeds"></div></div>
   <div class="field mt"><label>Reason / notes *</label><input name="notes" required></div><p class="small muted">Disposed assets stop depreciating on the disposal date and drop out of the active totals. The record is kept.</p><div class="row mt" style="justify-content:flex-end"><button type="button" class="btn" data-act="closeModal">Cancel</button><button class="btn pri">Save</button></div></form>`)},
  async faStatusGo(form){const fd=new FormData(form);const a=DB.c.fa[form.dataset.id];const s=fd.get('status');const p={status:s,updatedAt:Date.now(),updatedBy:who()};
   if(s==='Disposed'){if(!fd.get('method'))throw new Error('Choose the disposal method');Object.assign(p,{disposedDate:fd.get('date'),disposalMethod:fd.get('method'),disposalProceeds:+fd.get('proceeds')||0,nbvAtDisposal:r2(dep(a,fd.get('date')).nbv)})}
   await BE.patch('fa',a.id,p);await faEvent(a.id,a.tag,'Status',`${a.status} → ${s}${s==='Disposed'?` (${fd.get('method')}${+fd.get('proceeds')?', '+peso(fd.get('proceeds')):''})`:''} — ${fd.get('notes')}`,fd.get('date'));closeModal();toast('Status updated')},
  faTagOne(el){printDoc(faTagsHTML([DB.c.fa[el.dataset.id]]))},
  faPrintTags(){const arr=faFiltered();if(arr.length>300)throw new Error('Filter to 300 assets or fewer before printing tags ('+arr.length+' now)');printDoc(faTagsHTML(arr))},
  favBranch(el){UI.f.fav={branch:el.value,loc:'',date:UI.f.fav.date,rows:{}};render()},
  favAllFound(){const f=UI.f.fav;faActive().filter(a=>a.branch===f.branch&&(!f.loc||a.location===f.loc)).forEach(a=>{f.rows[a.id]={cond:a.condition==='For Verification'?'Good':a.condition,...(f.rows[a.id]||{}),res:'Found'}});render()},
  favPost(){const f=UI.f.fav;const n=Object.values(f.rows).filter(x=>x.res).length;if(!n)throw new Error('Mark at least one asset Found or Not found');confirmBox('Post verification?',`${n} asset(s) will be updated with verification date ${fmtDate(f.date)}. Not found → status Missing.`,'favPostGo')},
  async favPostGo(){const f=UI.f.fav;let n=0;for(const [id,x] of Object.entries(f.rows)){if(!x.res||!DB.c.fa[id])continue;await faApplyVerify(DB.c.fa[id],x.res,x.cond||DB.c.fa[id].condition,x.notes,f.date);n++}UI.f.fav.rows={};closeModal();toast(n+' assets verified');render()},
  favPrint(){const f=UI.f.fav;const arr=faActive().filter(a=>a.branch===f.branch&&(!f.loc||a.location===f.loc));
   printDoc(pHead('PHYSICAL VERIFICATION CHECKLIST — FIXED ASSETS',esc(f.branch+' — '+branchName(f.branch))+(f.loc?' · '+esc(f.loc):'')+' · '+longDate(f.date))+`<table><thead><tr><th>No.</th><th>Tag</th><th>Description</th><th>Location</th><th>Custodian</th><th>Found ✓/✗</th><th>Condition</th><th>Remarks</th></tr></thead><tbody>${arr.map((a,i)=>`<tr><td>${i+1}</td><td>${esc(a.tag)}</td><td>${esc(a.description)}</td><td>${esc(a.location)}</td><td>${esc(a.custodian)}</td><td></td><td></td><td></td></tr>`).join('')}</tbody></table>`+signs([['Verified by',{}],['Witnessed by',{}],['Noted by',DB.settings.sign?.reviewed]]),true)},
  faExport(){const arr=faFiltered();xlsxExport('Asset_Register_'+today(),[{name:'Asset Register',aoa:faRegisterAOA(arr,today()),cols:faCols}])},
  faRepExport(){const f=UI.f.far;const arr=f.inclDisposed?assets():faActive();const tb=$('#faRepTbl');
   const sum=[...tb.querySelectorAll('tr')].map(tr=>[...tr.children].map((c,i)=>{const t=c.textContent.trim();return i&&/^[₱\d,.\-]+$/.test(t)?+t.replace(/[₱,]/g,''):t}));
   xlsxExport('Fixed_Asset_Depreciation_'+f.asOf,[{name:'Summary',aoa:[[DB.settings.companyName],['FIXED ASSET DEPRECIATION SUMMARY — as of '+longDate(f.asOf)],[],...sum],cols:[{wch:44},{wch:8},{wch:18},{wch:16},{wch:18},{wch:18}]},{name:'Register',aoa:faRegisterAOA(arr,f.asOf),cols:faCols}])},
  faRepPrint(){printDoc(pHead('FIXED ASSET DEPRECIATION SUMMARY','As of '+longDate(UI.f.far.asOf))+$('#faRepTbl').outerHTML+stdSigns(),true)},
  async faSettingsSave(form){const fd=new FormData(form);const L=k=>(fd.get(k)||'').split('\n').map(s=>s.split('|').map(x=>x.trim())).filter(x=>x[0]);
   const branches=L('branches').map(([c,n])=>[c.toUpperCase(),n||c]);const categories=L('categories').map(([n,c,l])=>({name:n,code:(c||n.slice(0,4)).toUpperCase().replace(/[^A-Z0-9]/g,''),life:+l||5}));
   if(!branches.length||!categories.length)throw new Error('Keep at least one branch and one category');await BE.saveSettings({fa:{tagPrefix:fd.get('tagPrefix').trim()||'FA',branches,categories}});toast('Asset settings saved')}
};
const faCols=[{wch:26},{wch:50},{wch:30},{wch:7},{wch:24},{wch:14},{wch:14},{wch:18},{wch:12},{wch:16},{wch:7},{wch:9},{wch:14},{wch:16},{wch:16},{wch:16},{wch:14},{wch:13},{wch:12},{wch:30}];
function faRegisterAOA(arr,asOf){
  return [[DB.settings.companyName],['FIXED ASSET REGISTER — as of '+longDate(asOf)],[],['Tag','Description','Category','Branch','Location','Department','Person Accountable','Supplier','Date Acquired','Acquisition Cost','Life (yrs)','Months Used','Monthly Depreciation','Accumulated Depreciation','Net Book Value','Condition','Status','Last Verified','Serial / Plate','Remarks'],
   ...arr.map(a=>{const d=dep(a,asOf);return [a.tag,a.description,a.category,a.branch,a.location,a.department,a.custodian,a.supplier,a.dateAcquired,r2(d.cost),+a.life||'',d.months,r2(d.monthly),r2(d.acc),r2(d.nbv),a.condition,a.status,a.lastVerified||'',[a.serialNo,a.plateNo].filter(Boolean).join(' / '),a.remarks]})];
}
async function faApplyVerify(a,res,cond,notes,date){
  const status=res==='Not found'?'Missing':(a.status==='Missing'?'In Use':a.status);
  await BE.patch('fa',a.id,{lastVerified:date,condition:cond,status,updatedAt:Date.now(),updatedBy:who()});
  await faEvent(a.id,a.tag,'Verification',`${res} · ${cond}${status!==a.status?` · status ${a.status} → ${status}`:''}${notes?' — '+notes:''}`,date);
}

Object.assign(ACT,FA_ACT);
