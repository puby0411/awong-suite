/* CWRVC Hub — © AJWONG. All rights reserved. */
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
  <span class="userchip">${isAdmin()?'<a class="btn sm" href="#/admin/users">👥 Users</a>':''}${esc(DB.userName||DB.username)} <span class="badge">${esc(roleName(DB.role))}</span>${FIREBASE_ON?`<button class="btn sm" data-act="changePwModal">🔑 Password</button><button class="btn sm" data-act="logout">Sign out</button>`:''}</span></header>`;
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
  return `<h1>Good ${greet}${DB.userName?', '+esc(DB.userName):''}</h1><p class="sub">${esc(DB.settings.companyName)} · ${esc(DB.settings.branchName)} — choose a system to open.</p>
  <div class="grid g3">
   ${card({href:'#/supplies',icon:'📦',title:'Office Supplies Inventory',desc:'Deliveries (DR), withdrawals (MRIS), stock levels, reorder and monthly inventory reports.',
     body:items().length?`<div class="stats"><div class="stat"><div class="v">${peso(val)}</div><div class="l">Stock value</div></div><div class="stat"><div class="v">${ai.length}</div><div class="l">Active items</div></div>
     <div class="stat"><div class="v" style="color:${attn.length?'var(--bad)':'inherit'}">${attn.length}</div><div class="l">Low / out of stock</div></div><div class="stat"><div class="v">${peso(T.isA)}</div><div class="l">Used this month</div></div></div>`
     :`<div class="soonbox">No items yet — open to add items.</div>`})}
   ${card({href:'#/assets',icon:'🏷️',title:'Asset Inventory Management',desc:'Fixed asset register, tagging, transfers, physical verification and depreciation (net book value).',
     body:assets().length?(()=>{const T=faTotals(faActive());const att=assets().filter(a=>a.status==='Missing'||a.condition==='Needs Repair').length;return `<div class="stats"><div class="stat"><div class="v">${peso(T.nbv)}</div><div class="l">Net book value</div></div><div class="stat"><div class="v">${num(T.n)}</div><div class="l">Assets</div></div><div class="stat"><div class="v" style="color:${att?'var(--bad)':'inherit'}">${att}</div><div class="l">Missing / needs repair</div></div><div class="stat"><div class="v">${faActive().filter(verifyDue).length}</div><div class="l">Verification due</div></div></div>`})():'<div class="soonbox">No assets yet — open to add or import.</div>'})}
   ${card({href:'#/hr',icon:'👥',title:'HR System',desc:'Employee records, 201 files, leave and attendance.',soon:1,body:'<div class="soonbox">Module in development</div>'})}
   ${card({href:'#/finance',icon:'💰',title:'Finance System',desc:'Disbursements, payables, budgets and cash monitoring.',soon:1,body:'<div class="soonbox">Module in development</div>'})}
   ${isAdmin()?card({href:'#/admin/users',icon:'🔐',title:'Users & Levels',desc:'Add users, assign levels, reset passwords and define custom user levels.',body:`<div class="stats"><div class="stat"><div class="v">${Object.values(DB.users).filter(u=>u.status==='active'&&u.active!==false).length||'—'}</div><div class="l">Active users</div></div><div class="stat"><div class="v">${2+Object.keys(DB.roles).length}</div><div class="l">User levels</div></div></div>`}).replace('Live','Admin'):''}
  </div>`;
}
function viewSoon(sys){
  const m={hr:['👥','HR System'],finance:['💰','Finance System']}[sys];
  return `<div class="card soon-page"><div class="big">${m[0]}</div><h1 style="font-size:28px">${m[1]}</h1><p class="sub" style="font-size:18px;margin-top:6px">Coming Soon</p>
  <p class="muted">This module is being prepared and will be added to the ${esc(DB.settings.hubName)}.</p><a class="btn pri mt" href="#/">← Back to Dashboard</a></div>`;
}

function viewUsers(){
  if(!isAdmin())return '<div class="card empty"><h2>No access</h2><p>Only Superadmin and Admin can manage users.</p></div>';
  const users=Object.values(DB.users).filter(u=>u.status!=='replaced').sort((a,b)=>(a.role==='superadmin'?0:1)-(b.role==='superadmin'?0:1)||a.username.localeCompare(b.username));
  const cnt=r=>users.filter(u=>u.role===r&&u.status==='active').length;
  const permBadges=p=>PERMS.filter(([k])=>p?.[k]).map(([,l])=>`<span class="badge b-brand" style="margin:1px">${l}</span>`).join(' ')||'<span class="muted small">View only</span>';
  return `${head('Users & Levels','Superadmin and Admin manage users. Only the Superadmin can import/export the database.','<button class="btn pri" data-act="userModal">+ Add user</button>')}
  ${FIREBASE_ON?'':'<div class="banner" style="border-radius:8px;margin-bottom:14px">Demo mode — users can be added once the app is connected to Firebase.</div>'}
  <div class="card"><h3>Users</h3><div class="tbl-wrap"><table><thead><tr><th>Username</th><th>Name</th><th>Level</th><th>Status</th><th>Created</th><th></th></tr></thead><tbody>
  ${users.map(u=>{const me=u.uid===DB.user?.uid;const locked=u.role==='superadmin';const on=u.active!==false&&u.status==='active';
   return `<tr><td><b>${esc(u.username)}</b>${me?' <span class="badge">you</span>':''}</td><td>${esc(u.name)}</td><td><span class="badge ${u.role==='superadmin'?'b-bad':u.role==='admin'?'b-warn':'b-brand'}">${esc(roleName(u.role))}</span></td>
   <td>${on?'<span class="badge b-ok">Active</span>':'<span class="badge">Disabled</span>'}</td><td class="small muted">${u.createdAt?new Date(u.createdAt).toLocaleDateString():''} ${esc(u.createdBy||'')}</td>
   <td class="n">${locked||me?'<span class="small muted">'+(me?'use 🔑 Password above':'protected')+'</span>':`<button class="btn sm" data-act="userModal" data-id="${u.uid}">Edit</button> <button class="btn sm" data-act="userResetModal" data-id="${u.uid}">Reset password</button> <button class="btn sm ${on?'danger':''}" data-act="userToggle" data-id="${u.uid}">${on?'Disable':'Enable'}</button>`}</td></tr>`}).join('')||'<tr><td colspan="6" class="empty">No users yet</td></tr>'}
  </tbody></table></div></div>
  <div class="card mt"><div class="row" style="justify-content:space-between;align-items:center"><h3 style="margin:0">User levels</h3><button class="btn" data-act="roleModal">+ Add level</button></div>
  <table class="mt"><thead><tr><th>Level</th><th>Can do</th><th class="n">Users</th><th></th></tr></thead><tbody>
   <tr><td><b>Superadmin</b></td><td><span class="badge b-bad">Everything</span> <span class="badge b-bad">Manage users</span> <span class="badge b-bad">Database import / export</span></td><td class="n">${cnt('superadmin')}</td><td class="n small muted">built-in</td></tr>
   <tr><td><b>Admin</b></td><td><span class="badge b-warn">Everything</span> <span class="badge b-warn">Manage users</span> <span class="small muted">no database import / export</span></td><td class="n">${cnt('admin')}</td><td class="n small muted">built-in</td></tr>
   ${Object.entries(DB.roles).map(([id,r])=>`<tr><td><b>${esc(r.name)}</b>${r.system?' <span class="small muted">default</span>':''}</td><td>${permBadges(r.perms)}</td><td class="n">${cnt(id)}</td><td class="n"><button class="btn sm" data-act="roleModal" data-id="${id}">Edit</button>${!r.system&&!cnt(id)&&!users.some(u=>u.role===id)?` <button class="btn sm danger" data-act="roleDelete" data-id="${id}">Delete</button>`:''}</td></tr>`).join('')}
  </tbody></table><p class="small muted">Every level can view dashboards, stock cards and reports. Tick the actions each level may perform.</p></div>`;
}
