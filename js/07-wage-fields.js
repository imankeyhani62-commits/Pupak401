// فقط فیلدهای مربوط به نوع کارکرد انتخاب‌شده نمایش داده می‌شوند
(()=>{const of=openForm;openForm=function(t,...r){const fm=document.getElementById('dataForm');fm.onchange=fm.oninput=null;const out=of(t,...r);if(t!=='labor'&&t!=='daily')return out;
const $=n=>document.getElementById('field-'+n),form=document.getElementById('dataForm'),type=$('wageType');if(!type)return out;
form.querySelector('.form-actions').insertAdjacentHTML('beforebegin','<p id="wsum" style="font-weight:bold"></p>');
const show=()=>{const v=type.value,need=v==='روزانه'?['days']:v==='ساعتی'?['hours']:['متری','کنتراتی بر اساس مقدار','توافقی بر اساس مقدار'].includes(v)?['unit','rate']:['lump'];
const labor=t==='labor'||$('entryType').value==='کارکرد نیروی کار';
for(const n of ['days','hours','unit','rate','lump']){const el=$(n),box=el.closest('[data-field]'),on=labor&&need.includes(n);box.style.display=on?'':'none';if(!on)el.value=''}
const x={wageType:v,worker:$('worker').value};for(const n of need)x[n]=parseNumeric($(n).value);
document.getElementById('wsum').textContent=labor?'مبلغ کارکرد: '+money(laborCalc(x))+(x.worker?'':' (نیرو را انتخاب کنید)'):''};
form.onchange=show;form.oninput=show;show();return out};})();
