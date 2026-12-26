// کنترل‌های مالی مساعده: سقف پرداخت، جلوگیری از حذف، و گزارش مانده نیروها
(()=>{const sv=save;save=function(next=db){const old=new Set(db.laborPayments.map(p=>p.id)),added=next===db?[]:next.laborPayments.filter(p=>!old.has(p.id));
if(added.length===1){const w=next.labor.find(l=>l.id===added[0].laborId)?.worker;if(w&&(next.advances||[]).some(a=>a.worker===w)&&added[0].amount>workerNet(w)){alert('این پرداخت با احتساب مساعده، بیشتر از طلب نیرو است. حداکثر قابل پرداخت: '+money(Math.max(0,workerNet(w))));return false}}return sv(next)};
const rm=removeFrom;removeFrom=(next,k,id)=>(k==='workers'&&(next.advances||[]).some(a=>a.worker===id))||(k==='projects'&&(next.advances||[]).some(a=>a.project===id))?'برای این مورد مساعده ثبت شده است؛ ابتدا مساعده را حذف کنید.':rm(next,k,id);
const rr=reportRows;reportRows=function(){return rr().concat([['مانده حساب نیروها',['نیرو','مانده کارکرد','مساعده','مانده نهایی'],db.workers.map(w=>{const a=(db.advances||[]).filter(x=>x.worker===w.code).reduce((t,x)=>t+x.amount,0),n=workerNet(w.code);return[w.name,money(n+a),money(a),money(n)]})]])};
render();})();
