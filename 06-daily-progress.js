(()=>{const $=i=>document.getElementById(i),E=escapeHtml,n=v=>new Intl.NumberFormat('fa-IR').format(v);
const today=()=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-US-u-ca-persian',{year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(x=>[x.type,x.value]));return `${p.year}/${p.month}/${p.day}`};
// ثبت پیشرفت پروژه
const pd=$('pdocs');function bar(){const card=pd.querySelector('.pr');if(!card||$('pg'))return;const p=db.projects.find(x=>x.code===$('dp').value),last=(p.progressLog||[]).slice(-1)[0];
card.insertAdjacentHTML('afterend',`<form class="box" id="pg"><strong>ثبت پیشرفت پروژه</strong><select class="in" name="v">${Array.from({length:101},(_,i)=>`<option value="${i}" ${i===Math.round(p.progress||0)?'selected':''}>${n(i)}٪</option>`).join('')}</select><input class="in" name="note" placeholder="توضیح: چه کاری انجام شد؟">${last?`<small>آخرین ثبت: ${E(last.date)} - ${n(last.value)}٪ ${E(last.note)}</small>`:''}<button class="wide">ذخیره پیشرفت</button></form>`);
$('pg').onsubmit=e=>{e.preventDefault();const v=new FormData(e.target),next=cloneData(db),t=next.projects.find(x=>x.code===p.code);t.progress=Number(v.get('v'));(t.progressLog||=[]).push({date:today(),value:t.progress,note:v.get('note')});if(save(next)){db=next;render()}}}
new MutationObserver(bar).observe(pd,{childList:true});bar();
// صفحه ثبت روزانه
const of=openForm;openForm=function(t,...r){const out=of(t,...r);if(t!=='daily'&&t!=='transaction')return out;document.body.classList.add('dp');
const d=$('field-date');if(d&&!d.value)d.value=today();
const list=(name,values)=>{const el=$('field-'+name);if(!el||el.tagName!=='INPUT')return;const id='dl-'+name;$(id)?.remove();el.setAttribute('list',id);el.insertAdjacentHTML('afterend',`<datalist id="${id}">${[...new Set(values.filter(Boolean))].map(v=>`<option value="${E(v)}">`).join('')}</datalist>`)};
list('vendor',db.purchases.map(x=>x.vendor));list('item',db.purchases.map(x=>x.item));list('desc',db.daily.map(x=>x.desc));if(t==='transaction')list('type',['دریافت صورت‌وضعیت','پیش‌پرداخت کارفرما','پرداخت مصالح','هزینه حمل','تنخواه'].concat(db.transactions.map(x=>x.type)));return out};
const cf=closeModal;closeModal=function(...a){document.body.classList.remove('dp');return cf(...a)};})();
