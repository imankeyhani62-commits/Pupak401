const KEY="contractor_pwa_v1";
const testSeed={
 projects:[
  {code:"P-001",name:"بازسازی ساختمان اداری",client:"شرکت نمونه آفتاب",location:"بندرعباس",contract:8500000000,budget:7000000000,progress:35,status:"فعال"},
  {code:"P-002",name:"ساخت دیوار محوطه",client:"کارفرمای نمونه جنوب",location:"میناب",contract:3200000000,budget:2700000000,progress:50,status:"فعال"}
 ],
 workers:[
  {code:"W-001",name:"علی رضایی",type:"روزانه",daily:4500000,hourly:600000,status:"فعال"},
  {code:"W-002",name:"حسن کریمی",type:"روزانه",daily:5000000,hourly:650000,status:"فعال"}
 ],
 labor:[
  {id:"L-001",project:"P-001",worker:"W-001",wageType:"روزانه",days:4,hours:0,unit:0,lump:0,advance:2000000,paid:10000000},
  {id:"L-002",project:"P-002",worker:"W-002",wageType:"ساعتی",days:0,hours:32,unit:0,lump:0,advance:3000000,paid:8000000}
 ],
 purchases:[
  {id:"INV-001",project:"P-001",vendor:"مصالح‌فروشی نمونه",item:"گچ",qty:100,unitPrice:1200000,discount:2000000,paid:70000000},
  {id:"INV-002",project:"P-002",vendor:"بلوک‌فروشی نمونه",item:"بلوک سیمانی",qty:1500,unitPrice:45000,discount:0,paid:30000000}
 ],
 expenses:[
  {id:"C-001",project:"P-001",category:"مصالح",amount:118000000,allocation:100},
  {id:"C-002",project:"P-002",category:"حمل‌ونقل",amount:15000000,allocation:100}
 ],
 transactions:[
  {id:"TX-001",project:"P-001",type:"دریافت صورت‌وضعیت",receive:300000000,pay:0},
  {id:"TX-002",project:"P-001",type:"پرداخت مصالح",receive:0,pay:70000000}
 ],
 checks:[
  {id:"CH-001",project:"P-001",type:"دریافتی",number:"123456",amount:150000000,due:"1405/10/20",status:"در جریان"},
  {id:"CH-002",project:"P-002",type:"پرداختی",number:"234567",amount:80000000,due:"1405/10/25",status:"در جریان"}
 ],
 laborPayments:[],
 purchasePayments:[],
 daily:[]
};
function emptyDatabase(){
 return {projects:[],workers:[],labor:[],purchases:[],expenses:[],transactions:[],checks:[],laborPayments:[],purchasePayments:[],daily:[]};
}
let busy=false;
const CLOUD_CONFIG_KEY="contractor_cloud_config_v1";
let cloudSession=null;
let cloudRole="local";
let cloudVersion=null;
let cloudMode="local";
let cloudDirty=false;
const DATA_ARRAYS=["projects","workers","labor","purchases","expenses","transactions","checks","laborPayments","purchasePayments","daily"];
let saveBlocked=false;
let db=load();


function cloneData(value){return JSON.parse(JSON.stringify(value))}
function validateDatabase(value){
 if(!value || typeof value!=="object" || Array.isArray(value)) return "ساختار اصلی فایل معتبر نیست.";
 for(const key of DATA_ARRAYS){
  if(!Array.isArray(value[key])) return `بخش «${key}» وجود ندارد یا آرایه نیست.`;
  if(value[key].some(x=>!x || typeof x!=="object" || Array.isArray(x))) return `در بخش «${key}» رکورد نامعتبر وجود دارد.`;
 }
 const unique=(arr,key,label)=>{const vals=arr.map(x=>String(x[key]??"").trim());return vals.every(Boolean)&&new Set(vals).size===vals.length?"":`کدهای ${label} خالی یا تکراری هستند.`};
 for(const [arr,key,label] of [[value.projects,"code","پروژه"],[value.workers,"code","نیرو"],[value.labor,"id","کارکرد"],[value.purchases,"id","فاکتور"],[value.expenses,"id","هزینه"],[value.transactions,"id","تراکنش"],[value.checks,"id","چک"],[value.laborPayments,"id","پرداخت نیرو"],[value.daily,"id","ثبت روزانه"],[value.purchasePayments,"id","پرداخت فروشنده"]]){const err=unique(arr,key,label);if(err)return err;}
 const exists=(arr,key,val)=>arr.some(x=>String(x[key])===String(val));
 for(const x of value.labor){if(!exists(value.projects,"code",x.project)||!exists(value.workers,"code",x.worker))return "یکی از کارکردها به پروژه یا نیروی ناموجود وصل است.";}
 for(const x of value.laborPayments){if(!exists(value.labor,"id",x.laborId))return "یکی از پرداخت‌های نیرو به کارکرد ناموجود وصل است.";}
 for(const x of value.purchasePayments){if(!exists(value.purchases,"id",x.purchaseId))return "یکی از پرداخت‌های فروشنده به فاکتور ناموجود وصل است.";}
 for(const key of ["purchases","expenses","transactions","checks","daily"]){for(const x of value[key])if(!exists(value.projects,"code",x.project))return `یکی از رکوردهای «${key}» به پروژه ناموجود وصل است.`;}
 const numericFields={projects:["contract","budget","progress"],workers:["daily","hourly"],labor:["days","hours","unit","rate","lump","advance","paid","rateSnapshot"],laborPayments:["amount"],purchasePayments:["amount"],purchases:["qty","unitPrice","discount","paid"],expenses:["amount","allocation"],transactions:["receive","pay"],checks:["amount"],daily:["workers","cost"]};
 for(const [key,fields] of Object.entries(numericFields))for(const x of value[key])for(const f of fields)if(x[f]!==undefined&&(typeof x[f]!=="number"||!Number.isFinite(x[f])||x[f]<0))return `مقدار عددی نامعتبر در ${key}.${f} وجود دارد.`;
 for(const p of value.projects)if(Number(p.progress)>100)return "درصد پیشرفت پروژه نمی‌تواند بیش از ۱۰۰ باشد.";
 for(const x of value.purchases)if(Number(x.discount||0)>Number(x.qty||0)*Number(x.unitPrice||0))return "تخفیف یکی از فاکتورها از مبلغ ناخالص بیشتر است.";
 for(const x of value.expenses)if(Number(x.allocation??100)>100)return "درصد تخصیص هزینه نمی‌تواند بیش از ۱۰۰ باشد.";
 for(const p of value.projects)if(!String(p.name||"").trim())return "نام یکی از پروژه‌ها خالی است.";
 for(const w of value.workers)if(!String(w.name||"").trim())return "نام یکی از نیروها خالی است.";
 for(const x of value.labor)if(!["روزانه","ساعتی","کنتراتی بر اساس مقدار","مقطوع","متری","توافقی بر اساس مقدار","توافقی","کنتراتی مقطوع"].includes(x.wageType))return "نوع دستمزد یکی از کارکردها معتبر نیست.";
 for(const x of value.laborPayments)if(!(x.amount>0))return "مبلغ یکی از پرداخت‌های نیرو باید بیشتر از صفر باشد.";
 for(const x of value.purchasePayments)if(!(x.amount>0))return "مبلغ یکی از پرداخت‌های فروشنده باید بیشتر از صفر باشد.";
 for(const x of value.labor){
  const worker=value.workers.find(w=>w.code===x.worker);
  let wage=0;
  if(x.wageType==="روزانه")wage=(Number(x.days)||0)*(Number(x.rateSnapshot??worker?.daily)||0);
  else if(x.wageType==="ساعتی")wage=(Number(x.hours)||0)*(Number(x.rateSnapshot??worker?.hourly)||0);
  else if(["کنتراتی بر اساس مقدار","متری","توافقی بر اساس مقدار"].includes(x.wageType))wage=(Number(x.unit)||0)*(Number(x.rate)||0);
  else if(["مقطوع","توافقی","کنتراتی مقطوع"].includes(x.wageType))wage=Number(x.lump)||0;
  const staged=(value.laborPayments||[]).filter(p=>p.laborId===x.id).reduce((a,p)=>a+(Number(p.amount)||0),0);
  if((Number(x.advance)||0)+(Number(x.paid)||0)+staged>wage)return `مجموع مساعده و پرداخت‌های کارکرد ${x.id} از دستمزد محاسبه‌شده بیشتر است.`;
 }
 for(const x of value.purchases){const gross=x.qty*x.unitPrice;if(!(x.qty>0)||!(x.unitPrice>0))return "مقدار و نرخ واحد فاکتور باید بیشتر از صفر باشد.";if(x.discount>gross)return "تخفیف یکی از فاکتورها از مبلغ ناخالص بیشتر است.";if(x.paid>gross-x.discount)return "پرداخت یکی از فاکتورها از مبلغ خالص بیشتر است.";const staged=(value.purchasePayments||[]).filter(p=>p.purchaseId===x.id).reduce((a,p)=>a+p.amount,0);if(x.paid+staged>gross-x.discount)return "مجموع پرداخت اولیه و پرداخت‌های مرحله‌ای از مبلغ خالص فاکتور بیشتر است.";}
 for(const x of value.expenses)if(!(x.amount>0))return "مبلغ یکی از هزینه‌ها باید بیشتر از صفر باشد.";
 for(const x of value.checks)if(!(x.amount>0))return "مبلغ یکی از چک‌ها باید بیشتر از صفر باشد.";
 for(const x of value.transactions)if((x.receive>0&&x.pay>0)||(x.receive===0&&x.pay===0))return "هر تراکنش باید فقط دریافت یا پرداخت مثبت داشته باشد.";
 for(const x of value.checks)if(!["دریافتی","پرداختی"].includes(x.type))return "نوع یکی از چک‌ها معتبر نیست.";
 return "";
}
function load(){
 try{
  const raw=localStorage.getItem(KEY);if(!raw)return emptyDatabase();
  const saved=JSON.parse(raw);
  if(!saved||typeof saved!=="object"||Array.isArray(saved))throw new Error("ساختار داده ذخیره‌شده نامعتبر است");
  if(!Array.isArray(saved.purchasePayments))saved.purchasePayments=[];
  if(!Array.isArray(saved.daily))saved.daily=[];
  if(JSON.stringify(saved)===JSON.stringify(testSeed)){
   const clean=emptyDatabase();localStorage.setItem(KEY,JSON.stringify(clean));return clean;
  }
  const error=validateDatabase(saved);if(error)throw new Error(error);
  return saved;
 }catch(e){
  try{const raw=localStorage.getItem(KEY);if(raw)localStorage.setItem(KEY+"_recovery_"+Date.now(),raw)}catch(_){saveBlocked=true}
  window.addEventListener("DOMContentLoaded",()=>alert("اطلاعات ذخیره‌شده قابل‌استفاده نیست. نسخه بازیابی اضطراری حفظ شده؛ قبل از ادامه، پشتیبان را بررسی کنید."),{once:true});
  return emptyDatabase();
 }
}
function save(nextDb=db){
 if(saveBlocked){alert("ذخیره متوقف شد: اطلاعات قبلی خوانده نشد و نسخه اضطراری هم ساخته نشد. داده‌های مرورگر را پاک نکنید.");return false;}
 if(cloudMode==="cloud"&&["worker","viewer"].includes(cloudRole)){alert(cloudRole==="worker"?"حساب نیروی کار فقط دسترسی مشاهده دارد.":"حساب مشاهده‌گر اجازه تغییر اطلاعات را ندارد.");return false;}
 const error=validateDatabase(nextDb);if(error){alert("ذخیره انجام نشد: "+error);return false;}
 try{localStorage.setItem(KEY,JSON.stringify(nextDb));
  if(cloudMode==="cloud"&&cloudSession){cloudDirty=true;if(typeof navigator!=="undefined"&&navigator.onLine)setTimeout(()=>{if(cloudDirty&&cloudSession)cloudPushState()},1200);}
  const status=document.getElementById("syncState");if(status)status.textContent=cloudMode==="cloud"?(cloudDirty?"● تغییرات محلی؛ در انتظار همگام‌سازی":"● متصل به ابر"):"● ذخیره محلی";
  return true;
 }catch(e){alert("ذخیره‌سازی ناموفق بود. حافظه مرورگر ممکن است پر یا غیرفعال باشد؛ اطلاعات فعلی در صفحه حفظ شده است.");return false;}
}
const money0=n=>new Intl.NumberFormat("fa-IR").format(Math.round(Number(n)||0))+" ریال";
const money=v=>localStorage.getItem('pupak_money_unit')==='toman'?new Intl.NumberFormat('fa-IR').format((Number(v)||0)/10)+' تومان':money0(v);
const MONEY_FIELDS=new Set(["contract","budget","daily","hourly","rate","lump","advance","paid","amount","unitPrice","discount","receive","pay","cost"]);
function normalizeDigits(value){return String(value??"").replace(/[۰-۹]/g,d=>String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))).replace(/[٠-٩]/g,d=>String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));}
function parseNumeric(value){const normalized=normalizeDigits(value).replace(/[٬،,\s]/g,"").replace(/٫/g,".");return normalized===""?0:Number(normalized);}
function formatGroupedInput(input){const raw=normalizeDigits(input.value).replace(/[٬،,\s]/g,"").replace(/[^0-9.\-]/g,"");if(!raw||raw==="-"){input.value=raw;return;}const parts=raw.split(".");const integer=(parts.shift()||"").replace(/\B(?=(\d{3})+(?!\d))/g,",");input.value=integer+(raw.includes(".")?"."+parts.join(""):"");}
const workerByCode=c=>db.workers.find(w=>w.code===c);
const projectByCode=c=>db.projects.find(p=>p.code===c);
function laborCalc(x){const w=workerByCode(x.worker); if(!x.wageType)return 0; if(x.wageType==="روزانه")return (Number(x.days)||0)*(Number(x.rateSnapshot??w?.daily)||0); if(x.wageType==="ساعتی")return (Number(x.hours)||0)*(Number(x.rateSnapshot??w?.hourly)||0); if(["کنتراتی بر اساس مقدار","متری","توافقی بر اساس مقدار"].includes(x.wageType))return (Number(x.unit)||0)*(Number(x.rate)||0); if(["مقطوع","توافقی","کنتراتی مقطوع"].includes(x.wageType))return Number(x.lump)||0; return 0}
function purchaseTotal(x){return Math.max(0,(Number(x.qty)||0)*(Number(x.unitPrice)||0)-(Number(x.discount)||0))}
function purchasePaidTotal(x){return (Number(x.paid)||0)+(db.purchasePayments||[]).filter(p=>p.purchaseId===x.id).reduce((a,p)=>a+(Number(p.amount)||0),0)}
function purchaseBalance(x){return Math.max(0,purchaseTotal(x)-purchasePaidTotal(x))}
function laborBalance(x){const extra=(db.laborPayments||[]).filter(p=>p.laborId===x.id).reduce((a,p)=>a+(Number(p.amount)||0),0);return laborCalc(x)-(Number(x.advance)||0)-(Number(x.paid)||0)-extra}
function latestUnpaidLabor(project,worker){return [...db.labor].reverse().find(l=>l.project===project&&l.worker===worker&&laborBalance(l)>0)}
function transactionNet(x){return (Number(x.receive)||0)-(Number(x.pay)||0)}
// پرداخت‌هایی که از فرم‌های تخصصی ثبت می‌شوند، هم‌زمان در دفتر نقدی ثبت می‌شوند.
// sourceType/sourceId ربط سند نقدی به سند مبنا را مشخص می‌کند و از دوباره‌شماری در گزارش‌ها جلوگیری‌پذیر می‌سازد.
function appendCashEntry(target, project, type, amount, sourceType, sourceId){
 const value=Number(amount)||0;if(value<=0)return;
 let n=1,id;do{id="TX-"+String(n++).padStart(3,"0")}while(target.transactions.some(x=>x.id===id));
 target.transactions.push({id,project,type,receive:0,pay:value,sourceType,sourceId});
}

function showScreen(id){document.querySelectorAll(".screen").forEach(s=>s.classList.remove("active"));document.getElementById(id).classList.add("active");document.querySelectorAll(".nav").forEach(n=>n.classList.toggle("active",n.dataset.screen===id));render()}
document.querySelectorAll(".nav").forEach(n=>n.onclick=()=>showScreen(n.dataset.screen));

function render(){
 renderDashboard();
 document.getElementById("projectsList").innerHTML=db.projects.map(projectHtml).join("")||empty("پروژه‌ای ثبت نشده");
 document.querySelectorAll("#projectsList [data-delete-project]").forEach(button=>button.onclick=()=>deleteRecord("projects",button.dataset.deleteProject));
 document.getElementById("recentOps").innerHTML=[
  ...db.daily.map(x=>({t:"ثبت روزانه",d:x.desc,p:x.project})),
  ...db.purchases.map(x=>({t:"خرید",d:x.item,p:x.project})),
  ...db.transactions.map(x=>({t:"گردش مالی",d:x.type,p:x.project}))
 ].slice(-8).reverse().map(x=>`<div class="row"><div><strong>${escapeHtml(x.t)}</strong><br><small>${escapeHtml(x.d||"")}</small></div><small>${escapeHtml(x.p||"")}</small></div>`).join("")||empty("هنوز ثبت عملیاتی ندارید");
 document.getElementById("invoiceList").innerHTML=[...db.purchases.map(x=>({id:x.id,label:`${x.vendor||"فروشنده ثبت نشده"} · ${x.item||"فاکتور"}`,project:x.project,file:x.invoiceImage,fileName:x.invoiceImageName,fileType:x.invoiceImageType,kind:"فاکتور"})),...db.transactions.filter(x=>x.receiptFile).map(x=>({id:x.id,label:x.type||"تراکنش",project:x.project,file:x.receiptFile,fileName:x.receiptFileName,fileType:x.receiptFileType,kind:"رسید تراکنش"})),...db.laborPayments.filter(x=>x.attachment).map(x=>({id:x.id,label:`پرداخت به ${workerByCode(db.labor.find(l=>l.id===x.laborId)?.worker)?.name||"نیرو"}`,project:db.labor.find(l=>l.id===x.laborId)?.project,file:x.attachment,fileName:x.attachmentName,fileType:x.attachmentType,kind:"پیوست پرداخت نیرو"}))].reverse().map(x=>`<div class="row"><div><strong>${escapeHtml(x.kind)} ${escapeHtml(x.id)} · ${escapeHtml(x.label)}</strong><br><small>${escapeHtml(projectLabel(x.project))}${x.fileName?" · "+escapeHtml(x.fileName):""}</small></div>${x.file?`<button type="button" onclick="openAttachment('${escapeHtml(x.kind)}','${escapeHtml(x.id)}')">نمایش / دریافت</button>`:`<small>بدون پیوست</small>`}</div>`).join("")||empty("فاکتور یا رسید پیوست‌شده‌ای ثبت نشده است.");
 renderRecords(); renderReports(); runTests();
}
function escapeHtml(value){return String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]))}
function empty(t){return `<div class="muted">${escapeHtml(t)}</div>`}
function projectLabel(code){const p=db.projects.find(x=>x.code===code);return p?`${p.code} — ${p.location||"محل ثبت نشده"}`:code}
function viewInvoiceImage(id){const x=db.purchases.find(p=>p.id===id);if(!x||!x.invoiceImage){alert("تصویر این فاکتور ذخیره نشده است.");return;}document.getElementById("modalTitle").textContent="تصویر فاکتور "+x.id;document.getElementById("dataForm").innerHTML=`<img src="${escapeHtml(x.invoiceImage)}" alt="تصویر فاکتور" style="display:block;max-width:100%;max-height:70vh;margin:12px auto;border-radius:10px"><div class="form-actions"><button type="button" onclick="closeModal()">بستن</button></div>`;document.getElementById("dataForm").onsubmit=e=>e.preventDefault();document.getElementById("modal").classList.remove("hidden")}
function openAttachment(kind,id){let x,field;if(kind==="فاکتور"){x=db.purchases.find(p=>p.id===id);field="invoiceImage";}else if(kind==="پیوست پرداخت نیرو"){x=db.laborPayments.find(p=>p.id===id);field="attachment";}else{x=db.transactions.find(t=>t.id===id);field="receiptFile";}if(!x||!x[field]){alert("فایل پیوست پیدا نشد.");return;}const data=x[field],type=x[field+"Type"]||"image/jpeg",name=x[field+"Name"]||(`${kind}-${id}`+(type==="application/pdf"?".pdf":".jpg"));document.getElementById("modalTitle").textContent=kind+" "+id;const preview=type==="application/pdf"?`<p>فایل PDF رسید آماده است.</p>`:`<img src="${data}" alt="پیوست" style="display:block;max-width:100%;max-height:65vh;margin:12px auto;border-radius:10px">`;document.getElementById("dataForm").innerHTML=`${preview}<div class="form-actions"><a class="primary" style="text-decoration:none;display:inline-block" href="${data}" download="${escapeHtml(name)}">دریافت فایل</a><button type="button" onclick="closeModal()">بستن</button></div>`;document.getElementById("dataForm").onsubmit=e=>e.preventDefault();document.getElementById("modal").classList.remove("hidden");}
function projectHtml(p){return `<div class="project"><div class="row"><h3>${escapeHtml(p.name)}</h3><button type="button" class="danger" data-delete-project="${escapeHtml(p.code)}">حذف پروژه</button></div><div class="meta">${escapeHtml(p.code)} · ${escapeHtml(p.location)} · ${escapeHtml(p.status)}</div><div class="progress"><i style="width:${Math.max(0,Math.min(100,Number(p.progress)||0))}%"></i></div><div class="row"><span>قرارداد</span><strong>${money(p.contract)}</strong></div><div class="row"><span>پیشرفت</span><strong>${Math.max(0,Math.min(100,Number(p.progress)||0))}%</strong></div></div>`}

function auditHistoricalPayments(){
 const rows=[];
 const linked=(type,id)=>db.transactions.some(t=>t.sourceType===type&&String(t.sourceId)===String(id));
 const possible=(project,amount)=>db.transactions.filter(t=>!t.sourceType&&t.project===project&&Number(t.pay)===Number(amount));
 for(const x of db.purchases){const amount=Number(x.paid)||0;if(amount<=0)continue;const candidates=possible(x.project,amount);rows.push({label:`فاکتور ${x.id} · پرداخت ${money(amount)}`,status:linked("purchase",x.id)?"متصل به سند":candidates.length===1?`احتمالاً در تراکنش ${candidates[0].id} ثبت شده`:candidates.length>1?"چند تراکنش مشابه؛ نیازمند بررسی":"تراکنش متناظر پیدا نشد",level:linked("purchase",x.id)?"ok":candidates.length===1?"warn":"alert"});}
 for(const x of db.purchasePayments){const value=Number(x.amount)||0;if(value<=0)continue;const invoice=db.purchases.find(p=>p.id===x.purchaseId);const candidates=possible(invoice?.project,value);const isLinked=linked("purchasePayment",x.id);rows.push({label:`پرداخت فروشنده ${x.id} · ${money(value)}`,status:isLinked?"متصل به سند":candidates.length===1?`احتمالاً در تراکنش ${candidates[0].id} ثبت شده`:candidates.length>1?"چند تراکنش مشابه؛ نیازمند بررسی":"تراکنش متناظر پیدا نشد",level:isLinked?"ok":candidates.length===1?"warn":"alert"});}
 for(const x of db.labor){for(const [label,amount,sourceType] of [["علی‌الحساب",x.advance,"labor-advance"],["پرداخت اولیه",x.paid,"labor-paid"]]){const value=Number(amount)||0;if(value<=0)continue;const candidates=possible(x.project,value),isLinked=linked(sourceType,x.id);rows.push({label:`کارکرد ${x.id} · ${label} ${money(value)}`,status:isLinked?"متصل به سند":candidates.length===1?`احتمالاً در تراکنش ${candidates[0].id} ثبت شده`:candidates.length>1?"چند تراکنش مشابه؛ نیازمند بررسی":"تراکنش متناظر پیدا نشد",level:isLinked?"ok":candidates.length===1?"warn":"alert"});}}
 for(const x of db.laborPayments){const value=Number(x.amount)||0;if(value<=0)continue;const candidates=possible(db.labor.find(l=>l.id===x.laborId)?.project,value);rows.push({label:`پرداخت نیروی ${x.id} · ${money(value)}`,status:linked("laborPayment",x.id)?"متصل به سند":candidates.length===1?`احتمالاً در تراکنش ${candidates[0].id} ثبت شده`:candidates.length>1?"چند تراکنش مشابه؛ نیازمند بررسی":"تراکنش متناظر پیدا نشد",level:linked("laborPayment",x.id)?"ok":candidates.length===1?"warn":"alert"});}
 for(const x of db.labor){const balance=laborBalance(x);if(balance<0)rows.push({label:`کارکرد ${x.id} · اضافه‌پرداخت ${money(-balance)}`,status:"مجموع مساعده و پرداخت‌ها از دستمزد بیشتر است؛ بررسی و اصلاح لازم است.",level:"alert"});}
 return rows;
}
const KINDS=[
 ["projects","پروژه‌ها","code",x=>x.name],["workers","نیروها","code",x=>x.name],
 ["labor","کارکردها","id",x=>`${workerByCode(x.worker)?.name||x.worker}، ${x.wageType}، ${money(laborCalc(x))}`],
 ["laborPayments","پرداخت به نیرو","id",x=>money(x.amount)],
 ["purchases","فاکتورها","id",x=>`${x.item}، ${money(purchaseTotal(x))}`],
 ["purchasePayments","پرداخت به فروشنده","id",x=>`${x.purchaseId}، ${money(x.amount)}`],
 ["expenses","هزینه‌ها","id",x=>`${x.category}، ${money(x.amount)}`],
 ["transactions","صندوق و بانک","id",x=>`${x.type}، ${money(x.receive||x.pay)}`],
 ["checks","چک‌ها","id",x=>`${x.type} ${x.number}، ${money(x.amount)}، سررسید ${x.due}`],
 ["daily","ثبت‌های روزانه","id",x=>x.desc||x.entryType||""]
];
const openKinds=new Set();
function renderRecords(){
 const box=document.getElementById("allRecords");
 box.innerHTML=KINDS.map(([key,title,idKey,text])=>`<details data-kind="${key}" ${openKinds.has(key)?"open":""}><summary style="padding:10px 0;cursor:pointer">${title} (${db[key].length})</summary>${db[key].map(x=>`<div class="row"><div><strong>${escapeHtml(x[idKey])}</strong><br><small>${escapeHtml(text(x))}</small></div><button type="button" data-kind="${key}" data-id="${escapeHtml(x[idKey])}" onclick="deleteRecord(this.dataset.kind,this.dataset.id)">حذف</button></div>`).join("")}</details>`).join("");
 box.querySelectorAll?.("details").forEach(d=>d.ontoggle=()=>d.open?openKinds.add(d.dataset.kind):openKinds.delete(d.dataset.kind));
}
// حذف رکورد همراه با سندهای وابسته به آن
function removeFrom(next,key,id){
 const idKey=key==="projects"||key==="workers"?"code":"id";
 const rec=next[key].find(x=>x[idKey]===id);if(!rec)return "رکورد پیدا نشد.";
 if(key==="projects"&&["labor","purchases","expenses","transactions","checks","daily"].some(k=>next[k].some(x=>x.project===id)))return "این پروژه رکورد وابسته دارد؛ ابتدا آن‌ها را حذف کنید.";
 if(key==="workers"&&next.labor.some(x=>x.worker===id))return "برای این نیرو کارکرد ثبت شده است؛ ابتدا کارکردها را حذف کنید.";
 if(key==="transactions"&&rec.sourceType)return "این سند خودکار است؛ رکورد اصلی (فاکتور، کارکرد یا پرداخت) را حذف کنید.";
 const dropCash=(types,sid)=>{next.transactions=next.transactions.filter(t=>!(types.includes(t.sourceType)&&t.sourceId===sid));};
 if(key==="labor"){next.laborPayments.filter(p=>p.laborId===id).forEach(p=>dropCash(["laborPayment"],p.id));next.laborPayments=next.laborPayments.filter(p=>p.laborId!==id);dropCash(["labor-advance","labor-paid"],id);}
 if(key==="purchases"){next.purchasePayments.filter(p=>p.purchaseId===id).forEach(p=>dropCash(["purchasePayment"],p.id));next.purchasePayments=next.purchasePayments.filter(p=>p.purchaseId!==id);dropCash(["purchase"],id);}
 if(key==="laborPayments")dropCash(["laborPayment"],id);
 if(key==="purchasePayments")dropCash(["purchasePayment"],id);
 next[key]=next[key].filter(x=>x[idKey]!==id);
 next.daily.forEach(d=>{if(d.linkedId===id)delete d.linkedId;});
 return "";
}
function deleteRecord(key,id){
 const message=key==="projects"?`پروژه ${id} حذف شود؟ اگر رکورد وابسته داشته باشد، حذف انجام نمی‌شود؛ ابتدا آن رکوردها را جداگانه حذف کنید.`:`رکورد ${id} و سندهای وابسته به آن حذف شود؟ این کار برگشت‌پذیر نیست.`;
 if(!confirm(message))return;
 const next=cloneData(db),error=removeFrom(next,key,id);
 if(error){alert(error);return;}
 if(!save(next))return;db=next;render();
}
function renderDashboard(){
 const sum=(arr,f)=>arr.reduce((a,x)=>a+(Number(f(x))||0),0);
 const fa=n=>new Intl.NumberFormat("fa-IR").format(n);
 const received=sum(db.transactions,x=>x.receive),paid=sum(db.transactions,x=>x.pay);
 const facts=[["جمع قراردادها",sum(db.projects,p=>p.contract)],["بدهی به فروشندگان",sum(db.purchases,purchaseBalance)],["مانده دستمزد نیروها",sum(db.labor,laborBalance)]];
 const sites=db.projects.map(p=>{
  const mine=arr=>arr.filter(x=>x.project===p.code);
  const cost=sum(mine(db.labor),laborCalc)+sum(mine(db.purchases),purchaseTotal)+sum(mine(db.expenses),x=>x.amount*(x.allocation??100)/100);
  const used=p.budget>0?Math.round(cost/p.budget*100):0,done=Math.round(p.progress||0);
  const meter=(label,v,cls)=>`<div class="meter ${cls}">${label}<span><i style="width:${Math.min(100,v)}%"></i></span><b>${fa(v)}٪</b></div>`;
  const warn=used>100?"هزینه از بودجه بیشتر شده است.":used>done+10?"مصرف بودجه از پیشرفت کار جلوتر است.":"";
  return `<div class="site"><h3>${escapeHtml(p.name)}</h3><small class="muted">${escapeHtml(p.location||"محل ثبت نشده")}، هزینه ${money(cost)}</small>${meter("پیشرفت کار",done,"")}${meter("مصرف بودجه",used,used>100?"cost over":"cost")}${warn?`<p class="warn">⚠ ${warn}</p>`:""}</div>`;
 }).join("");
 const due=x=>normalizeDigits(x.due).split("/").map(v=>v.padStart(2,"0")).join("/");
 const checks=db.checks.filter(c=>c.status==="در جریان").sort((a,b)=>due(a).localeCompare(due(b))).slice(0,5);
 document.getElementById("dash").innerHTML=`<div class="cash">خالص نقدی<b>${money(received-paid)}</b><div class="flow"><span>دریافت: ${money(received)}</span><span>پرداخت: ${money(paid)}</span></div></div>
 <div class="facts">${facts.map(f=>`<div>${f[0]}<strong>${money(f[1])}</strong></div>`).join("")}</div>
 <h2>پروژه‌ها</h2>${sites||empty("هنوز پروژه‌ای نیست. با «پروژه جدید» شروع کنید.")}
 <div class="panel"><h2>چک‌های پیش رو</h2>${checks.map(c=>`<div class="row"><div><strong>چک ${escapeHtml(c.type)} ${escapeHtml(c.number)}</strong><br><small>سررسید ${escapeHtml(c.due)}</small></div><strong>${money(c.amount)}</strong></div>`).join("")||empty("چک در جریانی ثبت نشده است.")}</div>`;
}
function renderReports(){
 const labor=db.labor.reduce((a,x)=>a+laborCalc(x),0), debtLabor=db.labor.reduce((a,x)=>a+laborBalance(x),0);
 const purchases=db.purchases.reduce((a,x)=>a+purchaseTotal(x),0), debtPurchase=db.purchases.reduce((a,x)=>a+purchaseBalance(x),0);
 const expenses=db.expenses.reduce((a,x)=>a+(x.amount||0)*(x.allocation==null?1:x.allocation/100),0);
 const audit=auditHistoricalPayments(), unresolved=audit.filter(x=>x.level!=="ok").length;
 document.getElementById("reportCards").innerHTML=[
  ["دستمزد محاسبه‌شده",labor],["مانده بدهی نیروها",debtLabor],["جمع فاکتورها",purchases],["بدهی فروشندگان",debtPurchase],["هزینه تخصیص‌یافته",expenses],["خالص دفتر نقدی",db.transactions.reduce((a,x)=>a+transactionNet(x),0)]
 ].map(x=>`<div class="report"><h3>${x[0]}</h3><strong>${money(x[1])}</strong></div>`).join("")+`<div class="report" style="grid-column:1/-1"><h3>تطبیق سوابق پرداخت قدیمی</h3><strong>${unresolved} مورد نیازمند بررسی از ${audit.length} سابقه</strong><div class="muted">این بررسی فقط هشدار می‌دهد و هیچ سند یا مانده‌ای را خودکار تغییر نمی‌دهد.</div>${audit.map(x=>`<div class="row"><span>${escapeHtml(x.label)}</span><small>${escapeHtml(x.status)}</small></div>`).join("")||'<div class="muted">پرداخت قدیمی برای تطبیق وجود ندارد.</div>'}</div>`;
}
function reportRows(){return [
 ["پروژه‌ها",["کد پروژه","نام پروژه","محل","کارفرما","مبلغ قرارداد (ریال)","بودجه (ریال)","پیشرفت (%)"],db.projects.map(p=>[p.code,p.name,p.location,p.client,p.contract,p.budget,p.progress])],
 ["کارکرد نیروها",["کد کارکرد","نیرو","پروژه","نوع دستمزد","مقدار/متراژ","نرخ واحد (ریال)","دستمزد (ریال)","مانده (ریال)"],db.labor.map(x=>[x.id,workerByCode(x.worker)?.name||x.worker,projectLabel(x.project),x.wageType,x.unit||x.days||x.hours||0,x.rate||x.rateSnapshot||0,laborCalc(x),laborBalance(x)])],
 ["فاکتورها",["کد فاکتور","فروشنده","شرح","پروژه","مقدار","نرخ واحد (ریال)","تخفیف (ریال)","جمع خالص (ریال)","پرداخت‌شده (ریال)","مانده (ریال)"],db.purchases.map(x=>[x.id,x.vendor,x.item,projectLabel(x.project),x.qty,x.unitPrice,x.discount,purchaseTotal(x),purchasePaidTotal(x),purchaseBalance(x)])],
 ["تراکنش‌ها",["کد تراکنش","شرح","پروژه","دریافت (ریال)","پرداخت (ریال)","نوع پیوست","نام فایل پیوست"],db.transactions.map(x=>[x.id,x.type,projectLabel(x.project),x.receive||0,x.pay||0,x.receiptFileType||"",x.receiptFileName||""])],
 ["هزینه‌ها",["کد هزینه","دسته","پروژه","مبلغ (ریال)","تخصیص (%)"],db.expenses.map(x=>[x.id,x.category,projectLabel(x.project),x.amount,x.allocation??100])],
 ["پرداخت نیرو",["کد پرداخت","کد کارکرد","نیرو","مبلغ (ریال)","تاریخ","شرح"],db.laborPayments.map(x=>[x.id,x.laborId,workerByCode(db.labor.find(l=>l.id===x.laborId)?.worker)?.name||"",x.amount,x.date||"",x.note||""])],
 ["پرداخت فروشنده",["کد پرداخت","کد فاکتور","مبلغ (ریال)","تاریخ","شرح"],db.purchasePayments.map(x=>[x.id,x.purchaseId,x.amount,x.date||"",x.note||""])]
 ];}
function exportReportExcel(){const esc=v=>String(v??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");const sheets=reportRows().map(([name,heads,rows])=>`<h2>${esc(name)}</h2><table border="1"><thead><tr>${heads.map(h=>`<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(v=>`<td>${esc(v)}</td>`).join("")}</tr>`).join("")}</tbody></table>`).join("<br>");const html=`<html><head><meta charset="utf-8"></head><body dir="rtl"><h1>گزارش مدیریت پیمانکاری Pupak 401</h1><p>تاریخ خروجی: ${new Date().toLocaleString("fa-IR")}</p>${sheets}</body></html>`;const blob=new Blob(["﻿",html],{type:"application/vnd.ms-excel;charset=utf-8"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="گزارش-مدیریت-پیمانکاری.xls";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);}
function exportReportPDF(){const tables=reportRows().map(([name,heads,rows])=>`<section><h2>${name}</h2><table><thead><tr>${heads.map(h=>`<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(v=>`<td>${escapeHtml(v)}</td>`).join("")}</tr>`).join("")}</tbody></table></section>`).join("");const w=window.open("","_blank");if(!w){alert("مرورگر پنجره گزارش را مسدود کرد؛ اجازه بازشدن پنجره را بدهید و دوباره تلاش کنید.");return;}w.document.write(`<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><title>گزارش Pupak 401</title><style>body{font-family:Tahoma,Arial,sans-serif;padding:20px;color:#102b50}h1{font-size:20px}h2{font-size:16px;margin-top:24px}table{border-collapse:collapse;width:100%;font-size:10px}th,td{border:1px solid #aaa;padding:6px;text-align:right;overflow-wrap:anywhere}th{background:#e8eef7}section{break-inside:avoid}@page{size:A4 landscape;margin:12mm}@media print{button{display:none}}</style></head><body><h1>گزارش مدیریت پیمانکاری Pupak 401</h1><p>تاریخ خروجی: ${new Date().toLocaleString("fa-IR")}</p>${tables}<button onclick="window.print()">چاپ / ذخیره PDF</button><script>window.onload=()=>setTimeout(()=>window.print(),300)<\/script></body></html>`);w.document.close();}
function runTests(){
 const originalDb=db, rows=[];
 const testDb=cloneData(testSeed);testDb.labor=[];testDb.laborPayments=[];testDb.purchases=[];testDb.transactions=[];db=testDb;
 const add=(name,actual,expected)=>rows.push({name,actual,expected,ok:Object.is(actual,expected)});
 try{
  const cases=[
   {id:"T1",project:"P-001",worker:"W-001",wageType:"روزانه",days:4,hours:0,unit:0,lump:0,advance:2000000,paid:10000000,rateSnapshot:4500000,expected:6000000},
   {id:"T2",project:"P-002",worker:"W-002",wageType:"ساعتی",days:0,hours:32,unit:0,lump:0,advance:3000000,paid:8000000,rateSnapshot:650000,expected:9800000},
   {id:"T3",project:"P-001",worker:"W-001",wageType:"مقطوع",days:0,hours:0,unit:0,lump:40000000,advance:5000000,paid:25000000,expected:10000000},
   {id:"T4",project:"P-001",worker:"W-001",wageType:"کنتراتی بر اساس مقدار",days:0,hours:0,unit:300,rate:180000,lump:0,advance:8000000,paid:20000000,expected:26000000},
   {id:"T5",project:"P-001",worker:"W-001",wageType:"متری",days:0,hours:0,unit:100,rate:250000,lump:0,advance:0,paid:0,expected:25000000},
   {id:"T6",project:"P-001",worker:"W-001",wageType:"توافقی",days:0,hours:0,unit:0,rate:0,lump:35000000,advance:0,paid:0,expected:35000000}
  ];
  testDb.labor=cases;for(const x of cases)add(`دستمزد/مانده ${x.id}`,laborBalance(x),x.expected);
  testDb.labor=[{id:"L-OLD",project:"P-001",worker:"W-001",wageType:"متری",unit:10,rate:100000,advance:0,paid:0},{id:"L-NEW",project:"P-001",worker:"W-001",wageType:"متری",unit:20,rate:100000,advance:0,paid:0}];add("انتخاب آخرین کارکرد دارای مانده",latestUnpaidLabor("P-001","W-001")?.id,"L-NEW");
  add("جمع خالص فاکتور نمونه",purchaseTotal({qty:100,unitPrice:1200000,discount:2000000}),118000000);
  add("خالص دریافت دفتر نقدی",transactionNet({receive:300000000,pay:0}),300000000);
  const before=testDb.transactions.length;appendCashEntry(testDb,"P-001","آزمون پرداخت",70000000,"purchase","TEST-1");add("ثبت سند نقدی مرتبط",testDb.transactions.length,before+1);add("مبلغ سند نقدی",testDb.transactions.at(-1).pay,70000000);
  const valid=cloneData(testSeed);add("اعتبارسنجی داده آزمون",validateDatabase(valid),"");
  add("شروع برنامه بدون پروژه نمونه",emptyDatabase().projects.length,0);
  const projectWithRecords=cloneData(testSeed);add("جلوگیری از حذف پروژه دارای رکورد",Boolean(removeFrom(projectWithRecords,"projects","P-001")),true);
  const standaloneProject=emptyDatabase();standaloneProject.projects.push({code:"P-TEST",name:"پروژه آزمون"});add("حذف پروژه بدون رکورد وابسته",removeFrom(standaloneProject,"projects","P-TEST"),"");add("تأیید حذف پروژه مستقل",standaloneProject.projects.length,0);
  const bad=cloneData(testSeed);bad.projects.push(cloneData(bad.projects[0]));add("رد کد تکراری پروژه",Boolean(validateDatabase(bad)),true);
  const badTx=cloneData(testSeed);badTx.transactions.push({id:"TX-TEST",project:"P-001",type:"نامعتبر",receive:100,pay:100});add("رد تراکنش دوطرفه",Boolean(validateDatabase(badTx)),true);
  const badDiscount=cloneData(testSeed);badDiscount.purchases[0].discount=999999999;add("رد تخفیف بیش از مبلغ فاکتور",Boolean(validateDatabase(badDiscount)),true);
  const invoice={id:"INV-T",project:"P-001",qty:10,unitPrice:1000000,discount:0,paid:2000000};testDb.purchases=[invoice];testDb.purchasePayments=[];testDb.transactions=[];add("مانده فاکتور پس از پیش‌پرداخت",purchaseBalance(invoice),8000000);testDb.purchasePayments.push({id:"PP-T1",purchaseId:"INV-T",amount:3000000});add("مانده پس از پرداخت مرحله اول",purchaseBalance(invoice),5000000);testDb.purchasePayments.push({id:"PP-T2",purchaseId:"INV-T",amount:5000000});add("تسویه کامل فاکتور",purchaseBalance(invoice),0);appendCashEntry(testDb,"P-001","پرداخت فروشنده","3000000","purchasePayment","PP-T1");add("پیوند پرداخت فروشنده به دفتر نقدی",testDb.transactions[0].sourceId,"PP-T1");add("مبلغ پرداخت فروشنده در دفتر نقدی",testDb.transactions[0].pay,3000000);add("تشخیص تلاش برای پرداخت بیش از مانده",3000000>purchaseBalance(invoice),true);
  const overpaid=cloneData(testSeed);overpaid.purchasePayments=[{id:"PP-OVER",purchaseId:"INV-001",amount:9999999999}];add("رد پشتیبان با پرداخت مرحله‌ای بیش از مبلغ فاکتور",Boolean(validateDatabase(overpaid)),true);
  const laborOverpaid=cloneData(testSeed);laborOverpaid.labor=[{id:"L-OVER",project:"P-001",worker:"W-001",wageType:"متری",unit:10,rate:100000,advance:0,paid:0}];laborOverpaid.laborPayments=[{id:"LP-OVER",laborId:"L-OVER",amount:1000001}];add("رد پشتیبان با اضافه‌پرداخت دستمزد نیرو",Boolean(validateDatabase(laborOverpaid)),true);
  const badExpense=cloneData(testSeed);badExpense.expenses.push({id:"C-ZERO",project:"P-001",amount:0,allocation:100});add("رد هزینه با مبلغ صفر",Boolean(validateDatabase(badExpense)),true);
  const badInvoice=cloneData(testSeed);badInvoice.purchases.push({id:"INV-ZERO",project:"P-001",qty:0,unitPrice:100,discount:0,paid:0});add("رد فاکتور با مقدار صفر",Boolean(validateDatabase(badInvoice)),true);
  const migrated=cloneData(testSeed);delete migrated.purchasePayments;add("مهاجرت داده قدیمی بدون آرایه پرداخت فروشنده",Array.isArray((()=>{if(!Array.isArray(migrated.purchasePayments))migrated.purchasePayments=[];return migrated.purchasePayments})()),true);add("اعتبارسنجی ساختار پس از مهاجرت",validateDatabase(migrated),"");
 }catch(e){rows.push({name:"اجرای آزمون‌ها",actual:String(e),expected:"بدون خطا",ok:false});}
 finally{db=originalDb;}
 const html=rows.map(x=>`<div class="row"><div>${escapeHtml(x.name)}<br><small>نتیجه: ${escapeHtml(String(x.actual))} · انتظار: ${escapeHtml(String(x.expected))}</small></div><strong>${x.ok?"قبول":"خطا"}</strong></div>`).join("");
 const audit=auditHistoricalPayments();const auditHtml=`<div class="row"><div><strong>تطبیق سوابق قدیمی</strong><br><small>این بخش هشدار تطبیقی است و آزمون قبولی/ردی نیست.</small></div><strong>${audit.filter(x=>x.level!=="ok").length} مورد بررسی</strong></div>`;
 const all=rows.every(x=>x.ok);
 const dashboardTests=document.getElementById("testSummary");if(dashboardTests)dashboardTests.innerHTML=html+auditHtml;
 const settingsTests=document.getElementById("allTests");if(settingsTests)settingsTests.innerHTML=html+auditHtml;
 const b=document.getElementById("testBadge"); if(b)b.textContent=all?`${rows.length} آزمون واقعی توابع قبول`:`${rows.filter(x=>x.ok).length}/${rows.length} آزمون قبول`; if(b)b.classList.toggle("fail",!all);
}

const forms={
 project:{title:"پروژه جدید",fields:[["code","کد پروژه","text"],["name","نام پروژه","text"],["client","کارفرما","text"],["location","محل پروژه","text"],["contract","مبلغ قرارداد (ریال)","number"],["budget","بودجه مصوب (ریال)","number"],["progress","پیشرفت (%)","number"]],target:"projects"},
 worker:{title:"نیروی جدید",fields:[["code","کد نیرو","text"],["name","نام و نام خانوادگی","text"],["daily","نرخ روزانه (ریال)","number"],["hourly","نرخ ساعتی (ریال)","number"]],target:"workers"},
 labor:{title:"ثبت کارکرد و دستمزد نیرو",fields:[["id","کد کارکرد (مثلاً L-003)","text"],["project","پروژه و محل اجرا","select"],["worker","نیروی کار","select"],["wageType","نوع کارکرد","select"],["days","تعداد روز","number"],["hours","تعداد ساعت","number"],["unit","متراژ / مقدار کار","number"],["rate","نرخ هر واحد (ریال)","number"],["lump","مبلغ توافقی / مقطوع (ریال)","number"],["advance","مساعده (ریال)","number"],["paid","پرداخت قبلی (ریال)","number"]],target:"labor"},
 laborPayment:{title:"ثبت پرداخت به نیروی کار",fields:[["project","پروژه و محل اجرا","select"],["worker","انتخاب نیروی کار","select"],["amount","مبلغ پرداخت (ریال)","number"],["date","تاریخ پرداخت","text"],["note","شرح پرداخت","text"],["laborPaymentAttachmentGallery","سند از گالری (تصویر یا PDF)","file"],["laborPaymentAttachmentCamera","عکس سند با دوربین","file"]],target:"laborPayments"},
 purchasePayment:{title:"ثبت پرداخت به فروشنده",fields:[["purchaseId","کد فاکتور (مثلاً INV-001)","text"],["amount","مبلغ پرداخت (ریال)","number"],["date","تاریخ پرداخت","text"],["note","شرح پرداخت","text"]],target:"purchasePayments"},
 daily:{title:"ثبت روزانه / کارکرد نیرو / فاکتور",fields:[["project","پروژه و محل اجرا","select"],["entryType","نوع ثبت","select"],["date","تاریخ","text"],["desc","شرح عملیات / توضیحات","text"],["workers","تعداد نیرو","number"],["cost","هزینه روز (ریال)","number"],["worker","نیروی کار","select"],["wageType","نوع کارکرد","select"],["days","تعداد روز","number"],["hours","تعداد ساعت","number"],["unit","متراژ / مقدار کار","number"],["rate","نرخ هر واحد (ریال)","number"],["lump","مبلغ توافقی / مقطوع (ریال)","number"],["vendor","نام فروشنده","text"],["item","شرح کالا / خدمت","text"],["qty","تعداد / مقدار فاکتور","number"],["unitPrice","نرخ واحد (ریال)","number"],["discount","تخفیف (ریال)","number"],["paid","پرداخت‌شده (ریال)","number"],["invoiceImage","تصویر یا PDF فاکتور (عکس‌گرفتن یا انتخاب فایل)","file"]],target:"daily"},
 purchase:{title:"خرید / فاکتور",fields:[["project","پروژه و محل اجرا","select"],["vendor","نام فروشنده","text"],["item","شرح کالا/خدمت","text"],["qty","مقدار","number"],["unitPrice","نرخ واحد (ریال)","number"],["discount","تخفیف (ریال)","number"],["paid","پرداخت‌شده (ریال)","number"],["invoiceImage","تصویر یا PDF فاکتور (عکس‌گرفتن یا انتخاب فایل)","file"]],target:"purchases"},
 expense:{title:"هزینه",fields:[["project","کد پروژه","text"],["category","دسته هزینه","text"],["amount","مبلغ (ریال)","number"],["allocation","درصد تخصیص","number"]],target:"expenses"},
 transaction:{title:"صندوق و بانک",fields:[["project","پروژه و محل اجرا","select"],["type","شرح تراکنش (مثلاً دریافت کارفرما)","text"],["receive","دریافت (ریال)","number"],["pay","پرداخت (ریال)","number"],["receiptFile","تصویر یا PDF رسید تراکنش","file"]],target:"transactions"},
 check:{title:"ثبت چک",fields:[["project","کد پروژه","text"],["type","نوع چک","select"],["number","شماره چک","text"],["amount","مبلغ (ریال)","number"],["due","تاریخ سررسید شمسی","text"]],target:"checks"}
};

async function compressInvoiceImage(file){if(!file)return "";if(!file.type.startsWith("image/"))throw new Error("not image");const data=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file)});const img=await new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=reject;im.src=data});const max=1400,scale=Math.min(1,max/Math.max(img.width,img.height));const canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height);return canvas.toDataURL("image/jpeg",0.72)}
function checkWage(d){
 if(d.wageType==="روزانه")return d.days>0?"":"تعداد روز باید بیشتر از صفر باشد.";
 if(d.wageType==="ساعتی")return d.hours>0?"":"تعداد ساعت باید بیشتر از صفر باشد.";
 if(["متری","کنتراتی بر اساس مقدار","توافقی بر اساس مقدار"].includes(d.wageType))return d.unit>0&&d.rate>0?"":"مقدار کار و نرخ هر واحد باید بیشتر از صفر باشد.";
 return d.lump>0?"":"مبلغ توافقی/مقطوع باید بیشتر از صفر باشد.";
}
function openForm(type){
 const f=forms[type]; document.getElementById("modalTitle").textContent=f.title;
 const projectOptions=()=>db.projects.map(p=>`<option value="${escapeHtml(p.code)}">${escapeHtml(p.code)} — ${escapeHtml(p.location||"محل ثبت نشده")} — ${escapeHtml(p.name)}</option>`).join("");
 const selectOptions=(name)=>name==="project"?`<option value="">انتخاب پروژه...</option>`+projectOptions():name==="purchaseId"?`<option value="">انتخاب فاکتور دارای مانده...</option>`+db.purchases.filter(p=>purchaseBalance(p)>0).map(p=>`<option value="${escapeHtml(p.id)}">${escapeHtml(p.id)} — ${escapeHtml(p.vendor||"فروشنده نامشخص")} — ${escapeHtml(projectLabel(p.project))} — مانده ${escapeHtml(money(purchaseBalance(p)))}</option>`).join(""):name==="worker"?`<option value="">انتخاب نیروی کار...</option>`+db.workers.filter(w=>w.status!=="غیرفعال").map(w=>`<option value="${escapeHtml(w.code)}">${escapeHtml(w.code)} — ${escapeHtml(w.name)}</option>`).join(""):name==="laborId"?`<option value="">ابتدا پروژه و نیرو را انتخاب کنید...</option>`+db.labor.map(l=>{const w=workerByCode(l.worker),p=projectByCode(l.project);return `<option value="${escapeHtml(l.id)}" data-project="${escapeHtml(l.project)}" data-worker="${escapeHtml(l.worker)}">${escapeHtml(l.id)} — ${escapeHtml(w?.name||l.worker)} — ${escapeHtml(p?.location||p?.name||l.project)} — مانده ${escapeHtml(money(laborBalance(l)))}</option>`}).join(""):name==="wageType"?["روزانه","ساعتی","متری","کنتراتی بر اساس مقدار","توافقی بر اساس مقدار","توافقی","کنتراتی مقطوع","مقطوع"].map(v=>`<option>${v}</option>`).join(""):name==="type"?["دریافتی","پرداختی"].map(v=>`<option>${v}</option>`).join(""):name==="entryType"?["گزارش روزانه","کارکرد نیروی کار","ثبت فاکتور"].map(v=>`<option>${v}</option>`).join(""):"";
 const renderField=x=>{const name=x[0],isMoney=MONEY_FIELDS.has(name),isProjectCode=type==="project"&&name==="code",isSelect=x[2]==="select"||name==="project"||((name==="worker"||name==="wageType")&&["labor","daily","laborPayment"].includes(type))||(type==="purchasePayment"&&name==="purchaseId"),isFile=x[2]==="file";const group=type==="daily"?(["worker","wageType","days","hours","unit","rate","lump"].includes(name)?"labor":["vendor","item","qty","unitPrice","discount","paid","invoiceImage"].includes(name)?"invoice":"common"):"common";const required=(name==="project"&&type!=="project")||(type==="daily"&&name==="entryType")||(type==="labor"&&["worker","wageType"].includes(name))||(type==="laborPayment"&&name==="worker");let control;if(isSelect)control=(type==="laborPayment"&&name==="worker"?`<input id="workerSearch" type="search" autocomplete="off" placeholder="جستجوی نام یا کد نیرو..." aria-label="جستجوی نیرو" style="margin-bottom:6px">`:"")+`<select id="field-${name}" name="${name}" ${required?"required":""}>${selectOptions(name)}</select>`;else{let attrs=isFile?(name==="receiptFile"?'accept="image/*,application/pdf"':name==="laborPaymentAttachmentCamera"?'accept="image/*" capture="environment"':'accept="image/*,application/pdf"'):isMoney?'inputmode="numeric" autocomplete="off" placeholder="مثلاً 1,250,000 ریال"':x[2]==="number"?'inputmode="decimal" min="0" step="any"':'';if(isProjectCode||(type==="worker"&&name==="code"))attrs+=' placeholder="خالی بگذارید تا خودکار ساخته شود"';control=`<input id="field-${name}" name="${name}" type="${isFile?"file":isMoney?"text":x[2]}" ${attrs} ${required?"required":""}>`;}return `<div class="field" data-group="${group}" data-field="${name}"><label for="field-${name}">${escapeHtml(x[1])}</label>${control}</div>`;};
 document.getElementById("dataForm").innerHTML=(type==="labor"?`<p class="muted" style="margin:8px 0 12px">برای نیروی متری، نوع کارکرد «متری» را انتخاب کنید؛ مبلغ کل به‌صورت متراژ × نرخ هر متر محاسبه می‌شود.</p>`:"")+f.fields.map(renderField).join("")+`<div class="form-actions"><button type="button" onclick="closeModal()">انصراف</button><button class="primary" type="submit">ثبت اطلاعات</button></div>`;
 if(type==="laborPayment"){
  const projectEl=document.getElementById("field-project"),workerEl=document.getElementById("field-worker"),searchEl=document.getElementById("workerSearch");
  const targetNote=document.createElement("p");targetNote.id="laborPaymentTarget";targetNote.className="muted";document.getElementById("dataForm").querySelector(".form-actions").before(targetNote);
  const filterWorkers=()=>{const q=(searchEl.value||"").trim().toLocaleLowerCase();Array.from(workerEl.options).forEach((o,i)=>{if(i===0){o.hidden=false;return;}const w=db.workers.find(x=>x.code===o.value);o.hidden=!!q&&!(`${w?.code||""} ${w?.name||""}`).toLocaleLowerCase().includes(q);});if(workerEl.selectedOptions[0]?.hidden)workerEl.value="";};
  const updateTarget=()=>{const labor=latestUnpaidLabor(projectEl.value,workerEl.value);targetNote.textContent=labor?`این پرداخت به آخرین کارکرد دارای مانده (${labor.id}) وصل می‌شود؛ مانده فعلی ${money(laborBalance(labor))}.`:"برای این نیرو و پروژه کارکردِ دارای مانده ثبت نشده است.";};
  searchEl.addEventListener("input",filterWorkers);projectEl.addEventListener("change",updateTarget);workerEl.addEventListener("change",updateTarget);filterWorkers();updateTarget();
 }
 if(type==="daily"){const refreshGroups=()=>{const mode=document.getElementById("field-entryType").value;document.querySelectorAll("#dataForm [data-group]").forEach(el=>{const g=el.dataset.group;el.style.display=(g==="common"||(g==="labor"&&mode==="کارکرد نیروی کار")||(g==="invoice"&&mode==="ثبت فاکتور"))?"block":"none";el.querySelectorAll("input,select").forEach(inp=>{inp.required=(g==="common"&&["project","entryType"].includes(inp.name))||(g==="labor"&&mode==="کارکرد نیروی کار"&&["worker","wageType"].includes(inp.name))||(g==="invoice"&&mode==="ثبت فاکتور"&&["vendor","item","qty","unitPrice"].includes(inp.name));});});};document.getElementById("field-entryType").addEventListener("change",refreshGroups);refreshGroups();}

 document.getElementById("dataForm").querySelectorAll("input").forEach(input=>{if(MONEY_FIELDS.has(input.name)){input.addEventListener("input",()=>formatGroupedInput(input));}});
 document.getElementById("dataForm").onsubmit=async e=>{
  e.preventDefault();const form=e.target;if(busy||!form.reportValidity())return;
  const data=Object.fromEntries(new FormData(form));
  if(type==="laborPayment")data.laborId=latestUnpaidLabor(data.project,data.worker)?.id||"";
  const attachmentFiles={};for(const field of f.fields){if(field[2]==="file"){attachmentFiles[field[0]]=form.querySelector(`input[name="${field[0]}"]`)?.files?.[0]||null;delete data[field[0]];}}
  for(const field of f.fields){if(field[2]==="number"||MONEY_FIELDS.has(field[0])){data[field[0]]=parseNumeric(data[field[0]]);if(!Number.isFinite(data[field[0]])||data[field[0]]<0){alert("مقادیر عددی باید معتبر و غیرمنفی باشند.");return;}}else if(field[2]!=="file")data[field[0]]=String(data[field[0]]||"").trim();}
  const selectedAttachment=Object.entries(attachmentFiles).filter(([k,v])=>v).slice(0,1)[0];if(selectedAttachment){const [fieldName,file]=selectedAttachment;if(file.size>3*1024*1024){alert("حجم فایل پیوست باید کمتر از ۳ مگابایت باشد.");return;}busy=true;try{let contents,fileName,fileType;if(file.type.startsWith("image/")){contents=await compressInvoiceImage(file);fileName=file.name.replace(/\.[^.]+$/, "")+".jpg";fileType="image/jpeg";}else if(file.type==="application/pdf"){contents=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file)});fileName=file.name;fileType="application/pdf";}else throw new Error("unsupported");if(type==="laborPayment"){data.attachment=contents;data.attachmentName=fileName;data.attachmentType=fileType;}else{data[fieldName]=contents;data[fieldName+"Name"]=fileName;data[fieldName+"Type"]=fileType;}busy=false;}catch(err){busy=false;alert("خواندن فایل پیوست ناموفق بود؛ تصویر یا PDF معتبر انتخاب کنید.");return;}}
  if(type==="daily"){
   const mode=data.entryType;const makeId=(prefix,arr,key="id")=>{let n=1,id;do{id=prefix+String(n++).padStart(3,"0")}while(arr.some(x=>x[key]===id));return id};
   const next=cloneData(db);const dailyRecord={id:makeId("D-",next.daily),project:data.project,date:data.date||"",entryType:mode,desc:data.desc||"",workers:mode==="گزارش روزانه"?data.workers:0,cost:mode==="گزارش روزانه"?data.cost:0};
   if(mode==="کارکرد نیروی کار"){
    if(!workerByCode(data.worker)){alert("نیروی کار را انتخاب کنید.");return;}
    if(["روزانه","ساعتی"].includes(data.wageType)&&((data.wageType==="روزانه"&&data.days<=0)||(data.wageType==="ساعتی"&&data.hours<=0))){alert("تعداد روز یا ساعت باید بیشتر از صفر باشد.");return;}
    if(["متری","کنتراتی بر اساس مقدار","توافقی بر اساس مقدار"].includes(data.wageType)&&(data.unit<=0||data.rate<=0)){alert("مقدار کار و نرخ هر واحد باید بیشتر از صفر باشد.");return;}
    if(["توافقی","کنتراتی مقطوع","مقطوع"].includes(data.wageType)&&data.lump<=0){alert("مبلغ توافقی/مقطوع باید بیشتر از صفر باشد.");return;}
    const l={id:makeId("L-",next.labor),project:data.project,worker:data.worker,wageType:data.wageType,days:data.days||0,hours:data.hours||0,unit:data.unit||0,rate:data.rate||0,lump:data.lump||0,advance:0,paid:0};const w=workerByCode(l.worker);l.rateSnapshot=l.wageType==="روزانه"?Number(w.daily)||0:l.wageType==="ساعتی"?Number(w.hourly)||0:undefined;next.labor.push(l);dailyRecord.linkedId=l.id;
   }else if(mode==="ثبت فاکتور"){
    if(data.qty<=0||data.unitPrice<=0){alert("مقدار و نرخ واحد فاکتور باید بیشتر از صفر باشد.");return;}const gross=data.qty*data.unitPrice;if(data.discount>gross||data.paid>gross-data.discount){alert("تخفیف یا پرداخت از مبلغ فاکتور بیشتر است.");return;}
    const inv={id:makeId("INV-",next.purchases),project:data.project,vendor:data.vendor,item:data.item,qty:data.qty,unitPrice:data.unitPrice,discount:data.discount||0,paid:data.paid||0,invoiceImage:data.invoiceImage||"",invoiceImageName:data.invoiceImageName||"",invoiceImageType:data.invoiceImageType||"",date:data.date||""};next.purchases.push(inv);dailyRecord.linkedId=inv.id;if(inv.paid>0)appendCashEntry(next,inv.project,"پرداخت فاکتور "+inv.id,inv.paid,"purchase",inv.id);
   }
   next.daily.push(dailyRecord);if(!save(next))return;db=next;closeModal();render();alert("ثبت روزانه با موفقیت ذخیره شد.");return;
  }
  if(type==="project"){
   data.code=String(data.code||"").trim().toUpperCase();
   if(!data.code){let n=1;do{data.code="P-"+String(n++).padStart(3,"0")}while(db.projects.some(x=>String(x.code).toUpperCase()===data.code));}
   if(db.projects.some(x=>String(x.code).toUpperCase()===data.code)){alert("کد پروژه تکراری است؛ کد دیگری وارد کنید.");return;}
   if(!data.name||Number(data.progress)>100){alert("نام پروژه الزامی است و پیشرفت باید بین صفر تا ۱۰۰ باشد.");return;}data.status="فعال";
  }
  if(type==="worker"){
   if(!data.code){let n=1;do{data.code="W-"+String(n++).padStart(3,"0")}while(db.workers.some(x=>x.code===data.code));}
   if(db.workers.some(x=>x.code.toLowerCase()===data.code.toLowerCase())){alert("کد نیرو تکراری است.");return;}
   if(!data.name){alert("نام نیرو الزامی است.");return;}data.status="فعال";data.type="روزانه";
  }
  const makeId=(prefix,arr,key="id")=>{let n=1,id;do{id=prefix+String(n++).padStart(3,"0")}while(arr.some(x=>x[key]===id));return id};
  if(type==="labor"){
   if(!workerByCode(data.worker)){alert("کد نیرو پیدا نشد؛ ابتدا نیرو را ثبت کنید.");return;}
   if(!projectByCode(data.project)){alert("کد پروژه پیدا نشد؛ ابتدا پروژه را ثبت کنید.");return;}
   if(!data.id)data.id=makeId("L-",db.labor);if(db.labor.some(x=>x.id===data.id)){alert("کد کارکرد تکراری است.");return;}
   const wageError=checkWage(data);if(wageError){alert(wageError);return;}
   const worker=workerByCode(data.worker);data.rateSnapshot=data.wageType==="روزانه"?Number(worker.daily)||0:data.wageType==="ساعتی"?Number(worker.hourly)||0:undefined;
   if(data.advance+data.paid>laborCalc(data)){alert("مجموع مساعده و پرداخت قبلی از دستمزد محاسبه‌شده بیشتر است. برای ثبت اضافه‌پرداخت، ابتدا باید قابلیت بستانکاری نیرو تعریف شود.");return;}
  }
  if(type==="purchasePayment"){
   const invoice=db.purchases.find(x=>x.id===data.purchaseId);if(!invoice){alert("کد فاکتور پیدا نشد؛ ابتدا فاکتور را ثبت کنید.");return;}
   if(data.amount<=0){alert("مبلغ پرداخت باید بیشتر از صفر باشد.");return;}
   if(data.amount>purchaseBalance(invoice)){alert("مبلغ پرداخت از مانده بدهی فاکتور بیشتر است.");return;}
   data.id=makeId("PP-",db.purchasePayments);
  }
  if(type==="laborPayment"){
   const linkedLabor=db.labor.find(x=>x.id===data.laborId);if(!linkedLabor){alert("برای این نیرو و پروژه کارکردِ دارای مانده ثبت کنید.");return;}if(linkedLabor.project!==data.project||linkedLabor.worker!==data.worker){alert("پروژه و نیروی انتخاب‌شده با آخرین کارکرد دارای مانده مطابقت ندارند.");return;}
   if(data.amount<=0){alert("مبلغ پرداخت باید بیشتر از صفر باشد.");return;}
   if(data.amount>laborBalance(linkedLabor)){alert("مبلغ پرداخت از مانده دستمزد بیشتر است. اضافه‌پرداخت تا زمان تعریف حساب بستانکاری مجاز نیست.");return;}
   data.id=makeId("LP-",db.laborPayments);
  }
  if(["purchase","expense","transaction","check","daily"].includes(type)){
   if(!projectByCode(data.project)){alert("کد پروژه معتبر نیست؛ پروژه را از فهرست پروژه‌های ثبت‌شده انتخاب کنید.");return;}
   const config={purchase:["INV-",db.purchases],expense:["C-",db.expenses],transaction:["TX-",db.transactions],check:["CH-",db.checks],daily:["D-",db.daily]}[type];data.id=makeId(config[0],config[1]);
  }
  if(type==="purchase"){
   const gross=data.qty*data.unitPrice;if(data.discount>gross){alert("تخفیف نمی‌تواند از مبلغ ناخالص فاکتور بیشتر باشد.");return;}
   if(data.paid>gross-data.discount){alert("پرداخت‌شده از مبلغ خالص فاکتور بیشتر است؛ مبلغ را اصلاح کنید.");return;}
  }
  if(type==="expense"&&(data.allocation<0||data.allocation>100)){alert("درصد تخصیص باید بین صفر تا ۱۰۰ باشد.");return;}
  if(type==="transaction"&&((data.receive>0&&data.pay>0)||(data.receive===0&&data.pay===0))){alert("در هر تراکنش فقط دریافت یا پرداخت را وارد کنید؛ یکی از دو مبلغ باید مثبت باشد.");return;}
  if(type==="check"){if(!["دریافتی","پرداختی"].includes(data.type)){alert("نوع چک باید «دریافتی» یا «پرداختی» باشد.");return;}data.status="در جریان";}
  if(type==="daily"&&data.workers<0){alert("تعداد نیرو نمی‌تواند منفی باشد.");return;}
  const next=cloneData(db);
  next[f.target].push(data);
  // ثبت یکپارچه پرداخت: مبالغ پرداختیِ فرم تخصصی، هم‌زمان در دفتر نقدی هم درج می‌شوند.
  // این کار فقط برای رکوردهای جدید انجام می‌شود؛ سوابق قبلی بدون تغییر باقی می‌مانند.
  if(type==="purchase"&&data.paid>0){
   appendCashEntry(next,data.project,"پرداخت فاکتور "+data.id,data.paid,"purchase",data.id);
  }
  if(type==="labor"){
   if(data.advance>0)appendCashEntry(next,data.project,"مساعده نیرو "+data.worker,data.advance,"labor-advance",data.id);
   if(data.paid>0)appendCashEntry(next,data.project,"پرداخت قبلی دستمزد "+data.worker,data.paid,"labor-paid",data.id);
  }
  if(type==="purchasePayment"){
   const invoice=next.purchases.find(x=>x.id===data.purchaseId);
   if(invoice)appendCashEntry(next,invoice.project,"پرداخت به فروشنده فاکتور "+invoice.id,data.amount,"purchasePayment",data.id);
  }
  if(type==="laborPayment"){
   const laborRecord=next.labor.find(x=>x.id===data.laborId);
   if(laborRecord)appendCashEntry(next,laborRecord.project,"پرداخت دستمزد "+laborRecord.worker,data.amount,"laborPayment",data.id);
  }
  if(!save(next))return;db=next;closeModal();render();if(type==="project")alert("پروژه «"+data.name+"» با کد «"+data.code+"» با موفقیت ثبت و ذخیره شد.");
 };
 document.getElementById("modal").classList.remove("hidden");
}
function closeModal(){document.getElementById("modal").classList.add("hidden")}
function exportBackup(){
 const validationError=validateDatabase(db);if(validationError){alert("پشتیبان تهیه نشد؛ ابتدا خطای داده‌ها را برطرف کنید: "+validationError);return;}
 const payload={schemaVersion:1,exportedAt:new Date().toISOString(),data:db};
 const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="پشتیبان-مدیریت-پیمانکاری.json";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function importBackup(e){
 const file=e.target.files&&e.target.files[0];if(!file)return;
 if(file.size>10*1024*1024){alert("حجم فایل پشتیبان بیش از ۱۰ مگابایت است.");e.target.value="";return;}
 const r=new FileReader();r.onload=()=>{
  try{
   const parsed=JSON.parse(r.result);const candidate=parsed&&parsed.data?parsed.data:parsed;
   if(!Array.isArray(candidate.purchasePayments))candidate.purchasePayments=[];
   const error=validateDatabase(candidate);if(error)throw new Error(error);
   const safeCandidate=cloneData(candidate);
   if(!save(safeCandidate))throw new Error("ذخیره اطلاعات بازیابی‌شده انجام نشد؛ داده‌های قبلی حفظ شدند.");
   db=safeCandidate;render();alert("پشتیبان معتبر با موفقیت بازیابی شد.");
  }catch(err){alert("بازیابی انجام نشد: "+(err.message||"فایل پشتیبان معتبر نیست."));}
  finally{e.target.value="";}
 };r.onerror=()=>{alert("خواندن فایل پشتیبان ناموفق بود.");e.target.value=""};r.readAsText(file);
}

const CLOUD_SQL = `create extension if not exists pgcrypto;
create table if not exists public.organizations (id uuid primary key default gen_random_uuid(), name text not null, created_at timestamptz not null default now());
create table if not exists public.profiles (id uuid primary key references auth.users(id) on delete cascade, organization_id uuid references public.organizations(id) on delete cascade, role text not null default 'worker' check (role in ('owner','accountant','worker','viewer')), worker_code text, created_at timestamptz not null default now());
create table if not exists public.app_state (organization_id uuid primary key references public.organizations(id) on delete cascade, state jsonb not null, version bigint not null default 1, updated_at timestamptz not null default now(), updated_by uuid references auth.users(id));
alter table public.organizations enable row level security; alter table public.profiles enable row level security; alter table public.app_state enable row level security;
create or replace function public.my_org_id() returns uuid language sql stable security definer set search_path=public as $$ select organization_id from public.profiles where id=auth.uid() $$;
create or replace function public.my_role() returns text language sql stable security definer set search_path=public as $$ select role from public.profiles where id=auth.uid() $$;
drop policy if exists org_read_member on public.organizations; create policy org_read_member on public.organizations for select to authenticated using (id=public.my_org_id());
drop policy if exists profile_read_org on public.profiles; create policy profile_read_org on public.profiles for select to authenticated using (organization_id=public.my_org_id());
drop policy if exists state_read_member on public.app_state; create policy state_read_member on public.app_state for select to authenticated using (organization_id=public.my_org_id() and public.my_role() in ('owner','accountant')); 
drop policy if exists state_insert_admin on public.app_state; create policy state_insert_admin on public.app_state for insert to authenticated with check (organization_id=public.my_org_id() and public.my_role() in ('owner','accountant'));
drop policy if exists state_update_admin on public.app_state; create policy state_update_admin on public.app_state for update to authenticated using (organization_id=public.my_org_id() and public.my_role() in ('owner','accountant')) with check (organization_id=public.my_org_id() and public.my_role() in ('owner','accountant'));
create or replace function public.get_app_state() returns jsonb language plpgsql stable security definer set search_path=public as $$ declare s jsonb; r text; wc text; assigned jsonb; begin select state into s from public.app_state where organization_id=public.my_org_id(); if s is null then return null; end if; r:=public.my_role(); if r in ('owner','accountant','viewer') then if r='viewer' then return jsonb_build_object('projects',coalesce(s->'projects','[]'::jsonb),'workers','[]'::jsonb,'labor','[]'::jsonb,'purchases','[]'::jsonb,'expenses','[]'::jsonb,'transactions','[]'::jsonb,'checks','[]'::jsonb,'laborPayments','[]'::jsonb,'purchasePayments','[]'::jsonb,'daily','[]'::jsonb); end if; return s; end if; select worker_code into wc from public.profiles where id=auth.uid(); select coalesce(jsonb_agg(p),'[]'::jsonb) into assigned from jsonb_array_elements(coalesce(s->'projects','[]'::jsonb)) p where p->>'code' in (select distinct l->>'project' from jsonb_array_elements(coalesce(s->'labor','[]'::jsonb)) l where l->>'worker'=wc); return jsonb_build_object('projects',assigned,'workers',coalesce((select jsonb_agg(w) from jsonb_array_elements(coalesce(s->'workers','[]'::jsonb)) w where w->>'code'=wc),'[]'::jsonb),'labor',coalesce((select jsonb_agg(l) from jsonb_array_elements(coalesce(s->'labor','[]'::jsonb)) l where l->>'worker'=wc),'[]'::jsonb),'laborPayments',coalesce((select jsonb_agg(lp) from jsonb_array_elements(coalesce(s->'laborPayments','[]'::jsonb)) lp where lp->>'laborId' in (select l->>'id' from jsonb_array_elements(coalesce(s->'labor','[]'::jsonb)) l where l->>'worker'=wc)),'[]'::jsonb),'purchases','[]'::jsonb,'expenses','[]'::jsonb,'transactions','[]'::jsonb,'checks','[]'::jsonb,'purchasePayments','[]'::jsonb,'daily','[]'::jsonb); end $$;
create or replace function public.save_app_state(p_expected_version bigint, p_state jsonb) returns bigint language plpgsql security definer set search_path=public as $$ declare current_version bigint; begin if public.my_role() not in ('owner','accountant') then raise exception 'permission denied'; end if; select version into current_version from public.app_state where organization_id=public.my_org_id() for update; if current_version is null then if p_expected_version not in (0,1) then raise exception 'version_conflict'; end if; insert into public.app_state(organization_id,state,version,updated_by) values(public.my_org_id(),p_state,1,auth.uid()); return 1; end if; if current_version<>p_expected_version then raise exception 'version_conflict'; end if; update public.app_state set state=p_state, version=current_version+1, updated_at=now(), updated_by=auth.uid() where organization_id=public.my_org_id(); return current_version+1; end $$;
revoke all on function public.get_app_state() from public; grant execute on function public.get_app_state() to authenticated; revoke all on function public.save_app_state(bigint,jsonb) from public; grant execute on function public.save_app_state(bigint,jsonb) to authenticated;
-- Bootstrap: create an organization and owner profile for the first user; review the organization name before production.
create or replace function public.bootstrap_new_user() returns trigger language plpgsql security definer set search_path=public as $$ declare oid uuid; begin insert into public.organizations(name) values(coalesce(new.raw_user_meta_data->>'organization_name',split_part(new.email,'@',1)||' organization')) returning id into oid; insert into public.profiles(id,organization_id,role) values(new.id,oid,'owner'); return new; end $$;
drop trigger if exists on_auth_user_created on auth.users; create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.bootstrap_new_user();
-- For each invited team member, create the Auth user in the dashboard, then update their profile organization_id, role and worker_code using the SQL Editor as project owner.
`;
function cloudConfig(){try{return JSON.parse(localStorage.getItem(CLOUD_CONFIG_KEY)||"{}")}catch(_){return {}}}
function cloudMessage(t,bad=false){const el=document.getElementById("cloudStatus");if(el){el.textContent=t;el.style.color=bad?"#b42318":"#166534"}}
function cloudHeaders(extra={}){const c=cloudConfig();return {apikey:c.anonKey||"",Authorization:"Bearer "+(cloudSession?.access_token||c.anonKey||""),"Content-Type":"application/json",...extra}}
function cloudUrl(path){const c=cloudConfig();return (c.url||"").replace(/\/$/,"")+path}
function saveCloudConfig(){const url=document.getElementById("cloudUrl").value.trim().replace(/\/$/,"");const anonKey=document.getElementById("cloudAnon").value.trim();if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url)||!anonKey){cloudMessage("آدرس پروژه یا کلید عمومی معتبر نیست.",true);return;}localStorage.setItem(CLOUD_CONFIG_KEY,JSON.stringify({url,anonKey}));document.getElementById("cloudAnon").value="";cloudMessage("تنظیمات اتصال ذخیره شد. اکنون اسکریپت SQL را اجرا و اتصال را آزمایش کنید.")}
async function testCloudConnection(){const c=cloudConfig();if(!c.url||!c.anonKey){cloudMessage("ابتدا آدرس پروژه و کلید عمومی را ذخیره کنید.",true);return;}try{const r=await fetch(c.url+"/auth/v1/health",{headers:{apikey:c.anonKey}});if(!r.ok)throw new Error("HTTP "+r.status);cloudMessage("ارتباط شبکه با Supabase برقرار است؛ این آزمون به‌تنهایی آماده بودن جداول و مجوزها را ثابت نمی‌کند.")}catch(e){cloudMessage("اتصال ناموفق: "+e.message,true)}}
async function cloudLogin(){const email=document.getElementById("cloudEmail").value.trim(),password=document.getElementById("cloudPassword").value;await doCloudLogin(email,password)}
async function cloudLoginFromSettings(){const email=prompt("ایمیل کاربر");if(!email)return;const password=prompt("رمز عبور");if(password===null)return;await doCloudLogin(email,password)}
async function doCloudLogin(email,password){const c=cloudConfig();if(!c.url||!c.anonKey){cloudMessage("ابتدا تنظیمات اتصال را ذخیره کنید.",true);return}try{const r=await fetch(c.url+"/auth/v1/token?grant_type=password",{method:"POST",headers:{apikey:c.anonKey,"Content-Type":"application/json"},body:JSON.stringify({email,password})});const j=await r.json();if(!r.ok)throw new Error(j.msg||j.message||j.error_description||"ورود ناموفق");cloudSession=j;sessionStorage.setItem("contractor_cloud_session",JSON.stringify(j));cloudMode="cloud";const pr=await fetch(c.url+"/rest/v1/profiles?id=eq."+encodeURIComponent(j.user.id)+"&select=role,organization_id,worker_code",{headers:cloudHeaders()});const profiles=await pr.json();if(!pr.ok||!profiles.length)throw new Error("پروفایل کاربر پیدا نشد؛ اسکریپت SQL و پروفایل را بررسی کنید.");cloudRole=profiles[0].role;document.getElementById("cloudGate").style.display="none";document.getElementById("cloudUserStatus").textContent="کاربر: "+email+" · نقش: "+cloudRole;cloudMessage("ورود موفق. برای دریافت داده‌ها، همگام‌سازی را اجرا کنید.");await cloudSyncNow()}catch(e){cloudSession=null;cloudMode="local";cloudMessage("ورود ناموفق: "+e.message,true);const g=document.getElementById("cloudGateMsg");if(g)g.textContent=e.message}}
// پیش از جایگزینی داده محلی با داده ابری: تأیید کاربر و نگه‌داشتن نسخه قبلی
function guardLocalData(incoming){
 const raw=localStorage.getItem(KEY);if(!raw||raw===JSON.stringify(incoming))return;
 if(!confirm("داده این دستگاه با داده ابری فرق دارد. داده ابری جایگزین شود؟ نسخه فعلی دستگاه نگه داشته می‌شود."))throw new Error("جایگزینی لغو شد؛ داده این دستگاه دست‌نخورده ماند.");
 try{localStorage.setItem(KEY+"_before_sync_"+Date.now(),raw)}catch(_){throw new Error("حافظه برای نگه‌داشتن نسخه فعلی کافی نیست؛ چیزی جایگزین نشد.")}
}
async function cloudSyncNow(){if(!cloudSession){cloudMessage("برای همگام‌سازی ابتدا وارد حساب شوید.",true);return}const c=cloudConfig();try{const r=await fetch(c.url+"/rest/v1/rpc/get_app_state",{method:"POST",headers:cloudHeaders(),body:"{}"});const remote=await r.json();if(!r.ok)throw new Error(JSON.stringify(remote));if(remote&&typeof remote==="object"&&!Array.isArray(remote)){if(cloudRole==="worker"||cloudRole==="viewer"){const err=validateDatabase({...emptyDatabase(),...remote});if(err)throw new Error("داده مشاهده‌ای ساختار مورد انتظار را ندارد: "+err);guardLocalData({...emptyDatabase(),...remote});db={...emptyDatabase(),...remote};}else{const er=validateDatabase(remote);if(er)throw new Error("داده ابری نامعتبر: "+er);guardLocalData(remote);db=remote;}localStorage.setItem(KEY,JSON.stringify(db));const v=await fetch(c.url+"/rest/v1/app_state?select=version,organization_id",{headers:cloudHeaders()});const rows=await v.json();cloudVersion=rows?.[0]?.version??0;cloudDirty=false;render();cloudMessage("داده‌ها از فضای ابری دریافت شد؛ نسخه "+cloudVersion)}else{if(cloudRole==="owner"||cloudRole==="accountant"){const v=await fetch(c.url+"/rest/v1/app_state?select=version,organization_id",{headers:cloudHeaders()});const rows=await v.json();cloudVersion=rows?.[0]?.version??0;cloudDirty=true;await cloudPushState()}else cloudMessage("برای این سازمان هنوز داده ابری ثبت نشده است.",true)}}catch(e){cloudMessage("همگام‌سازی ناموفق: "+e.message,true)}}
async function cloudPushState(){if(!cloudSession||!['owner','accountant'].includes(cloudRole)){cloudMessage("این نقش اجازه ارسال تغییرات را ندارد.",true);return}const c=cloudConfig();try{const r=await fetch(c.url+"/rest/v1/rpc/save_app_state",{method:"POST",headers:cloudHeaders(),body:JSON.stringify({p_expected_version:cloudVersion??0,p_state:db})});const result=await r.json();if(!r.ok)throw new Error(JSON.stringify(result));cloudVersion=Number(result);cloudDirty=false;cloudMessage("همگام‌سازی موفق؛ نسخه "+cloudVersion);const status=document.getElementById("syncState");if(status)status.textContent="● همگام با ابر"}catch(e){cloudMessage("ارسال انجام نشد؛ احتمالاً نسخه داده تغییر کرده است. ابتدا دریافت و تطبیق کنید: "+e.message,true)}}
async function cloudLogout(){cloudSession=null;sessionStorage.removeItem("contractor_cloud_session");cloudRole="local";cloudMode="local";cloudVersion=null;document.getElementById("cloudUserStatus").textContent="از حساب ابری خارج شدید.";cloudMessage("حالت محلی فعال است.");}
function useLocalMode(){cloudMode="local";cloudRole="local";document.getElementById("cloudGate").style.display="none";}
function copyCloudSql(){const el=document.getElementById("cloudSql");el.select();document.execCommand("copy");cloudMessage("اسکریپت SQL کپی شد؛ آن را در SQL Editor پروژه Supabase اجرا کنید.")}
function initCloudUi(){const c=cloudConfig();if(document.getElementById("cloudUrl"))document.getElementById("cloudUrl").value=c.url||"";if(document.getElementById("cloudSql"))document.getElementById("cloudSql").value=CLOUD_SQL;cloudSession=null;sessionStorage.removeItem("contractor_cloud_session");if(c.url&&c.anonKey){document.getElementById("cloudGate").style.display="block";document.getElementById("cloudGateMsg").textContent="برای جلوگیری از نمایش اطلاعات محلی به کاربر دیگر، پس از بارگذاری مجدد باید دوباره وارد شوید."}window.addEventListener("online",()=>{if(cloudSession&&cloudDirty)cloudPushState()});window.addEventListener("offline",()=>{const st=document.getElementById("syncState");if(st)st.textContent="● آفلاین؛ ذخیره محلی فعال است"});}

render();
initCloudUi();
