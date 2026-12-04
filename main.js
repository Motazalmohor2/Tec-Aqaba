(async()=>{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const {esc,fmt,ico,t,loc}=LT,D=document.documentElement;
const ls={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
const S={...LT.defaults};let cats=[],svcs=[],cm={},loadErr=false;
try{
  const [a,b,c]=await Promise.all([sb.from("categories").select("*").eq("is_active",true).order("display_order"),
    sb.from("services").select("*").eq("is_active",true).order("display_order"),sb.from("site_settings").select("key,value")]);
  if(a.error||b.error)throw a.error||b.error;cats=a.data;svcs=b.data;(c.data||[]).forEach(r=>{if(r.value!==""&&r.value!=null)S[r.key]=r.value});
}catch(e){console.error(e);loadErr=true}
const sv=k=>S[k]??"";
const brand=()=>S.brand_ar||S.brand_en||"Tec Aqaba";
const hues=[220,265,150,190,310,40];
cats.forEach((c,i)=>cm[c.id]={...c,h:hues[i%6]});
const nl=x=>esc(x).replace(/\n/g,"<br>");
const lines=x=>String(x||"").split("\n").map(v=>v.trim()).filter(Boolean);
const ink=c=>{const m=/^#([0-9a-f]{6})$/i.exec(c||"");if(!m)return null;const n=parseInt(m[1],16);return (0.299*(n>>16)+0.587*(n>>8&255)+0.114*(n&255))>150?"#0b1230":"#ffffff"};
const cstyle=c=>{const k=ink(c);return k?{cls:" cu",st:`--cb:${c};color:${k};--tx:${k};--mut:${k==="#ffffff"?"#d3d9f2":"#4a5380"};`}:{cls:"",st:""}};
const priceHtml=s=>fmt(s)+(s.old_price&&s.price&&+s.old_price>+s.price?`<span class="old">${LT.money(s.old_price)}</span>`:"");

/* ---------- theme (من لوحة التحكم، لكل وضع ألوانه) ---------- */
const VARS={bg:"--bg",bg2:"--bg2",blue:"--blue",vio:"--vio",lime:"--lime",tx:"--tx",mut:"--mut"};
function applyTheme(){const mode=D.dataset.theme==="light"?"light":"dark",p=mode==="light"?"l_":"t_";
  Object.entries(VARS).forEach(([k,v])=>{const val=S[p+k];/^#[0-9a-f]{3,8}$/i.test(val||"")?D.style.setProperty(v,val):D.style.removeProperty(v)});
  const m=document.querySelector("meta[name=theme-color]");if(m)m.content=mode==="light"?(S.l_bg||"#f4f7ff"):(S.t_bg||"#070b1f")}
(()=>{const f=S.t_font;if(f&&f!=="Tajawal"&&/^[\w ]+$/.test(f)){
  const l=document.createElement("link");l.rel="stylesheet";l.href=`https://fonts.googleapis.com/css2?family=${f.replace(/ /g,"+")}:wght@400;500;800;900&display=swap`;document.head.append(l);
  const st=document.createElement("style");st.textContent=`body,.btn,input,select,textarea,.chips button,.clk,.ic,.leaflet-container{font-family:'${f}',system-ui,sans-serif}`;document.head.append(st)}})();
$("#themeBtn").onclick=()=>{D.dataset.theme=D.dataset.theme==="light"?"dark":"light";ls.set("theme",D.dataset.theme);applyTheme()};

/* ---------- section backgrounds ---------- */
const SEC={hero:".hero",services:"#services",categories:"#cats",pickup:"#pickup",pricing:"#pricing",how:"#how",contact:"#contact",new:"#new",used:"#used",sell:"#sell"};
function applyBg(){Object.entries(SEC).forEach(([id,sel])=>{const el=$(sel);if(!el)return;
  const col=S[`bg_${id}_color`],img=S[`bg_${id}_image`],ov=Math.min(90,+S[`bg_${id}_overlay`]||40);
  if(/^#[0-9a-f]{3,8}$/i.test(col||""))el.style.background=col;
  if(img){const o=`color-mix(in srgb,var(--bg) ${ov}%,transparent)`;
    el.style.backgroundImage=`linear-gradient(${o},${o}),url("${img.replace(/"/g,"%22")}")`;el.style.backgroundSize="cover";el.style.backgroundPosition="center";if(!col)el.style.backgroundColor="var(--bg)"}})}

/* ---------- logo ---------- */
const logo=S.logo_url||LT.defaults.logo_url;
["#navLogo","#heroLogo","#footLogo"].forEach(i=>$(i).src=logo);$("#fav").href=logo;
const og=document.querySelector("meta[property='og:image']");if(og)og.content=logo;

/* ---------- location picker (Leaflet + OpenStreetMap, رابط خرائط جوجل) ---------- */
const pickers=[];
function initPicker(root){
  root.innerHTML=`<div class="lp"><span><b data-i18n="lp_label"></b> <em data-i18n="lp_opt"></em></span>
   <div class="lpb"><button type="button" class="btn ghost" data-m data-i18n="lp_map"></button><button type="button" class="btn ghost" data-g data-i18n="lp_gps"></button><button type="button" class="btn ghost" data-c hidden data-i18n="lp_clear"></button></div>
   <div class="lpm" hidden></div><p class="lph" hidden data-i18n="lp_hint"></p><p class="lpi"></p><p class="lpe"></p><input type="hidden" name="loc"></div>`;
  const q=s=>root.querySelector(s),mapEl=q(".lpm"),inp=q("[name=loc]");let map,mk,pos=null;if(root.hasAttribute("data-lreq"))q("em").hidden=true;
  const info=()=>{q(".lpe").textContent="";if(!pos){q(".lpi").innerHTML="";q("[data-c]").hidden=true;inp.value="";return}
    inp.value=pos.join(",");q(".lpi").innerHTML=`📍 ${esc(t("lp_picked"))} <a target="_blank" rel="noopener" href="https://www.google.com/maps?q=${pos[0]},${pos[1]}">${esc(t("lp_open"))}</a>`;q("[data-c]").hidden=false};
  const set=(p,fly)=>{pos=p;if(map){if(!mk){mk=L.marker(p,{draggable:true}).addTo(map);mk.on("dragend",()=>{const l=mk.getLatLng();set([+l.lat.toFixed(6),+l.lng.toFixed(6)])})}else mk.setLatLng(p);if(fly)map.setView(p,16)}info()};
  const ensure=()=>{if(map)return true;if(!window.L||!L.map){q(".lpe").textContent=t("map_err");return false}
    map=L.map(mapEl,{scrollWheelZoom:false}).setView(pos||LT.mapCenter,pos?16:13);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:"© OpenStreetMap"}).addTo(map);
    map.on("click",e=>set([+e.latlng.lat.toFixed(6),+e.latlng.lng.toFixed(6)]));return true};
  const show=()=>{mapEl.hidden=false;q(".lph").hidden=false;if(ensure()){setTimeout(()=>map.invalidateSize(),60);if(pos&&!mk)set(pos,true)}else{mapEl.hidden=true}};
  q("[data-m]").onclick=show;
  q("[data-g]").onclick=()=>{if(!navigator.geolocation){q(".lpe").textContent=t("gps_err");return}
    navigator.geolocation.getCurrentPosition(p=>{show();set([+p.coords.latitude.toFixed(6),+p.coords.longitude.toFixed(6)],true)},()=>{q(".lpe").textContent=t("gps_err")},{enableHighAccuracy:true,timeout:12000})};
  q("[data-c]").onclick=()=>{pos=null;if(mk){map.removeLayer(mk);mk=null}info()};
  const fm=root.closest("form");if(fm)fm.addEventListener("reset",()=>setTimeout(()=>{pos=null;if(mk){map.removeLayer(mk);mk=null}info()}));
  pickers.push({refresh:info});}
$$("[data-lp]").forEach(initPicker);

/* ---------- render ---------- */
let activeF="all",cur=null;
function fillAreas(){const gs=LT.parseAreas(S.areas),has=gs.some(g=>g.items.length);
  $$("select[name=area]").forEach(sel=>{const lab=sel.closest("label");if(lab)lab.hidden=!has;const prev=sel.value;sel.innerHTML="";if(!has)return;
    gs.forEach(g=>{let host=sel;if(g.name){host=document.createElement("optgroup");host.label=g.name;sel.append(host)}g.items.forEach(a=>host.append(new Option(a,a)))});
    if(prev&&[...sel.options].some(o=>o.value===prev))sel.value=prev})}
function renderCats(){}
const SEC3={s:{g:"#grid",c:"#chips",f:x=>x.kind!=="product",e:"no_svc"},
  n:{g:"#grid-n",c:"#chips-n",f:x=>x.kind==="product"&&x.condition!=="used",e:"soon_p"},
  u:{g:"#grid-u",c:"#chips-u",f:x=>x.kind==="product"&&x.condition==="used",e:"soon_p"}},act={s:"all",n:"all",u:"all"};
const card=(s,k)=>{const c=cm[s.category_id]||{h:220},cs=cstyle(s.bg_color),bd=loc(s,"badge"),isP=s.kind==="product",used=s.condition==="used",out=isP&&s.stock_status==="out";
 return `<article class="card${cs.cls}" data-c="${s.category_id}" style="--h:${c.h};${cs.st}"${act[k]!=="all"&&s.category_id!==act[k]?" hidden":""}>${out?`<span class="bdg out">${t("st_out")}</span>`:bd?`<span class="bdg">${esc(bd)}</span>`:""}
 <div class="art" data-det="${s.id}" style="cursor:pointer">${s.image_url?`<img loading="lazy" alt="" src="${esc(s.image_url)}">`:ico(s.icon||c.icon)}</div><h3 data-det="${s.id}" style="cursor:pointer">${esc(loc(s,"name"))}</h3><p>${esc(loc(s,"short_desc"))}</p>
 <div class="meta"><b>${priceHtml(s)}</b>${isP?`<span class="cond ${used?"used":"new"}">${t(used?"cond_used":"cond_new")}</span>`:`<span>${esc(loc(s,"duration"))}</span>`}</div>
 <div class="brow"><button class="btn mag" data-req="${s.id}">${t(isP?"d_order_p":"d_order")}</button><button class="btn ghost" data-det="${s.id}">${t("d_btn")}</button></div></article>`};
function renderGrid(){
  Object.entries(SEC3).forEach(([k,o])=>{const g=$(o.g),ch=$(o.c);
    if(loadErr){g.innerHTML=`<p class="muted">${esc(t("load_err"))}</p>`;ch.innerHTML="";return}
    const list=svcs.filter(o.f),ids=new Set(list.map(x=>x.category_id));if(act[k]!=="all"&&!ids.has(act[k]))act[k]="all";
    g.innerHTML=list.length?list.map(x=>card(x,k)).join(""):`<p class="muted soon">${esc(t(o.e))}</p>`;
    ch.hidden=!list.length;
    ch.innerHTML=list.length?`<button data-f="all"${act[k]==="all"?' class="on"':""}>${t("all")}</button>`+cats.filter(c=>ids.has(c.id)).map(c=>`<button data-f="${c.id}"${act[k]===c.id?' class="on"':""}>${esc(loc(c,"name"))}</button>`).join(""):""});
  $("#plist").innerHTML=svcs.filter(x=>x.kind!=="product").map(s=>`<div class="pi rv"><span>${esc(loc(s,"name"))}</span><b>${fmt(s)}</b></div>`).join("")}
function fillSvcSelect(){const f=$("#rf"),prev=f.svc.value;f.svc.innerHTML="";svcs.forEach(s=>f.svc.append(new Option(loc(s,"name"),s.id)));f.svc.append(new Option(t("other_svc"),""));
  if([...f.svc.options].some(o=>o.value===prev))f.svc.value=prev;price()}
function render(){
  $$("[data-s]").forEach(e=>e.textContent=sv(e.dataset.s));$$("[data-brand]").forEach(e=>e.textContent=brand());
  $("#heroT").innerHTML=esc(sv("hero_title")).replace(/\n/g,"<br>");$("#pkH").textContent=sv("pickup_hours");$("#yr").textContent=new Date().getFullYear();
  const wa=LT.wa(S.whatsapp,["مرحباً، أحتاج مساعدة تقنية."]);$$("[data-wa]").forEach(a=>a.href=wa);
  $$("[data-ico]").forEach(e=>e.innerHTML=ico(e.dataset.ico));
  $$("[data-soc]").forEach(a=>{const u=S[a.dataset.soc];if(u){a.href=u;a.hidden=false}else a.hidden=true});
  $$(".soc,.socs").forEach(e=>e.hidden=!e.querySelector("a:not([hidden])"));
  document.title=`${brand()} | خدمات تقنية وصيانة كمبيوتر في العقبة`;
  applyHides();fillAreas();renderCats();renderGrid();fillSvcSelect();observe()}
const on=k=>S[k]==="true";
function applyHides(){$$("[data-hide]").forEach(e=>e.hidden=on(e.dataset.hide));
  const SH={services:["#services",'a[href="#services"]'],pickup:["#pickup",'a[href="#pickup"]'],pricing:["#pricing"],how:["#how",'a[href="#how"]'],contact:["#contact",'a[href="#contact"]'],new:["#new"],used:["#used"],sell:["#sell",'a[href="#sell"]']};
  Object.entries(SH).forEach(([k,[a,b]])=>{const h=on("hide_sec_"+k),el=$(a);if(el)el.hidden=h;if(b){const n=$("#menu "+b);if(n)n.hidden=h}});
  const pn=$('#menu a[href="#new"]');if(pn)pn.hidden=on("hide_sec_new")&&on("hide_sec_used");
  const pl=$("#pk-left");if(pl)pl.hidden=[...pl.children].every(c=>c.hidden)}
function applyI18n(){$$("[data-i18n]").forEach(e=>e.textContent=t(e.dataset.i18n))}
function setLang(){applyI18n();render();pickers.forEach(p=>p.refresh())}

/* ---------- filters ---------- */
$$(".chips[data-k]").forEach(ch=>ch.onclick=e=>{const b=e.target.closest("button");if(!b)return;const k=ch.dataset.k;act[k]=b.dataset.f;
  ch.querySelectorAll("button").forEach(x=>x.classList.toggle("on",x===b));
  $$(SEC3[k].g+" .card").forEach(c=>{const ok=act[k]==="all"||c.dataset.c===act[k];c.hidden=!ok;if(ok){c.style.animation="none";c.offsetWidth;c.style.animation=""}})});


/* ---------- details modal ---------- */
const dt=document.createElement("div");dt.className="modal";dt.id="dt";dt.hidden=true;
dt.innerHTML=`<div class="sheet" role="dialog" aria-modal="true"><button class="x" aria-label="Close">×</button><div id="dtb"></div></div>`;document.body.append(dt);
const showDt=(html,keep)=>{$("#dtb").innerHTML=html;if(!dt.hidden)return;dt.hidden=false;requestAnimationFrame(()=>dt.classList.add("on"));document.body.style.overflow="hidden";dt.querySelector(".sheet").scrollTop=0};
const closeDt=quick=>{dt.classList.remove("on");if(quick){dt.hidden=true;document.body.style.overflow="";return}setTimeout(()=>{dt.hidden=true;document.body.style.overflow=""},250);if(location.hash.startsWith("#svc-"))history.replaceState(null,"",location.pathname+location.search)};
dt.querySelector(".x").onclick=()=>closeDt();
dt.addEventListener("click",e=>{if(e.target===dt)closeDt();else if(e.target.closest("[data-req]"))closeDt(true);
  const z=e.target.closest(".dgal img");if(z){const o=document.createElement("div");o.className="zoom";o.innerHTML=`<img alt="" src="${esc(z.src)}">`;o.onclick=()=>o.remove();document.body.append(o)}
  const sh=e.target.closest("[data-share]");if(sh){const u=location.href.split("#")[0]+"#svc-"+sh.dataset.share;
    if(navigator.share)navigator.share({title:brand(),url:u}).catch(()=>{});else if(navigator.clipboard)navigator.clipboard.writeText(u).then(()=>{const o=sh.textContent;sh.textContent=t("d_copied");setTimeout(()=>sh.textContent=o,1800)}).catch(()=>{})}});
document.addEventListener("keydown",e=>{if(e.key==="Escape"){const z=$(".zoom");if(z)z.remove();else if(!dt.hidden)closeDt()}});
const gal=x=>String(x||"").split(/\s+/).filter(u=>/^https?:\/\//.test(u)).map(u=>`<img loading="lazy" alt="" src="${esc(u)}">`).join("");
const ul=(h,x,cls="",tag="ul")=>{const a=lines(x);return a.length?`<h4 class="dsec">${h}</h4><${tag} class="dl ${cls}">${a.map(v=>`<li><span>${esc(v)}</span></li>`).join("")}</${tag}>`:""};
const faq=x=>{const a=lines(x).map(v=>{const i=v.indexOf("|");return i<0?[v,""]:[v.slice(0,i).trim(),v.slice(i+1).trim()]});
  return a.length?`<h4 class="dsec">${t("d_faq")}</h4>`+a.map(([q,r])=>`<details class="faq"><summary>${esc(q)}</summary>${r?`<p>${nl(r)}</p>`:""}</details>`).join(""):""};
const vid=u=>{if(!u)return"";let m=/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/.exec(u);
  if(m)return`<div class="vid"><iframe loading="lazy" allowfullscreen src="https://www.youtube.com/embed/${m[1]}"></iframe></div>`;
  m=/vimeo\.com\/(\d+)/.exec(u);if(m)return`<div class="vid"><iframe loading="lazy" allowfullscreen src="https://player.vimeo.com/video/${m[1]}"></iframe></div>`;
  return /^https?:\/\//.test(u)?`<p><a class="btn ghost sm" target="_blank" rel="noopener" href="${esc(u)}">▶ ${t("d_video")}</a></p>`:""};
function showSvc(id,keep){const s=svcs.find(x=>x.id===id);if(!s)return;cur={t:"svc",id};const c=cm[s.category_id],isP=s.kind==="product";
  const bd=loc(s,"badge"),chips=[];
  if(isP)chips.push(`<span class="cond ${s.condition==="used"?"used":"new"}">${t(s.condition==="used"?"cond_used":"cond_new")}</span>`);
  if(s.brand)chips.push(`${t("d_brand")}: <b>${esc(s.brand)}</b>`);if(s.sku)chips.push(`${t("d_sku")}: <b>${esc(s.sku)}</b>`);
  if(loc(s,"warranty"))chips.push(`${t("d_warranty")}: <b>${esc(loc(s,"warranty"))}</b>`);if(loc(s,"duration"))chips.push(`${t("d_duration")}: <b>${esc(loc(s,"duration"))}</b>`);
  if(s.stock_status&&(isP||s.stock_status!=="available"))chips.push(`<span class="st ${esc(s.stock_status)}">● ${esc(t("st_"+s.stock_status))}</span>`);
  const tags=String(loc(s,"tags")||"").split(/[,،]/).map(x=>x.trim()).filter(Boolean).map(x=>`<span>#${esc(x)}</span>`);
  const off=s.old_price&&s.price&&+s.old_price>+s.price?Math.round((1-s.price/s.old_price)*100):0,g=gal(s.gallery);
  showDt(`${s.image_url?`<img class="dimg" alt="" src="${esc(s.image_url)}">`:`<div class="dart">${ico(s.icon||(c&&c.icon))}</div>`}
  <span class="dcat" style="cursor:default">${t(isP?"d_product":"d_service")}</span> ${c?`<span class="dcat" data-cat="${c.id}">${esc(loc(c,"name"))}</span>`:""}${bd?` <span class="bdg inl">${esc(bd)}</span>`:""}
  <h3 style="margin-top:10px">${esc(loc(s,"name"))}</h3><p class="dpr">${priceHtml(s)}${off?`<span class="off">-${off}%</span>`:""}</p>
  ${chips.length?`<div class="chp">${chips.map(x=>x.startsWith("<span")?x:`<span>${x}</span>`).join("")}</div>`:""}
  <p class="dtx">${nl(loc(s,"full_desc")||loc(s,"short_desc"))}</p>
  ${vid(s.video_url)}${ul(t("d_features"),loc(s,"features"))}${ul(t("d_includes"),loc(s,"includes"))}${ul(t("d_excludes"),loc(s,"excludes"),"no")}${ul(t("d_steps"),loc(s,"steps"),"","ol")}
  ${loc(s,"requirements")?`<div class="note"><b>${t("d_req")}:</b><br>${nl(loc(s,"requirements"))}</div>`:""}
  ${loc(s,"delivery_info")?`<h4 class="dsec">${t("d_delivery")}</h4><p class="dtx">${nl(loc(s,"delivery_info"))}</p>`:""}
  ${g?`<div class="dgal">${g}</div>`:""}${faq(loc(s,"faq"))}${tags.length?`<div class="chp">${tags.join("")}</div>`:""}
  <div class="dact"><button class="btn wa" data-req="${s.id}">${t(isP?"d_order_p":"d_order")}</button><button class="btn ghost" data-share="${s.id}">${t("d_share")}</button></div>`,keep)}
function showCat(id,keep){const c=cm[id];if(!c)return;cur={t:"cat",id};const list=svcs.filter(s=>s.category_id===id);
  showDt(`${c.image_url?`<img class="dimg" alt="" src="${esc(c.image_url)}">`:`<div class="dart">${ico(c.icon)}</div>`}
  <h3>${esc(loc(c,"name"))}</h3>${loc(c,"description")?`<p class="dpr" style="font-size:16px">${esc(loc(c,"description"))}</p>`:""}
  ${loc(c,"details")?`<p class="dtx">${nl(loc(c,"details"))}</p>`:""}
  <div class="dlist">${list.map(s=>`<div class="dli" data-det="${s.id}"><span>${esc(loc(s,"name"))}</span><b>${fmt(s)}</b></div>`).join("")||`<p class="muted">${esc(t("d_none"))}</p>`}</div>`,keep)}
document.addEventListener("click",e=>{const d=e.target.closest("[data-det]");if(d){showSvc(d.dataset.det);return}const c=e.target.closest("[data-cat]");if(c)showCat(c.dataset.cat)});

/* ---------- request modal ---------- */
const m=$("#rq"),f=$("#rf");let last;
const price=()=>{const s=svcs.find(x=>x.id===f.svc.value);$("#rPrice").textContent=s?fmt(s):""};
const adr=()=>{$("#adr").style.display=f.mode.value==="خدمة عن بُعد"||f.mode.value==="استفسار فقط"?"none":"block"};
f.svc.onchange=price;f.mode.onchange=adr;
const open=id=>{last=document.activeElement;f.reset();f.querySelector(".err").textContent="";if(id)f.svc.value=id;price();adr();m.hidden=false;requestAnimationFrame(()=>m.classList.add("on"));document.body.style.overflow="hidden";m.querySelector(".sheet").scrollTop=0;try{history.pushState({rq:1},"")}catch(x){}if(!matchMedia("(pointer:coarse)").matches)f.name.focus()};
const hide=()=>{m.classList.remove("on");setTimeout(()=>{m.hidden=true;document.body.style.overflow=""},250)};
const close=()=>{if(history.state&&history.state.rq)history.back();else hide()};
addEventListener("popstate",()=>{if(!m.hidden&&!(history.state&&history.state.rq))hide()});
document.addEventListener("click",e=>{const b=e.target.closest("[data-req]");if(b)open(b.dataset.req)});
$("#rqx").onclick=close;m.onclick=e=>{if(e.target===m)close()};document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!m.hidden)close()});
const ph=v=>/^[+\d][\d\s-]{6,}$/.test(v.trim());
function check(form,names){form.querySelectorAll(".bad").forEach(x=>x.classList.remove("bad"));const bad=names.filter(n=>!(n==="phone"?ph(form[n].value):form[n].value.trim().length>=2));
 bad.forEach(n=>form[n].classList.add("bad"));form.querySelector(".err").textContent=bad.length?t("err_fix"):"";if(bad.length)form[bad[0]].focus();return !bad.length}
const mapLink=form=>{const v=form.elements.loc&&form.elements.loc.value;return v?`https://www.google.com/maps?q=${v}`:""};
const arFmt=s=>{const l=LT.lang;LT.lang="ar";const r=fmt(s);LT.lang=l;return r};
const head=x=>`*${x} – ${S.brand_en||"Tec Aqaba"}*`;
f.onsubmit=e=>{e.preventDefault();const needA=f.mode.value!=="خدمة عن بُعد"&&f.mode.value!=="استفسار فقط",ml=needA?mapLink(f):"";
 if(!check(f,["name","phone"].concat(needA&&!ml?["address"]:[])))return;const s=svcs.find(x=>x.id===f.svc.value);
 const L=[head(s&&s.kind==="product"?"طلب منتج":"طلب خدمة"),"",`الاسم: ${f.name.value}`,`الهاتف: ${f.phone.value}`,`${s&&s.kind==="product"?"المنتج":"الخدمة"}: ${s?s.name:"أخرى / استفسار"}`];
 if(s)L.push(`السعر: ${arFmt(s)}`);if(f.device.value)L.push(`الجهاز: ${f.device.value}`);L.push(`نوع الخدمة: ${f.mode.value}`);if(f.area.value)L.push(`المنطقة: ${f.area.value}`);
 if(needA&&f.address.value)L.push(`العنوان: ${f.address.value}`);if(ml)L.push(`الموقع على خرائط جوجل: ${ml}`);if(f.notes.value)L.push(`ملاحظات: ${f.notes.value}`);
 L.push("","أرجو تأكيد الطلب. شكراً.");LT.go(LT.wa(S.whatsapp,L))};
const p=$("#pk");p.onsubmit=e=>{e.preventDefault();const ml=mapLink(p);if(!check(p,["name","phone","device","problem"].concat(ml?[]:["address"])))return;
 const L=[head("طلب استلام/صيانة جهاز"),"",`الاسم: ${p.name.value}`,`الهاتف: ${p.phone.value}`,`نوع الطلب: ${p.kind.value}`];if(p.area.value)L.push(`المنطقة: ${p.area.value}`);
 if(p.address.value)L.push(`العنوان: ${p.address.value}`);if(ml)L.push(`الموقع على خرائط جوجل: ${ml}`);
 L.push(`الجهاز: ${p.device.value} ${p.model.value}`,`المشكلة: ${p.problem.value}`,`تاريخ الاستلام: ${p.date.value||"غير محدد"}`,`الوقت المفضل: ${p.pref.value}`,`إرجاع الجهاز: ${p.ret.checked?"نعم":"لا"}`);
 if(p.notes.value)L.push(`ملاحظات: ${p.notes.value}`);
 L.push("","أعلم أن الاستلام من 11م إلى 1ظ ويؤكد الموعد عبر واتساب.");LT.go(LT.wa(S.whatsapp,L))};

/* ---------- بيع القطع المستعملة: صور + خريطة + واتساب ---------- */
const sf=$("#sf"),MAXI=5,files=[],phIn=$("#photos"),thumbs=$("#thumbs"),KIND={pc:"قطع كمبيوتر",playstation:"بلايستيشن"};
const renderThumbs=()=>{thumbs.innerHTML=files.map((x,i)=>`<div class="th"><img alt="" src="${x.url}"><button type="button" data-rm="${i}" aria-label="حذف الصورة">×</button></div>`).join("")};
phIn.onchange=()=>{let skipped=0;[...phIn.files].forEach(file=>{if(!/^image\//.test(file.type))return;if(files.length>=MAXI){skipped++;return}files.push({file,url:URL.createObjectURL(file)})});
 phIn.value="";renderThumbs();$("#dz").classList.remove("bad");sf.querySelector(".err").textContent=skipped?`الحد الأقصى ${MAXI} صور.`:""};
thumbs.onclick=e=>{const b=e.target.closest("[data-rm]");if(!b)return;const [x]=files.splice(+b.dataset.rm,1);URL.revokeObjectURL(x.url);renderThumbs()};
async function bitmap(file){try{return await createImageBitmap(file,{imageOrientation:"from-image"})}catch(e){return await createImageBitmap(file)}}
async function shrink(file){ // ضغط الصورة قبل الرفع
 try{const bm=await bitmap(file),k=Math.min(1,1280/Math.max(bm.width,bm.height)),c=document.createElement("canvas");
  c.width=Math.round(bm.width*k);c.height=Math.round(bm.height*k);c.getContext("2d").drawImage(bm,0,0,c.width,c.height);bm.close&&bm.close();
  const b=await new Promise(r=>c.toBlob(r,"image/jpeg",.8));if(b)return b;throw 0}
 catch(e){return file.size<=4.5e6&&/^image\/(jpeg|png|webp)$/.test(file.type)?file:null}}
async function uploadImg(blob){const ext={"image/png":"png","image/webp":"webp"}[blob.type]||"jpg",id=crypto.randomUUID?crypto.randomUUID():Date.now()+"-"+Math.random().toString(36).slice(2),
 name=`${id}.${ext}`,{error}=await sb.storage.from("sell-images").upload(name,blob,{contentType:blob.type||"image/jpeg",cacheControl:"3600"});if(error)throw error;
 return sb.storage.from("sell-images").getPublicUrl(name).data.publicUrl}
sf.onsubmit=async e=>{e.preventDefault();const err=sf.querySelector(".err");
 if(!check(sf,["name","phone","item","description"]))return;
 const ml=mapLink(sf);
 if(!files.length){err.textContent="أضف صورة واحدة على الأقل للقطعة.";$("#dz").classList.add("bad");$("#dz").scrollIntoView({block:"center",behavior:"smooth"});return}
 if(!ml){err.textContent="حدد موقعك على الخريطة.";sf.querySelector("[data-lp]").scrollIntoView({block:"center",behavior:"smooth"});return}
 const btn=sf.querySelector("button[type=submit]"),t0=btn.textContent;btn.disabled=true;err.textContent="";err.style.color="";
 try{
  btn.textContent="جاري رفع الصور…";
  const urls=[];let failed=0;
  await Promise.all(files.map(async(x,i)=>{try{const b=await shrink(x.file);if(!b)throw 0;urls[i]=await uploadImg(b)}catch(_){failed++}}));
  const imgs=urls.filter(Boolean),kind=sf.kind.value,askP=sf.price.value.trim(),[lat,lng]=sf.elements.loc.value.split(",").map(Number);
  btn.textContent="جاري التحضير…";
  try{await sb.from("sell_requests").insert({name:sf.name.value.trim(),phone:sf.phone.value.trim(),kind,item:sf.item.value.trim(),condition_note:sf.cond.value,
    asking_price:askP||null,description:sf.description.value.trim(),address:sf.address.value.trim()||null,lat:isFinite(lat)?lat:null,lng:isFinite(lng)?lng:null,images:imgs})}catch(_){}
  const L=[head("عرض بيع قطعة مستعملة"),"",`الاسم: ${sf.name.value.trim()}`,`الهاتف: ${sf.phone.value.trim()}`,`النوع: ${KIND[kind]}`,`القطعة: ${sf.item.value.trim()}`,`الحالة: ${sf.cond.value}`];
  if(askP)L.push(`السعر المطلوب: ${askP} د.أ`);L.push(`الوصف: ${sf.description.value.trim()}`,`الموقع على خرائط جوجل: ${ml}`);
  if(sf.address.value.trim())L.push(`وصف الموقع: ${sf.address.value.trim()}`);
  if(imgs.length)L.push("",`الصور (${imgs.length}):`,...imgs);
  if(failed)L.push("",`ملاحظة: تعذر رفع ${failed} صورة، سأرسلها هنا في المحادثة.`);
  L.push("","أرجو مراجعة العرض وتحديد سعر الشراء. شكراً.");
  const url=LT.wa(S.whatsapp,L);location.href=url;
  files.forEach(x=>URL.revokeObjectURL(x.url));files.length=0;renderThumbs();sf.reset();
  err.style.color="var(--lime)";err.textContent=failed?`تم التحضير (تعذر رفع ${failed} صورة، أرسلها في المحادثة).`:"✓ تم تجهيز رسالتك في واتساب."}
 catch(x){console.error(x);err.textContent="حدث خطأ أثناء الإرسال. حاول مرة أخرى أو تواصل معنا عبر واتساب."}
 finally{btn.disabled=false;btn.textContent=t0}};
sf.addEventListener("input",()=>{sf.querySelector(".err").style.color=""},true);

/* ---------- smart search ---------- */
const norm=x=>String(x||"").toLowerCase().replace(/[ً-ٰٟـ]/g,"").replace(/[أإآٱ]/g,"ا").replace(/ى/g,"ي").replace(/ة/g,"ه").replace(/ؤ/g,"و").replace(/ئ/g,"ي")
  .replace(/[٠-٩]/g,d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[^\p{L}\p{N}\s]/gu," ").replace(/\s+/g," ").trim();
const lev=(a,b,max)=>{if(Math.abs(a.length-b.length)>max)return max+1;let prev=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++){const cur=[i];let min=i;for(let j=1;j<=b.length;j++){const v=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));cur[j]=v;if(v<min)min=v}if(min>max)return max+1;prev=cur}return prev[b.length]};
const idx=[...svcs.map(o=>({t:"s",id:o.id,o,name:norm(o.name),cat:norm((cm[o.category_id]||{}).name),tags:norm([o.tags,o.brand,o.sku,o.badge].join(" ")),
   desc:norm([o.short_desc,String(o.full_desc||"").slice(0,300),o.features].join(" ")),kind:norm(o.kind==="product"?"منتج منتجات "+(o.condition==="used"?"مستعمل مستعمله":"جديد"):"خدمة خدمات")})),
  ...cats.map(o=>({t:"c",id:o.id,o,name:norm(o.name),cat:"",tags:"",desc:norm([o.description,String(o.details||"").slice(0,300)].join(" ")),kind:norm("صنف اصناف قسم")}))];
const tokScore=(tok,field,w)=>{if(!field)return 0;const ws=field.split(" ");
  if(field===tok)return 10*w;if(ws.includes(tok))return 8*w;if(ws.some(x=>x.startsWith(tok)))return 6*w;if(field.includes(tok))return 4*w;
  if(tok.length>=4){const mx=tok.length>=7?2:1;for(const x of ws)if(lev(x,tok,mx)<=mx)return 2.5*w}return 0};
function search(q){const nq=norm(q),toks=nq.split(" ").filter(Boolean);if(!toks.length)return[];const out=[];
  idx.forEach(it=>{let tot=0;for(const tk of toks){const sc=Math.max(tokScore(tk,it.name,5),tokScore(tk,it.tags,3.5),tokScore(tk,it.cat,2.5),tokScore(tk,it.kind,1.5),tokScore(tk,it.desc,1));if(!sc){tot=0;break}tot+=sc}
    if(tot>0)out.push({it,sc:tot+(it.name.includes(nq)?12:0)-(it.t==="c"?1:0)})});
  return out.sort((a,b)=>b.sc-a.sc).slice(0,8).map(x=>x.it)}
const qi=$("#q"),qr=$("#sres"),qx=$("#qx");let sel=-1,rows=[];
const thumb=o=>o.image_url?`<img alt="" loading="lazy" src="${esc(o.image_url)}">`:`<span class="sth">${ico(o.icon||(cm[o.category_id]||{}).icon)}</span>`;
const rowHtml=(it,i)=>{const o=it.o;if(it.t==="c")return `<div class="sri" role="option" id="sr${i}" data-scat="${o.id}"><span class="sth">${thumb(o)}</span><span class="stx"><b>${esc(o.name)}</b><small>${svcs.filter(s=>s.category_id===o.id).length} ${t("d_items")}</small></span><em>صنف</em></div>`;
  const c=cm[o.category_id];return `<div class="sri" role="option" id="sr${i}" data-sid="${o.id}"><span class="sth">${thumb(o)}</span><span class="stx"><b>${esc(o.name)}</b><small>${esc((c?c.name+" • ":"")+(o.short_desc||""))}</small></span><em>${o.kind==="product"?"منتج":"خدمة"} • ${fmt(o)}</em></div>`};
function showRes(){const q=qi.value.trim();qx.hidden=!q;let html="";rows=[];sel=-1;
  if(!q){const feat=svcs.filter(s=>s.is_featured).concat(svcs).filter((s,i,a)=>a.indexOf(s)===i).slice(0,4);
    html=(cats.length?`<div class="sh2">الأصناف</div><div class="sch">${cats.map(c=>`<button type="button" data-scat="${c.id}">${esc(c.name)}</button>`).join("")}</div>`:"")+
      (feat.length?`<div class="sh2">الأكثر طلباً</div>`+feat.map((s,i)=>{rows.push(s);return rowHtml({t:"s",o:s},i)}).join(""):"")}
  else{const r=search(q);rows=r.map(x=>x.o);html=r.length?r.map(rowHtml).join(""):`<div class="sno">لا توجد نتائج لـ «${esc(q)}»</div>`;
    html+=`<button type="button" class="sask" data-sask>لم تجد ما تبحث عنه؟ اسألنا عبر واتساب ←</button>`}
  qr.innerHTML=html;qr.hidden=false;qi.setAttribute("aria-expanded","true")}
const hideRes=()=>{qr.hidden=true;qi.setAttribute("aria-expanded","false");qi.removeAttribute("aria-activedescendant")};
const mark=()=>{$$("#sres .sri").forEach((e,i)=>e.classList.toggle("on",i===sel));const a=$("#sres .sri.on");if(a){qi.setAttribute("aria-activedescendant",a.id);a.scrollIntoView({block:"nearest"})}};
const pickRow=e=>{if(!e)return;hideRes();qi.blur();if(e.dataset.sid)showSvc(e.dataset.sid);else if(e.dataset.scat)showCat(e.dataset.scat)};
qi.addEventListener("input",showRes);qi.addEventListener("focus",showRes);
qi.addEventListener("keydown",e=>{const n=$$("#sres .sri").length;
  if(e.key==="ArrowDown"){e.preventDefault();if(qr.hidden)showRes();sel=n?(sel+1)%n:-1;mark()}
  else if(e.key==="ArrowUp"){e.preventDefault();sel=n?(sel<=0?n-1:sel-1):-1;mark()}
  else if(e.key==="Enter"){e.preventDefault();pickRow($$("#sres .sri")[sel>=0?sel:0])}
  else if(e.key==="Escape"){if(qi.value){qi.value="";showRes()}else{hideRes();qi.blur()}}});
qx.onclick=()=>{qi.value="";qi.focus();showRes()};
qr.addEventListener("mousedown",e=>e.preventDefault());
qr.addEventListener("click",e=>{const a=e.target.closest("[data-sid],[data-scat]");if(a&&a.classList.contains("sri"))return pickRow(a);
  const c=e.target.closest("button[data-scat]");if(c){hideRes();showCat(c.dataset.scat);return}
  if(e.target.closest("[data-sask]")){const v=qi.value.trim();hideRes();qi.blur();open("");f.notes.value=v?`أبحث عن: ${v}`:""}});
document.addEventListener("click",e=>{if(!e.target.closest(".sbox"))hideRes()});
document.addEventListener("keydown",e=>{if(e.key==="/"&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)){e.preventDefault();qi.focus()}});

/* ---------- nav + motion ---------- */
const mn=$("#menu"),bg=$("#burger"),hd=$("#top");
const setMenu=o=>{mn.classList.toggle("open",o);hd.classList.toggle("menu-open",o);bg.setAttribute("aria-expanded",String(o));if(o){hideRes();qi.blur()}};
bg.onclick=()=>setMenu(!mn.classList.contains("open"));
mn.onclick=e=>{if(e.target.tagName==="A")setMenu(false)};
document.addEventListener("click",e=>{if(mn.classList.contains("open")&&!e.target.closest("#menu,#burger"))setMenu(false)});
addEventListener("resize",()=>{if(innerWidth>860)setMenu(false)});
const io=new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting){x.target.classList.add("in");io.unobserve(x.target)}}),{threshold:.1});
function observe(){$$(".rv:not(.in)").forEach(e=>io.observe(e))}
if(!matchMedia("(prefers-reduced-motion:reduce)").matches){
 const r=D;let tt;addEventListener("scroll",()=>{cancelAnimationFrame(tt);tt=requestAnimationFrame(()=>r.style.setProperty("--sy",scrollY))},{passive:true});
 $(".hero").addEventListener("pointermove",e=>{r.style.setProperty("--mx",e.clientX/innerWidth-.5);r.style.setProperty("--my",e.clientY/innerHeight-.5)});
 if(matchMedia("(pointer:fine)").matches){
  $$(".gal").forEach(g=>{g.addEventListener("pointermove",e=>{const c=e.target.closest(".card");if(!c)return;const b=c.getBoundingClientRect(),x=(e.clientX-b.left)/b.width-.5,y=(e.clientY-b.top)/b.height-.5;c.style.transform=`perspective(800px) rotateY(${x*10}deg) rotateX(${-y*10}deg) translateZ(6px)`});
  g.addEventListener("pointerout",e=>{const c=e.target.closest(".card");if(c)c.style.transform=""})});
  document.addEventListener("pointermove",e=>{const b=e.target.closest(".mag");if(!b)return;const k=b.getBoundingClientRect();b.style.transform=`translate(${(e.clientX-k.left-k.width/2)*.15}px,${(e.clientY-k.top-k.height/2)*.25}px)`});
  document.addEventListener("pointerout",e=>{const b=e.target.closest(".mag");if(b)b.style.transform=""})}}

/* ---------- start ---------- */
applyTheme();applyBg();
setLang();
{const h=location.hash.match(/^#svc-(.+)$/);if(h)showSvc(h[1])}
})();


/* ---------- الأقسام: تظهر فقط عند اختيارها ---------- */
(()=>{
const stage=$("#stage"),tiles=$("#tiles");if(!stage||!tiles)return;
const DEF=[["services","خدماتنا","صيانة وخدمات تقنية","wrench"],["new","منتجات جديدة","أجهزة وإكسسوارات","store"],["used","منتجات مستعملة","بأسعار مناسبة","desktop"],["sell","نشتري منك","بيع قطعك المستعملة","camera"],["pickup","استلام وصيانة","نستلم جهازك ونرجعه","laptop"],["pricing","الأسعار","أسعار واضحة","file"],["how","كيف نعمل","خطوات بسيطة","spark"],["contact","تواصل معنا","نرد عليك بسرعة","phone"]];
let cur=null;
const avail=()=>DEF.filter(d=>{const e=document.getElementById(d[0]);return e&&!e.hidden});
function build(){tiles.innerHTML=avail().map(d=>`<button type="button" class="tl${cur===d[0]?" on":""}" role="tab" data-sec="${d[0]}" aria-selected="${cur===d[0]}"><i class="tli">${ico(d[3])}</i><span><b>${d[1]}</b><small>${d[2]}</small></span><em aria-hidden="true">▾</em></button>`).join("")}
function closeSec(back){if(!cur)return;const e=document.getElementById(cur);e&&e.classList.remove("open");cur=null;build();
  if(back!==false)$("#picker").scrollIntoView({behavior:"smooth",block:"start"});
  if(location.hash&&!location.hash.startsWith("#svc-"))history.replaceState(null,"",location.pathname+location.search)}
function openSec(id,scroll){const e=document.getElementById(id);if(!e||e.hidden||e.parentNode!==stage)return;
  stage.querySelectorAll(":scope>section.open").forEach(s=>s.classList.remove("open"));
  e.classList.add("open");cur=id;e.querySelectorAll(".rv").forEach(x=>x.classList.add("in"));build();
  dispatchEvent(new Event("resize"));
  if(scroll!==false)requestAnimationFrame(()=>e.scrollIntoView({behavior:"smooth",block:"start"}));
  if(!location.hash.startsWith("#svc-"))history.replaceState(null,"","#"+id)}
stage.querySelectorAll(":scope>section").forEach(s=>{const w=s.querySelector(".wrap");if(!w)return;
  const b=document.createElement("button");b.type="button";b.className="stg-x";b.dataset.close="";b.innerHTML="إخفاء القسم <span aria-hidden=\"true\">✕</span>";w.prepend(b)});
tiles.addEventListener("click",e=>{const b=e.target.closest("[data-sec]");if(!b)return;b.dataset.sec===cur?closeSec():openSec(b.dataset.sec)});
stage.addEventListener("click",e=>{if(e.target.closest("[data-close]"))closeSec()});
document.addEventListener("click",e=>{const a=e.target.closest('a[href^="#"]');if(!a)return;const id=a.getAttribute("href").slice(1),el=id&&document.getElementById(id);
  if(el&&el.parentNode===stage){e.preventDefault();try{setMenu(false)}catch(x){}cur===id?el.scrollIntoView({behavior:"smooth",block:"start"}):openSec(id)}});
new MutationObserver(()=>{if(cur){const e=document.getElementById(cur);if(!e||e.hidden)cur=null}build()}).observe(stage,{attributes:true,attributeFilter:["hidden"],subtree:true});
addEventListener("hashchange",()=>{const id=location.hash.slice(1);if(id&&id!==cur&&document.getElementById(id)&&document.getElementById(id).parentNode===stage)openSec(id)});
build();
const h0=location.hash.slice(1);if(h0&&!h0.startsWith("svc-"))setTimeout(()=>openSec(h0),300);
})();
