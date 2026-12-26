// مانده هر نیرو = مانده کارکردها منهای مساعده‌ها
function workerNet(code,data=db){return data.labor.filter(l=>l.worker===code).reduce((t,l)=>t+laborBalance(l),0)-(data.advances||[]).filter(a=>a.worker===code).reduce((t,a)=>t+a.amount,0)}
function workerDebt(){return db.workers.reduce((t,w)=>t+Math.max(0,workerNet(w.code)),0)}
(()=>{const P=['M3 11l9-8 9 8M5 10v11h5v-6h4v6h5V10','M3 8h18v12H3zM9 8V4h6v4M3 13h18','M5 5h14v16H5zM9 3h6v4H9zM9 14l2 2 4-5','M5 21v-6M12 21V4M19 21v-10','M12 9a3 3 0 100 6 3 3 0 000-6M12 4a8 8 0 100 16 8 8 0 000-16M12 1v3M12 20v3M1 12h3M20 12h3'];
document.querySelectorAll('.bottomnav .nav').forEach((b,i)=>b.innerHTML=`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="${P[i]}"/></svg>`+b.querySelector('span').outerHTML);
const n=v=>new Intl.NumberFormat('fa-IR').format(v),sum=(a,f)=>a.reduce((s,x)=>s+(Number(f(x))||0),0),go=s=>`document.querySelector('.nav[data-screen=${s}]').click()`;
renderDashboard=function(){
 const cash=sum(db.transactions,x=>x.receive)-sum(db.transactions,x=>x.pay),debt=sum(db.purchases,purchaseBalance)+workerDebt(),chk=sum(db.checks.filter(c=>c.type==='دریافتی'&&c.status==='در جریان'),c=>c.amount);
 const card=(bg,c,t,v)=>`<div style="background:${bg};color:${c}">${t}<b>${v}</b></div>`;
 const sites=db.projects.map(p=>{const m=a=>a.filter(x=>x.project===p.code),cost=sum(m(db.labor),laborCalc)+sum(m(db.purchases),purchaseTotal)+sum(m(db.expenses),x=>x.amount*(x.allocation??100)/100);
  return `<div class="pr"><img alt="" src="assets/image-3.jpg"><div><strong>${escapeHtml(p.name)}</strong>${escapeHtml(p.location||'محل ثبت نشده')}<br>پیشرفت ${n(Math.round(p.progress||0))}٪ · هزینه ${money(cost)}${p.budget>0&&cost>p.budget?'<br><span class="warn">هزینه از بودجه بیشتر شده است.</span>':''}</div><em>${escapeHtml(p.status||'')}</em></div>`}).join('');
 const last=db.transactions.slice(-3).reverse().map(t=>`<div class="pr"><div><strong>${t.receive>0?'دریافت':'پرداخت'}: ${money(t.receive||t.pay)}</strong>${escapeHtml(t.type||t.id)}</div><span>${escapeHtml(t.date||'')}</span></div>`).join('');
 const checks=db.checks.filter(c=>c.status==='در جریان').map(c=>`<div class="pr"><div><strong>چک ${escapeHtml(c.type)} ${escapeHtml(c.number)}</strong>سررسید ${escapeHtml(c.due)}</div><span>${money(c.amount)}</span></div>`).join('');
 const band=(t,s)=>`<div class="band"><span>${t}</span>${s?`<button type="button" onclick="${go(s)}">مشاهده همه ‹</button>`:''}</div>`;
 document.getElementById('dash').innerHTML=`<div class="cards">${card('#DFEBFF','#0B4FB3','پروژه‌های فعال',n(db.projects.filter(p=>p.status==='فعال').length))}${card('#DDF5E6','#0F6B39','موجودی صندوق',money(cash))}${card('#FFF3CE','#7A5200','چک دریافتی در جریان',money(chk))}${card('#FDE4E6','#A91B28','بدهی‌ها',money(debt))}</div>${band('پروژه‌ها','projects')}${sites||empty('هنوز پروژه‌ای ثبت نشده است.')}${band('عملیات اخیر','operations')}${last||empty('تراکنشی ثبت نشده است.')}${checks?band('چک‌های پیش رو')+checks:''}`;
};render();})();
