/* CWRVC Suite — © AJWONG. All rights reserved. */
// Events, router and page rendering — loads last
/* ====================== 11) EVENTS, ROUTER, RENDER ====================== */
async function runAct(name,el,e){
  const fn=ACT[name];if(!fn)return;
  const btn=el.tagName==='BUTTON'?el:null;if(btn)btn.disabled=true;
  try{await fn(el,e)}catch(err){console.error(err);toast(err.code==='permission-denied'?'Permission denied — your role cannot do this.':(err.message||String(err)),'err')}
  finally{if(btn&&btn.isConnected)btn.disabled=false}
}
document.addEventListener('click',e=>{const a=e.target.closest('[data-act]');if(!a)return;if(a.dataset.act!=='bgClose'&&a.tagName==='A'&&a.getAttribute('href')?.startsWith('javascript'))e.preventDefault();runAct(a.dataset.act,a,e)});
document.addEventListener('submit',e=>{const f=e.target;if(f.dataset.submit){e.preventDefault();runAct(f.dataset.submit,f,e)}});
document.addEventListener('input',e=>{
  const el=e.target;
  if(el.dataset.bind&&el.type!=='checkbox'){setPath(UI.f,el.dataset.bind,el.value);const k=el.dataset.bind.split('.')[0];if(/^(dr|mris)\.lines/.test(el.dataset.bind))liveLines(k)}
  if(el.dataset.filter!==undefined){const q=el.value.toLowerCase();document.querySelectorAll(el.dataset.filter+' tbody tr').forEach(tr=>{if(tr.classList.contains('sec')||tr.classList.contains('tot'))return;tr.style.display=tr.textContent.toLowerCase().includes(q)?'':'none'})}
  if(el.dataset.count!==undefined){const v=el.value===''?null:+el.value-(+el.dataset.sys);$('#var-'+el.dataset.count).textContent=v==null?'':(v>0?'+':'')+num(v);$('#varv-'+el.dataset.count).textContent=v==null||!v?'':peso(v*(+el.dataset.avg))}
});
document.addEventListener('change',e=>{
  const el=e.target;if(el.dataset.bind)setPath(UI.f,el.dataset.bind,el.type==='checkbox'?el.checked:el.value);
  if(el.dataset.change)runAct(el.dataset.change,el,e);else if(el.dataset.rr!==undefined)render();
});
document.addEventListener('focusout',()=>{if(waitBlur){waitBlur=false;setTimeout(()=>{const a=document.activeElement;if(!(a&&a.closest&&a.closest('#app')&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)))render();else waitBlur=true},0)}});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal()});
function liveLines(k){
  const f=UI.f[k];let tot=0;
  f.lines.forEach((l,i)=>{const s=stockOf(l.itemId);const a=k==='dr'?(+l.qty||0)*(+l.unitCost||0):(+l.qty||0)*s.avg;tot+=a;const c=$(`#${k}-amt-${i}`);if(c)c.textContent=peso(a);if(k==='mris'){const row=$('#mris-row-'+i);if(row)row.classList.toggle('over',!!l.itemId&&(+l.qty||0)>s.qty)}});
  const t=$(`#${k}-total`);if(t)t.textContent=peso(tot);
}
const COPY=`<footer class="foot">© ${new Date().getFullYear()} AJWONG. All rights reserved.</footer>`;
function route(){const p=location.hash.replace(/^#\/?/,'').split('/');return {sys:p[0]||'',page:p[1]||'overview',arg:p[2]}}
function scheduleRender(){
  if(renderPending)return;renderPending=true;
  requestAnimationFrame(()=>{const a=document.activeElement;if(a&&a.closest&&a.closest('#app')&&/INPUT|TEXTAREA/.test(a.tagName)){waitBlur=true;renderPending=false;return}render()});
}
function render(){
  renderPending=false;const app=$('#app');
  if(!DB.ready){app.innerHTML='<div class="empty" style="padding:120px">Loading…</div>';return}
  if(FIREBASE_ON&&!DB.user){app.innerHTML=viewLogin()+COPY;return}
  if(DB.blocked){app.innerHTML=`<div class="card login"><h2>No access</h2><p>${esc(DB.blocked)}</p><button class="btn pri" data-act="logout">Sign out</button></div>`;return}
  const r=route();let body,crumbs='';
  const noMod=m=>'<div class="card empty"><h2>No access</h2><p>You do not have access to this module. Ask an Admin.</p></div>';
  if(r.sys==='supplies'){body=modAccess('supplies')==='none'?noMod():viewSupplies(r);crumbs='<a href="#/">Dashboard</a> / Office Supplies Inventory'}
  else if(r.sys==='assets'){body=modAccess('assets')==='none'?noMod():viewAssets(r);crumbs='<a href="#/">Dashboard</a> / Asset Inventory Management'}
  else if(r.sys==='admin'&&r.page==='branches'){body=viewBranches();crumbs='<a href="#/">Dashboard</a> / Branch Management'}
  else if(r.sys==='admin'){body=viewUsers();crumbs='<a href="#/">Dashboard</a> / Users & Levels'}
  else if(r.sys==='hr'){body=viewHR(r);crumbs='<a href="#/">Dashboard</a> / HR System'}
  else if(r.sys==='purchasing'){body=modAccess('purchasing')==='none'?noMod():viewPurchasing(r);crumbs='<a href="#/">Dashboard</a> / Purchasing'}
  else if(r.sys==='accounting'||r.sys==='finance'){body=modAccess('accounting')==='none'?noMod():viewAccounting(r);crumbs='<a href="#/">Dashboard</a> / Accounting System'}
  else body=viewHome();
  const sx=window.scrollX,sy=window.scrollY;
  app.innerHTML=topbar(crumbs)+(FIREBASE_ON?'':'<div class="banner">⚠ Demo mode — data is saved in this browser only. Paste your Firebase config at the top of this file to go live (see FIREBASE_SETUP.md).</div>')+`<div class="page">${body}</div>`+COPY;
  window.scrollTo(sx,sy);document.title=DB.settings.hubName;
}
window.addEventListener('hashchange',()=>{closeModal();render();window.scrollTo(0,0)});
render();
BE.init().catch(e=>{console.error(e);$('#app').innerHTML=`<div class="card login"><h2>Could not connect to Firebase</h2><p class="warnline">${esc(e.message)}</p><p class="small">Check the FIREBASE_CONFIG at the top of index.html and your internet connection.</p></div>`});
