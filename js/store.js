/* CWRVC Suite — © AJWONG. All rights reserved. */
// Data store, user levels & permissions, login, Firebase / demo backends
const COL = {items:'os_items', txns:'os_transactions', prs:'os_purchase_requests', periods:'os_periods', fa:'fa_assets', fae:'fa_events', emp:'hr_employees', tl:'hr_timelogs', lv:'hr_leaves', pay:'hr_payruns', loan:'hr_loans', sup:'pur_suppliers', ppr:'pur_requests', po:'pur_orders', rr:'pur_receipts', ap:'pur_invoices', app:'pur_payments', wacct:'acc_water_accounts', bill:'acc_water_bills', cust:'acc_customers', inv:'acc_invoices', col:'acc_collections', exp:'acc_expenses'};
const COL_MOD={emp:'hr',tl:'hr',lv:'hr',pay:'hr',loan:'hr',sup:'purchasing',ppr:'purchasing',po:'purchasing',rr:'purchasing',ap:'purchasing',app:'purchasing',wacct:'accounting',bill:'accounting',cust:'accounting',inv:'accounting',col:'accounting',exp:'accounting'};
const colOn=k=>{const m=COL_MOD[k];return !m||modAccess(m)!=='none'||(k==='app'&&modAccess('accounting')!=='none')};
const EMPTY_C = ()=>Object.fromEntries(Object.keys(COL).map(k=>[k,{}]));

/* ============================ 4) DATA STORE ============================ */
const DB = {c:EMPTY_C(), settings:structuredClone(DEFAULT_SETTINGS), counters:{}, user:null, userName:'', username:'', role:'', roles:{}, users:{}, blocked:null, ready:false};
const list = col => Object.values(DB.c[col]);
let _cache = {}, renderPending = false, waitBlur = false;
function memo(k,f){return k in _cache?_cache[k]:(_cache[k]=f())}
function emit(){_cache={};scheduleRender()}
const who = ()=>DB.username||DB.user?.email||'local';
/* ---- User levels & permissions ----
   superadmin : everything + database import/export (hardcoded account)
   admin      : everything except database import/export
   other levels (Staff + any you add in Users & Levels) : the permissions ticked below */
/* Module access per user: none / view / manage (HR also: self = employee self-service only). Admins always manage. */
const MODULES=[['supplies','Office Supplies Inventory',['none','view','manage']],['assets','Asset Inventory Management',['none','view','manage']],['hr','HR System',['none','self','view','manage']],['purchasing','Purchasing',['none','view','manage']],['accounting','Accounting System',['none','view','manage']]];
const MOD_DEFAULT={supplies:'manage',assets:'manage',hr:'none',purchasing:'none',accounting:'none'};
const MOD_LABEL={none:'No access',self:'Self-service only',view:'View only',manage:'Manage'};
const PERM_MOD={receive:'supplies',issue:'supplies',count:'supplies',pr:'supplies',items:'supplies',void:'supplies',close:'supplies',fa_manage:'assets',fa_move:'assets',hr_201:'hr',hr_time:'hr',hr_leave:'hr',hr_payroll:'hr',pur_request:'purchasing',pur_approve:'purchasing',pur_po:'purchasing',pur_ap:'purchasing',acc_bill:'accounting',acc_collect:'accounting',acc_exp:'accounting',acc_approve:'accounting'};
const PERMS = [['receive','Supplies: receive deliveries (DR)'],['issue','Supplies: issue / MRIS'],['count','Supplies: physical count & adjustments'],['pr','Supplies: create purchase requests'],['items','Supplies: manage item master'],['void','Supplies: void transactions / cancel PR'],['close','Supplies: month-end closing'],['fa_manage','Assets: add & edit'],['fa_move','Assets: transfer, verify & change status'],['hr_201','HR: manage 201 files'],['hr_time','HR: manage time logs & approve OT'],['hr_leave','HR: approve leave'],['hr_payroll','HR: payroll & salaries'],['pur_request','Purchasing: create purchase requisitions'],['pur_approve','Purchasing: approve PR / PO, award quotes'],['pur_po','Purchasing: suppliers, canvass, POs & receiving'],['pur_ap','Purchasing: supplier invoices & payments'],['acc_bill','Accounting: water accounts, readings & billing, invoices'],['acc_collect','Accounting: post collections (OR)'],['acc_exp','Accounting: record daily expenses'],['acc_approve','Accounting: cancel ORs/bills/invoices, void expenses, categories'],['settings','Edit settings (modules they manage)']];
const DEFAULT_ROLES = {staff:{name:'Staff',perms:{receive:true,issue:true,count:true,pr:true,fa_move:true},system:true}};
const isSuper = ()=>DB.role==='superadmin';
const isAdmin = ()=>DB.role==='superadmin'||DB.role==='admin';
const modAccess = m=>isAdmin()?'manage':((DB.modules||{})[m]||MOD_DEFAULT[m]||'none');
const perm = p=>isAdmin()||(!!DB.roles[DB.role]?.perms?.[p]&&(!PERM_MOD[p]||modAccess(PERM_MOD[p])==='manage'));
const roleName = r=>r==='superadmin'?'Superadmin':r==='admin'?'Admin':(DB.roles[r]?.name||r||'—');
/* ---- Superadmin: hardcoded account, stored only as a salted SHA-256 hash ---- */
const SUPER_SALT = 'cwrvc-hub:dda63020fe1861a6f447a10b';
const SUPER_HASH = '0a3586cafc46272507afd1a8a532bbb262ad8dbcb36cce556d445527b77452d0';
async function sha256(s){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
const passHash = (salt,u,p)=>sha256(SUPER_SALT+'|pw|'+salt+'|'+u+'|'+p); // passwords are stored only as salted SHA-256 hashes
const newSalt = ()=>[...crypto.getRandomValues(new Uint8Array(12))].map(x=>x.toString(16).padStart(2,'0')).join('');
const SESSION_KEY='cwrvc_hub_session', SESSION_DAYS=7;
const normUser = u=>(u||'').trim().toLowerCase();

// ---- Local (demo) backend: browser localStorage ----
const LS_KEY='cwrvc_hub_data_v1';
const Local = {
  async init(){
    try{const d=JSON.parse(localStorage.getItem(LS_KEY)||'null');if(d){Object.assign(DB.c,d.c||{});DB.settings=Object.assign(structuredClone(DEFAULT_SETTINGS),d.settings||{});if(DB.settings.hubName==='CWRVC Hub')DB.settings.hubName='CWRVC Suite';DB.counters=d.counters||{}}}catch(e){}
    DB.user={email:'demo@local'};DB.role='superadmin';DB.username='superadmin';DB.userName='Demo Superadmin';DB.roles=structuredClone(DEFAULT_ROLES);DB.ready=true;emit();
  },
  persist(){try{localStorage.setItem(LS_KEY,JSON.stringify({c:DB.c,settings:DB.settings,counters:DB.counters}))}catch(e){toast('Could not save to browser storage','err')}},
  async set(col,id,data){DB.c[col][id]={...data,id};this.persist();emit()},
  async patch(col,id,data){DB.c[col][id]={...DB.c[col][id],...data};this.persist();emit()},
  async remove(col,id){delete DB.c[col][id];this.persist();emit()},
  async setMany(col,docs){docs.forEach(d=>DB.c[col][d.id]=d);this.persist();emit()},
  async saveSettings(s){DB.settings={...DB.settings,...s};this.persist();emit()},
  async nextNumber(key){const n=(DB.counters[key]||0)+1;DB.counters[key]=n;this.persist();return n},
  async setCounter(key,v){DB.counters[key]=v;this.persist();emit()},
  async login(){}, async logout(){},
  async addUser(){throw new Error('User management works once connected to Firebase')},
  async updateUser(){throw new Error('User management works once connected to Firebase')},
  async resetPassword(){throw new Error('User management works once connected to Firebase')},
  async changeOwnPassword(){throw new Error('Not available in demo mode')},
  async saveRole(id,d){DB.roles[id]=d;emit()}, async deleteRole(id){delete DB.roles[id];emit()}
};

// ---- Firebase backend: Auth + Cloud Firestore (realtime) ----
const Fire = {
  m:null, unsubs:[],
  async init(){
    const base=`https://www.gstatic.com/firebasejs/${FB_VER}/`;
    const [A,F]=await Promise.all([import(base+'firebase-app.js'),import(base+'firebase-firestore.js')]);
    const app=A.initializeApp(FIREBASE_CONFIG);
    let db;try{db=F.initializeFirestore(app,{localCache:F.persistentLocalCache({tabManager:F.persistentMultipleTabManager()})})}catch(e){db=F.getFirestore(app)}
    this.m={F,db};
    let s=null;try{s=JSON.parse(localStorage.getItem(SESSION_KEY)||'null')}catch(e){}
    if(s?.u&&Date.now()-s.at<SESSION_DAYS*864e5){try{await this.start(s.u)}catch(e){this.clear();DB.ready=true;emit()}}
    else{this.clear();DB.ready=true;emit()}
  },
  clear(){this.unsubs.forEach(f=>f());this.unsubs=[];try{localStorage.removeItem(SESSION_KEY)}catch(e){}
    Object.assign(DB,{c:EMPTY_C(),user:null,role:'',username:'',userName:'',roles:structuredClone(DEFAULT_ROLES),users:{},blocked:null})},
  async start(u){ // open a session for username u (password already verified)
    const {F,db}=this.m;const ref=F.doc(db,'users',u);let snap=await F.getDoc(ref);
    if(!snap.exists()&&u==='superadmin'){await F.setDoc(ref,{uid:'superadmin',username:'superadmin',name:'Super Admin',role:'superadmin',active:true,status:'active',createdAt:Date.now(),createdBy:'system'});snap=await F.getDoc(ref)}
    const p=snap.data();if(!p||p.active===false||p.status!=='active')throw new Error('This account has been disabled. Please contact an administrator.');
    this.unsubs.forEach(f=>f());this.unsubs=[];
    Object.assign(DB,{user:{uid:u,email:u},role:p.role,username:u,userName:p.name||u,modules:p.modules||{},ubr:{all:p.allBranches!==false,list:p.branches||[]},blocked:null});
    try{localStorage.setItem(SESSION_KEY,JSON.stringify({u,at:Date.now()}))}catch(e){}
    if(u==='superadmin'){const r=await F.getDoc(F.doc(db,'app_roles','staff'));if(!r.exists())await F.setDoc(F.doc(db,'app_roles','staff'),DEFAULT_ROLES.staff)}
    const err=name=>e=>toast('Load error ('+name+'): '+e.message,'err');
    for(const [k,name] of Object.entries(COL)){if(!colOn(k))continue;let q=F.collection(db,name);if(k==='tl')q=F.query(q,F.where('date','>=',addDays(today(),-(+(DB.settings.hr?.logDays)||150))));this.unsubs.push(F.onSnapshot(q,snap=>{const o={};snap.forEach(d=>o[d.id]={...d.data(),id:d.id});DB.c[k]=o;emit()},err(name)))}
    this.unsubs.push(F.onSnapshot(F.doc(db,'os_settings','main'),s=>{DB.settings=Object.assign(structuredClone(DEFAULT_SETTINGS),s.exists()?s.data():{});if(DB.settings.hubName==='CWRVC Hub')DB.settings.hubName='CWRVC Suite';emit()},err('settings')));
    this.unsubs.push(F.onSnapshot(F.collection(db,'os_counters'),snap=>{const o={};snap.forEach(d=>o[d.id]=d.data().value);DB.counters=o;emit()},err('counters')));
    this.unsubs.push(F.onSnapshot(F.collection(db,'app_roles'),snap=>{const o=structuredClone(DEFAULT_ROLES);snap.forEach(d=>o[d.id]={...d.data(),id:d.id});DB.roles=o;emit()},err('levels')));
    this.unsubs.push(F.onSnapshot(ref,s=>{const d=s.data();if(!d||d.active===false||d.status!=='active'){toast('Your account was changed by an administrator — please sign in again','err');this.logout();return}if(d.role!==DB.role||d.name!==DB.userName||JSON.stringify(d.modules||{})!==JSON.stringify(DB.modules||{})||JSON.stringify([d.allBranches!==false,d.branches||[]])!==JSON.stringify([DB.ubr?.all,DB.ubr?.list||[]])){const reload=Object.keys(MOD_DEFAULT).some(m=>(modAccess(m)==='none')!==(((d.modules||{})[m]||MOD_DEFAULT[m])==='none'));DB.role=d.role;DB.userName=d.name||u;DB.modules=d.modules||{};DB.ubr={all:d.allBranches!==false,list:d.branches||[]};_cache={};if(reload&&!isAdmin()){this.start(u);return}emit()}}));
    if(isAdmin())this.unsubs.push(F.onSnapshot(F.collection(db,'users'),snap=>{const o={};snap.forEach(d=>{const x=d.data();delete x.passHash;delete x.salt;o[d.id]={...x,id:d.id,uid:d.id}});DB.users=o;emit()},err('users')));
    DB.ready=true;emit();
  },
  ref(col,id){return this.m.F.doc(this.m.db,COL[col],id)},
  clean(o){return JSON.parse(JSON.stringify(o))},
  async set(col,id,data){await this.m.F.setDoc(this.ref(col,id),this.clean({...data,id}))},
  async patch(col,id,data){await this.m.F.updateDoc(this.ref(col,id),this.clean(data))},
  async remove(col,id){await this.m.F.deleteDoc(this.ref(col,id))},
  async setMany(col,docs){const {F,db}=this.m;for(let i=0;i<docs.length;i+=400){const b=F.writeBatch(db);docs.slice(i,i+400).forEach(d=>b.set(this.ref(col,d.id),this.clean(d)));await b.commit()}},
  async saveSettings(s){const {F,db}=this.m;await F.setDoc(F.doc(db,'os_settings','main'),this.clean(s),{merge:true})},
  async nextNumber(key){const {F,db}=this.m;const r=F.doc(db,'os_counters',key);return F.runTransaction(db,async t=>{const s=await t.get(r);const n=(s.exists()?s.data().value:0)+1;t.set(r,{value:n});return n})},
  async setCounter(key,v){const {F,db}=this.m;await F.setDoc(F.doc(db,'os_counters',key),{value:v})},
  // ---- login (no Firebase Authentication: checked against salted hashes in /users) ----
  async login(username,pw){
    const {F,db}=this.m;const u=normUser(username);const bad=()=>new Error('Wrong username or password');
    if(!u||!pw)throw new Error('Enter your username and password');
    const s=await F.getDoc(F.doc(db,'users',u));const d=s.exists()?s.data():null;
    let ok=false;
    if(d?.passHash)ok=(await passHash(d.salt,u,pw))===d.passHash;
    else if(u==='superadmin')ok=(await sha256(SUPER_SALT+'|superadmin|'+pw))===SUPER_HASH; // built-in password until changed
    if(!ok)throw bad();
    await this.start(u);
  },
  async logout(){this.clear();DB.ready=true;emit()},
  // ---- user management (admins) ----
  async addUser({username,name,role,password,modules,allBranches,branches}){
    const {F,db}=this.m;const u=normUser(username);const ref=F.doc(db,'users',u);
    if((await F.getDoc(ref)).exists())throw new Error('Username "'+u+'" is already taken');
    const salt=newSalt();
    await F.setDoc(ref,{uid:u,username:u,name,role,modules:modules||{},allBranches:allBranches!==false,branches:branches||[],active:true,status:'active',salt,passHash:await passHash(salt,u,password),createdAt:Date.now(),createdBy:who()});
  },
  async updateUser(uid,patch){const {F,db}=this.m;await F.updateDoc(F.doc(db,'users',uid),{...patch,updatedAt:Date.now(),updatedBy:who()})},
  async resetPassword(uid,password){const salt=newSalt();await this.updateUser(uid,{salt,passHash:await passHash(salt,uid,password),passwordResetAt:Date.now(),passwordResetBy:who()})},
  async changeOwnPassword(cur,nw){
    const {F,db}=this.m;const u=DB.username;const d=(await F.getDoc(F.doc(db,'users',u))).data()||{};
    const ok=d.passHash?(await passHash(d.salt,u,cur))===d.passHash:(u==='superadmin'&&(await sha256(SUPER_SALT+'|superadmin|'+cur))===SUPER_HASH);
    if(!ok)throw new Error('Current password is wrong');
    const salt=newSalt();await F.updateDoc(F.doc(db,'users',u),{salt,passHash:await passHash(salt,u,nw),passwordChangedAt:Date.now()});
  },
  async saveRole(id,d){const {F,db}=this.m;await F.setDoc(F.doc(db,'app_roles',id),this.clean(d))},
  async deleteRole(id){const {F,db}=this.m;await F.deleteDoc(F.doc(db,'app_roles',id))}
};
const BE = FIREBASE_ON ? Fire : Local;
