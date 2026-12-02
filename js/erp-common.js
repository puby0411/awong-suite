/* CWRVC Suite — © AJWONG. All rights reserved. */
// Shared ERP helpers: report periods, document numbering, report print/export, line editors
const pad2=n=>String(n).padStart(2,'0');
/* Report period: monthly · quarterly · annual · date range */
function periodOf(key){
  const st=UI.f[key]=UI.f[key]||{mode:'month'};const t=today();const y=st.y||t.slice(0,4);
  if(st.mode==='year')return {from:y+'-01-01',to:y+'-12-31',label:'Year '+y,short:y};
  if(st.mode==='quarter'){const q=+st.q||Math.floor((+t.slice(5,7)-1)/3)+1,m1=(q-1)*3+1,m3=m1+2;return {from:`${y}-${pad2(m1)}-01`,to:`${y}-${pad2(m3)}-${daysIn(y+'-'+pad2(m3))}`,label:`Q${q} ${y} (${monthLabel(y+'-'+pad2(m1)).split(' ')[0]}–${monthLabel(y+'-'+pad2(m3))})`,short:`Q${q}-${y}`}}
  if(st.mode==='range'){const f=st.from||t.slice(0,8)+'01',to=st.to||t;return {from:f,to,label:fmtDate(f)+' – '+fmtDate(to),short:f+'_'+to}}
  const ym=st.ym||t.slice(0,7);return {from:ym+'-01',to:ym+'-'+daysIn(ym),label:monthLabel(ym),short:ym};
}
function periodPicker(key){
  const st=UI.f[key]=UI.f[key]||{mode:'month'};const t=today(),cy=+t.slice(0,4);const years=[];for(let y=cy+1;y>=cy-6;y--)years.push(String(y));
  const months=[];for(let y=cy;y>=cy-3;y--)for(let m=12;m>=1;m--){const ym=y+'-'+pad2(m);if(ym<=t.slice(0,7))months.push(ym)}
  const sel=(b,arr,v)=>`<select data-bind="${key}.${b}" data-rr>${arr.map(([k,l])=>`<option value="${k}" ${String(v)===String(k)?'selected':''}>${l}</option>`).join('')}</select>`;
  const mode=`<div class="field" style="flex:0 1 140px"><label>Period</label>${sel('mode',[['month','Monthly'],['quarter','Quarterly'],['year','Annual'],['range','Date range']],st.mode)}</div>`;
  let more='';
  if(st.mode==='month')more=`<div class="field" style="flex:0 1 170px"><label>Month</label>${sel('ym',months.map(m=>[m,monthLabel(m)]),st.ym||t.slice(0,7))}</div>`;
  else if(st.mode==='quarter')more=`<div class="field" style="flex:0 1 110px"><label>Quarter</label>${sel('q',[[1,'Q1'],[2,'Q2'],[3,'Q3'],[4,'Q4']],st.q||Math.floor((+t.slice(5,7)-1)/3)+1)}</div><div class="field" style="flex:0 1 100px"><label>Year</label>${sel('y',years.map(y=>[y,y]),st.y||t.slice(0,4))}</div>`;
  else if(st.mode==='year')more=`<div class="field" style="flex:0 1 100px"><label>Year</label>${sel('y',years.map(y=>[y,y]),st.y||t.slice(0,4))}</div>`;
  else more=`<div class="field" style="flex:0 1 160px"><label>From</label><input type="date" data-bind="${key}.from" data-rr value="${esc(st.from||t.slice(0,8)+'01')}"></div><div class="field" style="flex:0 1 160px"><label>To</label><input type="date" data-bind="${key}.to" data-rr value="${esc(st.to||t)}"></div>`;
  return mode+more;
}
const inPeriod=(d,P)=>d&&d>=P.from&&d<=P.to;
const monthsIn=P=>{const a=[];let m=P.from.slice(0,7);while(m<=P.to.slice(0,7)){a.push(m);m=nextMonth(m)}return a};
/* Document numbers: PREFIX-[BRANCH-]YYYY-#### (Head Office has no branch part) */
async function docNo(prefix,branch,date,width=4){const bp=!branch||branch===DEFAULT_BRANCH||branch==='ALL'?'':branch+'-';const y=(date||today()).slice(0,4);const n=await BE.nextNumber(prefix+'-'+bp+y);return `${prefix}-${bp}${y}-${String(n).padStart(width,'0')}`}
/* Reports: one generic renderer → screen table, Excel and print share the same rows */
function rptTable(id,cols,rows,totals){
  const cell=(c,v)=>c.n?`<td class="n">${v===''||v==null?'':c.peso?peso(v):c.int?num(v):num(v)}</td>`:`<td>${c.html?v:esc(v??'')}</td>`;
  return `<div class="tbl-wrap"><table id="${id}"><thead><tr>${cols.map(c=>`<th class="${c.n?'n':''}">${esc(c.h)}</th>`).join('')}</tr></thead><tbody>
  ${rows.map(r=>`<tr class="${r._cls||''}">${cols.map((c,i)=>cell(c,r[i])).join('')}</tr>`).join('')||`<tr><td colspan="${cols.length}" class="empty">No records for this period</td></tr>`}
  ${totals?`<tr class="tot">${cols.map((c,i)=>cell(c,totals[i])).join('')}</tr>`:''}</tbody></table></div>`;
}
function rptExport(name,title,P,cols,rows,totals){
  const plain=v=>typeof v==='string'?v.replace(/<[^>]+>/g,''):v;
  const aoa=[[DB.settings.companyName],[title],[P.label+' · '+curBrLabel()],[],cols.map(c=>c.h),...rows.map(r=>r.map((v,i)=>cols[i].n&&v!==''&&v!=null?r2(v):plain(v))),...(totals?[totals.map((v,i)=>cols[i].n&&v!==''&&v!=null?r2(v):plain(v))]:[])];
  xlsxExport(name.replace(/\W+/g,'_')+'_'+P.short,[{name:title.slice(0,31),aoa,cols:cols.map(c=>({wch:c.w||(c.n?14:22)}))}]);
}
function rptPrint(title,P,tableId,landscape,signRoles){
  const t=$('#'+tableId);printDoc(pHead(esc(title.toUpperCase()),esc(P.label)+' · '+esc(curBrLabel()))+(t?t.outerHTML:'')+(signRoles||stdSigns()),landscape);
}
const sumCol=(rows,i)=>rows.reduce((a,r)=>a+(+r[i]||0),0);
/* VAT / EWT */
function vatSplit(amount,mode,rate){rate=(rate??12)/100;amount=+amount||0;if(mode==='inclusive'){const v=amount*rate/(1+rate);return {net:amount-v,vat:v,gross:amount}}if(mode==='exclusive'){return {net:amount,vat:amount*rate,gross:amount*(1+rate)}}return {net:amount,vat:0,gross:amount}}
const VAT_MODES=[['inclusive','VAT-inclusive (12%)'],['exclusive','VAT-exclusive (+12%)'],['none','Non-VAT / exempt']];
/* Simple line editor state helpers: UI.f[form].lines = [{...}] */
const lineAdd=(form,blank)=>{UI.f[form].lines.push({...blank});render()};
const statusBadge2=(s,map)=>`<span class="badge ${map[s]||''}">${esc(s)}</span>`;
const ERP_ACT={
  addLn(el){const f=UI.f[el.dataset.f];f.lines.push(JSON.parse(el.dataset.blank||'{}'));render()},
  delLn(el){const f=UI.f[el.dataset.f];f.lines.splice(+el.dataset.i,1);if(!f.lines.length)f.lines.push(JSON.parse(el.dataset.blank||'{}'));render()}
};
Object.assign(ACT,ERP_ACT);
