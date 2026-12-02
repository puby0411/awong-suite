/* CWRVC Suite — © AJWONG. All rights reserved. */
// HR System screens: dashboard, 201 files, time logs, leave, payroll, settings, self-service (My HR)
function hrNav(){
  const a=modAccess('hr'),me=myEmp(),n=[];
  if(a!=='self')n.push(['dashboard','🏠','HR Dashboard'],['201','🗂️','201 Files'],['time','⏱️','Time Logs'],['leave','🌴','Leave Filings']);
  if(a!=='self'&&canSalary())n.push(['payroll','💵','Payroll'],['loans','🏦','Loans & Deductions'],['reports','📑','Payroll Reports']);
  if(a!=='self')n.push(['settings','⚙️','HR Settings']);
  if(me)n.push(['__','','My HR'],['clock','🕘','Time Clock'],['myleave','📝','My Leave'],['payslips','🧾','My Payslips'],['me','👤','My 201']);
  return n;
}
function viewHR(r){
  const a=modAccess('hr');
  if(a==='none')return '<div class="card empty"><h2>No access</h2><p>You do not have access to the HR System. Ask an Admin.</p></div>';
  const def=a==='self'?'clock':'dashboard';let page=r.page==='overview'?def:r.page;
  const selfPages=['clock','myleave','payslips','me','payslip'];
  if(a==='self'&&!selfPages.includes(page))page='clock';
  if(selfPages.includes(page)&&!myEmp())return `<div class="card empty"><h2>Your login is not linked to an employee record</h2><p>Ask HR to set your username in your 201 file.</p></div>`;
  const pages={dashboard:hrDash,'201':hr201,emp:hrEmp,empedit:hrEmpForm,time:hrTime,leave:hrLeave,payroll:hrPayroll,payrun:hrPayrun,loans:hrLoans,reports:hrReports,settings:hrSettings,clock:hrClock,myleave:hrMyLeave,payslips:hrMyPayslips,me:()=>hrEmp({arg:myEmp().id,self:true})};
  const on={emp:'201',empedit:'201',payrun:'payroll'}[page]||page;
  return `<div class="module"><nav class="side">${hrNav().map(([k,ic,l])=>k==='__'?`<div class="grp">${l}</div>`:`<a href="#/hr/${k}" class="${on===k?'on':''}"><span>${ic}</span>${l}</a>`).join('')}</nav><main>${(pages[page]||hrDash)(r)}</main></div>`;
}
const hrRO=p=>perm(p)?'':ro();

/* ---------------- Dashboard ---------------- */
function hrDash(){
  const E=activeEmps(),t=today(),y=t.slice(0,4);
  const cnt=s=>E.filter(e=>e.status===s).length;
  const todayRows=E.map(e=>hrComputeDay(e,t)).filter(r=>r.info.work&&!r.info.hol);
  const present=todayRows.filter(r=>r.inT).length,late=todayRows.filter(r=>r.late).length;
  const onLeave=E.filter(e=>leaveOn(e.id,t)).length;
  const inE=id=>!!(DB.c.emp[id]&&inView(DB.c.emp[id].branch));const pending=list('lv').filter(l=>l.status==='Pending'&&inE(l.empId));
  const runs=list('pay').filter(r=>runVisible(r)).sort((a,b)=>b.payDate.localeCompare(a.payDate));const draft=runs.filter(r=>r.status==='Draft');const last=runs.find(r=>r.status==='Finalized');
  const yd=addDays(t,-1);const missing=E.map(e=>hrComputeDay(e,yd)).filter(r=>r.status==='Incomplete').length;
  const in30=d=>d&&d>=t&&d<=addDays(t,30);
  const regDue=E.filter(e=>e.status==='Probationary'&&e.hired&&in30(addDays(e.hired,182)));
  const conEnd=E.filter(e=>in30(e.endDate));
  const bday=E.filter(e=>e.birthdate&&e.birthdate.slice(5,7)===t.slice(5,7)).sort((a,b)=>a.birthdate.slice(8).localeCompare(b.birthdate.slice(8)));
  const tile=(href,ic,title,lines)=>`<a class="card sys-card" href="#/hr/${href}" style="min-height:170px"><div class="row" style="justify-content:space-between"><div class="sys-icon">${ic}</div></div><h3 style="margin:2px 0">${title}</h3><div class="stats" style="margin-top:auto">${lines.map(([v,l,c])=>`<div class="stat"><div class="v" ${c?`style="color:${c}"`:''}>${v}</div><div class="l">${l}</div></div>`).join('')}</div></a>`;
  const holN=hrCfg().holidays.filter(h=>h[0]>=t&&h[2]!=='working').slice(0,3);
  return `${head('HR Dashboard',esc(DB.settings.companyName)+' · '+fmtDate(t),perm('hr_201')?'<a class="btn pri" href="#/hr/empedit/new">+ Add employee</a>':'')}
  <div class="grid g3">
   ${tile('201','🗂️','201 Files',[[E.length,'Active employees'],[cnt('Probationary'),'Probationary'],[cnt('Regular'),'Regular'],[regDue.length,'Regularization due (30d)',regDue.length?'var(--warn)':'']])}
   ${canSalary()?tile('payroll','💵','Payroll',[[draft.length,'Draft pay runs',draft.length?'var(--warn)':''],[last?fmtDate(last.payDate):'—','Last payday'],[last?peso(runTotals(last.lines||[]).net):'—','Last net payroll'],[E.filter(e=>!e.rate).length,'Without salary rate',E.filter(e=>!e.rate).length?'var(--bad)':'']]):''}
   ${tile('time','⏱️','Time Logs',[[present+' / '+todayRows.length,'Timed in today'],[late,'Late today',late?'var(--warn)':''],[missing,'Incomplete logs yesterday',missing?'var(--bad)':''],[E.filter(e=>!e.bioId).length,'No biometric ID']])}
   ${tile('leave','🌴','Leave Filings',[[pending.length,'Pending approval',pending.length?'var(--warn)':''],[onLeave,'On leave today'],[list('lv').filter(l=>l.status==='Approved'&&l.from.slice(0,4)===y).length,'Approved this year'],[hrCfg().leaveTypes.length,'Leave types']])}
   ${tile('settings','⚙️','HR Settings',[[hrCfg().holidays.filter(h=>h[0].slice(0,4)===y).length,'Holidays in '+y],[hrCfg().sss.ee+'% / '+hrCfg().sss.er+'%','SSS EE / ER'],[hrCfg().phic.rate+'%','PhilHealth'],[hrCfg().hdmf.ee+'%','Pag-IBIG EE']])}
  </div>
  <div class="grid g2 mt">
   <div class="card"><h3>Needs attention</h3><table><tbody>
    ${pending.slice(0,6).map(l=>`<tr><td><span class="badge b-warn">Leave</span></td><td>${esc(empName(DB.c.emp[l.empId]))} — ${esc(leaveType(l.type).name)}, ${fmtDate(l.from)}${l.to!==l.from?' – '+fmtDate(l.to):''}</td><td class="n"><a href="#/hr/leave">Review</a></td></tr>`).join('')}
    ${regDue.map(e=>`<tr><td><span class="badge b-brand">Regularization</span></td><td>${esc(empName(e))} — 6 months on ${fmtDate(addDays(e.hired,182))}</td><td class="n"><a href="#/hr/emp/${e.id}">Open</a></td></tr>`).join('')}
    ${conEnd.map(e=>`<tr><td><span class="badge b-bad">Contract end</span></td><td>${esc(empName(e))} — ${fmtDate(e.endDate)}</td><td class="n"><a href="#/hr/emp/${e.id}">Open</a></td></tr>`).join('')}
    ${!pending.length&&!regDue.length&&!conEnd.length?'<tr><td class="muted">Nothing pending.</td></tr>':''}</tbody></table></div>
   <div class="card"><h3>This month</h3><p class="small muted">Birthdays</p>${bday.length?bday.map(e=>`<div>🎂 ${esc(empName(e))} — ${new Date(e.birthdate+'T00:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'})}</div>`).join(''):'<p class="muted">None</p>'}
    <p class="small muted mt">Upcoming holidays</p>${holN.map(h=>`<div>${fmtDate(h[0])} — ${esc(h[1])} <span class="badge ${h[2]==='regular'?'b-bad':'b-warn'}">${h[2]}</span></div>`).join('')||'<p class="muted">None listed — add them in HR Settings.</p>'}</div>
  </div>`;
}

/* ---------------- 201 Files ---------------- */
function hr201(){
  const f=UI.f.hr201;let arr=employees();
  if(f.show==='active')arr=arr.filter(e=>empActive(e));else if(f.show==='separated')arr=arr.filter(e=>!empActive(e));
  if(f.dept)arr=arr.filter(e=>e.department===f.dept);
  const depts=[...new Set(list('emp').map(e=>e.department).filter(Boolean))].sort();
  return `${head('201 Files',arr.length+' employees',`${perm('hr_201')?'<a class="btn pri" href="#/hr/empedit/new">+ Add employee</a>':''}<button class="btn" data-act="hrEmpExport">⬇ Export</button>`)}${hrRO('hr_201')}
  <div class="toolbar"><div class="field" style="flex:1 1 240px"><label>Search</label><input data-filter="#empTbl" placeholder="Name, employee no., position…"></div>
   <div class="field"><label>Department</label><select data-bind="hr201.dept" data-rr>${opts(depts,f.dept,'All')}</select></div>
   <div class="field"><label>Show</label><select data-bind="hr201.show" data-rr>${opts(['active','separated','all'],f.show)}</select></div></div>
  <div class="tbl-wrap"><table id="empTbl"><thead><tr><th>Emp. no.</th><th>Name</th><th>Position</th><th>Department</th><th>Status</th><th>Date hired</th><th>Pay</th><th>Login</th></tr></thead><tbody>
  ${arr.map(e=>`<tr><td>${esc(e.empNo)}</td><td><a href="#/hr/emp/${e.id}"><b>${esc(empName(e))}</b></a></td><td>${esc(e.position)}</td><td>${esc(e.department)}</td><td><span class="badge ${e.status==='Regular'?'b-ok':HR_SEPARATED.includes(e.status)?'b-bad':'b-brand'}">${esc(e.status)}</span></td><td>${fmtDate(e.hired)}</td><td class="small">${esc(e.payType==='daily'?'Daily':'Monthly')} · ${esc(HR_SCHED[e.schedule]||'')}${canSalary()?' · '+peso(e.rate):''}</td><td class="small">${esc(e.username||'—')}</td></tr>`).join('')||'<tr><td colspan="8" class="empty">No employees yet</td></tr>'}
  </tbody></table></div>`;
}
function hrEmp(r){
  const e=DB.c.emp[r.arg];if(!e)return '<div class="card empty">Employee not found.</div>';
  const own=r.self,show=own||canSalary(),y=today().slice(0,4);
  const row=(l,v)=>`<div><div class="muted small">${l}</div><div>${v||'—'}</div></div>`;
  const grid=items=>`<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:12px">${items.map(([l,v])=>row(l,v)).join('')}</div>`;
  const tenure=e.hired?(()=>{const m=Math.floor(daysBetween(e.hired,e.separated||today())/30.44);return Math.floor(m/12)+' yr '+(m%12)+' mo'})():'';
  const docs=hrCfg().docs;const have=docs.filter(d=>e.docs?.[d]).length;
  const bal=hrCfg().leaveTypes.filter(t=>t.kind==='annual').map(t=>({t,...leaveBalance(e,t.code,y)}));
  return `${head(esc(empName(e)),esc([e.empNo,e.position,e.department].filter(Boolean).join(' · ')),!own&&perm('hr_201')?`<a class="btn" href="#/hr/empedit/${e.id}">✏️ Edit</a><button class="btn" data-act="hrMove" data-id="${e.id}">Movement / separation</button>`:'')}
  <div class="row" style="gap:8px;margin:-6px 0 14px"><span class="badge ${e.status==='Regular'?'b-ok':'b-brand'}">${esc(e.status)}</span>${tenure?`<span class="badge">${tenure}</span>`:''}${e.mwe?'<span class="badge b-warn">Minimum wage earner</span>':''}</div>
  <div class="card"><h3>Personal</h3>${grid([['Birthdate',fmtDate(e.birthdate)],['Sex',e.sex==='F'?'Female':e.sex==='M'?'Male':''],['Civil status',esc(e.civil)],['Mobile',esc(e.mobile)],['Email',esc(e.email)],['Address',esc(e.address)],['Emergency contact',esc([e.emergName,e.emergRel,e.emergPhone].filter(Boolean).join(' · '))]])}</div>
  <div class="card mt"><h3>Employment</h3>${grid([['Employee no.',esc(e.empNo)],['Position',esc(e.position)],['Department',esc(e.department)],['Branch',esc(brName(brCode(e.branch)))],['Status',esc(e.status)],['Date hired',fmtDate(e.hired)],['Regularized',fmtDate(e.regularized)],['Contract end',fmtDate(e.endDate)],['Separated',e.separated?fmtDate(e.separated)+' — '+esc(e.sepReason||''):''],['Biometric ID',esc(e.bioId)],['Login username',esc(e.username)],['Schedule',`${(e.workDays||[1,2,3,4,5]).map(d=>WEEKDAYS[d]).join(' ')} · ${esc(e.shiftStart||'08:00')}–${esc(e.shiftEnd||'17:00')} · break ${e.breakMin??60} min`]])}</div>
  <div class="card mt"><h3>Government numbers</h3>${grid([['TIN',esc(e.tin)],['SSS',esc(e.sss)],['PhilHealth',esc(e.phic)],['Pag-IBIG',esc(e.hdmf)]])}</div>
  ${show?`<div class="card mt"><h3>Pay</h3>${grid([['Pay type',e.payType==='daily'?'Daily-paid':'Monthly-paid'],['Rate',peso(e.rate)+(e.payType==='daily'?' / day':' / month')],['Pay schedule',HR_SCHED[e.schedule]||''],['Days-per-year factor',String(e.factor||hrCfg().payFactorDefault)],['Equivalent daily rate',peso(empDaily(e))],['Equivalent monthly',peso(empMonthly(e))],['Bank',esc([e.bank,e.bankAcct].filter(Boolean).join(' · '))],['Allowances',(e.allowances||[]).map(a=>esc(a.name)+' '+peso(a.amount)+'/mo'+(a.taxable?' (taxable)':'')).join('<br>')]])}</div>`:''}
  <div class="card mt"><div class="row" style="justify-content:space-between;align-items:center"><h3 style="margin:0">Leave balances ${y}</h3>${!own&&perm('hr_leave')?`<button class="btn sm" data-act="hrCredits" data-id="${e.id}">Set credits</button>`:''}</div>
   <table class="mt"><thead><tr><th>Leave</th><th class="n">Credits</th><th class="n">Used</th><th class="n">Pending</th><th class="n">Balance</th></tr></thead><tbody>${bal.map(b=>`<tr><td>${esc(b.t.name)}</td><td class="n">${num(b.credits)}</td><td class="n">${num(b.used)}</td><td class="n">${num(b.pending)}</td><td class="n"><b>${num(b.bal)}</b></td></tr>`).join('')}</tbody></table></div>
  ${own?'':`<div class="card mt"><h3>201 requirements (${have}/${docs.length})</h3><div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:6px">${docs.map(d=>`<label class="chk" style="padding:0"><input type="checkbox" data-act="hrDocTick" data-id="${e.id}" data-doc="${esc(d)}" ${e.docs?.[d]?'checked':''} ${perm('hr_201')?'':'disabled'}> ${esc(d)} ${e.docs?.[d]?`<span class="small muted">(${fmtDate(e.docs[d])})</span>`:''}</label>`).join('')}</div></div>`}
  <div class="card mt"><h3>Employment history</h3>${(e.history||[]).length?`<table><thead><tr><th>Date</th><th>Movement</th><th>Details</th><th>By</th></tr></thead><tbody>${(e.history||[]).slice().reverse().map(h=>`<tr><td>${fmtDate(h.date)}</td><td><span class="badge b-brand">${esc(h.type)}</span></td><td>${esc(h.details)}</td><td class="small muted">${esc(h.by)}</td></tr>`).join('')}</tbody></table>`:'<p class="muted">No movements recorded.</p>'}</div>`;
}
function hrEmpForm(r){
  if(!perm('hr_201'))return '<div class="card empty">Your level cannot edit 201 files.</div>';
  const id=r.arg==='new'?'':r.arg;const e=id?DB.c.emp[id]:{status:'Probationary',payType:'monthly',schedule:'semi',factor:hrCfg().payFactorDefault,workDays:[1,2,3,4,5],shiftStart:'08:00',shiftEnd:'17:00',breakMin:60,hired:today(),allowances:[]};
  if(id&&!e)return '<div class="card empty">Employee not found.</div>';
  const f=(l,n,v,x='')=>`<div class="field"><label>${l}</label><input name="${n}" value="${esc(v??'')}" ${x}></div>`;
  const s=(l,n,arr,v)=>`<div class="field"><label>${l}</label><select name="${n}">${arr.map(a=>Array.isArray(a)?`<option value="${esc(a[0])}" ${String(a[0])===String(v)?'selected':''}>${esc(a[1])}</option>`:`<option ${a===v?'selected':''}>${esc(a)}</option>`).join('')}</select></div>`;
  const users=Object.values(DB.users).filter(u=>u.status==='active').map(u=>u.username).sort();
  const nextNo='EMP-'+String(list('emp').reduce((m,x)=>Math.max(m,parseInt((x.empNo||'').replace(/\D/g,''))||0),0)+1).padStart(4,'0');
  return `${head(id?'Edit — '+esc(empName(e)):'Add employee','')}
  <form class="card" data-submit="hrEmpSave" data-id="${id}">
   <h3>Personal</h3><div class="row">${f('Last name *','last',e.last,'required')}${f('First name *','first',e.first,'required')}${f('Middle name','middle',e.middle)}${f('Suffix','suffix',e.suffix,'style="max-width:90px"')}</div>
   <div class="row mt">${f('Birthdate','birthdate',e.birthdate,'type="date"')}${s('Sex','sex',[['',''],['F','Female'],['M','Male']],e.sex)}${s('Civil status','civil',['','Single','Married','Widowed','Separated','Solo parent'],e.civil)}${f('Mobile','mobile',e.mobile)}${f('Email','email',e.email,'type="email"')}</div>
   <div class="row mt">${f('Address','address',e.address,'style="min-width:320px"')}${f('Emergency contact','emergName',e.emergName)}${f('Relationship','emergRel',e.emergRel)}${f('Contact no.','emergPhone',e.emergPhone)}</div>
   <h3 class="mt">Employment</h3><div class="row">${f('Employee no.','empNo',e.empNo||nextNo)}${f('Position','position',e.position)}<div class="field"><label>Department</label><input name="department" list="dlDept" value="${esc(e.department||'')}"><datalist id="dlDept">${DB.settings.departments.map(d=>`<option value="${esc(d)}">`).join('')}</datalist></div><div class="field"><label>Branch *</label><select name="branch">${myBrs().filter(c=>brActive().some(b=>b.code===c)||c===brCode(e.branch)).map(c=>`<option value="${esc(c)}" ${c===brCode(e.branch||singleBr()||myBrs()[0])?'selected':''}>${esc(c)} — ${esc(brName(c))}</option>`).join('')}</select></div></div>
   <div class="row mt">${s('Status','status',HR_STATUS,e.status)}${f('Date hired *','hired',e.hired,'type="date" required')}${f('Regularized','regularized',e.regularized,'type="date"')}${f('Contract end (if any)','endDate',e.endDate,'type="date"')}</div>
   <div class="row mt">${f('Biometric ID (device user no.)','bioId',e.bioId)}<div class="field"><label>Login username (self-service)</label>${users.length?`<select name="username"><option value="">— none —</option>${users.map(u=>`<option ${u===e.username?'selected':''}>${esc(u)}</option>`).join('')}</select>`:`<input name="username" value="${esc(e.username||'')}" placeholder="their CWRVC Suite username">`}</div></div>
   <h3 class="mt">Work schedule</h3><div class="row">
    <div class="field" style="flex:2"><label>Work days</label><div class="row" style="gap:10px">${WEEKDAYS.map((w,i)=>`<label class="chk" style="padding:0"><input type="checkbox" name="wd${i}" ${(e.workDays||[]).includes(i)?'checked':''}> ${w}</label>`).join('')}</div></div>
    ${f('Shift start','shiftStart',e.shiftStart,'type="time"')}${f('Shift end','shiftEnd',e.shiftEnd,'type="time"')}${f('Break (minutes)','breakMin',e.breakMin,'type="number" min="0"')}</div>
   <h3 class="mt">Government numbers</h3><div class="row">${f('TIN','tin',e.tin)}${f('SSS no.','sss',e.sss)}${f('PhilHealth no.','phic',e.phic)}${f('Pag-IBIG MID','hdmf',e.hdmf)}</div>
   ${canSalary()?`<h3 class="mt">Pay</h3><div class="row">${s('Pay type','payType',[['monthly','Monthly-paid'],['daily','Daily-paid']],e.payType)}${f('Rate (₱ per month or per day) *','rate',e.rate,'type="number" step="0.01" min="0"')}${s('Pay schedule','schedule',Object.entries(HR_SCHED),e.schedule)}${s('Days-per-year factor','factor',[[261,'261 — Mon–Fri'],[313,'313 — Mon–Sat'],[365,'365 — paid every day']],String(e.factor||hrCfg().payFactorDefault))}</div>
    <div class="row mt">${f('Bank','bank',e.bank)}${f('Account no.','bankAcct',e.bankAcct)}<label class="chk"><input type="checkbox" name="mwe" ${e.mwe?'checked':''}> Minimum wage earner (tax-exempt)</label></div>
    <div class="field mt"><label>Allowances — one per line: <b>Name | monthly amount | taxable or nontax</b> (e.g. Rice subsidy | 2000 | nontax)</label><textarea name="allowances" rows="3">${esc((e.allowances||[]).map(a=>[a.name,a.amount,a.taxable?'taxable':'nontax'].join(' | ')).join('\n'))}</textarea></div>`:'<p class="small muted mt">Pay details are visible only to users with the payroll permission.</p>'}
   <div class="row mt" style="justify-content:flex-end"><a class="btn" href="${id?'#/hr/emp/'+id:'#/hr/201'}">Cancel</a><button class="btn pri">${id?'Save changes':'Add employee'}</button></div></form>`;
}

/* ---------------- Time logs ---------------- */
function periodDefault(){const t=today();const d=+t.slice(8);const ym=t.slice(0,7);return d<=15?{from:ym+'-01',to:ym+'-15'}:{from:ym+'-16',to:ym+'-'+String(daysIn(ym)).padStart(2,'0')}}
function hrTime(r){
  const sub=r.arg||'dtr',f=UI.f.dtr;if(!f.from)Object.assign(f,periodDefault());
  const tabs=`<div class="tabs">${[['dtr','Daily Time Record'],['summary','Attendance Summary'],['import','Import Biometrics']].map(([k,l])=>`<a href="#/hr/time/${k}" class="${sub===k?'on':''}">${l}</a>`).join('')}</div>`;
  const per=`<div class="field" style="flex:0 1 160px"><label>From</label><input type="date" data-bind="dtr.from" data-rr value="${esc(f.from)}"></div><div class="field" style="flex:0 1 160px"><label>To</label><input type="date" data-bind="dtr.to" data-rr value="${esc(f.to)}"></div>`;
  let body='';
  if(sub==='import')body=hrImportView();
  else if(sub==='summary'){
    const rows=activeEmps().map(e=>{const d=hrDays(e,f.from,f.to);return {e,w:d.filter(x=>x.reg>0).length,abs:d.filter(x=>x.status==='Absent').length,inc:d.filter(x=>x.status==='Incomplete').length,late:d.reduce((a,x)=>a+x.late,0),lc:d.filter(x=>x.late).length,ut:d.reduce((a,x)=>a+x.ut,0),otRaw:d.reduce((a,x)=>a+x.otRaw,0),ot:d.reduce((a,x)=>a+x.ot,0),lv:d.filter(x=>x.leave&&x.info.work&&!x.info.hol).length}});
    body=`<div class="toolbar">${per}<span class="spacer"></span><button class="btn" data-act="hrAttExport">⬇ Export</button></div><div class="tbl-wrap"><table id="attTbl"><thead><tr><th>Employee</th><th class="n">Days worked</th><th class="n">Absent</th><th class="n">Incomplete</th><th class="n">Leave days</th><th class="n">Times late</th><th class="n">Late</th><th class="n">Undertime</th><th class="n">OT rendered</th><th class="n">OT approved</th></tr></thead><tbody>
    ${rows.map(x=>`<tr><td><a href="#/hr/time/dtr" data-act="hrDtrGo" data-id="${x.e.id}">${esc(empName(x.e))}</a></td><td class="n">${x.w}</td><td class="n">${x.abs||''}</td><td class="n">${x.inc||''}</td><td class="n">${x.lv||''}</td><td class="n">${x.lc||''}</td><td class="n">${hm(x.late)}</td><td class="n">${hm(x.ut)}</td><td class="n">${hm(x.otRaw)}</td><td class="n">${hm(x.ot)}</td></tr>`).join('')}</tbody></table></div>`;
  }else{
    const E=activeEmps();if(!f.empId||!DB.c.emp[f.empId])f.empId=E[0]?.id||'';const e=DB.c.emp[f.empId];
    const days=e?hrDays(e,f.from,f.to):[];const ed=perm('hr_time');
    body=`<div class="toolbar"><div class="field" style="flex:1 1 260px"><label>Employee</label><select data-bind="dtr.empId" data-rr>${E.map(x=>`<option value="${x.id}" ${x.id===f.empId?'selected':''}>${esc(empName(x))}</option>`).join('')}</select></div>${per}<span class="spacer"></span>${ed?'<button class="btn" data-act="hrOtAll">Approve all OT</button><button class="btn pri" data-act="hrDtrSave">Save changes</button>':''}<button class="btn" data-act="hrDtrPrint">🖨 Print DTR</button></div>
    ${e?`<p class="small muted">Schedule: ${(e.workDays||[1,2,3,4,5]).map(d=>WEEKDAYS[d]).join(' ')} · ${esc(e.shiftStart||'08:00')}–${esc(e.shiftEnd||'17:00')} · grace ${hrCfg().graceMin} min · OT counted from ${hrCfg().otMinMin} min${hrCfg().otNeedsApproval?' and only when approved':''}</p>`:''}
    <div class="tbl-wrap"><table><thead><tr><th>Date</th><th>Day</th><th>Time in</th><th>Time out</th><th class="n">Regular</th><th class="n">Late</th><th class="n">UT</th><th class="n">OT rendered</th><th class="n">OT approved (min)</th><th class="n">ND</th><th>Status</th><th>Src</th><th>Remarks</th></tr></thead><tbody>
    ${days.map(x=>{const k=f.empId+'_'+x.d,E2=f.edits[k]||{};return `<tr><td style="white-space:nowrap">${fmtDate(x.d)}</td><td class="small">${WEEKDAYS[x.info.wd]}${x.info.hol?` <span class="badge ${x.info.hol==='regular'?'b-bad':'b-warn'}" title="${esc(x.info.holName)}">${x.info.hol==='regular'?'RH':'SH'}</span>`:''}${!x.info.work?' <span class="badge">RD</span>':''}</td>
     <td><input type="time" style="width:112px" data-bind="dtr.edits.${k}.in" value="${esc(E2.in??x.inT)}" ${ed?'':'disabled'}></td><td><input type="time" style="width:112px" data-bind="dtr.edits.${k}.out" value="${esc(E2.out??x.outT)}" ${ed?'':'disabled'}></td>
     <td class="n">${hm(x.reg)}</td><td class="n">${x.late?`<span class="warnline">${hm(x.late)}</span>`:''}</td><td class="n">${x.ut?hm(x.ut):''}</td><td class="n">${x.otRaw?hm(x.otRaw):''}</td>
     <td>${x.otRaw?`<input type="number" min="0" step="15" style="width:80px" data-bind="dtr.edits.${k}.ot" value="${esc(E2.ot??(x.log?.otApproved||0))}" ${ed?'':'disabled'}>`:''}</td><td class="n">${x.nd+x.otNd?hm(x.nd+x.otNd):''}</td>
     <td><span class="badge ${x.status==='Absent'||x.status==='Incomplete'?'b-bad':x.status.startsWith('Late')?'b-warn':x.reg?'b-ok':''}">${esc(x.status)}</span></td><td class="small muted">${esc(x.src)}</td><td><input style="width:140px" data-bind="dtr.edits.${k}.remarks" value="${esc(E2.remarks??x.remarks)}" ${ed?'':'disabled'}></td></tr>`}).join('')||'<tr><td colspan="13" class="empty">No employee selected</td></tr>'}
    </tbody></table></div>`;
  }
  return `${head('Time Logs','Biometric import, web time clock and manual entries are merged into one Daily Time Record per employee.')}${hrRO('hr_time')}${tabs}${body}`;
}
function hrImportView(){
  const I=UI.f.imp;
  if(!I.rows)return `<div class="card"><h3>1. Choose the biometric export file</h3><p class="small muted">CSV or Excel export from the device (ZKTeco and similar). Each row is one punch: user/biometric ID and date-time. Employees are matched by the <b>Biometric ID</b> in their 201 file.</p><input type="file" accept=".csv,.txt,.xls,.xlsx,.dat" data-change="hrImpFile" ${perm('hr_time')?'':'disabled'}></div>`;
  const cols=I.rows[0].map((_,i)=>i);const sample=I.rows.slice(0,6);
  const sel=(k,l,blank)=>`<div class="field"><label>${l}</label><select data-bind="imp.map.${k}">${blank?'<option value="">— none —</option>':''}${cols.map(c=>`<option value="${c}" ${String(I.map[k])===String(c)?'selected':''}>Column ${c+1}: ${esc(String(I.rows[I.hdr?0:0][c]??'').slice(0,24))}</option>`).join('')}</select></div>`;
  return `<div class="card"><h3>2. Match the columns — ${esc(I.name)} (${I.rows.length} rows)</h3>
   <div class="tbl-wrap" style="max-height:220px"><table><tbody>${sample.map(r=>`<tr>${r.map(v=>`<td class="small">${esc(String(v??''))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
   <div class="row mt">${sel('id','Biometric / user ID')}${sel('dt','Date-time (or date)')}${sel('time','Time (if separate)',true)}${sel('state','In/Out state (optional)',true)}
    <div class="field"><label>Date order</label><select data-bind="imp.order">${opts(['MDY','DMY','YMD'],I.order)}</select></div>
    <label class="chk"><input type="checkbox" data-bind="imp.hdr" ${I.hdr?'checked':''}> First row is a header</label><label class="chk"><input type="checkbox" data-bind="imp.overwrite" ${I.overwrite?'checked':''}> Overwrite existing times</label></div>
   <p class="small muted">Without an In/Out column, the first punch of the day is Time In and the last is Time Out.</p>
   <div class="row mt" style="justify-content:flex-end"><button class="btn" data-act="hrImpReset">Choose another file</button><button class="btn pri" data-act="hrImpGo">Import punches</button></div></div>`;
}

/* ---------------- Leave ---------------- */
function hrLeave(){
  const f=UI.f.lvf;let arr=list('lv').filter(l=>DB.c.emp[l.empId]&&inView(DB.c.emp[l.empId].branch));if(f.status)arr=arr.filter(l=>l.status===f.status);if(f.year)arr=arr.filter(l=>l.from.slice(0,4)===f.year);
  arr.sort((a,b)=>(a.status==='Pending'?0:1)-(b.status==='Pending'?0:1)||b.from.localeCompare(a.from));
  const years=[...new Set([today().slice(0,4),...list('lv').map(l=>l.from.slice(0,4))])].sort().reverse();
  const annual=hrCfg().leaveTypes.filter(t=>t.kind==='annual');
  return `${head('Leave Filings','File, approve and track leave. Balances count only approved filings.',`${perm('hr_leave')?'<button class="btn pri" data-act="hrLeaveModal">+ File leave for an employee</button>':''}`)}${hrRO('hr_leave')}
  <div class="toolbar"><div class="field"><label>Status</label><select data-bind="lvf.status" data-rr>${opts(['Pending','Approved','Rejected','Cancelled'],f.status,'All')}</select></div><div class="field"><label>Year</label><select data-bind="lvf.year" data-rr>${opts(years,f.year,'All')}</select></div><span class="spacer"></span><button class="btn" data-act="hrLeaveExport">⬇ Export</button></div>
  <div class="tbl-wrap"><table><thead><tr><th>Employee</th><th>Type</th><th>Dates</th><th class="n">Days</th><th>Reason</th><th>Status</th><th>Filed</th><th></th></tr></thead><tbody>
  ${arr.map(l=>{const e=DB.c.emp[l.empId];return `<tr><td>${esc(empName(e))}</td><td>${esc(leaveType(l.type).name)}${leaveType(l.type).paid?'':' <span class="small muted">(unpaid)</span>'}</td><td style="white-space:nowrap">${fmtDate(l.from)}${l.to!==l.from?' – '+fmtDate(l.to):''}${l.half?' (half day)':''}</td><td class="n">${num(l.days)}</td><td class="small">${esc(l.reason)}</td>
   <td><span class="badge ${l.status==='Approved'?'b-ok':l.status==='Pending'?'b-warn':''}">${esc(l.status)}</span>${l.decidedBy?`<div class="small muted">${esc(l.decidedBy)}${l.decisionNote?' — '+esc(l.decisionNote):''}</div>`:''}</td><td class="small muted">${esc(l.filedBy||'')}<br>${l.createdAt?new Date(l.createdAt).toLocaleDateString():''}</td>
   <td class="n">${l.status==='Pending'&&perm('hr_leave')?`<button class="btn sm pri" data-act="hrLeaveDecide" data-id="${l.id}" data-d="Approved">Approve</button> <button class="btn sm danger" data-act="hrLeaveDecide" data-id="${l.id}" data-d="Rejected">Reject</button>`:''}${(l.status==='Approved'||l.status==='Pending')&&perm('hr_leave')?` <button class="btn sm" data-act="hrLeaveDecide" data-id="${l.id}" data-d="Cancelled">Cancel</button>`:''}</td></tr>`}).join('')||'<tr><td colspan="8" class="empty">No leave filings</td></tr>'}
  </tbody></table></div>
  <div class="card mt"><div class="row" style="justify-content:space-between;align-items:center"><h3 style="margin:0">Balances ${today().slice(0,4)}</h3></div><div class="tbl-wrap mt"><table><thead><tr><th>Employee</th>${annual.map(t=>`<th class="n">${esc(t.code)}</th>`).join('')}</tr></thead><tbody>
  ${activeEmps().map(e=>`<tr><td><a href="#/hr/emp/${e.id}">${esc(empName(e))}</a></td>${annual.map(t=>{const b=leaveBalance(e,t.code);return `<td class="n" title="credits ${b.credits} · used ${b.used}">${b.credits?num(b.bal)+' / '+num(b.credits):'—'}</td>`}).join('')}</tr>`).join('')}
  </tbody></table></div><p class="small muted">Balance / credits. Default credits follow HR Settings (e.g. SIL 5 days after 12 months). Override per employee with "Set credits" on the 201 page.</p></div>`;
}
function leaveModal(empId,self){
  const E=self?[myEmp()]:activeEmps();const types=hrCfg().leaveTypes;
  openModal(`<h2>File leave</h2><form data-submit="hrLeaveSave" data-self="${self?1:''}"><div class="row">${self?'':`<div class="field" style="flex:2"><label>Employee</label><select name="empId">${E.map(e=>`<option value="${e.id}" ${e.id===empId?'selected':''}>${esc(empName(e))}</option>`).join('')}</select></div>`}
   <div class="field" style="flex:2"><label>Leave type</label><select name="type">${types.map(t=>`<option value="${t.code}">${esc(t.name)}${t.paid?'':' (unpaid)'}</option>`).join('')}</select></div></div>
   <div class="row mt"><div class="field"><label>From</label><input type="date" name="from" required value="${today()}"></div><div class="field"><label>To</label><input type="date" name="to" required value="${today()}"></div><label class="chk"><input type="checkbox" name="half"> Half day</label></div>
   <div class="field mt"><label>Reason</label><input name="reason" required></div><p class="small muted">Days are counted on scheduled workdays only, excluding holidays.</p>
   <div class="row mt" style="justify-content:flex-end"><button type="button" class="btn" data-act="closeModal">Cancel</button><button class="btn pri">Submit</button></div></form>`);
}

/* ---------------- Payroll ---------------- */
const runVisible=r=>(!r.branch||r.branch==='ALL')?allBr():inView(r.branch);
function hrPayroll(){
  if(!canSalary())return '<div class="card empty">Payroll requires the payroll permission.</div>';
  const runs=list('pay').filter(r=>runVisible(r)).sort((a,b)=>b.payDate.localeCompare(a.payDate)||(b.createdAt||0)-(a.createdAt||0));
  const noRate=activeEmps().filter(e=>!(+e.rate));
  return `${head('Payroll','Create a pay run per schedule; it computes from the Daily Time Records, leaves, holidays, allowances, loans and 2026 statutory tables.','<button class="btn pri" data-act="hrRunModal">+ New pay run</button>')}
  ${noRate.length?`<div class="banner" style="border-radius:8px;margin-bottom:14px">${noRate.length} active employee(s) have no salary rate: ${noRate.slice(0,5).map(e=>esc(empName(e))).join(', ')}${noRate.length>5?'…':''}</div>`:''}
  <div class="tbl-wrap"><table><thead><tr><th>Pay run</th><th>Type</th><th>Period</th><th>Pay date</th><th class="n">Employees</th><th class="n">Gross</th><th class="n">Net</th><th>Status</th></tr></thead><tbody>
  ${runs.map(r=>{const L=runLines(r),T=runTotals(L);return `<tr><td><a href="#/hr/payrun/${r.id}"><b>${esc(r.name)}</b></a> <span class="badge">${esc(r.branch==='ALL'||!r.branch?'All branches':r.branch)}</span></td><td class="small">${r.type==='13th'?'13th month':HR_SCHED[r.schedule]}</td><td class="small">${fmtDate(r.from)} – ${fmtDate(r.to)}</td><td>${fmtDate(r.payDate)}</td><td class="n">${L.length}</td><td class="n">${peso(T.gross)}</td><td class="n"><b>${peso(T.net)}</b></td><td><span class="badge ${r.status==='Finalized'?'b-ok':'b-warn'}">${r.status}</span></td></tr>`}).join('')||'<tr><td colspan="8" class="empty">No pay runs yet</td></tr>'}
  </tbody></table></div>`;
}
function hrPayrun(r){
  if(!canSalary())return '<div class="card empty">Payroll requires the payroll permission.</div>';
  const run=DB.c.pay[r.arg];if(!run||!runVisible(run))return '<div class="card empty">Pay run not found.</div>';
  const L=runLines(run),T=runTotals(L),fin=run.status==='Finalized',is13=run.type==='13th';
  return `${head(esc(run.name),`${is13?'13th month pay':HR_SCHED[run.schedule]} · ${fmtDate(run.from)} – ${fmtDate(run.to)} · pay date ${fmtDate(run.payDate)} · <span class="badge ${fin?'b-ok':'b-warn'}">${run.status}</span>`,
   `${fin?'':'<button class="btn" data-act="hrRunEmps" data-id="'+run.id+'">Employees</button><button class="btn danger" data-act="hrRunDel" data-id="'+run.id+'">Delete draft</button><button class="btn pri" data-act="hrRunFinal" data-id="'+run.id+'">Finalize</button>'}${fin&&isAdmin()?'<button class="btn" data-act="hrRunUnfinal" data-id="'+run.id+'">Reopen</button>':''}<button class="btn" data-act="hrRunExport" data-id="${run.id}">⬇ Register</button><button class="btn" data-act="hrSlipsAll" data-id="${run.id}">🖨 Payslips</button>`)}
  ${fin?'':'<div class="formula">Draft — figures update live as time logs, leaves and adjustments change. Finalize to lock the amounts, count loan payments and release payslips to employees.</div>'}
  <div class="grid g4"><div class="card kpi"><div class="l">Gross pay</div><div class="v">${peso(T.gross)}</div></div><div class="card kpi"><div class="l">Employee deductions</div><div class="v">${peso(T.ded)}</div></div><div class="card kpi"><div class="l">Net pay</div><div class="v" style="color:var(--brand)">${peso(T.net)}</div></div>
   <div class="card kpi"><div class="l">Employer contributions</div><div class="v">${peso((T.sssER||0)+(T.ec||0)+(T.phicER||0)+(T.hdmfER||0))}</div></div></div>
  <div class="tbl-wrap mt"><table><thead><tr><th>Employee</th>${is13?'<th class="n">Basic earned (YTD)</th><th class="n">13th month</th>':'<th class="n">Days</th><th class="n">Abs</th><th class="n">Late/UT</th><th class="n">OT</th><th class="n">Basic</th><th class="n">Abs/Late ded.</th><th class="n">OT/Prem/ND/Hol</th><th class="n">Allow.</th>'}<th class="n">Adj.</th><th class="n">Gross</th>${is13?'':'<th class="n">SSS</th><th class="n">PhilHealth</th><th class="n">Pag-IBIG</th>'}<th class="n">W/Tax</th>${is13?'':'<th class="n">Loans</th>'}<th class="n">Net pay</th><th></th></tr></thead><tbody>
  ${L.map(l=>`<tr><td style="min-width:190px"><b>${esc(l.name)}</b><div class="small muted">${esc(l.empNo)} · ${esc(l.position)}</div></td>${is13?`<td class="n">${peso(l.earned)}</td><td class="n">${peso(l.basic)}</td>`:`<td class="n">${l.daysWorked}</td><td class="n">${l.absDays||''}</td><td class="n">${l.lateMin+l.utMin?hm(l.lateMin+l.utMin):''}</td><td class="n">${l.otMin?hm(l.otMin):''}</td><td class="n">${peso(l.basic)}</td><td class="n">${l.absDed+l.lateDed?'−'+peso(l.absDed+l.lateDed):''}</td><td class="n">${peso(l.otPay+l.prem+l.ndPay+l.holPay)}</td><td class="n">${peso(l.allowT+l.allowN)}</td>`}
   <td class="n">${(l.adj||[]).length?peso((l.adjT||0)+(l.adjN||0)-(l.adjD||0)):''}</td><td class="n">${peso(l.gross)}</td>${is13?'':`<td class="n">${peso(l.sssEE)}</td><td class="n">${peso(l.phicEE)}</td><td class="n">${peso(l.hdmfEE)}</td>`}<td class="n">${peso(l.tax)}</td>${is13?'':`<td class="n">${l.loanTotal?peso(l.loanTotal):''}</td>`}<td class="n"><b>${peso(l.net)}</b></td>
   <td class="n" style="white-space:nowrap"><button class="btn sm" data-act="hrSlip" data-run="${run.id}" data-emp="${l.empId}">Payslip</button>${fin?'':` <button class="btn sm" data-act="hrAdj" data-run="${run.id}" data-emp="${l.empId}">Adjust</button>`}</td></tr>`).join('')||'<tr><td colspan="20" class="empty">No employees in this pay run</td></tr>'}
  </tbody></table></div>`;
}
function hrLoans(){
  if(!canSalary())return '<div class="card empty">Requires the payroll permission.</div>';
  const L=list('loan').filter(x=>DB.c.emp[x.empId]&&inView(DB.c.emp[x.empId].branch)).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
  return `${head('Loans & Recurring Deductions','Deducted every pay run (amortization) until the balance reaches zero. Payments count once a pay run is finalized.','<button class="btn pri" data-act="hrLoanModal">+ Add loan / deduction</button>')}
  <div class="tbl-wrap"><table><thead><tr><th>Employee</th><th>Type</th><th>Reference</th><th>Start</th><th class="n">Total</th><th class="n">Per pay run</th><th class="n">Paid</th><th class="n">Balance</th><th>Status</th><th></th></tr></thead><tbody>
  ${L.map(x=>{const p=loanPaid(x.id),b=(+x.principal||0)-p,st=x.status==='Cancelled'?'Cancelled':b<=0.005?'Paid':'Active';return `<tr><td>${esc(empName(DB.c.emp[x.empId]))}</td><td>${esc(x.type)}</td><td class="small">${esc(x.ref||'')}</td><td>${fmtDate(x.start)}</td><td class="n">${peso(x.principal)}</td><td class="n">${peso(x.amort)}</td><td class="n">${peso(p)}</td><td class="n"><b>${peso(Math.max(0,b))}</b></td><td><span class="badge ${st==='Active'?'b-warn':st==='Paid'?'b-ok':''}">${st}</span></td><td class="n">${st==='Active'?`<button class="btn sm danger" data-act="hrLoanCancel" data-id="${x.id}">Stop</button>`:''}</td></tr>`}).join('')||'<tr><td colspan="10" class="empty">None</td></tr>'}
  </tbody></table></div>`;
}
function hrReports(){
  if(!canSalary())return '<div class="card empty">Requires the payroll permission.</div>';
  const P=periodOf('hrr');
  const runs=list('pay').filter(r=>r.status==='Finalized'&&inPeriod(r.payDate,P));const vis=id=>DB.c.emp[id]&&inView(DB.c.emp[id].branch);
  const by={};for(const r of runs)for(const l of r.lines||[]){if(!vis(l.empId))continue;const o=by[l.empId]=by[l.empId]||{name:l.name,gross:0,sssEE:0,sssER:0,ec:0,phicEE:0,phicER:0,hdmfEE:0,hdmfER:0,tax:0,net:0};for(const k of Object.keys(o))if(k!=='name')o[k]+=+l[k]||0}
  const rows=Object.entries(by).sort((a,b)=>a[1].name.localeCompare(b[1].name));const T=rows.reduce((t,[,o])=>{for(const k in o)if(k!=='name')t[k]=(t[k]||0)+o[k];return t},{});
  const c=k=>`<td class="n">${peso(T[k]||0)}</td>`;
  return `${head('Payroll Reports','Contributions and tax from finalized pay runs, by pay date — monthly, quarterly, annual or any range.')}
  <div class="toolbar">${periodPicker('hrr')}<span class="spacer"></span><button class="btn" data-act="hrRemitExport">⬇ Export Excel</button><button class="btn" data-act="hrRemitPrint">🖨 Print</button></div>
  <div class="grid g4"><div class="card kpi"><div class="l">SSS to remit (EE+ER+EC)</div><div class="v">${peso((T.sssEE||0)+(T.sssER||0)+(T.ec||0))}</div></div><div class="card kpi"><div class="l">PhilHealth to remit</div><div class="v">${peso((T.phicEE||0)+(T.phicER||0))}</div></div><div class="card kpi"><div class="l">Pag-IBIG to remit</div><div class="v">${peso((T.hdmfEE||0)+(T.hdmfER||0))}</div></div><div class="card kpi"><div class="l">Withholding tax (1601-C)</div><div class="v">${peso(T.tax||0)}</div></div></div>
  <div class="tbl-wrap mt"><table id="remitTbl"><thead><tr><th>Employee</th><th class="n">Gross</th><th class="n">SSS EE</th><th class="n">SSS ER</th><th class="n">EC</th><th class="n">PhilHealth EE</th><th class="n">PhilHealth ER</th><th class="n">Pag-IBIG EE</th><th class="n">Pag-IBIG ER</th><th class="n">W/Tax</th><th class="n">Net paid</th></tr></thead><tbody>
  ${rows.map(([,o])=>`<tr><td>${esc(o.name)}</td>${['gross','sssEE','sssER','ec','phicEE','phicER','hdmfEE','hdmfER','tax','net'].map(k=>`<td class="n">${peso(o[k])}</td>`).join('')}</tr>`).join('')||'<tr><td colspan="11" class="empty">No finalized pay runs in this period</td></tr>'}
  ${rows.length?`<tr class="tot"><td>Total</td>${['gross','sssEE','sssER','ec','phicEE','phicER','hdmfEE','hdmfER','tax','net'].map(c).join('')}</tr>`:''}</tbody></table></div>
  <p class="small muted">Year-end annualization of withholding tax (BIR 2316) and the alphalist are not computed here; use the exported totals.</p>`;
}

/* ---------------- Settings ---------------- */
function hrSettings(){
  const C=hrCfg(),a=perm('settings')&&modAccess('hr')==='manage',dis=a?'':'disabled';
  const n=(l,name,v,x='')=>`<div class="field"><label>${l}</label><input name="${name}" value="${esc(v)}" type="number" step="any" ${dis} ${x}></div>`;
  const tx=k=>C.tax[k].map(r=>r.join(' | ')).join('\n');
  return `${head('HR Settings',a?'2026 Philippine defaults are pre-filled. Update them when the law changes.':'View only.')}
  <form class="card" data-submit="hrSettingsSave"><h3>Time & attendance</h3><div class="row">${n('Grace period (minutes)','graceMin',C.graceMin)}${n('Minimum OT block (minutes)','otMinMin',C.otMinMin)}${n('Default days-per-year factor','payFactorDefault',C.payFactorDefault)}${n('Days of time logs to load','logDays',C.logDays)}
   <label class="chk"><input type="checkbox" name="otNeedsApproval" ${C.otNeedsApproval?'checked':''} ${dis}> OT counts only when approved</label><label class="chk"><input type="checkbox" name="deductSpecialUnworked" ${C.deductSpecialUnworked?'checked':''} ${dis}> Deduct unworked special days (monthly-paid)</label></div>
   <h3 class="mt">Government contributions</h3><div class="row">${n('SSS EE %','sss.ee',C.sss.ee)}${n('SSS ER %','sss.er',C.sss.er)}${n('Min MSC','sss.minMSC',C.sss.minMSC)}${n('Max MSC','sss.maxMSC',C.sss.maxMSC)}${n('EC below','sss.ecLow',C.sss.ecLow)}${n('EC from','sss.ecHigh',C.sss.ecHigh)}${n('EC threshold MSC','sss.ecAt',C.sss.ecAt)}</div>
   <div class="row mt">${n('PhilHealth rate % (total)','phic.rate',C.phic.rate)}${n('PhilHealth floor','phic.floor',C.phic.floor)}${n('PhilHealth ceiling','phic.ceiling',C.phic.ceiling)}${n('Pag-IBIG EE %','hdmf.ee',C.hdmf.ee)}${n('Pag-IBIG ER %','hdmf.er',C.hdmf.er)}${n('Pag-IBIG max fund salary','hdmf.cap',C.hdmf.cap)}</div>
   <div class="row mt"><div class="field"><label>Semi-monthly: deduct contributions</label><select name="timing.semi" ${dis}>${[['split','Half each cut-off'],['first','All on 1st cut-off'],['second','All on 2nd cut-off']].map(([v,l])=>`<option value="${v}" ${C.timing.semi===v?'selected':''}>${l}</option>`).join('')}</select></div><div class="field"><label>Weekly: deduct contributions</label><select name="timing.weekly" ${dis}><option value="first">On the first payday of the month</option></select></div>${n('13th month & bonus tax-exempt ceiling','exempt13',C.exempt13)}</div>
   <h3 class="mt">Withholding tax tables — one bracket per line: <b>over | fixed tax | % on excess</b></h3><div class="row" style="align-items:flex-start">${['semi','monthly','weekly'].map(k=>`<div class="field"><label>${HR_SCHED[k]}</label><textarea name="tax.${k}" rows="6" ${dis}>${esc(tx(k))}</textarea></div>`).join('')}</div>
   <h3 class="mt">Holidays — one per line: <b>YYYY-MM-DD | Name | regular, special or working</b></h3><textarea name="holidays" rows="8" ${dis}>${esc(C.holidays.map(h=>h.join(' | ')).join('\n'))}</textarea>
   <h3 class="mt">Leave types — one per line: <b>CODE | Name | days | paid Y/N | annual or event | months of service | sex F/M/blank | basis</b></h3><textarea name="leaveTypes" rows="9" ${dis}>${esc(C.leaveTypes.map(t=>[t.code,t.name,t.days,t.paid?'Y':'N',t.kind,t.after||0,t.sex||'',t.law||''].join(' | ')).join('\n'))}</textarea>
   <h3 class="mt">201 requirements checklist (one per line)</h3><textarea name="docs" rows="6" ${dis}>${esc(C.docs.join('\n'))}</textarea>
   <h3 class="mt">Payslip & payroll register</h3><div class="row"><div class="field" style="flex:2"><label>Payslip note</label><input name="payslipNote" value="${esc(C.payslipNote)}" ${dis}></div><div class="field"><label>Prepared by</label><input name="sign.prepared" value="${esc(C.sign.prepared)}" ${dis}></div><div class="field"><label>Checked by</label><input name="sign.checked" value="${esc(C.sign.checked)}" ${dis}></div><div class="field"><label>Approved by</label><input name="sign.approved" value="${esc(C.sign.approved)}" ${dis}></div></div>
   ${a?'<div class="row mt" style="justify-content:flex-end"><button class="btn pri">Save HR settings</button></div>':''}</form>`;
}

/* ---------------- Self-service ---------------- */
function hrClock(){
  const e=myEmp(),t=today(),x=hrComputeDay(e,t),now=new Date();
  return `${head('Time Clock',esc(empName(e))+' · '+longDate(t))}
  <div class="card" style="text-align:center;padding:36px"><div style="font-size:46px;font-weight:700;font-variant-numeric:tabular-nums" id="clockNow">${now.toLocaleTimeString('en-PH',{hour:'2-digit',minute:'2-digit'})}</div>
   <p class="muted">Schedule ${esc(e.shiftStart||'08:00')}–${esc(e.shiftEnd||'17:00')}${x.info.hol?' · '+esc(x.info.holName):''}${!x.info.work?' · rest day':''}</p>
   <div class="row" style="justify-content:center;gap:16px;margin-top:10px"><button class="btn pri" style="font-size:18px;padding:14px 28px" data-act="hrPunch" data-k="in" ${x.inT?'disabled':''}>Time in</button><button class="btn" style="font-size:18px;padding:14px 28px" data-act="hrPunch" data-k="out" ${!x.inT?'disabled':''}>Time out</button></div>
   <p class="mt">Today: in <b>${esc(x.inT||'—')}</b> · out <b>${esc(x.outT||'—')}</b>${x.late?` · <span class="warnline">late ${hm(x.late)}</span>`:''}</p></div>
  <div class="card mt"><h3>My time logs (this cut-off)</h3>${(()=>{const p=periodDefault();return `<table><thead><tr><th>Date</th><th>In</th><th>Out</th><th class="n">Late</th><th class="n">OT approved</th><th>Status</th></tr></thead><tbody>${hrDays(e,p.from,t).reverse().map(d=>`<tr><td>${fmtDate(d.d)}</td><td>${esc(d.inT)}</td><td>${esc(d.outT)}</td><td class="n">${d.late?hm(d.late):''}</td><td class="n">${d.ot?hm(d.ot):''}</td><td>${esc(d.status)}</td></tr>`).join('')}</tbody></table>`})()}</div>`;
}
function hrMyLeave(){
  const e=myEmp(),mine=list('lv').filter(l=>l.empId===e.id).sort((a,b)=>b.from.localeCompare(a.from));
  return `${head('My Leave',esc(empName(e)),'<button class="btn pri" data-act="hrLeaveSelf">+ File leave</button>')}
  <div class="grid g4">${hrCfg().leaveTypes.filter(t=>t.kind==='annual').map(t=>{const b=leaveBalance(e,t.code);return b.credits?`<div class="card kpi"><div class="l">${esc(t.name)}</div><div class="v">${num(b.bal)} <span class="small muted">of ${num(b.credits)}</span></div>${b.pending?`<div class="small muted">${num(b.pending)} pending</div>`:''}</div>`:''}).join('')}</div>
  <div class="tbl-wrap mt"><table><thead><tr><th>Type</th><th>Dates</th><th class="n">Days</th><th>Reason</th><th>Status</th><th></th></tr></thead><tbody>${mine.map(l=>`<tr><td>${esc(leaveType(l.type).name)}</td><td>${fmtDate(l.from)}${l.to!==l.from?' – '+fmtDate(l.to):''}</td><td class="n">${num(l.days)}</td><td class="small">${esc(l.reason)}</td><td><span class="badge ${l.status==='Approved'?'b-ok':l.status==='Pending'?'b-warn':''}">${esc(l.status)}</span>${l.decisionNote?`<div class="small muted">${esc(l.decisionNote)}</div>`:''}</td><td class="n">${l.status==='Pending'?`<button class="btn sm" data-act="hrLeaveDecide" data-id="${l.id}" data-d="Cancelled" data-self="1">Cancel</button>`:''}</td></tr>`).join('')||'<tr><td colspan="6" class="empty">No filings yet</td></tr>'}</tbody></table></div>`;
}
function hrMyPayslips(){
  const e=myEmp();const runs=list('pay').filter(r=>r.status==='Finalized'&&(r.lines||[]).some(l=>l.empId===e.id)).sort((a,b)=>b.payDate.localeCompare(a.payDate));
  return `${head('My Payslips',esc(empName(e)))}<div class="tbl-wrap"><table><thead><tr><th>Pay date</th><th>Pay run</th><th class="n">Gross</th><th class="n">Deductions</th><th class="n">Net pay</th><th></th></tr></thead><tbody>
  ${runs.map(r=>{const l=r.lines.find(x=>x.empId===e.id);return `<tr><td>${fmtDate(r.payDate)}</td><td>${esc(r.name)}</td><td class="n">${peso(l.gross)}</td><td class="n">${peso(l.ded)}</td><td class="n"><b>${peso(l.net)}</b></td><td class="n"><button class="btn sm" data-act="hrSlip" data-run="${r.id}" data-emp="${e.id}">View / print</button></td></tr>`}).join('')||'<tr><td colspan="6" class="empty">No payslips released yet</td></tr>'}
  </tbody></table></div>`;
}

/* ---------------- Payslip ---------------- */
const n2=v=>((+v)||0).toLocaleString('en-PH',{minimumFractionDigits:2,maximumFractionDigits:2});
function payslipHTML(run,l,screen){
  const e=DB.c.emp[l.empId]||{},C=hrCfg(),is13=run.type==='13th';
  const ln=(k,v,neg)=>v?`<tr><td>${k}</td><td style="text-align:right">${neg?'('+n2(v)+')':n2(v)}</td></tr>`:'';
  const earn=is13?[['13th month pay',l.basic],...(l.adj||[]).filter(a=>a.kind!=='deduction').map(a=>[a.label,+a.amount])]:[['Basic pay',l.basic],['Absences'+(l.absDays?` (${l.absDays} day/s)`:''),-l.absDed],['Late / undertime'+(l.lateMin+l.utMin?` (${hm(l.lateMin+l.utMin)})`:''),-l.lateDed],['Overtime'+(l.otMin?` (${hm(l.otMin)})`:''),l.otPay],['Holiday / rest day premium',l.prem],['Holiday pay',l.holPay],['Night differential',l.ndPay],...(e.allowances||[]).length?[['Allowances (taxable)',l.allowT],['Allowances (non-taxable)',l.allowN]]:[],...(l.adj||[]).filter(a=>a.kind!=='deduction').map(a=>[a.label,+a.amount])];
  const ded=[['SSS',l.sssEE],['PhilHealth',l.phicEE],['Pag-IBIG',l.hdmfEE],['Withholding tax',l.tax],...(l.loans||[]).map(x=>[x.type,x.amt]),...(l.adj||[]).filter(a=>a.kind==='deduction').map(a=>[a.label,+a.amount])];
  return `<div style="border:1px solid #444;padding:10px 12px;margin-bottom:10px;page-break-inside:avoid;${screen?'font-size:13px':''}">
   <div style="display:flex;justify-content:space-between"><div><b>${esc(DB.settings.companyName.toUpperCase())}</b><br><span style="font-size:9.5px">${esc(brName(brCode(e.branch)))}</span></div><div style="text-align:right"><b>PAYSLIP</b><br>${is13?'13th Month Pay':'Period '+fmtDate(run.from)+' – '+fmtDate(run.to)}<br>Pay date ${fmtDate(run.payDate)}</div></div>
   <div style="display:grid;grid-template-columns:1fr 1fr;gap:2px 16px;margin:8px 0;border-top:1px solid #999;border-bottom:1px solid #999;padding:4px 0"><div><b>${esc(l.name)}</b> (${esc(l.empNo||'')})</div><div>${esc(l.position)} · ${esc(l.dept)}</div><div>TIN ${esc(e.tin||'—')} · SSS ${esc(e.sss||'—')}</div><div>${is13?'':`Days worked ${l.daysWorked} · Rate ${n2(l.rate)}${l.payType==='daily'?'/day':'/mo'}`}</div></div>
   <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px"><div><b>EARNINGS</b><table style="width:100%;margin-top:4px">${earn.map(([k,v])=>ln(esc(k),Math.abs(v),v<0)).join('')}<tr><td><b>GROSS PAY</b></td><td style="text-align:right"><b>${n2(l.gross)}</b></td></tr></table></div>
   <div><b>DEDUCTIONS</b><table style="width:100%;margin-top:4px">${ded.map(([k,v])=>ln(esc(k),v)).join('')}<tr><td><b>TOTAL DEDUCTIONS</b></td><td style="text-align:right"><b>${n2(l.ded)}</b></td></tr></table></div></div>
   <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;border-top:1px solid #444;padding-top:6px"><span style="font-size:9px">${esc(C.payslipNote)}</span><span style="font-size:14px"><b>NET PAY ₱${n2(l.net)}</b></span></div></div>`;
}

/* ---------------- Actions ---------------- */
function parseDT(v,order){
  if(v==null||v==='')return null;
  if(typeof v==='number'){const d=new Date(Math.round((v-25569)*864e5));return {d:d.toISOString().slice(0,10),t:d.toISOString().slice(11,16)}}
  const s=String(v).trim();let m=s.match(/(\d{1,4})[\/\-.](\d{1,2})[\/\-.](\d{1,4})/);if(!m)return null;let y,mo,da;
  if(m[1].length===4){y=m[1];mo=m[2];da=m[3]}else if(order==='DMY'){da=m[1];mo=m[2];y=m[3]}else{mo=m[1];da=m[2];y=m[3]}
  if(y.length===2)y='20'+y;
  const tt=s.slice(m.index+m[0].length).match(/(\d{1,2}):(\d{2})(?::\d{2})?\s*([AaPp][Mm])?/);let t=null;
  if(tt){let h=+tt[1];if(tt[3]){const pm=/p/i.test(tt[3]);if(pm&&h<12)h+=12;if(!pm&&h===12)h=0}t=String(h).padStart(2,'0')+':'+tt[2]}
  return {d:`${y}-${String(mo).padStart(2,'0')}-${String(da).padStart(2,'0')}`,t};
}
const parseTime=v=>{if(v==null||v==='')return null;if(typeof v==='number'){const m=Math.round((v%1)*1440);return fmtT(m)}const x=String(v).match(/(\d{1,2}):(\d{2})(?::\d{2})?\s*([AaPp][Mm])?/);if(!x)return null;let h=+x[1];if(x[3]){const pm=/p/i.test(x[3]);if(pm&&h<12)h+=12;if(!pm&&h===12)h=0}return String(h).padStart(2,'0')+':'+x[2]};
async function hrLog(empId,date,patch){const id=empId+'_'+date;const o=DB.c.tl[id]||{empId,date};await BE.set('tl',id,{...o,...patch,empId,date,updatedAt:Date.now(),updatedBy:who()})}
const HR_ACT={
  async hrEmpSave(form){
    const fd=new FormData(form),id=form.dataset.id,g=k=>(fd.get(k)??'').toString().trim();
    if(!g('last')||!g('first'))throw new Error('Name is required');if(!g('hired'))throw new Error('Date hired is required');
    const d={last:g('last'),first:g('first'),middle:g('middle'),suffix:g('suffix'),birthdate:g('birthdate'),sex:g('sex'),civil:g('civil'),mobile:g('mobile'),email:g('email'),address:g('address'),emergName:g('emergName'),emergRel:g('emergRel'),emergPhone:g('emergPhone'),
      empNo:g('empNo'),position:g('position'),department:g('department'),branch:g('branch'),status:g('status'),hired:g('hired'),regularized:g('regularized'),endDate:g('endDate'),bioId:g('bioId'),username:g('username'),
      workDays:WEEKDAYS.map((_,i)=>fd.get('wd'+i)?i:null).filter(x=>x!==null),shiftStart:g('shiftStart')||'08:00',shiftEnd:g('shiftEnd')||'17:00',breakMin:+g('breakMin')||0,tin:g('tin'),sss:g('sss'),phic:g('phic'),hdmf:g('hdmf')};
    if(!d.workDays.length)throw new Error('Tick at least one work day');
    if(!myBrs().includes(d.branch))throw new Error('Choose one of your branches');
    if(d.empNo&&list('emp').some(e=>e.id!==id&&e.empNo===d.empNo))throw new Error('Employee no. '+d.empNo+' is already used');
    if(d.bioId&&list('emp').some(e=>e.id!==id&&e.bioId===d.bioId))throw new Error('Biometric ID '+d.bioId+' is already used');
    if(d.username&&list('emp').some(e=>e.id!==id&&e.username===d.username))throw new Error('That login is already linked to another employee');
    if(canSalary()){Object.assign(d,{payType:g('payType'),rate:+g('rate')||0,schedule:g('schedule'),factor:+g('factor')||261,bank:g('bank'),bankAcct:g('bankAcct'),mwe:!!fd.get('mwe'),
      allowances:g('allowances').split('\n').map(s=>s.split('|').map(x=>x.trim())).filter(x=>x[0]).map(([name,amt,t])=>({name,amount:+amt||0,taxable:/^tax/i.test(t||'')}))})}
    if(id){const o=DB.c.emp[id];const hist=[...(o.history||[])];
      if(canSalary()&&+o.rate!==+d.rate&&o.rate!=null)hist.push({date:today(),type:'Salary change',details:`${peso(o.rate)} → ${peso(d.rate)}`,by:who()});
      if(o.position!==d.position&&o.position)hist.push({date:today(),type:'Position',details:`${o.position} → ${d.position}`,by:who()});
      if(o.status!==d.status)hist.push({date:today(),type:'Status',details:`${o.status} → ${d.status}`,by:who()});
      await BE.patch('emp',id,{...d,history:hist,updatedAt:Date.now(),updatedBy:who()});toast('Saved');location.hash='#/hr/emp/'+id}
    else{const nid=uid();await BE.set('emp',nid,{...d,history:[{date:d.hired,type:'Hired',details:`${d.position||''} · ${d.status}`,by:who()}],docs:{},leaveCredits:{},createdAt:Date.now(),createdBy:who()});toast('Employee added');location.hash='#/hr/emp/'+nid}
  },
  async hrDocTick(el){const e=DB.c.emp[el.dataset.id];const docs={...(e.docs||{})};if(el.checked)docs[el.dataset.doc]=today();else delete docs[el.dataset.doc];await BE.patch('emp',e.id,{docs})},
  hrMove(el){const e=DB.c.emp[el.dataset.id];openModal(`<h2>Movement — ${esc(empName(e))}</h2><form data-submit="hrMoveGo" data-id="${e.id}"><div class="row"><div class="field"><label>Movement</label><select name="type">${opts(['Regularization','Promotion','Transfer','Disciplinary action','Commendation','Resigned','Terminated','End of Contract','Retired','Other'],'')}</select></div><div class="field"><label>Effective date</label><input type="date" name="date" value="${today()}"></div></div><div class="field mt"><label>Details</label><input name="details" required></div><p class="small muted">Regularization sets status to Regular. Resigned / Terminated / End of Contract / Retired separate the employee on that date: they drop out of pay runs after it. Final pay is due within 30 days and a Certificate of Employment within 3 days of request (DOLE Labor Advisory 06-2020).</p><div class="row mt" style="justify-content:flex-end"><button type="button" class="btn" data-act="closeModal">Cancel</button><button class="btn pri">Save</button></div></form>`)},
  async hrMoveGo(form){const fd=new FormData(form),e=DB.c.emp[form.dataset.id],t=fd.get('type'),d=fd.get('date');const p={history:[...(e.history||[]),{date:d,type:t,details:fd.get('details'),by:who()}]};
    if(t==='Regularization')Object.assign(p,{status:'Regular',regularized:d});if(HR_SEPARATED.includes(t))Object.assign(p,{status:t,separated:d,sepReason:fd.get('details')});
    await BE.patch('emp',e.id,p);closeModal();toast('Recorded')},
  hrCredits(el){const e=DB.c.emp[el.dataset.id],y=today().slice(0,4);const ts=hrCfg().leaveTypes.filter(t=>t.kind==='annual');
    openModal(`<h2>Leave credits ${y} — ${esc(empName(e))}</h2><form data-submit="hrCreditsGo" data-id="${e.id}"><div class="grid" style="grid-template-columns:1fr 1fr;gap:10px">${ts.map(t=>{const b=leaveBalance(e,t.code,y);return `<div class="field"><label>${esc(t.name)} (default ${b.eligible?t.days:0})</label><input type="number" step="0.5" min="0" name="${t.code}" value="${e.leaveCredits?.[y]?.[t.code]??''}" placeholder="default"></div>`}).join('')}</div><p class="small muted">Leave blank to use the default. Use this for carry-over or company-granted credits.</p><div class="row mt" style="justify-content:flex-end"><button type="button" class="btn" data-act="closeModal">Cancel</button><button class="btn pri">Save</button></div></form>`)},
  async hrCreditsGo(form){const fd=new FormData(form),e=DB.c.emp[form.dataset.id],y=today().slice(0,4);const c={};for(const [k,v] of fd.entries())if(v!=='')c[k]=+v;await BE.patch('emp',e.id,{leaveCredits:{...(e.leaveCredits||{}),[y]:c}});closeModal();toast('Credits saved')},
  hrEmpExport(){const aoa=[['Emp No','Last','First','Middle','Position','Department','Branch','Status','Date hired','Regularized','Separated','Birthdate','Sex','Civil status','Mobile','Email','TIN','SSS','PhilHealth','Pag-IBIG','Biometric ID',...(canSalary()?['Pay type','Rate','Schedule']:[])]];
    employees().forEach(e=>aoa.push([e.empNo,e.last,e.first,e.middle,e.position,e.department,e.branch,e.status,e.hired,e.regularized,e.separated,e.birthdate,e.sex,e.civil,e.mobile,e.email,e.tin,e.sss,e.phic,e.hdmf,e.bioId,...(canSalary()?[e.payType,e.rate,HR_SCHED[e.schedule]]:[])]));xlsxExport('201_Masterlist_'+today(),[{name:'Employees',aoa}])},
  // time
  hrDtrGo(el){UI.f.dtr.empId=el.dataset.id;UI.f.dtr.edits={}},
  hrOtAll(){const f=UI.f.dtr,e=DB.c.emp[f.empId];hrDays(e,f.from,f.to).forEach(x=>{const k=e.id+'_'+x.d;if(x.otRaw){f.edits[k]={...(f.edits[k]||{}),ot:x.otRaw}}});render()},
  async hrDtrSave(){const f=UI.f.dtr;let n=0;for(const [k,v] of Object.entries(f.edits)){const [eid,d]=k.split('_');const e=DB.c.emp[eid];if(!e)continue;const o=DB.c.tl[k]||{};const p={};
      if(v.in!==undefined&&v.in!==(o.in||''))p.in=v.in;if(v.out!==undefined&&v.out!==(o.out||''))p.out=v.out;if(v.ot!==undefined&&+v.ot!==+(o.otApproved||0))p.otApproved=+v.ot||0;if(v.remarks!==undefined&&v.remarks!==(o.remarks||''))p.remarks=v.remarks;
      if(!Object.keys(p).length)continue;if(p.in!==undefined||p.out!==undefined)p.src=o.src&&o.src!=='manual'?o.src+'+edit':'manual';await hrLog(e.id,d,p);n++}
    f.edits={};toast(n?n+' day(s) saved':'No changes');render()},
  hrDtrPrint(){const f=UI.f.dtr,e=DB.c.emp[f.empId];const d=hrDays(e,f.from,f.to);
    printDoc(pHead('DAILY TIME RECORD',esc(empName(e))+' · '+fmtDate(f.from)+' – '+fmtDate(f.to))+`<table><thead><tr><th>Date</th><th>Day</th><th>In</th><th>Out</th><th>Regular</th><th>Late</th><th>UT</th><th>OT approved</th><th>ND</th><th>Status</th><th>Remarks</th></tr></thead><tbody>${d.map(x=>`<tr><td>${x.d}</td><td>${WEEKDAYS[x.info.wd]}${x.info.hol?' '+x.info.hol.toUpperCase():''}</td><td>${x.inT}</td><td>${x.outT}</td><td>${hm(x.reg)}</td><td>${x.late?hm(x.late):''}</td><td>${x.ut?hm(x.ut):''}</td><td>${x.ot?hm(x.ot):''}</td><td>${x.nd+x.otNd?hm(x.nd+x.otNd):''}</td><td>${esc(x.status)}</td><td>${esc(x.remarks)}</td></tr>`).join('')}</tbody></table>`+signs([['Employee',{name:empName(e)}],['Verified by',{}],['Approved by',{}]]))},
  hrAttExport(){const t=$('#attTbl');xlsxExport('Attendance_'+UI.f.dtr.from+'_'+UI.f.dtr.to,[{name:'Attendance',aoa:[...t.querySelectorAll('tr')].map(tr=>[...tr.children].map(c=>c.textContent.trim()))}])},
  async hrImpFile(el){const file=el.files[0];if(!file)return;let rows;
    if(/\.xlsx?$/i.test(file.name)){await loadScript('https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js');const wb=XLSX.read(await file.arrayBuffer());rows=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,raw:true}).filter(r=>r.length)}
    else{const txt=await file.text();const sep=txt.includes('\t')?'\t':txt.split('\n')[0].includes(';')?';':',';rows=txt.split(/\r?\n/).filter(Boolean).map(l=>l.split(sep).map(x=>x.replace(/^"|"$/g,'').trim()))}
    if(!rows.length)throw new Error('The file is empty');
    const h=rows[0].map(x=>String(x).toLowerCase());const find=re=>h.findIndex(x=>re.test(x));const hasHdr=h.some(x=>/id|no|name|time|date/.test(x));
    UI.f.imp={name:file.name,rows,hdr:hasHdr,order:'MDY',overwrite:false,map:{id:Math.max(0,find(/ac-?no|user|enroll|^id|emp|badge|no\.?$/)),dt:Math.max(0,find(/date.?time|time|date/)),time:'',state:find(/state|status|check|type|in\/out/)>=0?find(/state|status|check|type|in\/out/):''}};render()},
  hrImpReset(){UI.f.imp={};render()},
  async hrImpGo(){
    const I=UI.f.imp,m=I.map,rows=I.hdr?I.rows.slice(1):I.rows;const byBio={};for(const e of list('emp'))if(e.bioId)byBio[String(e.bioId).trim()]=e;
    const grp={},unknown=new Set();let bad=0;
    for(const r of rows){const id=String(r[m.id]??'').trim();if(!id)continue;const e=byBio[id]||byBio[String(+id)];if(!e){unknown.add(id);continue}
      const dt=parseDT(r[m.dt],I.order);let t=m.time!==''?parseTime(r[m.time]):dt?.t;if(!dt||!t){bad++;continue}
      const st=m.state!==''?String(r[m.state]??'').toLowerCase():'';const k=e.id+'_'+dt.d;(grp[k]=grp[k]||{e,d:dt.d,p:[]}).p.push({t,st})}
    let n=0;for(const g of Object.values(grp)){const p=g.p.sort((a,b)=>a.t.localeCompare(b.t));const ins=p.filter(x=>/in|^0$|^i$/.test(x.st)&&!/out/.test(x.st)),outs=p.filter(x=>/out|^1$|^o$/.test(x.st));
      let tin=(ins[0]||p[0]).t,tout=p.length>1?((outs.length?outs[outs.length-1]:p[p.length-1]).t):null;if(tout===tin)tout=null;
      const o=DB.c.tl[g.e.id+'_'+g.d]||{};const patch={src:'bio'};if(I.overwrite||!o.in)patch.in=tin;else if(tin<o.in)patch.in=tin;if(tout){if(I.overwrite||!o.out||tout>o.out)patch.out=tout}
      await hrLog(g.e.id,g.d,patch);n++}
    UI.f.imp={};toast(`${n} day-records imported${unknown.size?` · ${unknown.size} unknown biometric ID(s): ${[...unknown].slice(0,8).join(', ')}`:''}${bad?` · ${bad} rows unreadable`:''}`,unknown.size||bad?'err':'');location.hash='#/hr/time/summary'},
  async hrPunch(el){const e=myEmp();if(!e)throw new Error('No employee record linked');const now=new Date(),d=ymd(now),t=String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0');
    const o=DB.c.tl[e.id+'_'+d]||{};if(el.dataset.k==='in'){if(o.in)throw new Error('Already timed in at '+o.in);await hrLog(e.id,d,{in:t,src:o.src?o.src+'+web':'web'})}else{await hrLog(e.id,d,{out:t,src:o.src&&!o.src.includes('web')?o.src+'+web':(o.src||'web')})}toast('Time '+el.dataset.k+' recorded: '+t)},
  // leave
  hrLeaveModal(){leaveModal('',false)},
  hrLeaveSelf(){leaveModal(myEmp().id,true)},
  async hrLeaveSave(form){const fd=new FormData(form),self=form.dataset.self==='1';const e=self?myEmp():DB.c.emp[fd.get('empId')];const type=fd.get('type'),from=fd.get('from'),to=fd.get('to'),half=!!fd.get('half');
    if(!e)throw new Error('Choose an employee');if(to<from)throw new Error('"To" is before "From"');const days=leaveDays(e,from,to,half);if(!days)throw new Error('No working days in that range');
    const t=leaveType(type);if(t.sex&&e.sex&&t.sex!==e.sex)throw new Error(t.name+' does not apply to this employee');
    if(t.kind==='event'&&+t.days>0&&days>+t.days)throw new Error(`${t.name} is up to ${t.days} day(s) per filing`);
    if(t.kind==='annual'){const b=leaveBalance(e,type,from.slice(0,4));if(days>b.bal-b.pending+1e-9)throw new Error(`Not enough ${t.code} balance: ${num(b.bal-b.pending)} day(s) available`)}
    if(list('lv').some(l=>l.empId===e.id&&['Pending','Approved'].includes(l.status)&&l.from<=to&&l.to>=from))throw new Error('Overlaps an existing filing');
    await BE.set('lv',uid(),{empId:e.id,type,from,to,half,days,reason:fd.get('reason'),status:'Pending',filedBy:who(),createdAt:Date.now()});closeModal();toast('Leave filed — pending approval')},
  hrLeaveDecide(el){const l=DB.c.lv[el.dataset.id],d=el.dataset.d;confirmBox(d+' leave?',esc(empName(DB.c.emp[l.empId]))+' — '+esc(leaveType(l.type).name)+', '+num(l.days)+' day(s).','hrLeaveDecideGo',{id:l.id,d},d!=='Approved',d==='Rejected')},
  async hrLeaveDecideGo(el){const note=($('#cfReason')?.value||'').trim();if(el.dataset.d==='Rejected'&&!note)throw new Error('Enter a reason');await BE.patch('lv',el.dataset.id,{status:el.dataset.d,decidedBy:who(),decidedAt:Date.now(),decisionNote:note});closeModal();toast('Leave '+el.dataset.d.toLowerCase())},
  hrLeaveExport(){xlsxExport('Leave_Filings_'+today(),[{name:'Leave',aoa:[['Employee','Type','From','To','Days','Half day','Reason','Status','Filed by','Decided by','Note'],...list('lv').map(l=>[empName(DB.c.emp[l.empId]),leaveType(l.type).name,l.from,l.to,l.days,l.half?'Y':'',l.reason,l.status,l.filedBy,l.decidedBy||'',l.decisionNote||''])]}])},
  // payroll
  hrRunModal(){const t=today(),ym=t.slice(0,7);openModal(`<h2>New pay run</h2><form data-submit="hrRunCreate"><div class="row"><div class="field"><label>Type</label><select name="type"><option value="regular">Regular payroll</option><option value="13th">13th month pay</option></select></div><div class="field"><label>Pay schedule</label><select name="schedule">${Object.entries(HR_SCHED).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></div></div>
    <div class="row mt"><div class="field"><label>Period from</label><input type="date" name="from" value="${+t.slice(8)<=15?ym+'-01':ym+'-16'}"></div><div class="field"><label>Period to</label><input type="date" name="to" value="${+t.slice(8)<=15?ym+'-15':ym+'-'+daysIn(ym)}"></div><div class="field"><label>Pay date</label><input type="date" name="payDate" value="${+t.slice(8)<=15?ym+'-15':ym+'-'+daysIn(ym)}"></div></div>
    <div class="row mt"><div class="field"><label>Branch</label><select name="branch">${allBr()&&!singleBr()?'<option value="ALL">All branches</option>':''}${viewBrs().map(c=>`<option value="${esc(c)}">${esc(c)} — ${esc(brName(c))}</option>`).join('')}</select></div></div><p class="small muted">Semi-monthly: 1st cut-off = periods ending on or before the 15th. Includes every active employee on the chosen schedule (13th month: all employees on that schedule). You can remove employees afterwards.</p><div class="row mt" style="justify-content:flex-end"><button type="button" class="btn" data-act="closeModal">Cancel</button><button class="btn pri">Create</button></div></form>`)},
  async hrRunCreate(form){const fd=new FormData(form),g=k=>fd.get(k);const from=g('from'),to=g('to'),sch=g('schedule'),type=g('type');if(!from||!to||to<from)throw new Error('Check the period dates');
    const rb=g('branch')||'ALL';if(rb==='ALL'&&!allBr())throw new Error('Choose a branch');const emps=employees().filter(e=>(rb==='ALL'||brCode(e.branch)===rb)&&(e.schedule||'semi')===sch&&(type==='13th'?(!e.separated||e.separated>=g('payDate').slice(0,4)+'-01-01'):(empActive(e,to)||empActive(e,from))));
    const name=(rb==='ALL'?'':rb+' · ')+(type==='13th'?'13th Month '+g('payDate').slice(0,4)+' — '+HR_SCHED[sch]:`${fmtDate(from)} – ${fmtDate(to)} (${HR_SCHED[sch]})`);
    const id=uid();await BE.set('pay',id,{branch:rb,name,type,schedule:sch,from,to,payDate:g('payDate'),cutoff:+to.slice(8)<=15?1:2,empIds:emps.map(e=>e.id),adj:{},status:'Draft',createdAt:Date.now(),createdBy:who()});closeModal();location.hash='#/hr/payrun/'+id},
  hrRunEmps(el){const run=DB.c.pay[el.dataset.id];openModal(`<h2>Employees in this pay run</h2><form data-submit="hrRunEmpsGo" data-id="${run.id}"><div class="grid" style="grid-template-columns:1fr 1fr;gap:6px">${employees().filter(e=>(e.schedule||'semi')===run.schedule&&(!run.branch||run.branch==='ALL'||brCode(e.branch)===run.branch)).map(e=>`<label class="chk" style="padding:0"><input type="checkbox" name="e_${e.id}" ${run.empIds.includes(e.id)?'checked':''}> ${esc(empName(e))}${empActive(e,run.to)?'':' <span class="small muted">(separated)</span>'}</label>`).join('')}</div><div class="row mt" style="justify-content:flex-end"><button type="button" class="btn" data-act="closeModal">Cancel</button><button class="btn pri">Save</button></div></form>`,true)},
  async hrRunEmpsGo(form){const ids=[...new FormData(form).keys()].map(k=>k.slice(2));await BE.patch('pay',form.dataset.id,{empIds:ids});closeModal()},
  hrAdj(el){const run=DB.c.pay[el.dataset.run],e=DB.c.emp[el.dataset.emp];const cur=(run.adj||{})[e.id]||[];
    openModal(`<h2>Adjustments — ${esc(empName(e))}</h2><form data-submit="hrAdjGo" data-run="${run.id}" data-emp="${e.id}"><div class="field"><label>One per line: <b>Description | amount | taxable, nontax or deduction</b></label><textarea name="adj" rows="6" placeholder="Salary adjustment (Nov) | 1500 | taxable&#10;Uniform | 500 | deduction">${esc(cur.map(a=>[a.label,a.amount,a.kind].join(' | ')).join('\n'))}</textarea></div><p class="small muted">Examples: retro pay, commission or incentive (taxable); reimbursements and de minimis (nontax); uniform, shortages, other charges (deduction).</p><div class="row mt" style="justify-content:flex-end"><button type="button" class="btn" data-act="closeModal">Cancel</button><button class="btn pri">Save</button></div></form>`)},
  async hrAdjGo(form){const run=DB.c.pay[form.dataset.run];const lines=new FormData(form).get('adj').split('\n').map(s=>s.split('|').map(x=>x.trim())).filter(x=>x[0]).map(([label,amt,k])=>({label,amount:+amt||0,kind:/^ded/i.test(k||'')?'deduction':/^non/i.test(k||'')?'nontax':'taxable'}));
    await BE.patch('pay',run.id,{adj:{...(run.adj||{}),[form.dataset.emp]:lines}});closeModal();toast('Adjustments saved')},
  hrRunFinal(el){const run=DB.c.pay[el.dataset.id];const T=runTotals(runLines(run));confirmBox('Finalize '+esc(run.name)+'?',`Net payroll ${peso(T.net)} for ${run.empIds.length} employee(s). Amounts are locked, loan payments are recorded and payslips become visible to employees.`,'hrRunFinalGo',{id:run.id})},
  async hrRunFinalGo(el){const run=DB.c.pay[el.dataset.id];const lines=JSON.parse(JSON.stringify(runLines(run)));await BE.patch('pay',run.id,{status:'Finalized',lines,finalizedAt:Date.now(),finalizedBy:who()});closeModal();toast('Pay run finalized')},
  hrRunUnfinal(el){confirmBox('Reopen pay run?','It returns to Draft and will recompute from current data. Loan payments from it stop counting until finalized again.','hrRunUnfinalGo',{id:el.dataset.id},true)},
  async hrRunUnfinalGo(el){await BE.patch('pay',el.dataset.id,{status:'Draft',lines:[],reopenedAt:Date.now(),reopenedBy:who()});closeModal()},
  hrRunDel(el){confirmBox('Delete this draft pay run?','Only drafts can be deleted.','hrRunDelGo',{id:el.dataset.id},true)},
  async hrRunDelGo(el){if(DB.c.pay[el.dataset.id]?.status!=='Draft')throw new Error('Only drafts can be deleted');await BE.remove('pay',el.dataset.id);closeModal();location.hash='#/hr/payroll'},
  hrSlip(el){const run=DB.c.pay[el.dataset.run];const l=runLines(run).find(x=>x.empId===el.dataset.emp);openModal(payslipHTML(run,l,true)+`<div class="row mt" style="justify-content:flex-end"><button class="btn" data-act="hrSlipPrint" data-run="${run.id}" data-emp="${l.empId}">🖨 Print</button><button class="btn pri" data-act="closeModal">Close</button></div>`,true)},
  hrSlipPrint(el){const run=DB.c.pay[el.dataset.run];printDoc(payslipHTML(run,runLines(run).find(x=>x.empId===el.dataset.emp)))},
  hrSlipsAll(el){const run=DB.c.pay[el.dataset.id];printDoc(runLines(run).map(l=>payslipHTML(run,l)).join(''))},
  hrRunExport(el){const run=DB.c.pay[el.dataset.id],L=runLines(run),C=hrCfg();
    const H=['Emp No','Name','Position','Department','Days worked','Absent days','Late/UT (min)','OT (min)','Basic','Absence ded.','Late/UT ded.','Holiday/RD premium','Holiday pay','OT pay','Night diff.','Allow. taxable','Allow. non-tax','Adj. taxable','Adj. non-tax','Gross','SSS EE','PhilHealth EE','Pag-IBIG EE','Taxable','W/Tax','Loans','Other ded.','Total ded.','Net pay','SSS ER','EC','PhilHealth ER','Pag-IBIG ER'];
    const k=['empNo','name','position','dept','daysWorked','absDays','lateMin','otMin','basic','absDed','lateDed','prem','holPay','otPay','ndPay','allowT','allowN','adjT','adjN','gross','sssEE','phicEE','hdmfEE','taxable','tax','loanTotal','adjD','ded','net','sssER','ec','phicER','hdmfER'];
    const aoa=[[DB.settings.companyName],['PAYROLL REGISTER — '+run.name],['Pay date '+run.payDate+' · '+run.status],[],H,...L.map(l=>k.map(x=>l[x]??'')),[],['','TOTAL',...k.slice(2).map(x=>typeof L[0]?.[x]==='number'?r2(L.reduce((a,l)=>a+(+l[x]||0),0)):'')],[],['Prepared by: '+(C.sign.prepared||''),'','','Checked by: '+(C.sign.checked||''),'','','Approved by: '+(C.sign.approved||'')]];
    xlsxExport('Payroll_Register_'+run.payDate,[{name:'Register',aoa,cols:[{wch:9},{wch:28},{wch:18},{wch:14},...Array(H.length-4).fill({wch:11})]}])},
  hrRemitExport(){const t=$('#remitTbl');xlsxExport('Remittances_'+periodOf('hrr').short,[{name:'Remittances',aoa:[[DB.settings.companyName],['CONTRIBUTIONS & TAX — '+periodOf('hrr').label],[],...[...t.querySelectorAll('tr')].map(tr=>[...tr.children].map((c,i)=>{const s=c.textContent.trim();return i&&/^₱/.test(s)?+s.replace(/[₱,]/g,''):s}))]}])},
  hrLoanModal(){openModal(`<h2>Add loan / recurring deduction</h2><form data-submit="hrLoanSave"><div class="row"><div class="field" style="flex:2"><label>Employee</label><select name="empId">${activeEmps().map(e=>`<option value="${e.id}">${esc(empName(e))}</option>`).join('')}</select></div><div class="field"><label>Type</label><select name="type">${opts(HR_LOANS,'')}</select></div></div>
    <div class="row mt"><div class="field"><label>Total amount to deduct (₱)</label><input type="number" step="0.01" min="0" name="principal" required></div><div class="field"><label>Deduction per pay run (₱)</label><input type="number" step="0.01" min="0" name="amort" required></div><div class="field"><label>Start (pay date on/after)</label><input type="date" name="start" value="${today()}"></div></div><div class="field mt"><label>Reference (loan no.)</label><input name="ref"></div>
    <div class="row mt" style="justify-content:flex-end"><button type="button" class="btn" data-act="closeModal">Cancel</button><button class="btn pri">Save</button></div></form>`)},
  async hrLoanSave(form){const fd=new FormData(form);if(!(+fd.get('principal')>0&&+fd.get('amort')>0))throw new Error('Enter the amounts');await BE.set('loan',uid(),{empId:fd.get('empId'),type:fd.get('type'),principal:+fd.get('principal'),amort:+fd.get('amort'),start:fd.get('start'),ref:fd.get('ref'),status:'Active',createdAt:Date.now(),createdBy:who()});closeModal();toast('Saved')},
  async hrLoanCancel(el){await BE.patch('loan',el.dataset.id,{status:'Cancelled',cancelledAt:Date.now(),cancelledBy:who()});toast('Stopped')},
  async hrSettingsSave(form){
    const fd=new FormData(form),C=hrCfg(),N=k=>+fd.get(k);const lines=k=>(fd.get(k)||'').split('\n').map(s=>s.split('|').map(x=>x.trim())).filter(x=>x[0]);
    const tax={};for(const k of ['semi','monthly','weekly']){tax[k]=lines('tax.'+k).map(r=>r.map(Number));if(tax[k].some(r=>r.length!==3||r.some(isNaN)))throw new Error('Check the '+HR_SCHED[k]+' tax table: each line needs 3 numbers')}
    const holidays=lines('holidays').map(([d,n,t])=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(d))throw new Error('Holiday date must be YYYY-MM-DD: '+d);return [d,n||'',/^reg/i.test(t||'')?'regular':/^work/i.test(t||'')?'working':/^doub/i.test(t||'')?'double':'special']}).sort((a,b)=>a[0].localeCompare(b[0]));
    const leaveTypes=lines('leaveTypes').map(([code,name,days,paid,kind,after,sex,law])=>({code:code.toUpperCase(),name:name||code,days:+days||0,paid:!/^n/i.test(paid||'Y'),kind:/^ev/i.test(kind||'')?'event':'annual',after:+after||0,sex:(sex||'').toUpperCase().slice(0,1),law:law||''}));
    await BE.saveSettings({hr:{graceMin:N('graceMin'),otMinMin:N('otMinMin'),payFactorDefault:N('payFactorDefault')||261,logDays:N('logDays')||150,otNeedsApproval:!!fd.get('otNeedsApproval'),deductSpecialUnworked:!!fd.get('deductSpecialUnworked'),
      sss:{ee:N('sss.ee'),er:N('sss.er'),minMSC:N('sss.minMSC'),maxMSC:N('sss.maxMSC'),ecLow:N('sss.ecLow'),ecHigh:N('sss.ecHigh'),ecAt:N('sss.ecAt')},phic:{rate:N('phic.rate'),floor:N('phic.floor'),ceiling:N('phic.ceiling')},hdmf:{...C.hdmf,ee:N('hdmf.ee'),er:N('hdmf.er'),cap:N('hdmf.cap')},
      timing:{semi:fd.get('timing.semi'),weekly:'first'},exempt13:N('exempt13'),tax,holidays,leaveTypes,docs:lines('docs').map(x=>x.join(' | ')),payslipNote:fd.get('payslipNote'),sign:{prepared:fd.get('sign.prepared'),checked:fd.get('sign.checked'),approved:fd.get('sign.approved')}}});
    toast('HR settings saved')}
};
Object.assign(ACT,HR_ACT);
setInterval(()=>{const c=document.getElementById('clockNow');if(c)c.textContent=new Date().toLocaleTimeString('en-PH',{hour:'2-digit',minute:'2-digit'})},15000);
