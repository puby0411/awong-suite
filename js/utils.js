/* CWRVC Suite — © AJWONG. All rights reserved. */
// Formatting, dates and small helpers
/* ============================ 3) UTILITIES ============================ */
const $ = (s,el=document)=>el.querySelector(s);
const esc = s => String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const r2 = n => Math.round(((+n)||0)*100+Number.EPSILON)/100;
const r4 = n => Math.round(((+n)||0)*10000)/10000;
const peso = n => '₱'+((+n)||0).toLocaleString('en-PH',{minimumFractionDigits:2,maximumFractionDigits:2});
const num = n => ((+n)||0).toLocaleString('en-PH',{maximumFractionDigits:2});
const uid = () => Math.random().toString(36).slice(2,9)+Date.now().toString(36);
const ymd = x => x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
const today = () => ymd(new Date());
const addDays = (d,n)=>{const x=new Date(d+'T00:00:00');x.setDate(x.getDate()+n);return ymd(x)};
const daysBetween = (a,b)=>Math.round((new Date(b+'T00:00:00')-new Date(a+'T00:00:00'))/864e5);
const daysIn = ym=>{const [y,m]=ym.split('-').map(Number);return new Date(y,m,0).getDate()};
const nextMonth = ym=>{let [y,m]=ym.split('-').map(Number);m++;if(m>12){m=1;y++}return y+'-'+String(m).padStart(2,'0')};
const fmtDate = d=>d?new Date(d+'T00:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}):'';
const longDate = d=>d?new Date(d+'T00:00:00').toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'}):'';
const monthLabel = ym=>{const [y,m]=ym.split('-').map(Number);return new Date(y,m-1,1).toLocaleDateString('en-US',{month:'long',year:'numeric'})};
const opts = (arr,sel,blank)=>(blank!==undefined?`<option value="">${esc(blank)}</option>`:'')+arr.map(v=>`<option value="${esc(v)}" ${v===sel?'selected':''}>${esc(v)}</option>`).join('');
function setPath(o,p,v){const k=p.split('.');for(let i=0;i<k.length-1;i++){if(o[k[i]]==null)o[k[i]]={};o=o[k[i]]}o[k[k.length-1]]=v}
function toast(msg,type){const d=document.createElement('div');d.className='toast '+(type||'');d.textContent=msg;$('#toast').appendChild(d);setTimeout(()=>d.remove(),type==='err'?6000:3200)}
function download(name,text,mime){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:mime}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function loadScript(src){return new Promise((res,rej)=>{if(document.querySelector(`script[src="${src}"]`)&&window.XLSX)return res();const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=()=>rej(new Error('load failed'));document.head.appendChild(s)})}
