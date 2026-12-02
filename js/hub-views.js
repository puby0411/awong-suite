/* CWRVC Suite — © AJWONG. All rights reserved. */
// Shared UI pieces, top bar, login, dashboard, Coming Soon, Users & Levels
/* ============================== 7) VIEWS ============================== */
const initials = s=>(s||'').split(/\s+/).filter(Boolean).map(w=>w[0]).join('').slice(0,2).toUpperCase();
const statusBadge = s=>`<span class="badge ${s==='Out'?'b-bad':s==='Low'?'b-warn':'b-ok'}">${s==='Out'?'Out of stock':s}</span>`;
const typeBadge = t=>`<span class="badge ${TYPES[t]?.cls||''}">${TYPES[t]?.short||t}</span>`;
const prBadge = s=>`<span class="badge ${s==='Completed'?'b-ok':s==='Partial'?'b-warn':s==='Cancelled'?'':'b-brand'}">${s}</span>`;
const ro = ()=>`<div class="banner" style="border-radius:8px;margin-bottom:14px">Your level (<b>${esc(roleName(DB.role))}</b>) can view this page but not post here. Ask an admin to update your level.</div>`;
function head(t,s,actions=''){return `<div class="row" style="justify-content:space-between;align-items:flex-start;margin-bottom:16px"><div><h1>${t}</h1>${s?`<p class="sub" style="margin:0">${s}</p>`:''}</div><div class="row">${actions}</div></div>`}
function itemOptions(sel,showQty){
  const g={};for(const it of activeItems())(g[it.category]=g[it.category]||[]).push(it);
  return `<option value="">— Select item —</option>`+Object.entries(g).map(([c,arr])=>`<optgroup label="${esc(c)}">${arr.map(it=>`<option value="${it.id}" ${it.id===sel?'selected':''}>${esc(it.name)}${showQty?` — ${num(stockOf(it.id).qty)} ${esc(it.unit)}`:''}</option>`).join('')}</optgroup>`).join('');
}

function topbar(crumbs){
  return `<header class="topbar"><a class="logo" href="#/"><span class="logo-mark">${esc(initials(DB.settings.hubName))}</span>${esc(DB.settings.hubName)}</a>${crumbs?`<span class="crumbs">${crumbs}</span>`:''}<span class="spacer"></span>
  <span class="userchip">${brSwitcher()}${isAdmin()?'<a class="btn sm" href="#/admin/users">👥 Users</a>':''}${esc(DB.userName||DB.username)} <span class="badge">${esc(roleName(DB.role))}</span>${FIREBASE_ON?`<button class="btn sm" data-act="changePwModal">🔑 Password</button><button class="btn sm" data-act="logout">Sign out</button>`:''}</span></header>`;
}
function viewLogin(){
  return `<div class="login card"><div class="row" style="align-items:center;margin-bottom:14px"><span class="logo-mark" style="color:#fff">${esc(initials(DB.settings.hubName))}</span><h2 style="margin:0">${esc(DB.settings.hubName)}</h2></div>
  <form data-submit="login"><div class="field"><label>Username</label><input name="username" required autocomplete="username" autocapitalize="none" spellcheck="false"></div>
  <div class="field mt"><label>Password</label><input name="password" type="password" required autocomplete="current-password"></div>
  <p id="loginErr" class="warnline"></p><button class="btn pri" style="width:100%;justify-content:center">Sign in</button></form></div>`;
}
function viewHome(){
  const ai=activeItems();const ym=today().slice(0,7);
  const val=ai.reduce((a,i)=>a+stockOf(i.id).value,0);
  const attn=ai.map(i=>({it:i,...stockInfo(i)})).filter(x=>x.status!=='OK');
  const T=sumRows(monthReport(ym).rows);
  const h=new Date().getHours();const greet=h<12?'morning':h<18?'afternoon':'evening';
  const card=(o)=>`<a class="card sys-card" href="${o.href}"><div class="row" style="justify-content:space-between;align-items:flex-start"><div class="sys-icon">${o.icon}</div>${o.soon?'<span class="badge">Coming soon</span>':'<span class="badge b-ok">Live</span>'}</div>
    <div><h3 style="margin:4px 0">${o.title}</h3><div class="muted">${o.desc}</div></div>${o.body}</a>`;
  return `<h1>Good ${greet}${DB.userName?', '+esc(DB.userName):''}</h1><p class="sub">${esc(DB.settings.companyName)} · ${esc(curBrLabel())} — choose a system to open.</p>
  <div class="grid g3">
   ${modAccess('supplies')==='none'?'':card({href:'#/supplies',icon:'📦',title:'Office Supplies Inventory',desc:'Deliveries (DR), withdrawals (MRIS), stock levels, reorder and monthly inventory reports.',
     body:items().length?`<div class="stats"><div class="stat"><div class="v">${peso(val)}</div><div class="l">Stock value</div></div><div class="stat"><div class="v">${ai.length}</div><div class="l">Active items</div></div>
     <div class="stat"><div class="v" style="color:${attn.length?'var(--bad)':'inherit'}">${attn.length}</div><div class="l">Low / out of stock</div></div><div class="stat"><div class="v">${peso(T.isA)}</div><div class="l">Used this month</div></div></div>`
     :`<div class="soonbox">No items yet — open to add items.</div>`})}
   ${modAccess('assets')==='none'?'':card({href:'#/assets',icon:'🏷️',title:'Asset Inventory Management',desc:'Fixed asset register, tagging, transfers, physical verification and depreciation (net book value).',
     body:assets().length?(()=>{const T=faTotals(faActive());const att=assets().filter(a=>a.status==='Missing'||a.condition==='Needs Repair').length;return `<div class="stats"><div class="stat"><div class="v">${peso(T.nbv)}</div><div class="l">Net book value</div></div><div class="stat"><div class="v">${num(T.n)}</div><div class="l">Assets</div></div><div class="stat"><div class="v" style="color:${att?'var(--bad)':'inherit'}">${att}</div><div class="l">Missing / needs repair</div></div><div class="stat"><div class="v">${faActive().filter(verifyDue).length}</div><div class="l">Verification due</div></div></div>`})():'<div class="soonbox">No assets yet — open to add or import.</div>'})}
   ${modAccess('hr')==='none'?'':card({href:'#/hr',icon:'👥',title:'HR System',desc:modAccess('hr')==='self'?'Your time clock, leave filings, payslips and 201 file.':'201 files, time logs, leave filings and payroll (PH statutory).',body:modAccess('hr')==='self'?'<div class="soonbox">Open My HR</div>':(()=>{const E=activeEmps();const p=list('lv').filter(l=>l.status==='Pending').length;return `<div class="stats"><div class="stat"><div class="v">${E.length}</div><div class="l">Active employees</div></div><div class="stat"><div class="v" style="color:${p?'var(--warn)':'inherit'}">${p}</div><div class="l">Leave to approve</div></div><div class="stat"><div class="v">${list('pay').filter(r=>r.status==='Draft').length}</div><div class="l">Draft pay runs</div></div><div class="stat"><div class="v">${E.filter(e=>{const x=hrComputeDay(e,today());return x.inT}).length}</div><div class="l">Timed in today</div></div></div>`})()})}
   ${modAccess('purchasing')==='none'?'':card({href:'#/purchasing',icon:'🛒',title:'Purchasing',desc:'Requisitions, canvass & quotations, purchase orders, receiving, supplier invoices and payments.',body:(()=>{const pr=list('ppr').filter(x=>inView(x.branch)&&x.status==='For Approval').length,po=list('po').filter(x=>inView(x.branch)&&['Approved','Partial'].includes(poStatus(x))).length,ap=list('ap').filter(x=>inView(x.branch)&&x.status!=='Cancelled').reduce((a,x)=>a+apBal(x),0);return `<div class="stats"><div class="stat"><div class="v" style="color:${pr?'var(--warn)':'inherit'}">${pr}</div><div class="l">PRs to approve</div></div><div class="stat"><div class="v">${po}</div><div class="l">Open POs</div></div><div class="stat"><div class="v">${peso(ap)}</div><div class="l">Payables</div></div></div>`})()})}
   ${modAccess('accounting')==='none'?'':card({href:'#/accounting',icon:'💰',title:'Accounting System',desc:'Water billing & collection, other-income invoices, receivables and daily operations expense.',body:(()=>{const ym=today().slice(0,7);const c=list('col').filter(x=>x.status!=='Cancelled'&&inView(x.branch)&&x.date.slice(0,7)===ym).reduce((a,x)=>a+(+x.amount||0),0),e=list('exp').filter(x=>x.status!=='Void'&&inView(x.branch)&&x.date.slice(0,7)===ym).reduce((a,x)=>a+(+x.amount||0),0),ar=list('bill').filter(b=>b.status!=='Cancelled'&&inView(b.branch)).reduce((a,b)=>a+(+b.amount||0)-(+b.paid||0),0);return `<div class="stats"><div class="stat"><div class="v">${peso(c)}</div><div class="l">Collected this month</div></div><div class="stat"><div class="v">${peso(e)}</div><div class="l">Expenses this month</div></div><div class="stat"><div class="v">${peso(ar)}</div><div class="l">Water receivables</div></div></div>`})()})}
   ${isAdmin()?card({href:'#/admin/branches',icon:'🏢',title:'Branch Management',desc:isMainAdmin()?'Add and maintain branches; see users, employees and assets per branch.':'Your branches and their headcount.',body:`<div class="stats"><div class="stat"><div class="v">${brActive().length}</div><div class="l">Active branches</div></div><div class="stat"><div class="v">${esc(curBrLabel())}</div><div class="l">Viewing</div></div></div>`}).replace('Live','Admin'):''}
   ${isAdmin()?card({href:'#/admin/users',icon:'🔐',title:'Users & Levels',desc:'Add users, assign levels, reset passwords and define custom user levels.',body:`<div class="stats"><div class="stat"><div class="v">${Object.values(DB.users).filter(u=>u.status==='active'&&u.active!==false).length||'—'}</div><div class="l">Active users</div></div><div class="stat"><div class="v">${2+Object.keys(DB.roles).length}</div><div class="l">User levels</div></div></div>`}).replace('Live','Admin'):''}
  </div>`;
}
function viewSoon(sys){
  const m={hr:['👥','HR System']}[sys]||['🧩','Module'];
  return `<div class="card soon-page"><div class="big">${m[0]}</div><h1 style="font-size:28px">${m[1]}</h1><p class="sub" style="font-size:18px;margin-top:6px">Coming Soon</p>
  <p class="muted">This module is being prepared and will be added to the ${esc(DB.settings.hubName)}.</p><a class="btn pri mt" href="#/">← Back to Dashboard</a></div>`;
}

function viewUsers(){
  if(!isAdmin())return '<div class="card empty"><h2>No access</h2><p>Only Superadmin and Admin can manage users.</p></div>';
  const users=Object.values(DB.users).filter(u=>u.status!=='replaced'&&(isMainAdmin()||u.uid===DB.user?.uid||((ub)=>ub&&ub.some(c=>myBrs().includes(c)))(userBrs(u)))).sort((a,b)=>(a.role==='superadmin'?0:1)-(b.role==='superadmin'?0:1)||a.username.localeCompare(b.username));
  const cnt=r=>users.filter(u=>u.role===r&&u.status==='active').length;
  const permBadges=p=>PERMS.filter(([k])=>p?.[k]).map(([,l])=>`<span class="badge b-brand" style="margin:1px">${l}</span>`).join(' ')||'<span class="muted small">View only</span>';
  return `${head('Users & Levels','Superadmin and Admin manage users. Only the Superadmin can import/export the database.','<button class="btn pri" data-act="userModal">+ Add user</button>')}
  ${FIREBASE_ON?'':'<div class="banner" style="border-radius:8px;margin-bottom:14px">Demo mode — users can be added once the app is connected to Firebase.</div>'}
  <div class="card"><h3>Users</h3><div class="tbl-wrap"><table><thead><tr><th>Username</th><th>Name</th><th>Level</th><th>Branches</th><th>Module access</th><th>Status</th><th>Created</th><th></th></tr></thead><tbody>
  ${users.map(u=>{const me=u.uid===DB.user?.uid;const locked=u.role==='superadmin';const on=u.active!==false&&u.status==='active';
   return `<tr><td><b>${esc(u.username)}</b>${me?' <span class="badge">you</span>':''}</td><td>${esc(u.name)}</td><td><span class="badge ${u.role==='superadmin'?'b-bad':u.role==='admin'?'b-warn':'b-brand'}">${esc(roleName(u.role))}</span></td>
   <td class="small">${userBrs(u)?userBrs(u).map(c=>`<span class="badge" title="${esc(brName(c))}">${esc(c)}</span>`).join(' '):'<b>All branches</b>'}${u.role==='admin'?`<div class="small muted">${userBrs(u)?'Branch admin':'Main admin'}</div>`:''}</td><td class="small">${['superadmin','admin'].includes(u.role)?'<span class="muted">All modules</span>':MODULES.map(([k,l])=>{const a=(u.modules||{})[k]||MOD_DEFAULT[k];return a==='none'?'':`<div>${esc(l.split(' ')[0])}: <b>${MOD_LABEL[a]}</b></div>`}).join('')||'<span class="muted">None</span>'}</td><td>${on?'<span class="badge b-ok">Active</span>':'<span class="badge">Disabled</span>'}</td><td class="small muted">${u.createdAt?new Date(u.createdAt).toLocaleDateString():''} ${esc(u.createdBy||'')}</td>
   <td class="n">${!canManageUser(u)&&!locked&&!me?'<span class="small muted">main admin only</span>':locked||me?'<span class="small muted">'+(me?'use 🔑 Password above':'protected')+'</span>':`<button class="btn sm" data-act="userModal" data-id="${u.uid}">Edit</button> <button class="btn sm" data-act="userResetModal" data-id="${u.uid}">Reset password</button> <button class="btn sm ${on?'danger':''}" data-act="userToggle" data-id="${u.uid}">${on?'Disable':'Enable'}</button>`}</td></tr>`}).join('')||'<tr><td colspan="6" class="empty">No users yet</td></tr>'}
  </tbody></table></div></div>
  <div class="card mt"><div class="row" style="justify-content:space-between;align-items:center"><h3 style="margin:0">User levels</h3><button class="btn" data-act="roleModal">+ Add level</button></div>
  <table class="mt"><thead><tr><th>Level</th><th>Can do</th><th class="n">Users</th><th></th></tr></thead><tbody>
   <tr><td><b>Superadmin</b></td><td><span class="badge b-bad">Everything</span> <span class="badge b-bad">Manage users</span> <span class="badge b-bad">Database import / export</span></td><td class="n">${cnt('superadmin')}</td><td class="n small muted">built-in</td></tr>
   <tr><td><b>Admin</b></td><td><span class="badge b-warn">Everything</span> <span class="badge b-warn">Manage users</span> <span class="small muted">no database import / export</span></td><td class="n">${cnt('admin')}</td><td class="n small muted">built-in</td></tr>
   ${Object.entries(DB.roles).map(([id,r])=>`<tr><td><b>${esc(r.name)}</b>${r.system?' <span class="small muted">default</span>':''}</td><td>${permBadges(r.perms)}</td><td class="n">${cnt(id)}</td><td class="n"><button class="btn sm" data-act="roleModal" data-id="${id}">Edit</button>${!r.system&&!cnt(id)&&!users.some(u=>u.role===id)?` <button class="btn sm danger" data-act="roleDelete" data-id="${id}">Delete</button>`:''}</td></tr>`).join('')}
  </tbody></table><p class="small muted">Every level can view dashboards, stock cards and reports. Tick the actions each level may perform.</p></div>`;
}
