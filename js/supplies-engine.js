/* CWRVC Suite — © AJWONG. All rights reserved. */
// Office Supplies: ledger, weighted-average costing, reorder logic, monthly report
/* ======================= 5) INVENTORY ENGINE =======================
   Ending = Beginning + DR (deliveries) − MRIS (withdrawals) ± ADJ
   Every movement is a transaction document; balances are never typed in.
   Costing: moving weighted average (issues are valued at current avg cost).
   =================================================================== */
const catIdx = c=>{const i=DB.settings.categories.indexOf(c);return i<0?99:i};
const items = ()=>memo('items',()=>list('items').sort((a,b)=>catIdx(a.category)-catIdx(b.category)||a.name.localeCompare(b.name)));
const activeItems = ()=>items().filter(i=>i.active!==false);
const txnsSorted = ()=>memo('txns',()=>list('txns').filter(t=>!t.voided&&inView(t.branch)).sort((a,b)=>a.date.localeCompare(b.date)||(TYPE_ORDER[a.type]-TYPE_ORDER[b.type])||((a.createdAt||0)-(b.createdAt||0))));
const isClosed = date=>DB.c.periods[(date||'').slice(0,7)]?.closed===true;

function ledger(){return memo('ledger',()=>{
  const S={},TXA={},LA={};
  for(const it of list('items'))S[it.id]={qty:0,avg:+it.unitCost||0,lastCost:+it.unitCost||0,lastDR:null,entries:[]};
  for(const t of txnsSorted()){
    TXA[t.id]=0;LA[t.id]=[];
    (t.lines||[]).forEach((ln,idx)=>{
      const s=S[ln.itemId];if(!s)return;
      let q=+ln.qty||0;if(t.type==='MRIS')q=-Math.abs(q);if(!q)return;
      let cost;
      if(q>0){
        cost=(ln.unitCost!==undefined&&ln.unitCost!==null&&ln.unitCost!=='')?+ln.unitCost:s.avg;
        s.avg=s.qty>0?(s.qty*s.avg+q*cost)/(s.qty+q):cost;
        if(t.type==='DR'){s.lastCost=cost;s.lastDR=t.date}
      }else cost=s.avg;
      s.qty=r4(s.qty+q);
      const amt=q*cost;TXA[t.id]+=amt;LA[t.id][idx]=amt;
      s.entries.push({t,ln,q,cost,amt,bal:s.qty,avg:s.avg,val:s.qty*s.avg});
    });
  }
  for(const s of Object.values(S))s.value=s.qty*s.avg;
  return {S,TXA,LA};
})}
const stockOf = id=>ledger().S[id]||{qty:0,avg:0,value:0,lastCost:0,entries:[]};
function balanceAsOf(id,date){let b=0;for(const e of stockOf(id).entries){if(e.t.date<=date)b=e.bal;else break}return b}

// average monthly consumption over the last 90 days (or since first record)
function usage(id){return memo('use'+id,()=>{
  const s=stockOf(id);const t=txnsSorted();if(!t.length)return 0;
  const cutoff=addDays(today(),-90);const from=t[0].date>cutoff?t[0].date:cutoff;
  const days=Math.max(30,daysBetween(from,today()));
  const used=s.entries.filter(e=>e.t.type==='MRIS'&&e.t.date>=from).reduce((a,e)=>a-e.q,0);
  return used/days*30;
})}
function prReceived(pr){const rec={};for(const t of txnsSorted())if(t.type==='DR'&&t.prId===pr.id)for(const ln of t.lines)rec[ln.itemId]=(rec[ln.itemId]||0)+(+ln.qty||0);return rec}
function prState(pr){
  if(pr.status==='Cancelled')return 'Cancelled';
  const rec=prReceived(pr);let all=true,any=false;
  for(const ln of pr.lines){const r=rec[ln.itemId]||0;if(r>0)any=true;if(r<ln.qty)all=false}
  return all?'Completed':any?'Partial':'Open';
}
function onOrder(id){return (memo('onorder',()=>{const o={};for(const pr of list('prs')){if(!inView(pr.branch))continue;const st=prState(pr);if(st!=='Open'&&st!=='Partial')continue;const rec=prReceived(pr);for(const ln of pr.lines)o[ln.itemId]=(o[ln.itemId]||0)+Math.max(0,ln.qty-(rec[ln.itemId]||0))}return o}))[id]||0}
function stockInfo(it){
  const s=stockOf(it.id),use=usage(it.id);
  const rl=it.reorderLevel!=null&&it.reorderLevel!==''?+it.reorderLevel:(use?Math.ceil(use*0.5):0);
  let status='OK';if(s.qty<=0)status='Out';else if(rl&&s.qty<=rl)status='Low';
  const target=+it.maxLevel||(use?Math.ceil(use*(+DB.settings.coverMonths||2)):(rl?rl*2:0));
  const oo=onOrder(it.id);
  return {...s,use,rl,status,target,oo,suggest:Math.max(0,Math.ceil(target-s.qty-oo)),daysLeft:use?s.qty/(use/30):null};
}
function monthReport(ym){return memo('rep'+ym,()=>{
  const dim=daysIn(ym),start=ym+'-01',end=ym+'-'+String(dim).padStart(2,'0');const rows=[];
  for(const it of items()){
    const r={it,begQ:0,begA:0,drQ:0,drA:0,isQ:0,isA:0,adjQ:0,adjA:0,days:Array(dim).fill(0)};
    for(const e of stockOf(it.id).entries){
      const d=e.t.date;if(d>end)break;
      if(d<start||e.t.type==='OPEN'){r.begQ+=e.q;r.begA+=e.amt;continue}
      if(e.t.type==='DR'){r.drQ+=e.q;r.drA+=e.amt}
      else if(e.t.type==='MRIS'){r.isQ-=e.q;r.isA-=e.amt;r.days[+d.slice(8)-1]-=e.q}
      else{r.adjQ+=e.q;r.adjA+=e.amt}
    }
    r.endQ=r4(r.begQ+r.drQ+r.adjQ-r.isQ);r.endA=r.begA+r.drA+r.adjA-r.isA;
    r.cost=r.endQ?r.endA/r.endQ:(stockOf(it.id).avg||+it.unitCost||0);
    rows.push(r);
  }
  return {ym,dim,start,end,rows};
})}
const sumRows = rows=>rows.reduce((a,r)=>{for(const k of ['begQ','begA','drQ','drA','isQ','isA','adjQ','adjA','endQ','endA'])a[k]+=r[k];return a},{begQ:0,begA:0,drQ:0,drA:0,isQ:0,isA:0,adjQ:0,adjA:0,endQ:0,endA:0});
function monthsAvailable(){
  const t=txnsSorted();const cur=today().slice(0,7);
  let m=t.length?t[0].date.slice(0,7):cur;const last=t.length&&t[t.length-1].date.slice(0,7)>cur?t[t.length-1].date.slice(0,7):cur;
  const out=[];while(m<=last){out.push(m);m=nextMonth(m)}return out.reverse();
}
const partyOf = t=>t.type==='DR'?(t.supplier||'—'):t.type==='MRIS'?[t.dept,t.requestedBy].filter(Boolean).join(' · '):t.type==='ADJ'?(t.reason||'Adjustment'):'Opening balance';
const prefixFor = c=>({'Office Supplies':'OS','Cleaning Materials':'CM','IT Consumables':'IT'}[c]||(c||'GEN').split(/\s+/).map(w=>w[0]).join('').toUpperCase().slice(0,3));
function nextCode(cat){const p=prefixFor(cat);let n=0;for(const it of list('items')){const m=(it.code||'').match(new RegExp('^'+p+'-(\\d+)$'));if(m)n=Math.max(n,+m[1])}return p+'-'+String(n+1).padStart(4,'0')}
