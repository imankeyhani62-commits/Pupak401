// پایه متره و برآورد (هنوز صفحه ندارد)
// db.boqItems:     {id, project, code, title, unit, rate}          ردیف برآورد؛ rate به ریال
// db.measurements: {id, itemId, note, count, length, width, height} ریزمتره هر ردیف
// ابعاد خالی در ضرب وارد نمی‌شوند؛ مقدار منفی برای کسر (مثلاً بازشو) با count منفی ثبت می‌شود
const Estimate={
 lineQty(m){const v=[m.count,m.length,m.width,m.height].filter(x=>x!==undefined&&x!==null&&x!=='');return v.length?v.reduce((t,x)=>t*Number(x),1):0},
 itemQty(itemId,data=db){return (data.measurements||[]).filter(m=>m.itemId===itemId).reduce((t,m)=>t+Estimate.lineQty(m),0)},
 itemAmount(item,data=db){return Math.round(Estimate.itemQty(item.id,data)*(Number(item.rate)||0))},
 projectTotal(code,data=db){return (data.boqItems||[]).filter(i=>i.project===code).reduce((t,i)=>t+Estimate.itemAmount(i,data),0)}
};
(()=>{const rm=removeFrom;removeFrom=(next,k,id)=>k==='projects'&&(next.boqItems||[]).some(i=>i.project===id)?'این پروژه متره و برآورد دارد؛ ابتدا آن را حذف کنید.':rm(next,k,id)})();
