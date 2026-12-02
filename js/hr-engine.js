/* CWRVC Suite — © AJWONG. All rights reserved. */
// HR engine: defaults (PH 2026 rules), daily time record computation, payroll computation
/* Sources for defaults (as of Dec 2026):
   SSS 15% of MSC (EE 5% / ER 10%), MSC ₱5,000–₱35,000 in ₱500 steps, EC ₱10 (MSC < ₱15,000) / ₱30 — RA 11199 schedule eff. Jan 2025
   PhilHealth 5% of basic salary, floor ₱10,000, ceiling ₱100,000, split 50/50 — RA 11223
   Pag-IBIG 2% EE (1% if ≤ ₱1,500) + 2% ER, max fund salary ₱10,000 — HDMF Circular 460
   Withholding tax — BIR revised table (TRAIN, RR 11-2018 Annex E) eff. Jan 1, 2023
   Holidays — Proclamation 1006 (2026) and 1427 (2027); Eid holidays are proclaimed separately
   Premiums — Labor Code / DOLE Handbook on Workers' Statutory Monetary Benefits
   All values are editable in HR → Settings. */
DEFAULT_SETTINGS.hr = {
  graceMin:0, otMinMin:30, otNeedsApproval:true, deductSpecialUnworked:false, payFactorDefault:261, logDays:150,
  timing:{semi:'split', weekly:'first'},
  sss:{ee:5, er:10, minMSC:5000, maxMSC:35000, ecLow:10, ecHigh:30, ecAt:15000},
  phic:{rate:5, floor:10000, ceiling:100000},
  hdmf:{ee:2, eeLow:1, lowAt:1500, er:2, cap:10000},
  tax:{ // [compensation over, fixed tax, rate % on excess]
    monthly:[[0,0,0],[20833,0,15],[33333,1875,20],[66667,8541.80,25],[166667,33541.80,30],[666667,183541.80,35]],
    semi:[[0,0,0],[10417,0,15],[16667,937.50,20],[33333,4270.70,25],[83333,16770.70,30],[333333,91770.70,35]],
    weekly:[[0,0,0],[4808,0,15],[7692,432.60,20],[15385,1971.20,25],[38462,7740.45,30],[153846,42355.65,35]]
  },
  exempt13:90000,
  holidays:[
    ['2026-01-01',"New Year's Day",'regular'],['2026-02-17','Chinese New Year','special'],['2026-03-20',"Eid'l Fitr",'regular'],['2026-04-02','Maundy Thursday','regular'],['2026-04-03','Good Friday','regular'],['2026-04-04','Black Saturday','special'],['2026-04-09','Araw ng Kagitingan','regular'],['2026-05-01','Labor Day','regular'],['2026-06-12','Independence Day','regular'],['2026-08-21','Ninoy Aquino Day','special'],['2026-08-31','National Heroes Day','regular'],['2026-11-01',"All Saints' Day",'special'],['2026-11-02',"All Souls' Day",'special'],['2026-11-30','Bonifacio Day','regular'],['2026-12-08','Feast of the Immaculate Conception','special'],['2026-12-24','Christmas Eve','special'],['2026-12-25','Christmas Day','regular'],['2026-12-30','Rizal Day','regular'],['2026-12-31','Last Day of the Year','special'],
    ['2027-01-01',"New Year's Day",'regular'],['2027-02-06','Chinese New Year','special'],['2027-03-25','Maundy Thursday','regular'],['2027-03-26','Good Friday','regular'],['2027-03-27','Black Saturday','special'],['2027-04-09','Araw ng Kagitingan','regular'],['2027-05-01','Labor Day','regular'],['2027-06-12','Independence Day','regular'],['2027-08-21','Ninoy Aquino Day','special'],['2027-08-30','National Heroes Day','regular'],['2027-11-01',"All Saints' Day",'special'],['2027-11-02',"All Souls' Day",'special'],['2027-11-30','Bonifacio Day','regular'],['2027-12-08','Feast of the Immaculate Conception','special'],['2027-12-24','Christmas Eve','special'],['2027-12-25','Christmas Day','regular'],['2027-12-30','Rizal Day','regular'],['2027-12-31','Last Day of the Year','special']
  ],
  leaveTypes:[
    {code:'SIL',name:'Service Incentive Leave',days:5,paid:true,kind:'annual',after:12,sex:'',law:'Labor Code Art. 95'},
    {code:'VL',name:'Vacation Leave',days:0,paid:true,kind:'annual',after:0,sex:'',law:'Company policy'},
    {code:'SL',name:'Sick Leave',days:0,paid:true,kind:'annual',after:0,sex:'',law:'Company policy'},
    {code:'SPL',name:'Solo Parent Leave',days:7,paid:true,kind:'event',after:6,sex:'',law:'RA 11861 (7 days/yr, with Solo Parent ID)'},
    {code:'VAWC',name:'VAWC Leave',days:10,paid:true,kind:'event',after:0,sex:'F',law:'RA 9262 (up to 10 days)'},
    {code:'ML',name:'Maternity Leave',days:105,paid:true,kind:'event',after:0,sex:'F',law:'RA 11210 (SSS benefit + salary differential)'},
    {code:'PL',name:'Paternity Leave',days:7,paid:true,kind:'event',after:0,sex:'M',law:'RA 8187'},
    {code:'SLW',name:'Special Leave for Women',days:60,paid:true,kind:'event',after:6,sex:'F',law:'RA 9710'},
    {code:'LWOP',name:'Leave Without Pay',days:0,paid:false,kind:'event',after:0,sex:'',law:''}
  ],
  docs:['Resume / Personal Data Sheet','Signed employment contract','NBI clearance','Barangay / police clearance','PSA birth certificate','PSA marriage certificate (if married)','Dependents\' birth certificates','SSS number (E-1 / ID)','PhilHealth MDR','Pag-IBIG MDF','TIN / BIR 1902','BIR 2316 from previous employer','Pre-employment medical','Diploma / Transcript of Records','Certificate of employment (previous)','2x2 ID photo','Signed job description / handbook acknowledgment'],
  sign:{prepared:'',checked:'',approved:''},
  payslipNote:'This is a system-generated payslip. Please report discrepancies to HR within 3 days.'
};
const HR_STATUS=['Probationary','Regular','Contractual','Project-based','Part-time','Resigned','Terminated','End of Contract','Retired'];
const HR_SEPARATED=['Resigned','Terminated','End of Contract','Retired'];
const HR_SCHED={semi:'Semi-monthly',monthly:'Monthly',weekly:'Weekly'};
const HR_LOANS=['SSS Salary Loan','SSS Calamity Loan','Pag-IBIG Multi-Purpose Loan','Pag-IBIG Calamity Loan','Company Loan','Cash Advance','Other'];
const WEEKDAYS=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

function hrCfg(){const D=DEFAULT_SETTINGS.hr,S=DB.settings.hr||{};return {...D,...S,timing:{...D.timing,...(S.timing||{})},sss:{...D.sss,...(S.sss||{})},phic:{...D.phic,...(S.phic||{})},hdmf:{...D.hdmf,...(S.hdmf||{})},tax:{...D.tax,...(S.tax||{})},sign:{...D.sign,...(S.sign||{})}}}
const tm=s=>{if(!s)return null;const [h,m]=String(s).split(':').map(Number);return h*60+(m||0)};
const fmtT=m=>{if(m==null)return '';m=((m%1440)+1440)%1440;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
const hm=min=>{min=Math.round(min||0);return min?Math.floor(min/60)+'h'+(min%60?String(min%60).padStart(2,'0'):''):'—'};
const empName=e=>e?[e.last,[e.first,e.middle?e.middle[0]+'.':'',e.suffix].filter(Boolean).join(' ')].filter(Boolean).join(', '):'';
const employees=()=>memo('emps',()=>list('emp').filter(e=>inView(e.branch)).sort((a,b)=>empName(a).localeCompare(empName(b))));
const empActive=(e,d)=>{d=d||today();return (!e.hired||e.hired<=d)&&!(e.separated&&e.separated<d)&&!(HR_SEPARATED.includes(e.status)&&!e.separated)};
const activeEmps=()=>employees().filter(e=>empActive(e));
const myEmp=()=>DB.username?list('emp').find(e=>e.username===DB.username):null;
const canSalary=()=>perm('hr_payroll');
const hrHol=d=>hrCfg().holidays.find(h=>h[0]===d&&h[2]!=='working');
function hrDay(emp,d){const wd=new Date(d+'T00:00:00').getDay();const h=hrHol(d);return {work:(emp.workDays||[1,2,3,4,5]).includes(wd),hol:h?h[2]:null,holName:h?h[1]:'',wd}}
const MULT={ordinary:[1,1.3],special:[1.3,1.5],regular:[2,2.6],double:[3,3.9]};
const dayMult=i=>MULT[i.hol&&MULT[i.hol]?i.hol:'ordinary'][i.work?0:1];
const overlap=(a1,a2,b1,b2)=>Math.max(0,Math.min(a2,b2)-Math.max(a1,b1));
const ndOverlap=(a,b)=>overlap(a,b,1320,1800)+overlap(a,b,-120,360)+overlap(a,b,2760,3240);  // 22:00–06:00 windows
function leaveOn(empId,d){return memo('lvmap',()=>{const m={};for(const l of list('lv')){if(l.status!=='Approved')continue;let x=l.from;while(x<=l.to){m[l.empId+'|'+x]=l;x=addDays(x,1)}}return m})[empId+'|'+d]||null}
const leaveType=c=>hrCfg().leaveTypes.find(t=>t.code===c)||{code:c,name:c,paid:false};
function empSched(emp){const S=tm(emp.shiftStart||'08:00');let E=tm(emp.shiftEnd||'17:00');if(E<=S)E+=1440;const brk=+(emp.breakMin??60);return {S,E,brk,sched:Math.max(60,E-S-brk)}}

/* One day of a Daily Time Record */
function hrComputeDay(emp,d){
  const C=hrCfg(),info=hrDay(emp,d),{S,E,brk,sched}=empSched(emp);const log=DB.c.tl[emp.id+'_'+d]||null;const lv=leaveOn(emp.id,d);
  const r={d,info,mult:dayMult(info),sched,inT:log?.in||'',outT:log?.out||'',src:log?.src||'',remarks:log?.remarks||'',late:0,ut:0,reg:0,otRaw:0,ot:0,nd:0,otNd:0,status:'',leave:lv,log};
  const ordinary=info.work&&!info.hol;
  if(log?.in&&log?.out){
    let I=tm(log.in),O=tm(log.out);if(O<=I)O+=1440;
    if(ordinary){
      const span=overlap(I,O,S,E);r.reg=Math.max(0,Math.min(sched,span-(span>(E-S)/2?brk:0)));
      if(I>S+(+C.graceMin||0))r.late=I-S;if(O<E)r.ut=E-O;
      if(O>E){r.otRaw=O-E;if(r.otRaw<(+C.otMinMin||0))r.otRaw=0}
      r.nd=ndOverlap(Math.max(I,S),Math.min(O,E));
    }else{
      const net=O-I-((O-I)>300?brk:0);r.reg=Math.min(sched,Math.max(0,net));r.otRaw=Math.max(0,net-sched);if(r.otRaw<(+C.otMinMin||0))r.otRaw=0;
      r.nd=ndOverlap(I,Math.min(O,I+r.reg+((O-I)>300?brk:0)));
    }
    r.ot=C.otNeedsApproval?Math.min(r.otRaw,+(log.otApproved||0)):r.otRaw;
    if(r.ot){const s0=ordinary?E:O-r.otRaw;r.otNd=ndOverlap(s0,s0+r.ot)}
    r.status=info.hol?'Worked holiday':!info.work?'Worked rest day':(r.late||r.ut?'Late / UT':'Present');
  }else if(log?.in||log?.out){r.status='Incomplete'}
  else if(lv&&info.work&&!info.hol){r.status=(lv.half?'Half-day ':'')+leaveType(lv.type).code}
  else if(info.hol){r.status=info.hol==='regular'?'Regular holiday':'Special holiday'}
  else if(!info.work){r.status='Rest day'}
  else if(d<=today()){r.status='Absent'}
  if(lv&&lv.half&&r.status==='Absent')r.status='Half-day '+lv.type;
  return r;
}
function hrDays(emp,from,to){const out=[];let d=from;while(d<=to){if(empActive(emp,d))out.push(hrComputeDay(emp,d));d=addDays(d,1)}return out}

/* Statutory contributions on a monthly basis */
function sssMSC(m){const s=hrCfg().sss;if(m<s.minMSC+250)return s.minMSC;return Math.min(s.maxMSC,s.minMSC+500*Math.floor((m-(s.minMSC-250))/500))}
function contribs(monthly){
  const C=hrCfg();const msc=sssMSC(monthly);
  const pb=Math.min(Math.max(monthly,C.phic.floor),C.phic.ceiling);const hb=Math.min(monthly,C.hdmf.cap);
  return {msc,sssEE:msc*C.sss.ee/100,sssER:msc*C.sss.er/100,ec:msc>=C.sss.ecAt?C.sss.ecHigh:C.sss.ecLow,
    phicEE:pb*C.phic.rate/200,phicER:pb*C.phic.rate/200,hdmfEE:hb*(monthly<=C.hdmf.lowAt?C.hdmf.eeLow:C.hdmf.ee)/100,hdmfER:hb*C.hdmf.er/100};
}
function wtax(sched,taxable){const t=(hrCfg().tax[sched]||hrCfg().tax.monthly).slice().sort((a,b)=>a[0]-b[0]);let row=t[0];for(const x of t)if(taxable>=x[0])row=x;return Math.max(0,row[1]+(taxable-row[0])*row[2]/100)}
const empMonthly=e=>e.payType==='daily'?(+e.rate||0)*(+e.factor||hrCfg().payFactorDefault)/12:(+e.rate||0);
const empDaily=e=>e.payType==='daily'?(+e.rate||0):(+e.rate||0)*12/(+e.factor||hrCfg().payFactorDefault);
function loanPaid(loanId,exceptRun){let p=0;for(const r of list('pay'))if(r.status==='Finalized'&&r.id!==exceptRun)for(const l of (r.lines||[]))p+=(l.loans||[]).filter(x=>x.id===loanId).reduce((a,x)=>a+x.amt,0);return p}
function contribShare(run){const C=hrCfg();if(run.schedule==='monthly')return 1;if(run.schedule==='semi'){const t=C.timing.semi;return t==='split'?0.5:(t==='first'?(run.cutoff===1?1:0):(run.cutoff===2?1:0))}return (+run.payDate.slice(8))<=7?1:0}

/* Payroll for one employee in one pay run */
function hrPayCalc(emp,run){
  const C=hrCfg(),days=hrDays(emp,run.from,run.to),monthly=empMonthly(emp),daily=empDaily(emp),{sched}=empSched(emp),hourly=daily/(sched/60),perMin=hourly/60;
  const ppm=run.schedule==='semi'?2:run.schedule==='monthly'?1:52/12;
  const o={empId:emp.id,empNo:emp.empNo,name:empName(emp),position:emp.position||'',dept:emp.department||'',payType:emp.payType,rate:+emp.rate||0,daily,hourly,
    basic:0,absDed:0,lateDed:0,prem:0,holPay:0,otPay:0,ndPay:0,allowT:0,allowN:0,adjT:0,adjN:0,adjD:0,daysWorked:0,absDays:0,lateMin:0,utMin:0,otMin:0,ndMin:0,leavePaid:0,leaveUnpaid:0,adj:[],loans:[]};
  let wdAll=0,wdEl=0;{let d=run.from;while(d<=run.to){const i=hrDay(emp,d);if(i.work){wdAll++;if(empActive(emp,d))wdEl++}d=addDays(d,1)}}
  if(emp.payType!=='daily')o.basic=monthly/ppm*(wdAll?wdEl/wdAll:1);
  for(const r of days){
    const ordinary=r.info.work&&!r.info.hol,worked=r.reg>0,lv=r.leave&&r.info.work&&!r.info.hol?r.leave:null,amt=lv?(lv.half?0.5:1):0,paid=lv?leaveType(lv.type).paid:false;
    if(worked)o.daysWorked++;o.lateMin+=r.late;o.utMin+=r.ut;o.otMin+=r.ot;o.ndMin+=r.nd+r.otNd;
    if(lv){if(paid)o.leavePaid+=amt;else o.leaveUnpaid+=amt}
    if(emp.payType!=='daily'){
      if(ordinary){if(r.status==='Absent'){o.absDays++;o.absDed+=daily}else if(r.status==='Incomplete'){o.absDays+=0.5;o.absDed+=daily/2}if(lv&&!paid){o.absDays+=amt;o.absDed+=daily*amt}o.lateDed+=(r.late+r.ut)*perMin}
      if(worked&&!ordinary){const covered=(r.info.work||(+emp.factor||C.payFactorDefault)>=365)?1:0;o.prem+=(r.mult-covered)*hourly*r.reg/60}
      if(!worked&&!lv&&r.info.work&&r.info.hol==='special'&&C.deductSpecialUnworked){o.absDed+=daily}
    }else{
      if(worked){o.basic+=hourly*r.reg/60;o.prem+=(r.mult-1)*hourly*r.reg/60}
      if(!worked&&r.info.hol==='regular')o.holPay+=daily;
      if(!worked&&r.info.hol==='double')o.holPay+=2*daily;
      if(lv&&paid)o.basic+=daily*amt;
      if(ordinary&&r.status==='Absent')o.absDays++;
    }
    const otF=r.mult===1?1.25:1.3;o.otPay+=r.ot/60*hourly*r.mult*otF;o.ndPay+=r.nd/60*hourly*r.mult*0.10+r.otNd/60*hourly*r.mult*otF*0.10;
  }
  for(const a of (emp.allowances||[])){const v=(+a.amount||0)/ppm;if(a.taxable)o.allowT+=v;else o.allowN+=v}
  for(const a of ((run.adj||{})[emp.id]||[])){o.adj.push(a);if(a.kind==='deduction')o.adjD+=+a.amount||0;else if(a.kind==='nontax')o.adjN+=+a.amount||0;else o.adjT+=+a.amount||0}
  o.gross=o.basic-o.absDed-o.lateDed+o.prem+o.holPay+o.otPay+o.ndPay+o.allowT+o.allowN+o.adjT+o.adjN;
  const f=contribShare(run),c=contribs(monthly);
  for(const k of ['sssEE','sssER','ec','phicEE','phicER','hdmfEE','hdmfER'])o[k]=r2(c[k]*f);o.msc=c.msc;
  o.taxable=Math.max(0,o.gross-o.allowN-o.adjN-o.sssEE-o.phicEE-o.hdmfEE);
  o.tax=emp.mwe?0:wtax(run.schedule,o.taxable);
  for(const L of list('loan')){if(L.empId!==emp.id||L.status==='Cancelled'||(L.start&&L.start>run.payDate))continue;const rem=(+L.principal||0)-loanPaid(L.id,run.id);if(rem<=0.005)continue;o.loans.push({id:L.id,type:L.type,amt:r2(Math.min(+L.amort||0,rem))})}
  o.loanTotal=o.loans.reduce((a,x)=>a+x.amt,0);
  o.ded=o.sssEE+o.phicEE+o.hdmfEE+o.tax+o.loanTotal+o.adjD;o.net=o.gross-o.ded;
  for(const k of ['basic','absDed','lateDed','prem','holPay','otPay','ndPay','allowT','allowN','adjT','adjN','adjD','gross','taxable','tax','loanTotal','ded','net','daily','hourly'])o[k]=r2(o[k]);
  return o;
}
/* 13th month = total basic salary earned in the year ÷ 12 (PD 851) */
function hr13Calc(emp,run){
  const y=run.payDate.slice(0,4);let earned=0,paid13=0;
  for(const r of list('pay')){if(r.status!=='Finalized'||r.payDate.slice(0,4)!==y||r.id===run.id)continue;for(const l of (r.lines||[]))if(l.empId===emp.id){if(r.type==='13th')paid13+=l.gross;else earned+=(l.basic-l.absDed-l.lateDed)}}
  const amt=Math.max(0,earned/12-paid13),exempt=hrCfg().exempt13;
  const adj=((run.adj||{})[emp.id]||[]);const extraT=adj.filter(a=>a.kind!=='deduction').reduce((a,x)=>a+(+x.amount||0),0),extraD=adj.filter(a=>a.kind==='deduction').reduce((a,x)=>a+(+x.amount||0),0);
  const gross=amt+extraT,taxable=Math.max(0,gross+paid13-exempt)-Math.max(0,paid13-exempt);const tax=emp.mwe?0:wtax('monthly',taxable);
  return {empId:emp.id,empNo:emp.empNo,name:empName(emp),position:emp.position||'',dept:emp.department||'',earned:r2(earned),basic:r2(amt),gross:r2(gross),taxable:r2(taxable),tax:r2(tax),adj,adjD:r2(extraD),ded:r2(tax+extraD),net:r2(gross-tax-extraD),loans:[],sssEE:0,phicEE:0,hdmfEE:0,sssER:0,phicER:0,hdmfER:0,ec:0,absDed:0,lateDed:0};
}
function runLines(run){
  if(run.status==='Finalized')return run.lines||[];
  return memo('run'+run.id,()=>(run.empIds||[]).map(id=>DB.c.emp[id]).filter(Boolean).map(e=>run.type==='13th'?hr13Calc(e,run):hrPayCalc(e,run)));
}
const runTotals=lines=>lines.reduce((t,l)=>{for(const k of ['gross','sssEE','phicEE','hdmfEE','tax','loanTotal','adjD','ded','net','sssER','phicER','hdmfER','ec'])t[k]=(t[k]||0)+(+l[k]||0);return t},{});
function leaveBalance(emp,code,year){
  const t=leaveType(code);year=String(year||today().slice(0,4));
  const used=list('lv').filter(l=>l.empId===emp.id&&l.type===code&&l.status==='Approved'&&l.from.slice(0,4)===year).reduce((a,l)=>a+(+l.days||0),0);
  const pending=list('lv').filter(l=>l.empId===emp.id&&l.type===code&&l.status==='Pending'&&l.from.slice(0,4)===year).reduce((a,l)=>a+(+l.days||0),0);
  const months=emp.hired?Math.floor(daysBetween(emp.hired,year+'-12-31')/30.44):99;
  const eligible=(!t.sex||t.sex===emp.sex)&&months>=(+t.after||0);
  const set=emp.leaveCredits?.[year]?.[code];const credits=set!=null?+set:(eligible?+t.days||0:0);
  return {credits,used,pending,bal:credits-used,eligible};
}
function leaveDays(emp,from,to,half){let n=0,d=from;while(d<=to){const i=hrDay(emp,d);if(i.work&&!i.hol)n++;d=addDays(d,1)}return half&&from===to?Math.min(n,0.5):n}
