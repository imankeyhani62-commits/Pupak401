(()=>{const sec=document.getElementById('operations'),pg=document.createElement('div');pg.id='xpage';pg.hidden=true;sec.appendChild(pg);
const $=i=>document.getElementById(i),E=escapeHtml,n=v=>new Intl.NumberFormat('fa-IR').format(v),others=()=>[...sec.children].filter(c=>c!==pg);
const CATS=['مصالح','حمل‌ونقل','اجاره ماشین‌آلات','لوازم اداری','سایر'];let edit='',q='';
const show=on=>{pg.hidden=!on;others().forEach(c=>c.style.display=on?'none':'');if(on)draw();scrollTo(0,0)};
const pname=c=>db.projects.find(p=>p.code===c)?.name||c,sum=a=>a.reduce((t,x)=>t+(x.amount||0),0);
const rows=()=>db.expenses.filter(x=>[pname(x.project),x.category,x.date,x.desc].join(' ').includes(q));
const table=(acts)=>`<table><tr><th>ردیف</th><th>پروژه</th><th>نوع هزینه</th><th>مبلغ (ریال)</th><th>تاریخ</th><th>توضیحات</th><th>وضعیت</th>${acts?'<th>عملیات</th>':''}</tr>${rows().map((x,i)=>`<tr><td>${n(i+1)}</td><td>${E(pname(x.project))}</td><td>${E(x.category)}</td><td>${n(x.amount)}</td><td>${E(x.date||'-')}</td><td>${E(x.desc||'-')}</td><td>${x.status==='pending'?'در انتظار':'تأیید شده'}</td>${acts?`<td>${[['view','مشاهده'],['edit','ویرایش'],['del','حذف']].concat(x.status==='pending'?[['ok','تأیید']]:[]).map(a=>`<button type="button" class="t" data-a="${a[0]}" data-id="${E(x.id)}">${a[1]}</button>`).join(' ')}</td>`:''}</tr>`).join('')}</table>`;
function commit(change){const next=cloneData(db);if(change(next)===false)return false;if(!save(next))return false;db=next;render();return true}
function draw(){const all=db.expenses,pend=all.filter(x=>x.status==='pending'),dated=all.filter(x=>x.date),months=new Set(dated.map(x=>normalizeDigits(x.date).split('/').slice(0,2).map(Number).join('/'))),x=all.find(e=>e.id===edit)||{};
 const card=(bg,t,v)=>`<div class="t" style="background:${bg}">${t}<br>${v}</div>`,cats=[...new Set(CATS.concat(all.map(e=>e.category).filter(Boolean)))];
 pg.innerHTML=`<button type="button" class="t" id="xb">‹ بازگشت</button><div class="head">Pupak 401<br>هزینه‌های پروژه</div>
 <div class="g">${card('#DFEBFF','کل هزینه‌ها',money(sum(all)))}${card('#DDF5E6','هزینه‌های تأیید شده',money(sum(all)-sum(pend)))}${card('#FFE9DD','هزینه‌های در انتظار',money(sum(pend)))}${card('#EDE4FF','میانگین ماهانه',months.size?money(sum(dated)/months.size):'تاریخی ثبت نشده')}</div>
 <div class="sec">${edit?'ویرایش هزینه':'+ ثبت هزینه جدید'}</div><form class="box" id="xf"><label>پروژه<select class="in" name="project" required>${db.projects.map(p=>`<option value="${E(p.code)}" ${p.code===x.project?'selected':''}>${E(p.code+' - '+p.name)}</option>`).join('')}</select></label><label>نوع هزینه<select class="in" name="category" required><option value="">انتخاب نوع هزینه...</option>${cats.map(c=>`<option ${c===x.category?'selected':''}>${E(c)}</option>`).join('')}</select></label><label>تاریخ هزینه<input class="in" name="date" required value="${E(x.date||'')}" placeholder="۱۴۰۵/۱۰/۰۴"></label><label>مبلغ هزینه (ریال)<input class="in" name="amount" inputmode="numeric" required value="${x.amount||''}"></label><label>توضیحات<input class="in" name="desc" value="${E(x.desc||'')}"></label><div class="g"><button class="t" style="background:#0052CC;color:#fff">${edit?'ذخیره تغییرات':'ثبت هزینه'}</button><button type="button" class="t" id="xc">پاک کردن</button></div></form>
 <div class="sec">لیست هزینه‌های ثبت شده</div><input class="in" id="xq" placeholder="جستجو" value="${E(q)}"><div class="scroll" id="xt"></div>
 <div class="g"><button type="button" class="t" data-p>چاپ لیست</button><button type="button" class="t" data-p style="background:#C92535;color:#fff">خروجی PDF</button><button type="button" class="t" id="xx" style="background:#0F7A38;color:#fff">خروجی Excel</button></div>`;
 const list=()=>{$('xt').innerHTML=table(true);$('xt').querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{const id=b.dataset.id,r=db.expenses.find(e=>e.id===id),a=b.dataset.a;
  if(a==='view')alert(`${pname(r.project)}\n${r.category}\n${money(r.amount)}\n${r.date||'-'}\n${r.desc||''}`);
  if(a==='edit'){edit=id;draw();$('xf').scrollIntoView()}
  if(a==='ok')commit(d=>{d.expenses.find(e=>e.id===id).status='approved'});
  if(a==='del'&&confirm('این هزینه حذف شود؟ برگشت‌پذیر نیست.'))commit(d=>{const err=removeFrom(d,'expenses',id);if(err){alert(err);return false}})})};list();
 $('xb').onclick=()=>show(false);$('xc').onclick=()=>{edit='';draw()};$('xq').oninput=e=>{q=e.target.value;list()};
 $('xf').onsubmit=e=>{e.preventDefault();const v=Object.fromEntries(new FormData(e.target)),amount=Number(normalizeDigits(v.amount).replace(/[,٬\s]/g,''));
  if(!(amount>0)){alert('مبلغ باید عددی بیشتر از صفر باشد.');return}
  const id=edit;edit='';if(!commit(d=>{if(id)Object.assign(d.expenses.find(e=>e.id===id),v,{amount,status:'pending'});else d.expenses.push({id:'C-'+Date.now(),...v,amount,allocation:100,status:'pending'})}))edit=id};
 pg.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{const w=window.open('');if(w){w.document.write('<meta charset="utf-8"><body dir="rtl"><style>table{border-collapse:collapse}td,th{border:1px solid #999;padding:6px}</style><h2>هزینه‌های پروژه</h2>'+table(false));w.document.close();w.print()}});
 $('xx').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff<meta charset="utf-8"><body dir="rtl">'+table(false).replace('<table>','<table border="1">')],{type:'application/vnd.ms-excel'}));a.download='هزینه‌ها.xls';a.click()}}
const of=openForm;openForm=function(t,...r){return t==='expense'?show(true):of(t,...r)};
document.querySelectorAll('.bottomnav .nav').forEach(b=>b.addEventListener('click',()=>show(false)));
const r0=render;render=function(){r0();if(!pg.hidden)draw()};})();
