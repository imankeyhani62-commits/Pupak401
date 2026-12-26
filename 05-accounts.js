(()=>{const $=i=>document.getElementById(i),E=escapeHtml,ops=$('operations');
// واحد نمایش: داده‌ها همیشه به ریال ذخیره می‌شوند
const UK='pupak_money_unit';
$('spage').insertAdjacentHTML('beforeend','<div class="sec">واحد نمایش مبالغ</div><select class="in" id="unit"><option value="rial">ریال</option><option value="toman">تومان</option></select><small>ورود مبالغ در فرم‌ها همچنان به ریال است.</small>');
$('unit').value=localStorage.getItem(UK)||'rial';$('unit').onchange=e=>{localStorage.setItem(UK,e.target.value);render()};
// حساب‌های بانک و صندوق
const ac=document.createElement('div');ac.id='acc';ops.appendChild(ac);
const commit=ch=>{const next=cloneData(db);ch(next);if(save(next)){db=next;render()}};
function accounts(){const A=db.accounts||[],T=db.transactions,net=a=>a.reduce((s,t)=>s+(t.receive||0)-(t.pay||0),0),free=T.filter(t=>!A.some(a=>a.id===t.accountId));
ac.innerHTML=`<div class="sec">حساب‌های بانک و صندوق</div>${A.map(a=>`<div class="box"><strong>${E(a.type)} - ${E(a.name)}</strong><br>مانده: ${money(a.opening+net(T.filter(t=>t.accountId===a.id)))} <button type="button" class="t" data-del="${a.id}">حذف</button></div>`).join('')}<div class="box">تراکنش‌های بدون حساب: ${money(net(free))}${A.length?free.map(t=>`<label style="display:block">${E(t.type||t.id)} (${money(t.receive||t.pay)})<select class="in" data-tx="${E(t.id)}"><option value="">انتخاب حساب</option>${A.map(a=>`<option value="${a.id}">${E(a.name)}</option>`).join('')}</select></label>`).join(''):''}</div>
<form class="box" id="af"><select class="in" name="type"><option>بانک</option><option>صندوق</option></select><input class="in" name="name" required placeholder="نام حساب"><input class="in" name="opening" inputmode="numeric" placeholder="موجودی اولیه (ریال)"><button class="t">افزودن حساب</button></form>`;
ac.querySelectorAll('[data-tx]').forEach(x=>x.onchange=()=>commit(d=>{d.transactions.find(t=>t.id===x.dataset.tx).accountId=x.value}));
ac.querySelectorAll('[data-del]').forEach(x=>x.onclick=()=>{if(T.some(t=>t.accountId===x.dataset.del)){alert('این حساب تراکنش دارد و حذف نمی‌شود.');return}if(confirm('حساب حذف شود؟'))commit(d=>{d.accounts=d.accounts.filter(a=>a.id!==x.dataset.del)})});
$('af').onsubmit=e=>{e.preventDefault();const v=Object.fromEntries(new FormData(e.target)),opening=parseNumeric(v.opening);if(!Number.isFinite(opening)){alert('موجودی اولیه نامعتبر است.');return}commit(d=>(d.accounts||=[]).push({id:'A-'+Date.now(),type:v.type,name:v.name,opening}))}}
// هشدار سررسید چک
const day=s=>{const [y,m,d]=normalizeDigits(s).split(/[\/-]/).map(Number);return y&&m&&d?y*365+Math.floor(y/4)+(m<=7?(m-1)*31:186+(m-7)*30)+d:null};
function remind(){$('due')?.remove();const p=Object.fromEntries(new Intl.DateTimeFormat('en-US-u-ca-persian',{year:'numeric',month:'numeric',day:'numeric'}).formatToParts(new Date()).map(x=>[x.type,parseInt(x.value)])),now=day(`${p.year}/${p.month}/${p.day}`);
const L=db.checks.filter(c=>c.status==='در جریان'&&day(c.due)!==null&&day(c.due)-now<=7);
if(L.length)$('dash').insertAdjacentHTML('afterbegin',`<div class="box" id="due" style="background:#FDE4E6;color:#7A1020"><strong>هشدار سررسید چک</strong>${L.map(c=>`<div>چک ${E(c.type)} ${E(c.number)} - ${E(c.due)} - ${money(c.amount)} ${day(c.due)<now?'(سررسید گذشته)':''}</div>`).join('')}</div>`)}
// دکمه ثبت سریع
document.body.insertAdjacentHTML('beforeend','<div class="box" id="sheet" hidden></div><button type="button" id="fab" aria-label="ثبت سریع">+</button>');
$('fab').onclick=()=>{const sh=$('sheet');if(!sh.hidden){sh.hidden=true;return}sh.innerHTML='';ops.querySelectorAll('button[onclick^="openForm"]').forEach(o=>{const b=document.createElement('button');b.type='button';b.className='wide';b.textContent=o.innerText.replace(/\s+/g,' ');b.onclick=()=>{sh.hidden=true;document.querySelector('.nav[data-screen=operations]').click();o.click()};sh.appendChild(b)});sh.hidden=false};
const r0=render;render=function(){r0();accounts();remind()};render();})();
