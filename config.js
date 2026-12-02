// الإعدادات الوحيدة المطلوبة في الكود: مفاتيح Supabase العامة (anon/publishable فقط)
window.LT = {
  SUPABASE_URL: "https://boiwsobepdersnssbhgs.supabase.co",
  SUPABASE_KEY: "sb_publishable_nPccaLIv4TIF_GccHGjrAQ_YMmw1GFQ",
  lang: "ar",
  // قيم احتياطية تظهر فقط إذا تعذر تحميل الإعدادات من قاعدة البيانات
  defaults: {
    brand_ar:"Tec Aqaba", brand_en:"Tec Aqaba", whatsapp:"962795272194",
    tagline:"التكنولوجيا أسهل مع Tec Aqaba.", location:"العقبة، الأردن",
    pickup_hours:"من الساعة 11 مساءً إلى الساعة 1 ظهراً", pickup_fee:"تُحدد عند التأكيد", delivery_fee:"تُحدد عند التأكيد",
    hero_title:"كل مشاكل التقنية..\nإلها حل.",
    hero_subtitle:"من صيانة أجهزتك إلى خدماتك الإلكترونية، بنوفر عليك الوقت والجهد وبنساعدك بخطوات بسيطة.",
    pickup_lead:"مش ضروري تطلع من بيتك. بننسق معك لاستلام جهازك، فحصه، صيانته، وإرجاعه بعد ما نخلص.",
    pickup_clk1:"11 م", pickup_clk2:"1 ظ",
    pickup_note:"مواعيد الاستلام من الساعة 11 مساءً إلى الساعة 1 ظهراً، ويتم تأكيد الموعد عبر واتساب. لا نضمن التوفر قبل التأكيد.",
    services_title:"اكتشف الخدمات", section_categories_title:"أصنافنا", pickup_title:"جهازك علينا.. من الاستلام للتسليم.",
    pricing_title:"أسعار واضحة", how_title:"كيف نعمل", contact_title:"جاهز نبدأ؟",
    logo_url:"logo.webp",
    new_title:"منتجات جديدة", new_lead:"إكسسوارات، أحبار، لابتوبات، شاشات وكمبيوترات.. اختار المنتج وبنأكدلك التوفر والسعر عبر واتساب.",
    used_title:"منتجات مستعملة", used_lead:"أجهزة وقطع مستعملة بسعر أوفر. اطلب عبر واتساب واسأل عن حالة القطعة قبل ما تقرر.",
    sell_title:"بتبيع قطعة مستعملة؟", sell_lead:"قطع كمبيوتر، أجهزة بلايستيشن، ايدات وألعاب.. صوّرها، حدّد موقعك على الخريطة، واكتب وصفها، وبنوصلنا كل التفاصيل عبر واتساب."
  },
  // مناطق التوصيل: تُدار بالكامل من لوحة التحكم (سطر لكل منطقة، والسطر الذي يبدأ بـ # عنوان مجموعة)
  parseAreas(txt){
    const out=[];let g=null;
    String(txt||"").split("\n").map(x=>x.trim()).filter(Boolean).forEach(l=>{
      if(l.startsWith("#")){g={name:l.replace(/^#\s*/,""),items:[]};out.push(g)}
      else{if(!g){g={name:"",items:[]};out.push(g)}g.items.push(l)}});
    return out},
  mapCenter:[29.5321,35.0063],
  icons: { laptop:"M4 5h16v11H4zM2 19h20", phone:"M8 2h8a1 1 0 011 1v18a1 1 0 01-1 1H8a1 1 0 01-1-1V3a1 1 0 011-1zM11 18h2",
    printer:"M7 8V3h10v5M6 17H4v-7h16v7h-2M7 14h10v7H7z", wifi:"M2 9a15 15 0 0120 0M5 12.5a10 10 0 0114 0M8.5 16a5 5 0 017 0M12 19.5h.01",
    shield:"M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z", file:"M6 2h8l5 5v15H6zM14 2v5h5", store:"M3 9l2-5h14l2 5M4 9v11h16V9M9 20v-6h6v6",
    wrench:"M14 6a4 4 0 005 5l-9 9a2.1 2.1 0 01-3-3l9-9a4 4 0 00-2-2z", camera:"M3 7h4l2-3h6l2 3h4v12H3zM12 17a4 4 0 100-8 4 4 0 000 8z",
    spark:"M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z",
    monitor:"M3 4h18v12H3zM8 20h8M12 16v4", desktop:"M5 3h14v18H5zM9 7h6M9 11h6M12 17h.01",
    drop:"M12 3s6 6.5 6 11a6 6 0 01-12 0c0-4.5 6-11 6-11z", plug:"M9 2v5M15 2v5M6 7h12v4a6 6 0 01-12 0zM12 17v5",
    gamepad:"M6 8h12a4 4 0 014 4v2a3 3 0 01-5.2 2L15 14H9l-1.8 2A3 3 0 012 14v-2a4 4 0 014-4zM8 10v4M6 12h4M16 11h.01M18 13h.01",
    cpu:"M7 7h10v10H7zM10 10h4v4h-4zM9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3",
    ig:"M7 3h10a4 4 0 014 4v10a4 4 0 01-4 4H7a4 4 0 01-4-4V7a4 4 0 014-4zM12 16a4 4 0 100-8 4 4 0 000 8zM17.5 6.5h.01",
    fb:"M14 8h3V4h-3a4 4 0 00-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8.5a.5.5 0 01.5-.5z" },
  ico(k){ return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${LT.icons[k]||LT.icons.spark}"/></svg>`; },
  t(k){ const d=LT.dict||{}; return (d[LT.lang]&&d[LT.lang][k])??(d.ar&&d.ar[k])??k; },
  loc(o,k){ return (o?o[k]:"")||""; },
  money(n){ return `${n} ${LT.t("jd")}`; },
  fmt(s){ const p=s.price,t=LT.t; return {fixed:LT.money(p),starting:`${t("from")} ${LT.money(p)}`,free:t("free"),inspection:t("insp"),custom:t("custom")}[s.price_type]||""; },
  esc(s){ return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); },
  wa(num,lines){ return `https://wa.me/${String(num).replace(/\D/g,"")}?text=${encodeURIComponent(lines.join("\n"))}`; },
  go(u){ const w=window.open(u,"_blank"); if(!w) location.href=u; }
};
