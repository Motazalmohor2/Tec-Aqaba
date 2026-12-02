(async()=>{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],{esc,fmt}=LT;
const toast=(m,bad)=>{const t=$("#toast");t.textContent=m;t.className="toast on"+(bad?" bad":"");clearTimeout(toast.t);toast.t=setTimeout(()=>t.className="toast",2800)};
let cats=[],svcs=[],sells=null,S={};
const DEF={t_bg:"#070b1f",t_bg2:"#0d1330",t_blue:"#3d7bff",t_vio:"#8b5cf6",t_lime:"#b6f23a",t_tx:"#eef1ff",t_mut:"#9aa3c7",t_font:"Tajawal"};
const sv=k=>S[k]||DEF[k]||"";
const PT=[["fixed","سعر ثابت"],["starting","ابتداءً من"],["free","مجاني"],["inspection","بعد الفحص"],["custom","تواصل لمعرفة السعر"]];
const ICONS=Object.keys(LT.icons).filter(k=>!["ig","fb"].includes(k)).map(k=>[k,k]);
const FONTS=["Tajawal","Cairo","Almarai","IBM Plex Sans Arabic","Changa","Readex Pro","Noto Kufi Arabic","Harmattan"].map(x=>[x,x]);
const SECS=[["hero","الواجهة الرئيسية"],["services","قسم الخدمات"],["categories","قسم الأصناف"],["new","المنتجات الجديدة"],["used","المنتجات المستعملة"],["sell","بيع القطع"],["pickup","الاستلام والصيانة"],["pricing","الأسعار"],["how","كيف نعمل"],["contact","التواصل"]];

/* ---------- auth ---------- */
async function isAdmin(){const{data:{user}}=await sb.auth.getUser();if(!user)return false;const{data}=await sb.from("admins").select("email").eq("email",user.email);return !!(data&&data.length)}
function cfgWarn(){return /YOUR-PROJECT|YOUR-ANON/.test(String(LT.SUPABASE_URL)+String(LT.SUPABASE_KEY))?"لم تضع مفاتيح Supabase في config.js (ما زال فيه YOUR-PROJECT).":(typeof LT.parseAreas!=="function"||!LT.defaults?"ملف config.js قديم: استبدله بالجديد ثم انسخ مفاتيحك إليه.":"")}
async function start(){
  const w=cfgWarn();if(w)$("#lerr").textContent=w;
  try{ await start2() }catch(x){ $("#login").hidden=false;$("#app").hidden=true;$("#lerr").textContent=w||("تعذّر فتح اللوحة: "+(x.message||x)) }
}
async function start2(){
  if(await isAdmin()){$("#login").hidden=true;$("#app").hidden=false;await load();$("#brandT").textContent=S.brand_ar||S.brand_en||"Tec Aqaba";renderAll()}
  else{$("#login").hidden=false;$("#app").hidden=true}
}
$("#lf").onsubmit=async e=>{e.preventDefault();const f=e.target;$("#lerr").textContent="";
  let error;try{({error}=await sb.auth.signInWithPassword({email:f.email.value.trim(),password:f.pass.value}))}catch(x){error=x}
  if(error){const m=String(error.message||"");$("#lerr").textContent=/invalid login/i.test(m)?"البريد أو كلمة المرور غير صحيحة.":/not confirmed/i.test(m)?"البريد غير مفعّل: في Supabase ← Authentication ← Users اضغط على المستخدم واختر Confirm email.":/fetch|network|failed/i.test(m)?"تعذّر الاتصال بـ Supabase. تأكد من SUPABASE_URL و SUPABASE_KEY في config.js.":"خطأ: "+m;return}
  if(!(await isAdmin())){await sb.auth.signOut();$("#lerr").textContent="هذا الحساب ليس لديه صلاحية مدير.";return}
  start()};
$("#out").onclick=async()=>{await sb.auth.signOut();location.reload()};

/* ---------- data ---------- */
async function load(){
  const[a,b,c]=await Promise.all([sb.from("categories").select("*").order("display_order"),sb.from("services").select("*").order("display_order"),sb.from("site_settings").select("key,value")]);
  if(a.error||b.error||c.error){toast("تعذر تحميل البيانات: "+(a.error||b.error||c.error).message,1);return}
  cats=a.data;svcs=b.data;S={};c.data.forEach(r=>S[r.key]=r.value);
  const d=await sb.from("sell_requests").select("*").order("created_at",{ascending:false});sells=d.error?null:d.data;
}
async function saveSettings(obj){
  const rows=Object.entries(obj).map(([key,v])=>({key,value:v==null?"":String(v)}));
  const{error}=await sb.from("site_settings").upsert(rows,{onConflict:"key"});
  if(error){toast("فشل الحفظ: "+error.message,1);return false}
  rows.forEach(r=>S[r.key]=r.value);toast("تم الحفظ ✓");return true}
async function upload(file){
  const ext=(file.name.split(".").pop()||"jpg").toLowerCase().replace(/[^a-z0-9]/g,"");
  const p=`${Date.now()}-${Math.random().toString(36).slice(2,8)}.${ext}`;
  const{error}=await sb.storage.from("service-images").upload(p,file,{cacheControl:"31536000",contentType:file.type||undefined});
  if(error)throw error;return sb.storage.from("service-images").getPublicUrl(p).data.publicUrl}

/* ---------- generic fields ---------- */
const imgHtml=(f,v)=>`<div class="imgf" style="margin-bottom:12px"><span style="font-size:14px;color:var(--mut)">${esc(f.l)}</span>
 <input type="hidden" name="${f.k}" value="${esc(v||"")}"><div class="pv">${v?`<img src="${esc(v)}" alt="">`:""}</div>
 <div class="acts"><label class="b sm" style="margin:0">رفع صورة<input type="file" accept="image/*" hidden></label><button type="button" class="b sm dng" data-rm>إزالة</button></div>
 <input data-url placeholder="أو الصق رابط صورة" dir="ltr" value="${esc(v||"")}"></div>`;
const fld=(f,v)=>{if(f.h)return `<h4 class="fh">${esc(f.h)}</h4>`;const val=v??"",n=`name="${f.k}"`;let h;
  switch(f.t){
    case"textarea":h=`<textarea ${n} rows="${f.r||3}">${esc(val)}</textarea>`;break;
    case"select":h=`<select ${n}>${f.o.map(([a,b])=>`<option value="${esc(a)}"${String(a)===String(val)?" selected":""}>${esc(b)}</option>`).join("")}</select>`;break;
    case"check":return `<label class="ck"><input type="checkbox" ${n}${v?" checked":""}> ${esc(f.l)}</label>`;
    case"color":h=`<div style="display:flex;gap:8px;align-items:center"><input type="color" ${n} value="${/^#[0-9a-f]{6}$/i.test(val)?val:"#000000"}" data-set="${(val||!f.opt)?1:""}">${f.opt?`<button type="button" class="b sm" data-clr>بدون</button>`:""}</div>`;break;
    case"range":h=`<input type="range" ${n} min="0" max="90" value="${val===""?40:val}">`;break;
    case"image":return imgHtml(f,v);
    default:h=`<input ${n} type="${f.t||"text"}" value="${esc(val)}"${f.req?" required":""}${f.dir?` dir="${f.dir}"`:""}>`}
  return `<label>${esc(f.l)}${h}</label>`};
const fields=(fs,vals)=>fs.map(f=>fld(f,vals[f.k])).join("");
const collect=(form,fs)=>{const o={};fs.forEach(f=>{const e=form.elements[f.k];if(!e)return;let v;
  if(f.t==="check")v=e.checked;else if(f.t==="number")v=e.value===""?null:+e.value;else if(f.t==="color")v=e.dataset.set?e.value:null;else v=e.value.trim();
  if(v==="")v=null;o[f.k]=v});return o};
const setImg=(w,u)=>{w.querySelector("[type=hidden]").value=u;w.querySelector(".pv").innerHTML=u?`<img src="${esc(u)}" alt="">`:"";w.querySelector("[data-url]").value=u};
const wire=root=>{
  root.addEventListener("input",e=>{if(e.target.type==="color")e.target.dataset.set=1});
  root.addEventListener("click",e=>{
    const b=e.target.closest("[data-clr]");if(b){const c=b.parentElement.querySelector("input");c.dataset.set="";c.value="#000000";return}
    const r=e.target.closest("[data-rm]");if(r)setImg(r.closest(".imgf"),"")});
  root.addEventListener("change",async e=>{const c=e.target,w=c.closest(".imgf");if(!w)return;
    if(c.type==="file"&&c.files[0]){try{toast("جاري رفع الصورة…");setImg(w,await upload(c.files[0]));toast("تم رفع الصورة ✓")}catch(x){toast("فشل الرفع: "+x.message,1)}c.value=""}
    else if(c.hasAttribute("data-url"))setImg(w,c.value.trim())})};

/* ---------- modal ---------- */
const md=$("#md"),mf=$("#mf");wire(mf);
const closeM=()=>{md.hidden=true;document.body.style.overflow=""};
$("#mx").onclick=closeM;md.onclick=e=>{if(e.target===md)closeM()};document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!md.hidden)closeM()});
function openForm(title,fs,vals,save){
  $("#mt").textContent=title;
  mf.innerHTML=`<div class="g2">${fs.map(f=>f.h?fld(f):`<div style="${["textarea","image"].includes(f.t)?"grid-column:1/-1":""}">${fld(f,vals[f.k])}</div>`).join("")}</div><p class="err"></p><div style="display:flex;gap:10px"><button class="b pri" style="flex:1" type="submit">حفظ</button><button class="b" type="button" id="mc">إلغاء</button></div>`;
  $("#mc").onclick=closeM;
  mf.onsubmit=async e=>{e.preventDefault();const v=collect(mf,fs);const btn=mf.querySelector("[type=submit]");btn.disabled=true;
    const err=await save(v);btn.disabled=false;if(err){mf.querySelector(".err").textContent=err;return}closeM()};
  md.hidden=false;document.body.style.overflow="hidden"}

/* ---------- categories ---------- */
const CF=()=>[{k:"name",l:"اسم الصنف",req:1},{k:"icon",l:"الأيقونة",t:"select",o:ICONS},{k:"display_order",l:"الترتيب",t:"number"},
 {k:"description",l:"وصف قصير",t:"textarea",r:2},{k:"details",l:"التفاصيل الكاملة — تظهر عند الضغط على الصنف",t:"textarea",r:5},{k:"image_url",l:"صورة الصنف",t:"image"},{k:"bg_color",l:"لون خلفية بطاقة الصنف",t:"color",opt:1},{k:"is_active",l:"ظاهر في الموقع",t:"check"}];
function renderCats(){const p=$("#p-categories");
  p.innerHTML=`<div class="hd"><h2>الأصناف</h2><button class="b pri" data-add>+ إضافة صنف</button></div>`+
  (cats.map(c=>`<div class="row${c.is_active?"":" off"}">${c.image_url?`<img src="${esc(c.image_url)}" alt="">`:`<div class="ph" style="background:${esc(c.bg_color||"#0b1020")}"></div>`}
   <div class="in"><b>${esc(c.name)}</b><small>${svcs.filter(s=>s.category_id===c.id).length} عنصر • ترتيب ${c.display_order??0}</small></div>
   <button class="b sm" data-edit="${c.id}">تعديل</button><button class="b sm dng" data-del="${c.id}">حذف</button></div>`).join("")||`<p class="muted">لا توجد أصناف بعد.</p>`)}
$("#p-categories").onclick=e=>{
  if(e.target.closest("[data-add]"))return openForm("صنف جديد",CF(),{is_active:true,icon:"wrench",display_order:cats.length+1},async v=>{
    if(!v.name)return"الاسم مطلوب";const{error}=await sb.from("categories").insert(v);if(error)return error.message;await load();renderAll();toast("تمت الإضافة ✓")});
  const ed=e.target.closest("[data-edit]");if(ed){const c=cats.find(x=>x.id===ed.dataset.edit);
    return openForm("تعديل: "+c.name,CF(),c,async v=>{if(!v.name)return"الاسم مطلوب";const{error}=await sb.from("categories").update(v).eq("id",c.id);if(error)return error.message;await load();renderAll();toast("تم الحفظ ✓")})}
  const d=e.target.closest("[data-del]");if(d){const c=cats.find(x=>x.id===d.dataset.del);
    if(!confirm(`حذف الصنف "${c.name}"؟`))return;sb.from("categories").delete().eq("id",c.id).then(async({error})=>{
      if(error)return toast("لا يمكن حذف صنف فيه خدمات. انقل خدماته أو أخفِه بدلاً من الحذف.",1);await load();renderAll();toast("تم الحذف")})}};

/* ---------- services / products ---------- */
const ST=[["available","متوفر"],["limited","كمية محدودة"],["out","غير متوفر حالياً"],["preorder","طلب مسبق"]];
const SF=()=>[
 {h:"الأساسيات"},{k:"name",l:"الاسم",req:1},{k:"kind",l:"النوع",t:"select",o:[["service","خدمة"],["product","منتج"]]},{k:"condition",l:"حالة المنتج (للمنتجات فقط)",t:"select",o:[["new","جديد"],["used","مستعمل"]]},
 {k:"category_id",l:"الصنف",t:"select",o:[["","— بدون —"],...cats.map(c=>[c.id,c.name])]},{k:"badge",l:"شارة مثال: جديد"},{k:"icon",l:"الأيقونة",t:"select",o:ICONS},{k:"display_order",l:"الترتيب",t:"number"},
 {h:"السعر والتوفر"},{k:"price_type",l:"نوع السعر",t:"select",o:PT},{k:"price",l:"السعر (د.أ)",t:"number"},{k:"old_price",l:"السعر قبل الخصم (اختياري)",t:"number"},
 {k:"duration",l:"المدة / التوفر"},{k:"stock_status",l:"حالة التوفر (للمنتجات)",t:"select",o:ST},{k:"brand",l:"الماركة"},{k:"sku",l:"الرمز / الموديل"},
 {k:"warranty",l:"الضمان"},{h:"الوصف"},{k:"short_desc",l:"وصف قصير — يظهر على البطاقة",t:"textarea",r:2},{k:"full_desc",l:"الوصف الكامل",t:"textarea",r:5},{h:"تفاصيل إضافية (كل سطر عنصر منفصل)"},
 {k:"features",l:"المميزات",t:"textarea",r:3},{k:"includes",l:"ما تشمله الخدمة/المنتج",t:"textarea",r:3},{k:"excludes",l:"ما لا تشمله",t:"textarea",r:3},{k:"steps",l:"خطوات تقديم الخدمة",t:"textarea",r:3},{k:"requirements",l:"المتطلبات / ملاحظات",t:"textarea",r:2},{k:"delivery_info",l:"معلومات التوصيل والاستلام",t:"textarea",r:2},{k:"faq",l:"أسئلة شائعة — كل سطر: السؤال | الجواب",t:"textarea",r:4},{h:"الوسائط والمظهر"},{k:"image_url",l:"الصورة الرئيسية",t:"image"},{k:"gallery",l:"صور إضافية (رابط في كل سطر)",t:"textarea",r:3},
 {k:"video_url",l:"رابط فيديو (YouTube / Vimeo أو أي رابط)",dir:"ltr"},{k:"bg_color",l:"لون خلفية البطاقة",t:"color",opt:1},
 {k:"tags",l:"وسوم مفصولة بفاصلة"},{k:"is_featured",l:"مميز",t:"check"},{k:"is_active",l:"ظاهر في الموقع",t:"check"}];
const clean=v=>{if(!v.category_id)v.category_id=null;if(v.kind!=="product"||!v.condition)v.condition="new";if(v.price_type==="free"||v.price_type==="inspection"||v.price_type==="custom")v.price=v.price??null;return v};
function renderSvcs(){const p=$("#p-services");const cn=Object.fromEntries(cats.map(c=>[c.id,c.name]));
  p.innerHTML=`<div class="hd"><h2>الخدمات والمنتجات</h2><button class="b pri" data-add>+ إضافة</button></div>`+
  (svcs.map(s=>`<div class="row${s.is_active?"":" off"}">${s.image_url?`<img src="${esc(s.image_url)}" alt="">`:`<div class="ph" style="background:${esc(s.bg_color||"#0b1020")}"></div>`}
   <div class="in"><b>${esc(s.name)}</b><small>${s.kind==="product"?(s.condition==="used"?"منتج مستعمل":"منتج جديد"):"خدمة"} • ${esc(cn[s.category_id]||"بدون صنف")} • ${esc(fmt(s))}</small></div>
   <button class="b sm" data-edit="${s.id}">تعديل</button><button class="b sm dng" data-del="${s.id}">حذف</button></div>`).join("")||`<p class="muted">لا توجد عناصر بعد.</p>`)}
$("#p-services").onclick=e=>{
  if(e.target.closest("[data-add]"))return openForm("عنصر جديد",SF(),{kind:"service",condition:"new",price_type:"fixed",icon:"spark",stock_status:"available",is_active:true,display_order:svcs.length+1},async v=>{
    if(!v.name)return"الاسم مطلوب";const{error}=await sb.from("services").insert(clean(v));if(error)return error.message;await load();renderAll();toast("تمت الإضافة ✓")});
  const ed=e.target.closest("[data-edit]");if(ed){const s=svcs.find(x=>x.id===ed.dataset.edit);
    return openForm("تعديل: "+s.name,SF(),s,async v=>{if(!v.name)return"الاسم مطلوب";const{error}=await sb.from("services").update(clean(v)).eq("id",s.id);if(error)return error.message;await load();renderAll();toast("تم الحفظ ✓")})}
  const d=e.target.closest("[data-del]");if(d){const s=svcs.find(x=>x.id===d.dataset.del);
    if(!confirm(`حذف "${s.name}"؟`))return;sb.from("services").delete().eq("id",s.id).then(async({error})=>{if(error)return toast(error.message,1);await load();renderAll();toast("تم الحذف")})}};

/* ---------- theme (وضع داكن + وضع عادي) ---------- */
const LDEF={l_bg:"#f4f7ff",l_bg2:"#ffffff",l_blue:"#2f6bff",l_vio:"#7c4dff",l_lime:"#16a34a",l_tx:"#0b1230",l_mut:"#5a6490"};
const lv=k=>S[k]||LDEF[k]||"";
const PRESETS=[["أزرق (الافتراضي)",{...DEF,...LDEF}],
 ["أخضر",{t_bg:"#05140f",t_bg2:"#0a2218",t_blue:"#10b981",t_vio:"#06b6d4",t_lime:"#fde047",t_tx:"#ecfff6",t_mut:"#8fb8a6",l_bg:"#f2fbf6",l_bg2:"#ffffff",l_blue:"#059669",l_vio:"#0891b2",l_lime:"#15803d",l_tx:"#06281a",l_mut:"#4b6b5c"}],
 ["وردي/بنفسجي",{t_bg:"#12061f",t_bg2:"#1e0b33",t_blue:"#ec4899",t_vio:"#8b5cf6",t_lime:"#fbbf24",t_tx:"#fdf0ff",t_mut:"#b79ccf",l_bg:"#fdf5ff",l_bg2:"#ffffff",l_blue:"#db2777",l_vio:"#7c3aed",l_lime:"#b45309",l_tx:"#2a0b3f",l_mut:"#7a5f93"}],
 ["أسود وذهبي",{t_bg:"#0a0a0a",t_bg2:"#161616",t_blue:"#d4a017",t_vio:"#b45309",t_lime:"#f5d061",t_tx:"#f6f1e4",t_mut:"#a8a291",l_bg:"#faf7ef",l_bg2:"#ffffff",l_blue:"#b8860b",l_vio:"#92400e",l_lime:"#a16207",l_tx:"#1a1608",l_mut:"#7a7260"}],
 ["أزرق بحري (Tec Aqaba)",{t_bg:"#04142b",t_bg2:"#082448",t_blue:"#1b8bff",t_vio:"#19d3e8",t_lime:"#4ff0ff",t_tx:"#eaf8ff",t_mut:"#8fb4cf",l_bg:"#f2faff",l_bg2:"#ffffff",l_blue:"#0b73e0",l_vio:"#0ea5c4",l_lime:"#0b8fa8",l_tx:"#062040",l_mut:"#4e6f8a"}]];
const cf=(pre,l)=>[["bg","لون الخلفية الرئيسي"],["bg2","لون الخلفية الثانوي (بطاقات ونوافذ)"],["blue","اللون الأساسي (أزرار وتدرجات)"],["vio","اللون الثانوي (تدرجات)"],["lime","لون التمييز (شارات وعناوين صغيرة)"],["tx","لون النص"],["mut","لون النص الخافت"]].map(([k,t])=>({k:pre+k,l:t,t:"color"}));
const TFD=cf("t_"),TFL=cf("l_"),TFX=[{k:"t_font",l:"الخط",t:"select",o:FONTS}];
function renderTheme(){const p=$("#p-theme");const v={};TFD.forEach(f=>v[f.k]=sv(f.k));TFL.forEach(f=>v[f.k]=lv(f.k));v.t_font=sv("t_font");
  p.innerHTML=`<div class="hd"><h2>الثيم والألوان</h2></div><div class="card"><h3>ثيمات جاهزة (تطبّق على الوضعين)</h3><div style="display:flex;gap:8px;flex-wrap:wrap">${PRESETS.map((x,i)=>`<button type="button" class="b sm" data-pre="${i}">${x[0]}</button>`).join("")}</div></div>
  <form id="tf"><div class="card"><h3>الوضع الداكن</h3><div class="g2">${fields(TFD,v)}</div></div>
  <div class="card"><h3>الوضع العادي (الفاتح)</h3><div class="g2">${fields(TFL,v)}</div></div>
  <div class="card"><h3>الخط</h3><div class="g2">${fields(TFX,v)}</div></div><button class="b pri" type="submit">حفظ الثيم</button></form>`;
  const f=$("#tf");wire(f);
  p.querySelectorAll("[data-pre]").forEach(b=>b.onclick=()=>{const pr=PRESETS[b.dataset.pre][1];Object.entries(pr).forEach(([k,val])=>{const e=f.elements[k];if(e){e.value=val;e.dataset.set=1}});toast("تم تطبيق الثيم — اضغط حفظ")});
  f.onsubmit=async e=>{e.preventDefault();await saveSettings(collect(f,[...TFD,...TFL,...TFX]))}}

/* ---------- section backgrounds ---------- */
const secFields=()=>SECS.flatMap(([id,l])=>[{k:`bg_${id}_color`,l:"لون الخلفية",t:"color",opt:1},{k:`bg_${id}_image`,l:"صورة الخلفية",t:"image"},{k:`bg_${id}_overlay`,l:"تعتيم الصورة (لوضوح النص)",t:"range"}]);
function renderSecs(){const p=$("#p-sections");const all=secFields();
  p.innerHTML=`<div class="hd"><h2>خلفيات الأقسام</h2></div><form id="sf">${SECS.map(([id,l])=>`<div class="card"><h3>${l}</h3><div class="g2">${fields(all.filter(f=>f.k.startsWith(`bg_${id}_`)),S)}</div></div>`).join("")}<button class="b pri" type="submit">حفظ الخلفيات</button></form>`;
  const f=$("#sf");wire(f);f.onsubmit=async e=>{e.preventDefault();await saveSettings(collect(f,all))}}

/* ---------- texts / identity ---------- */
const XF=[{h:"الهوية والشعار"},{k:"logo_url",l:"شعار الموقع (يظهر بالأعلى وفي الواجهة وكأيقونة المتصفح)",t:"image"},
 {k:"brand_ar",l:"اسم الموقع"},{k:"tagline",l:"الشعار النصي"},{h:"الواجهة الرئيسية"},{k:"hero_title",l:"عنوان الواجهة — سطر جديد = سطر",t:"textarea",r:2},{k:"hero_subtitle",l:"وصف الواجهة",t:"textarea",r:3},{k:"section_categories_title",l:"عنوان قسم الأصناف"},{h:"عناوين الأقسام (قابلة للتعديل)"},{k:"services_title",l:"عنوان قسم الخدمات (اكتشف الخدمات)"},{k:"new_title",l:"عنوان قسم المنتجات الجديدة"},{k:"new_lead",l:"الفقرة تحت عنوان المنتجات الجديدة",t:"textarea",r:2},{k:"used_title",l:"عنوان قسم المنتجات المستعملة"},{k:"used_lead",l:"الفقرة تحت عنوان المنتجات المستعملة",t:"textarea",r:2},{k:"sell_title",l:"عنوان قسم شراء القطع المستعملة"},{k:"sell_lead",l:"الفقرة تحت عنوان قسم شراء القطع",t:"textarea",r:2},{k:"pricing_title",l:"عنوان قسم الأسعار"},{k:"how_title",l:"عنوان قسم «كيف نعمل»"},{k:"contact_title",l:"عنوان قسم التواصل"},
 {h:"قسم الاستلام والصيانة — عدّل أي نص أو أخفِه"},{k:"hide_sec_pickup",l:"إخفاء قسم الاستلام والصيانة بالكامل",t:"check"},
 {k:"pickup_title",l:"العنوان الكبير"},{k:"hide_pickup_title",l:"إخفاء العنوان",t:"check"},
 {k:"pickup_lead",l:"الفقرة تحت العنوان",t:"textarea",r:2},{k:"hide_pickup_lead",l:"إخفاء الفقرة",t:"check"},
 {k:"pickup_clk1",l:"الوقت الكبير: البداية (مثل 11 م)"},{k:"pickup_clk2",l:"الوقت الكبير: النهاية (مثل 1 ظ)"},{k:"hide_pickup_clock",l:"إخفاء الوقت الكبير (11 م ← 1 ظ)",t:"check"},
 {k:"pickup_hours",l:"سطر مواعيد الاستلام (تحت الوقت الكبير)"},{k:"hide_pickup_hours",l:"إخفاء سطر المواعيد",t:"check"},
 {k:"pickup_note",l:"المربع الأخضر (ملاحظة المواعيد)",t:"textarea",r:3},{k:"hide_pickup_note",l:"إخفاء المربع الأخضر",t:"check"},
 {k:"pickup_fee",l:"رسوم الاستلام"},{k:"delivery_fee",l:"رسوم الإرجاع"},{k:"hide_pickup_fees",l:"إخفاء سطر الرسوم",t:"check"},
 {k:"hide_pickup_form",l:"إخفاء نموذج طلب الاستلام",t:"check"},
 {h:"إظهار / إخفاء بقية الأقسام"},{k:"hide_sec_services",l:"إخفاء قسم الخدمات",t:"check"},{k:"hide_sec_new",l:"إخفاء المنتجات الجديدة",t:"check"},{k:"hide_sec_used",l:"إخفاء المنتجات المستعملة",t:"check"},{k:"hide_sec_sell",l:"إخفاء قسم شراء القطع المستعملة",t:"check"},{k:"hide_sec_pricing",l:"إخفاء قسم الأسعار",t:"check"},
 {k:"hide_sec_how",l:"إخفاء قسم «كيف نعمل»",t:"check"},{k:"hide_sec_contact",l:"إخفاء قسم التواصل",t:"check"},
 {h:"التواصل والمواعيد"},{k:"whatsapp",l:"رقم واتساب (بصيغة دولية بدون +)",dir:"ltr"},{k:"phone",l:"رقم الهاتف",dir:"ltr"},
 {k:"location",l:"الموقع"},{k:"working_hours",l:"ساعات العمل"},{k:"instagram",l:"رابط إنستغرام",dir:"ltr"},{k:"facebook",l:"رابط فيسبوك",dir:"ltr"},
 {k:"site_description",l:"وصف الموقع",t:"textarea",r:2}];
function renderTexts(){const p=$("#p-texts");const v={...LT.defaults,...S};if(!S.logo_url)v.logo_url="";XF.filter(f=>f.t==="check").forEach(f=>v[f.k]=S[f.k]==="true");
  p.innerHTML=`<div class="hd"><h2>الهوية والنصوص</h2></div><form class="card" id="xf"><div class="g2">${fields(XF,v)}</div><p class="muted">لإخفاء أي نص استخدم خيار «إخفاء» بجانبه؛ تفريغ الحقل يعيد النص الافتراضي.</p><button class="b pri" type="submit">حفظ</button></form>`;
  const f=$("#xf");wire(f);f.onsubmit=async e=>{e.preventDefault();const o=collect(f,XF);o.brand_en=o.brand_ar;if(await saveSettings(o))$("#brandT").textContent=o.brand_ar||"Tec Aqaba"}}

/* ---------- sell requests (طلبات بيع القطع من الزبائن) ---------- */
const SS=[["new","جديد"],["contacted","تم التواصل"],["bought","تم الشراء"],["rejected","مرفوض"]],KL={pc:"قطع كمبيوتر",playstation:"بلايستيشن"};
const waNum=p=>{let d=String(p||"").replace(/\D/g,"");if(d.startsWith("00"))d=d.slice(2);else if(d.startsWith("0"))d="962"+d.slice(1);return d};
function renderSell(){const p=$("#p-sell"),tb=$("#tabs [data-t=sell]");
  if(sells===null){tb.textContent="طلبات البيع";p.innerHTML=`<div class="hd"><h2>طلبات البيع</h2></div><p class="muted">جدول الطلبات غير موجود بعد. شغّل ملف supabase-all.sql المحدّث في Supabase ثم حدّث الصفحة.</p>`;return}
  const nn=sells.filter(r=>r.status==="new").length;tb.textContent=`طلبات البيع${nn?` (${nn})`:""}`;
  p.innerHTML=`<div class="hd"><h2>طلبات بيع القطع المستعملة</h2><button class="b" id="sref">تحديث</button></div>`+
  (sells.map(r=>`<div class="card sq st-${esc(r.status)}" data-id="${r.id}">
    <div class="sqh"><b>${esc(r.item)}</b><small>${esc(KL[r.kind]||r.kind)} • ${esc(new Date(r.created_at).toLocaleString("ar-JO"))}</small></div>
    <div class="sqg"><span>الاسم: <b>${esc(r.name)}</b></span><span>الهاتف: <b dir="ltr">${esc(r.phone)}</b></span><span>الحالة: <b>${esc(r.condition_note||"-")}</b></span><span>السعر المطلوب: <b>${esc(r.asking_price?r.asking_price+" د.أ":"-")}</b></span></div>
    ${r.description?`<p class="sqd">${esc(r.description)}</p>`:""}${r.address?`<p class="sqd">الموقع: ${esc(r.address)}</p>`:""}
    ${(r.images||[]).length?`<div class="sqi">${r.images.map(u=>`<a href="${esc(u)}" target="_blank" rel="noopener"><img loading="lazy" alt="" src="${esc(u)}"></a>`).join("")}</div>`:""}
    <div class="sqa"><select data-st>${SS.map(([k,l])=>`<option value="${k}"${r.status===k?" selected":""}>${l}</option>`).join("")}</select>
     <a class="b sm" target="_blank" rel="noopener" href="https://wa.me/${waNum(r.phone)}">واتساب</a>
     ${r.lat!=null&&r.lng!=null?`<a class="b sm" target="_blank" rel="noopener" href="https://www.google.com/maps?q=${r.lat},${r.lng}">الموقع على الخريطة</a>`:""}
     <button class="b sm dng" data-del>حذف</button></div></div>`).join("")||`<p class="muted">لا توجد طلبات بعد.</p>`)}
$("#p-sell").onclick=async e=>{
  if(e.target.closest("#sref")){await load();renderSell();return toast("تم التحديث")}
  const d=e.target.closest("[data-del]");if(!d)return;const id=d.closest("[data-id]").dataset.id,r=sells.find(x=>x.id===id);
  if(!confirm("حذف هذا الطلب مع صوره؟"))return;
  const names=(r.images||[]).map(u=>{const i=u.indexOf("/sell-images/");return i<0?null:decodeURIComponent(u.slice(i+13).split("?")[0])}).filter(Boolean);
  if(names.length)await sb.storage.from("sell-images").remove(names).catch(()=>{});
  const{error}=await sb.from("sell_requests").delete().eq("id",id);if(error)return toast("فشل الحذف: "+error.message,1);
  sells=sells.filter(x=>x.id!==id);renderSell();toast("تم الحذف")};
$("#p-sell").onchange=async e=>{const s=e.target.closest("[data-st]");if(!s)return;const id=s.closest("[data-id]").dataset.id;
  const{error}=await sb.from("sell_requests").update({status:s.value}).eq("id",id);if(error)return toast("فشل الحفظ: "+error.message,1);
  const r=sells.find(x=>x.id===id);if(r)r.status=s.value;renderSell();toast("تم الحفظ ✓")};

/* ---------- areas manager ---------- */
function renderAreas(){const p=$("#p-areas");
  const rows=[];LT.parseAreas(S.areas).forEach(g=>g.items.forEach(a=>rows.push({g:g.name,a})));
  const row=r=>`<div class="arow"><input data-g list="agrp" placeholder="المجموعة (اختياري) مثل: سكنية" value="${esc(r.g)}"><input data-a placeholder="اسم المنطقة" value="${esc(r.a)}"><span class="ab"><button type="button" class="b sm" data-up title="أعلى">↑</button><button type="button" class="b sm" data-dn title="أسفل">↓</button><button type="button" class="b sm dng" data-del>حذف</button></span></div>`;
  p.innerHTML=`<div class="hd"><h2>مناطق التوصيل</h2><button class="b pri" id="aadd">+ إضافة منطقة</button></div>
  <div class="card"><p class="muted" style="margin:0 0 12px">أضف المناطق التي تخدمها (أحياء سكنية، مناطق تجارية...). تظهر للزبون كقائمة اختيار في نموذج الطلب، وتُجمَّع حسب «المجموعة». إذا تركت القائمة فارغة يختفي حقل المنطقة من الموقع.</p>
  <div id="arows">${rows.map(row).join("")||'<p class="muted" id="aempty">لا توجد مناطق بعد. اضغط «إضافة منطقة».</p>'}</div><datalist id="agrp"></datalist>
  <button class="b pri" id="asave" style="margin-top:14px">حفظ المناطق</button></div>`;
  const box=$("#arows"),dl=$("#agrp");
  const refresh=()=>{dl.innerHTML=[...new Set([...box.querySelectorAll("[data-g]")].map(i=>i.value.trim()).filter(Boolean))].map(g=>`<option value="${esc(g)}">`).join("")};
  const add=g=>{const e=$("#aempty");if(e)e.remove();box.insertAdjacentHTML("beforeend",row({g,a:""}));box.lastElementChild.querySelector("[data-a]").focus();refresh()};
  $("#aadd").onclick=()=>{const l=[...box.querySelectorAll("[data-g]")].pop();add(l?l.value:"")};
  box.addEventListener("input",refresh);
  box.addEventListener("click",e=>{const r=e.target.closest(".arow");if(!r)return;
    if(e.target.closest("[data-del]")){r.remove();refresh()}
    else if(e.target.closest("[data-up]")&&r.previousElementSibling)r.parentNode.insertBefore(r,r.previousElementSibling);
    else if(e.target.closest("[data-dn]")&&r.nextElementSibling)r.parentNode.insertBefore(r.nextElementSibling,r)});
  $("#asave").onclick=async()=>{const map=new Map();
    [...box.querySelectorAll(".arow")].forEach(r=>{const a=r.querySelector("[data-a]").value.trim(),g=r.querySelector("[data-g]").value.trim();if(!a)return;if(!map.has(g))map.set(g,[]);map.get(g).push(a)});
    const out=[];map.forEach((items,g)=>{if(g||map.size>1)out.push("# "+g);out.push(...items)});
    if(await saveSettings({areas:out.join("\n")}))renderAreas()};
  refresh()}

function renderAll(){renderSvcs();renderCats();renderSell();renderTheme();renderSecs();renderAreas();renderTexts()}
$("#tabs").onclick=e=>{const b=e.target.closest("button");if(!b)return;$$("#tabs button").forEach(x=>x.classList.toggle("on",x===b));$$(".pane").forEach(x=>x.classList.toggle("on",x.id==="p-"+b.dataset.t))};
start();
})();
