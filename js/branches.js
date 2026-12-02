/* CWRVC Suite — © AJWONG. All rights reserved. */
// Branch management and branch scoping for every module
/* Each user has branch access: all branches, or a list of branch codes.
   Main admin = Superadmin, or Admin with all-branch access: manages branches and everyone.
   Branch admin = Admin limited to some branches: manages users and data of those branches only.
   The top-bar switcher narrows the view to one branch (needed for posting supplies transactions). */
const DEFAULT_BRANCH='HO';
const BR=()=>(DB.settings.branches&&DB.settings.branches.length?DB.settings.branches:DEFAULT_SETTINGS.branches);
const brActive=()=>BR().filter(b=>b.active!==false);
const brName=c=>(BR().find(b=>b.code===c)||{name:c||''}).name;
const brCode=v=>{if(!v)return DEFAULT_BRANCH;const b=BR().find(x=>x.code===v||x.name.toLowerCase()===String(v).toLowerCase());return b?b.code:v};
const allBr=()=>isSuper()||DB.ubr?.all!==false;
const myBrs=()=>allBr()?BR().map(b=>b.code):(DB.ubr?.list||[]);
const viewBrs=()=>{const m=myBrs();return UI.gbr&&UI.gbr!=='ALL'&&m.includes(UI.gbr)?[UI.gbr]:m};
const inView=c=>viewBrs().includes(brCode(c));
const singleBr=()=>viewBrs().length===1?viewBrs()[0]:null;
const curBrLabel=()=>singleBr()?brName(singleBr()):(allBr()?'All branches':viewBrs().map(brName).join(', '));
const isMainAdmin=()=>isSuper()||(isAdmin()&&allBr());
const userBrs=u=>(u.role==='superadmin'||u.allBranches!==false)?null:(u.branches||[]);  // null = all
function canManageUser(u){
  if(!isAdmin()||u.role==='superadmin'||u.uid===DB.user?.uid)return false;
  if(isMainAdmin())return true;
  const ub=userBrs(u);if(!ub)return false;                       // branch admins cannot touch all-branch users
  return ub.every(c=>myBrs().includes(c));
}
const brNeed=()=>`<div class="card empty"><div style="font-size:36px">🏢</div><h2>Choose a branch first</h2><p>You are viewing <b>${esc(curBrLabel())}</b>. Pick one branch in the top bar to post transactions for it.</p></div>`;
function brSwitcher(){
  const m=myBrs();if(m.length<2)return m.length===1?`<span class="badge" title="Your branch">🏢 ${esc(brName(m[0]))}</span>`:'';
  return `<select data-change="setGbr" title="Branch view" style="width:auto;padding:4px 8px;font-size:12px;background:#17394a;color:#fff;border-color:#2b5568">
   <option value="ALL" ${!singleBr()?'selected':''}>🏢 ${allBr()?'All branches':'All my branches'}</option>${m.map(c=>`<option value="${esc(c)}" ${singleBr()===c?'selected':''}>${esc(c)} — ${esc(brName(c))}</option>`).join('')}</select>`;
}
function viewBranches(){
  if(!isAdmin())return '<div class="card empty"><h2>No access</h2></div>';
  const main=isMainAdmin(),users=Object.values(DB.users).filter(u=>u.status==='active');
  const rows=BR().filter(b=>main||myBrs().includes(b.code)).map(b=>{
    const nU=users.filter(u=>{const ub=userBrs(u);return ub&&ub.includes(b.code)}).length;
    const nE=list('emp').filter(e=>brCode(e.branch)===b.code&&empActive(e)).length;
    const nA=list('fa').filter(a=>a.branch===b.code&&a.status!=='Disposed').length;
    const nT=list('txns').filter(t=>brCode(t.branch)===b.code&&!t.voided).length;
    return {b,nU,nE,nA,nT};
  });
  return `${head('Branch Management',main?'Main admin view — all branches. Branch codes appear in asset tags and document numbers.':'Your branches. Only a main admin can add or change branches.',main?'<button class="btn pri" data-act="brModal">+ Add branch</button>':'')}
  <div class="tbl-wrap"><table><thead><tr><th>Code</th><th>Branch</th><th>Address</th><th>Contact</th><th>Branch head</th><th class="n">Branch users</th><th class="n">Employees</th><th class="n">Assets</th><th class="n">Supplies txns</th><th>Status</th><th></th></tr></thead><tbody>
  ${rows.map(({b,nU,nE,nA,nT})=>`<tr><td><b>${esc(b.code)}</b></td><td>${esc(b.name)}</td><td class="small">${esc(b.address||'')}</td><td class="small">${esc(b.contact||'')}</td><td class="small">${esc(b.head||'')}</td><td class="n">${nU}</td><td class="n">${nE}</td><td class="n">${nA}</td><td class="n">${nT}</td><td>${b.active!==false?'<span class="badge b-ok">Active</span>':'<span class="badge">Inactive</span>'}</td>
   <td class="n">${main?`<button class="btn sm" data-act="brModal" data-code="${esc(b.code)}">Edit</button>`:''}</td></tr>`).join('')}
  </tbody></table></div>
  <p class="small muted">Users with all-branch access are not counted per branch. Inactive branches stay in records and reports but can't be chosen for new users, employees or assets.</p>`;
}
const BR_ACT={
  setGbr(el){UI.gbr=el.value;try{localStorage.setItem('cwrvc_gbr',el.value)}catch(e){}_cache={};render()},
  brModal(el){if(!isMainAdmin())throw new Error('Only a main admin can manage branches');const code=el.dataset.code;const b=code?BR().find(x=>x.code===code):{active:true};
    openModal(`<h2>${code?'Edit branch':'Add branch'}</h2><form data-submit="brSave" data-code="${esc(code||'')}"><div class="row"><div class="field" style="flex:0 1 130px"><label>Code *</label><input name="code" value="${esc(b.code||'')}" ${code?'disabled':'required'} maxlength="6" style="text-transform:uppercase" placeholder="e.g. STR"></div><div class="field" style="flex:2"><label>Branch name *</label><input name="name" required value="${esc(b.name||'')}"></div></div>
    <div class="field mt"><label>Address</label><input name="address" value="${esc(b.address||'')}"></div><div class="row mt"><div class="field"><label>Contact no. / email</label><input name="contact" value="${esc(b.contact||'')}"></div><div class="field"><label>Branch head</label><input name="head" value="${esc(b.head||'')}"></div><div class="field"><label>Status</label><select name="active"><option value="1" ${b.active!==false?'selected':''}>Active</option><option value="0" ${b.active===false?'selected':''}>Inactive</option></select></div></div>
    <p class="small muted">The code can't be changed later: it is printed on asset tags (e.g. CWRVC-FA-<b>BIN</b>-PUMP-001) and branch document numbers.</p><div class="row mt" style="justify-content:flex-end"><button type="button" class="btn" data-act="closeModal">Cancel</button><button class="btn pri">Save</button></div></form>`)},
  async brSave(form){if(!isMainAdmin())throw new Error('Only a main admin can manage branches');const fd=new FormData(form),old=form.dataset.code;const code=(old||String(fd.get('code')||'').trim().toUpperCase());
    if(!/^[A-Z0-9]{2,6}$/.test(code))throw new Error('Code: 2–6 letters or numbers');const name=String(fd.get('name')||'').trim();if(!name)throw new Error('Name is required');
    const list2=BR().map(x=>({...x}));if(!old&&list2.some(x=>x.code===code))throw new Error('Branch code '+code+' already exists');
    const rec={code,name,address:String(fd.get('address')||'').trim(),contact:String(fd.get('contact')||'').trim(),head:String(fd.get('head')||'').trim(),active:fd.get('active')==='1'};
    if(old)list2[list2.findIndex(x=>x.code===old)]=rec;else list2.push(rec);
    await BE.saveSettings({branches:list2});closeModal();toast('Branch saved')}
};
Object.assign(ACT,BR_ACT);
