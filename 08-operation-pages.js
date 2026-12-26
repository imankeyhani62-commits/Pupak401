// همه فرم‌های عملیات با قالب صفحه هزینه‌ها
(()=>{const E=escapeHtml,n=v=>new Intl.NumberFormat('fa-IR').format(v),$=i=>document.getElementById(i),sum=(a,f)=>a.reduce((t,x)=>t+(Number(f(x))||0),0);
const P=c=>db.projects.find(p=>p.code===c)?.name||c||'-',W=c=>db.workers.find(w=>w.code===c)?.name||c||'-',L=id=>db.labor.find(l=>l.id===id),V=id=>db.purchases.find(p=>p.id===id);
const M={
daily:['ثبت روزانه','daily',['پروژه','تاریخ','نوع','شرح'],x=>[P(x.project),x.date,x.entryType,x.desc],x=>x.cost,'هزینه روزها'],
worker:['نیروها','workers',['کد','نام','نرخ روزانه','نرخ ساعتی'],x=>[x.code,x.name,money(x.daily),money(x.hourly)]],
labor:['کارکرد نیرو','labor',['نیرو','پروژه','نوع','دستمزد','مانده'],x=>[W(x.worker),P(x.project),x.wageType,money(laborCalc(x)),money(laborBalance(x))],laborCalc,'جمع دستمزد',x=>laborBalance(x),'مانده قابل پرداخت'],
laborPayment:['پرداخت به نیرو','laborPayments',['نیرو','تاریخ','مبلغ','شرح'],x=>[W(L(x.laborId)?.worker),x.date,money(x.amount),x.note],x=>x.amount,'جمع پرداخت‌ها'],
purchase:['مصالح و خرید','purchases',['فروشنده','پروژه','کالا','مبلغ','مانده'],x=>[x.vendor,P(x.project),x.item,money(purchaseTotal(x)),money(purchaseBalance(x))],purchaseTotal,'جمع خرید',x=>purchaseBalance(x),'بدهی به فروشندگان'],
purchasePayment:['پرداخت به فروشنده','purchasePayments',['فروشنده','فاکتور','تاریخ','مبلغ'],x=>[V(x.purchaseId)?.vendor,x.purchaseId,x.date,money(x.amount)],x=>x.amount,'جمع پرداخت‌ها'],
transaction:['صندوق و بانک','transactions',['پروژه','شرح','دریافت','پرداخت'],x=>[P(x.project),x.type,money(x.receive),money(x.pay)],x=>x.receive,'جمع دریافت',x=>x.pay,'جمع پرداخت'],
check:['چک‌ها','checks',['پروژه','نوع','شماره','سررسید','مبلغ','وضعیت'],x=>[P(x.project),x.type,x.number,x.due,money(x.amount),x.status],x=>x.amount,'جمع مبلغ چک‌ها']};
let cur='',at=null;
function page(t){const [title,key,heads,row,total,tl,extra,el]=M[t],id=key==='projects'||key==='workers'?'code':'id';let q='';
const all=()=>db[key],rows=()=>all().filter(x=>row(x).join(' ').includes(q));
const table=acts=>`<table><tr><th>ردیف</th>${heads.map(h=>`<th>${h}</th>`).join('')}<th>تاریخ ثبت</th>${acts?'<th>عملیات</th>':''}</tr>${rows().map((x,i)=>`<tr><td>${n(i+1)}</td>${row(x).map(c=>`<td>${E(c||'-')}</td>`).join('')}<td>${E(x.date||'-')}</td>${acts?`<td><button type="button" class="t" data-a="v" data-id="${E(x[id])}">مشاهده</button> <button type="button" class="t" data-a="d" data-id="${E(x[id])}" style="color:#B42318">حذف</button></td>`:''}</tr>`).join('')}</table>`;
const card=(bg,a,b)=>`<div class="t" style="background:${bg}">${a}<br>${b}</div>`,form=$('dataForm');$('opx')?.remove();$('opl')?.remove();
$('modalTitle').textContent='Pupak 401 - '+title;
form.insertAdjacentHTML('beforebegin',`<div id="opx"><div class="g">${card('#DFEBFF','تعداد ثبت‌ها',n(all().length))}${total?card('#DDF5E6',tl,money(sum(all(),total))):''}${extra?card('#FFE9DD',el,money(t==='labor'?workerDebt():sum(all(),extra))):''}</div><div class="sec">+ ثبت جدید</div></div>`);
form.insertAdjacentHTML('afterend',`<div id="opl"><div class="sec">لیست ثبت‌شده‌ها</div><input class="in" id="oq" placeholder="جستجو"><div class="scroll" id="ot"></div><div class="g"><button type="button" class="t" id="op">چاپ / PDF</button><button type="button" class="t" id="ox" style="background:#0F7A38;color:#fff">خروجی Excel</button></div></div>`);
const list=()=>{$('ot').innerHTML=table(true);$('ot').querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{const x=all().find(r=>r[id]===b.dataset.id);
if(b.dataset.a==='v'){alert(row(x).map((c,i)=>heads[i]+': '+(c||'-')).join('\n'));return}
if(!confirm('این رکورد حذف شود؟ برگشت‌پذیر نیست.'))return;const next=cloneData(db),err=removeFrom(next,key,b.dataset.id);if(err){alert(err);return}if(save(next)){db=next;render();openForm(t)}})};list();
$('oq').oninput=e=>{q=e.target.value;list()};
$('op').onclick=()=>{const w=window.open('');if(w){w.document.write(`<meta charset="utf-8"><body dir="rtl"><style>table{border-collapse:collapse}td,th{border:1px solid #999;padding:6px}</style><h2>${title}</h2>`+table(false));w.document.close();w.print()}};
$('ox').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff<meta charset="utf-8"><body dir="rtl">'+table(false).replace('<table>','<table border="1">')],{type:'application/vnd.ms-excel'}));a.download=title+'.xls';a.click()}}
const of=openForm;openForm=function(t,...r){const out=of(t,...r);$('opx')?.remove();$('opl')?.remove();cur=M[t]?t:'';if(cur){document.body.classList.add('dp');at=db;page(t)}return out};
const cf=closeModal;closeModal=function(...a){const again=cur&&db!==at?cur:'';cur='';const out=cf(...a);if(again)setTimeout(()=>openForm(again),50);return out};})();
