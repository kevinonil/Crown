/* CROWN GRAND STRATEGY SYSTEMS — v1
   Persistent simulation layer: estates, markets, trade, houses, court, research and crises.
   No dependencies; works offline and migrates older CROWN saves. */
(function(){
"use strict";
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const pick=a=>a[Math.floor(Math.random()*a.length)];
const GOODS={
 grain:{name:"غله",base:4,unit:"کیسه"},livestock:{name:"دام",base:9,unit:"راس"},
 timber:{name:"چوب",base:7,unit:"بار"},stone:{name:"سنگ",base:5,unit:"بار"},
 iron:{name:"آهن",base:15,unit:"شمش"},cloth:{name:"پارچه",base:12,unit:"طاقه"},
 tools:{name:"ابزار",base:22,unit:"جعبه"},salt:{name:"نمک",base:8,unit:"کیسه"},
 wine:{name:"شراب",base:13,unit:"بشکه"}
};
const PROVINCES=[
 {name:"دشت سپید",kind:"کشاورزی",terrain:"دشت",specialty:"grain",pop:6100,dev:2,loyalty:76,prosperity:62},
 {name:"بندر مهتاب",kind:"بندری",terrain:"ساحل",specialty:"cloth",pop:4700,dev:2,loyalty:71,prosperity:67},
 {name:"دره آهن",kind:"معدنی",terrain:"کوهستان",specialty:"iron",pop:3900,dev:2,loyalty:68,prosperity:55},
 {name:"باغستان",kind:"باغداری",terrain:"تپه‌زار",specialty:"wine",pop:4300,dev:2,loyalty:81,prosperity:70},
 {name:"جنگل کهن",kind:"جنگلی",terrain:"جنگل",specialty:"timber",pop:3500,dev:2,loyalty:74,prosperity:60},
 {name:"مراتع بلند",kind:"دامداری",terrain:"مرتع",specialty:"livestock",pop:2800,dev:2,loyalty:79,prosperity:65},
 {name:"نمکزار سپید",kind:"معدنی",terrain:"کویری",specialty:"salt",pop:2200,dev:1,loyalty:67,prosperity:52},
 {name:"شهر آهنگران",kind:"صنعتی",terrain:"دشت",specialty:"tools",pop:5100,dev:3,loyalty:73,prosperity:64}
];
const HOUSES=[
 {id:"mehr",name:"خاندان مهرآیین",seat:"دشت سپید",land:18,influence:64,loyalty:73,ambition:42,wealth:68,traits:"زمین‌دار، محافظه‌کار",rival:"soren"},
 {id:"soren",name:"خاندان سورن",seat:"شمال",land:15,influence:58,loyalty:61,ambition:76,wealth:72,traits:"مرزی، جاه‌طلب",rival:"mehr"},
 {id:"navid",name:"خاندان نوید",seat:"بندر مهتاب",land:12,influence:51,loyalty:79,ambition:48,wealth:88,traits:"بازرگان، عمل‌گرا",rival:""},
 {id:"azad",name:"خاندان آزادگان",seat:"جنوب",land:14,influence:47,loyalty:84,ambition:34,wealth:55,traits:"کشاورز، مردمی",rival:""},
 {id:"kavian",name:"خاندان کاویان",seat:"شرق",land:11,influence:43,loyalty:66,ambition:59,wealth:62,traits:"دیوانی، بانفوذ",rival:""},
 {id:"roshan",name:"خاندان روشن‌دل",seat:"پایتخت",land:8,influence:38,loyalty:91,ambition:28,wealth:49,traits:"دانش‌دوست، درباری",rival:""}
];
const TECH=[
 {id:"crop",name:"تناوب کشت",branch:"کشاورزی",cost:95,days:8,requires:[],desc:"افزایش بازده زمین و کاهش نوسان برداشت."},
 {id:"irrigation",name:"مهندسی آب",branch:"کشاورزی",cost:150,days:12,requires:["crop"],desc:"بهبود پایداری تولید در سال‌های کم‌بارش."},
 {id:"mills",name:"آسیاب‌های آبی",branch:"کشاورزی",cost:180,days:14,requires:["irrigation"],desc:"افزایش ارزش افزوده غله و اشتغال روستایی."},
 {id:"ledger",name:"دفترهای مالیاتی",branch:"اداره",cost:110,days:9,requires:[],desc:"شفافیت مالی و کاهش نشت درآمد."},
 {id:"bureau",name:"دیوان‌سالاری حرفه‌ای",branch:"اداره",cost:170,days:13,requires:["ledger"],desc:"افزایش ظرفیت اداره استان‌ها."},
 {id:"law",name:"آیین دادرسی",branch:"اداره",cost:185,days:14,requires:["bureau"],desc:"کاهش اختلافات حقوقی و هزینه اداره."},
 {id:"caravan",name:"راه‌های کاروانی",branch:"بازرگانی",cost:100,days:8,requires:[],desc:"کاهش زمان سفر کاروان‌ها."},
 {id:"weights",name:"استاندارد اوزان",branch:"بازرگانی",cost:155,days:11,requires:["caravan"],desc:"افزایش اعتماد بازار و درآمد مبادلات."},
 {id:"banks",name:"اعتبار بازرگانان",branch:"بازرگانی",cost:210,days:16,requires:["weights"],desc:"امکان قراردادهای بزرگ‌تر."},
 {id:"schools",name:"مدارس وقفی",branch:"دانش",cost:120,days:10,requires:[],desc:"افزایش تولید دانش و مهارت."},
 {id:"medicine",name:"دانش درمان",branch:"دانش",cost:175,days:13,requires:["schools"],desc:"کاهش اثر بحران‌های جمعیتی."},
 {id:"archives",name:"بایگانی سلطنتی",branch:"دانش",cost:220,days:17,requires:["medicine"],desc:"افزایش نفوذ و کیفیت تصمیم‌گیری."}
];
const POLICIES=[
 {id:"land",name:"ثبت زمین‌های سلطنتی",cost:90,days:20,desc:"درآمد مالیاتی بیشتر؛ حساسیت خاندان‌های زمین‌دار.",effects:{income:5,noble:-2}},
 {id:"guild",name:"منشور اصناف",cost:110,days:24,desc:"رونق بازار و افزایش نفوذ بازرگانان.",effects:{trade:1,merchant:3}},
 {id:"roads",name:"نگهداری راه‌های شاهی",cost:130,days:30,desc:"سرعت کاروان‌ها بیشتر و هزینه نگهداری روزانه.",effects:{route:1,upkeep:2}},
 {id:"grain",name:"ذخیره‌سازی غله",cost:100,days:25,desc:"کاهش نوسان قیمت و تاب‌آوری در کمبود غذا.",effects:{food:1}},
 {id:"justice",name:"دادگاه‌های استانی",cost:125,days:30,desc:"کاهش نارضایتی محلی و تقویت مشروعیت.",effects:{order:1,legitimacy:1}},
 {id:"charter",name:"منشور شهرها",cost:150,days:35,desc:"خودگردانی بیشتر شهرها و افزایش رونق.",effects:{prosperity:2,noble:-1}}
];
const CRISES=[
 {id:"drought",title:"خشکسالی در دشت سپید",text:"بارندگی کمتر از انتظار بوده و ذخیره غله استان رو به کاهش است. شورای محلی برای تأمین آب و آذوقه درخواست تصمیم فوری دارد.",choices:[
  {id:"reserve",label:"گشودن ذخایر سلطنتی",desc:"هزینه ۱۲۰ طلا؛ کاهش فشار بر مردم و حفظ وفاداری.",apply:s=>{s.gold-=120;s.food+=130;s.regions[2].loyalty=clamp(s.regions[2].loyalty+7,0,100);s.systems.provinces[0].prosperity=clamp(s.systems.provinces[0].prosperity+4,0,100)}},
  {id:"water",label:"سرمایه‌گذاری در آب‌رسانی",desc:"هزینه ۱۸۰ طلا و ۳۰ سنگ؛ راه‌حل بلندمدت.",apply:s=>{s.gold-=180;s.stone=Math.max(0,s.stone-30);s.systems.provinces[0].buildings.push("آب‌انبار");s.systems.provinces[0].prosperity=clamp(s.systems.provinces[0].prosperity+10,0,100)}},
  {id:"wait",label:"انتظار تا بارندگی",desc:"بدون هزینه؛ خطر افت وفاداری و تولید.",apply:s=>{s.regions[2].loyalty=clamp(s.regions[2].loyalty-8,0,100);s.stable=clamp(s.stable-3,0,100)}}
 ]},
 {id:"guild_dispute",title:"اختلاف اصناف بندر",text:"صاحبان کارگاه‌ها و بازرگانان بندر مهتاب بر سر عوارض بازار اختلاف دارند. توقف فعالیت بازار می‌تواند درآمد چند استان را کاهش دهد.",choices:[
  {id:"reduce",label:"کاهش موقت عوارض",desc:"درآمد کوتاه‌مدت کمتر؛ اعتماد بازرگانان بیشتر.",apply:s=>{s.tax=Math.max(.7,s.tax-.1);s.systems.houses.find(h=>h.id==="navid").loyalty=clamp(s.systems.houses.find(h=>h.id==="navid").loyalty+8,0,100)}},
  {id:"hearing",label:"تشکیل دادگاه بازرگانی",desc:"هزینه ۷۰ طلا؛ حل اختلاف از راه داوری.",apply:s=>{s.gold-=70;s.systems.neighbors[2].trust=clamp(s.systems.neighbors[2].trust+3,0,100);s.stable=clamp(s.stable+2,0,100)}},
  {id:"enforce",label:"اجرای سخت‌گیرانه قانون",desc:"درآمد عوارض حفظ می‌شود؛ نارضایتی اصناف بالا می‌رود.",apply:s=>{s.gold+=60;s.factions[1].grievance=clamp(s.factions[1].grievance+12,0,100)}}
 ]},
 {id:"noble_petition",title:"دادخواست خاندان سورن",text:"خاندان سورن خواهان اختیارات بیشتر در اداره نواحی شمالی است. پذیرش درخواست، نفوذ خاندان را بالا می‌برد؛ رد آن ممکن است ائتلافی از مخالفان دربار بسازد.",choices:[
  {id:"grant",label:"واگذاری حق اداره محلی",desc:"وفاداری خاندان بیشتر؛ اقتدار مرکزی اندکی کمتر.",apply:s=>{let h=s.systems.houses.find(x=>x.id==="soren");h.loyalty=clamp(h.loyalty+12,0,100);h.influence=clamp(h.influence+8,0,100);s.regions[1].loyalty=clamp(s.regions[1].loyalty+4,0,100)}},
  {id:"negotiate",label:"مذاکره و امتیاز محدود",desc:"هزینه ۵۰ نفوذ؛ حفظ تعادل قدرت.",apply:s=>{s.influence=Math.max(0,s.influence-50);let h=s.systems.houses.find(x=>x.id==="soren");h.loyalty=clamp(h.loyalty+5,0,100);h.ambition=clamp(h.ambition-5,0,100)}},
  {id:"reject",label:"رد دادخواست",desc:"اقتدار سلطنت حفظ می‌شود؛ نارضایتی خاندان افزایش می‌یابد.",apply:s=>{let h=s.systems.houses.find(x=>x.id==="soren");h.loyalty=clamp(h.loyalty-14,0,100);h.ambition=clamp(h.ambition+8,0,100);s.legitimacy=clamp(s.legitimacy-2,0,100)}}
 ]},
 {id:"royal_debt",title:"فشار بر خزانه سلطنتی",text:"هزینه نگهداری دیوان و تعهدات دربار از درآمد جاری بیشتر شده است. خزانه‌دار سه راهکار برای بازگرداندن تعادل پیشنهاد کرده است.",choices:[
  {id:"loan",label:"وام از بازرگانان",desc:"دریافت ۲۵۰ طلا؛ بازپرداخت تدریجی با بهره.",apply:s=>{s.gold+=250;s.systems.debt+=290;s.systems.houses.find(h=>h.id==="navid").influence=clamp(s.systems.houses.find(h=>h.id==="navid").influence+4,0,100)}},
  {id:"sell",label:"فروش امتیازهای انحصاری",desc:"دریافت ۱۸۰ طلا؛ کاهش اعتبار دربار.",apply:s=>{s.gold+=180;s.prestige=Math.max(0,s.prestige-4);s.systems.market.reputation=clamp(s.systems.market.reputation-3,0,100)}},
  {id:"cut",label:"کاهش هزینه‌های دربار",desc:"بدون درآمد فوری؛ کاهش هزینه روزانه و رضایت درباریان.",apply:s=>{s.systems.courtBudget=Math.max(2,s.systems.courtBudget-2);s.advisors.forEach(a=>a.loyalty=clamp(a.loyalty-3,0,100))}}
 ]}
];
function ensure(s){
 if(s.systems&&s.systems.version>=1)return s;
 const old=s.systems||{};
 const regions=s.regions||[];
 regions.forEach((r,i)=>{if(!r.id)r.id="province_"+i;if(!r.prosperity)r.prosperity=clamp(48+r.dev*7,0,100);if(!r.unrest)r.unrest=100-r.loyalty;if(!r.specialty)r.specialty=["grain","iron","grain","cloth"][i%4];if(!r.terrain)r.terrain=["دشت","کوهستان","دشت","ساحل"][i%4];if(!r.stocks)r.stocks={grain:100+Math.round(r.pop/70),timber:30,stone:25,iron:12};if(!r.buildings)r.buildings=[];});
 PROVINCES.forEach((p,i)=>{if(!regions.some(r=>r.name===p.name))regions.push({id:"province_extra_"+i,name:p.name,kind:p.kind,terrain:p.terrain,specialty:p.specialty,pop:p.pop,dev:p.dev,loyalty:p.loyalty,food:2,gold:6,buildings:[],prosperity:p.prosperity,unrest:100-p.loyalty,stocks:{grain:100,timber:25,stone:20,iron:10}})});
 s.systems=Object.assign({
  version:1,provinces:regions.map(r=>({id:r.id,name:r.name,terrain:r.terrain,specialty:r.specialty,prosperity:r.prosperity,unrest:r.unrest,stocks:r.stocks,buildings:r.buildings.slice(),tax:1,governor:null,investment:0})),
  goods:{grain:600,livestock:90,timber:s.wood||300,stone:s.stone||250,iron:s.iron||120,cloth:80,tools:35,salt:75,wine:55},
  market:{prices:{},history:[],reputation:62,lastUpdate:0},
  routes:[
   {id:"r1",name:"راه شمالی",from:"پایتخت",to:"شمال",good:"iron",amount:8,days:4,remaining:0,active:false,profit:0,level:1,risk:12},
   {id:"r2",name:"کاروان جنوب",from:"جنوب",to:"پایتخت",good:"grain",amount:35,days:3,remaining:0,active:false,profit:0,level:1,risk:8},
   {id:"r3",name:"جاده بندر",from:"بندر مهتاب",to:"سوران",good:"cloth",amount:10,days:6,remaining:0,active:false,profit:0,level:1,risk:18}
  ],
  houses:HOUSES.map(x=>Object.assign({},x)),
  neighbors:(s.countries||[]).map((c,i)=>({name:c.name,relation:c.relation,trust:c.trust,power:c.power,treasury:500+i*100,stability:60+i*5,trade:c.trade,stance:c.relation<0?"رقیب":"محتاط",lastMove:0,goal:["trade","influence","security","prestige"][i%4]})),
  tech:Object.fromEntries(TECH.map(t=>[t.id,0])),research:null,policies:[],policyCooldown:{},policyDuration:{},debt:0,courtBudget:8,
  court:{appointments:{treasurer:0,steward:1,envoy:2,judge:3,scholar:4},favor:55,ceremony:0},
  crisis:null,crisisCooldown:0,missions:{},ledger:[],yearStats:{income:0,expense:0,trade:0,food:0},turn:0,
  history:["آغاز دوره تازه دودمان آذرنشان"],succession:{heir:"شاهزاده مهراد",heirAge:22,eligible:true,transitioned:false},
  policyEffects:{income:0,trade:0,route:0,upkeep:0,food:0,order:0,legitimacy:0,prosperity:0}
 },old);
 TECH.forEach(t=>{if(typeof s.systems.tech[t.id]!=="number")s.systems.tech[t.id]=0});
 s.systems.provinces=regions.map((r,i)=>Object.assign(s.systems.provinces[i]||{}, {id:r.id,name:r.name,terrain:r.terrain,specialty:r.specialty,prosperity:r.prosperity,unrest:r.unrest,stocks:r.stocks,buildings:r.buildings,tax:r.tax||1,governor:r.governor||null,investment:r.investment||0}));
 s.systems.neighbors=(s.countries||[]).map((c,i)=>Object.assign(s.systems.neighbors[i]||{}, {name:c.name,relation:c.relation,trust:c.trust,power:c.power,trade:c.trade}));
 Object.keys(GOODS).forEach(k=>{if(!s.systems.market.prices[k])s.systems.market.prices[k]=GOODS[k].base});
 s.systems.market.history=s.systems.market.history||[];
 return s;
}
function money(n){return Math.round(n).toLocaleString("fa-IR")}
function goodsName(k){return GOODS[k]?GOODS[k].name:k}
function tabHtml(s,tab){
 const z=s.systems;
 if(tab==="estates"){
  return panel("استان‌ها و املاک","شبکه اداره سرزمین",'<p class="mutedline">هر استان جمعیت، رونق، وفاداری، تولید تخصصی و ذخایر محلی خودش را دارد. سرمایه‌گذاری در یک ناحیه، اولویت‌های نواحی دیگر را تغییر می‌دهد.</p><div class="grand-grid">'+s.regions.map((r,i)=>{let p=z.provinces[i];return '<article class="grand-card"><div class="grand-card-head"><span class="seal">♜</span><div><b>'+r.name+'</b><small>'+r.terrain+' · '+r.kind+'</small></div><strong>سطح '+money(r.dev)+'</strong></div><div class="grand-metrics"><span>جمعیت <b>'+money(r.pop)+'</b></span><span>وفاداری <b>'+money(r.loyalty)+'٪</b></span><span>رونق <b>'+money(p.prosperity)+'٪</b></span><span>ناآرامی <b>'+money(p.unrest)+'٪</b></span></div><div class="grand-meter"><i style="width:'+p.prosperity+'%"></i></div><p class="mutedline">تخصص: '+goodsName(p.specialty)+' · فرماندار: '+(p.governor||"مستقیم زیر نظر تاج")+'</p><div class="grand-actions"><button data-gs="invest" data-id="'+i+'">سرمایه‌گذاری · ۱۰۰ طلا</button><button data-gs="governor" data-id="'+i+'">گماردن فرماندار</button><button data-gs="relief" data-id="'+i+'">تخفیف مالیاتی</button></div><small>ساختمان‌ها: '+(p.buildings.join("، ")||"بدون بنای ویژه")+'</small></article>'}).join("")+'</div>');
 }
 if(tab==="trade"){
  const prices=Object.keys(GOODS).map(k=>'<div class="market-row"><span>'+GOODS[k].name+'</span><b>'+money(z.market.prices[k])+' طلا</b><small>ذخیره '+money(z.goods[k])+'</small></div>').join("");
  return panel("بازارهای پادشاهی","قیمت‌ها و موجودی کالا",'<div class="market-grid">'+prices+'</div><p class="mutedline">قیمت‌ها هر پنج روز بر اساس موجودی، تولید استان‌ها و حجم مبادله تغییر می‌کنند. کمبود یک کالا، هزینه ساخت‌وساز و رضایت بازار را تحت تأثیر قرار می‌دهد.</p>')+
   panel("راه‌های بازرگانی","کاروان‌ها، قراردادها و جریان کالا",'<div class="route-list">'+z.routes.map(r=>'<article class="route-card"><div><b>'+r.name+'</b><small>'+r.from+' ← '+r.to+'</small></div><div class="route-spec"><span>'+goodsName(r.good)+' · '+money(r.amount)+' واحد</span><span>مدت '+money(r.days)+' روز · ریسک اقتصادی '+money(r.risk)+'٪</span><span>سود هر سفر '+money(r.profit)+' طلا</span><span>'+(r.remaining>0?"در مسیر · "+money(r.remaining)+" روز مانده":r.active?"آماده اعزام":"متوقف")+'</span></div><button data-gs="route" data-id="'+r.id+'">'+(r.active?"توقف قرارداد":"فعال‌سازی مسیر")+'</button></article>').join("")+'</div>');
 }
 if(tab==="houses"){
  return panel("خاندان‌های بزرگ","توازن قدرت و سیاست اشرافی",'<p class="mutedline">خاندان‌ها دارایی، زمین، جاه‌طلبی و روابط رقیب دارند. آن‌ها در ازای امتیاز و نفوذ از تاج حمایت می‌کنند؛ اما تمرکز بیش از حد قدرت می‌تواند استقلال دربار را محدود کند.</p><div class="grand-grid">'+z.houses.map(h=>'<article class="grand-card"><div class="grand-card-head"><span class="seal">⚜</span><div><b>'+h.name+'</b><small>مقر: '+h.seat+' · '+h.traits+'</small></div></div><div class="grand-metrics"><span>زمین <b>'+money(h.land)+'٪</b></span><span>نفوذ <b>'+money(h.influence)+'</b></span><span>وفاداری <b>'+money(h.loyalty)+'٪</b></span><span>جاه‌طلبی <b>'+money(h.ambition)+'٪</b></span></div><div class="grand-meter"><i style="width:'+h.loyalty+'%"></i></div><p class="mutedline">ثروت خانوادگی: '+money(h.wealth)+' · '+(h.rival?"رقابت با خاندان "+(z.houses.find(x=>x.id===h.rival)||{}).name:"بدون رقیب رسمی")+'</p><div class="grand-actions"><button data-gs="housegift" data-id="'+h.id+'">هدیه و امتیاز · ۸۰ طلا</button><button data-gs="househearing" data-id="'+h.id+'">فراخوان به دربار</button><button data-gs="housecharter" data-id="'+h.id+'">اعطای منشور · ۳۰ نفوذ</button></div></article>').join("")+'</div>');
 }
 if(tab==="court"){
  const roles=[["treasurer","خزانه‌دار"],["steward","ناظر املاک"],["envoy","فرستاده ارشد"],["judge","قاضی اعظم"],["scholar","دانشمند دربار"]];
  return panel("دربار و مناصب سلطنتی","انتصاب، حمایت و نفوذ",'<p class="mutedline">هر منصب اثر مشخصی بر حکومت دارد. مهارت، وفاداری و رابطه مشاور با خاندان‌ها بر عملکرد او اثر می‌گذارد.</p><div class="court-grid">'+roles.map(([id,label])=>{let n=z.court.appointments[id],a=s.advisors[n]||s.advisors[0];return '<article class="grand-card"><small>'+label+'</small><h3>'+a.name+'</h3><p class="mutedline">'+a.role+' · مهارت '+money(a.skill)+' · وفاداری '+money(a.loyalty)+'٪</p><div class="grand-meter"><i style="width:'+a.loyalty+'%"></i></div><button data-gs="appoint" data-id="'+id+'">تغییر انتصاب</button><button data-gs="rewardadvisor" data-id="'+n+'">پاداش · ۴۰ طلا</button></article>'}).join("")+'</div><div class="pill">بودجه روزانه دربار: '+money(z.courtBudget)+' طلا · اعتبار دربار: '+money(z.court.favor)+'٪</div>');
 }
 if(tab==="technology"){
  const done=id=>z.tech[id]>0;
  return panel("درخت دانش پادشاهی","پژوهش‌های چندشاخه",'<div class="tech-summary"><b>دانش ذخیره: '+money(s.knowledge)+'</b><span>'+(z.research?"پژوهش فعال: "+z.research.name+" · "+money(z.research.remaining)+" روز":"پژوهشی در جریان نیست")+'</span></div><div class="tech-grid">'+TECH.map(t=>{let ok=t.requires.every(done),active=z.research&&z.research.id===t.id;return '<article class="grand-card '+(done(t.id)?"tech-done":active?"tech-active":"")+'"><small>'+t.branch+'</small><h3>'+t.name+'</h3><p class="mutedline">'+t.desc+'</p><div class="tech-cost">هزینه '+money(t.cost)+' دانش · '+money(t.days)+' روز</div><small>پیش‌نیاز: '+(t.requires.length?t.requires.map(id=>TECH.find(x=>x.id===id).name).join("، "):"ندارد")+'</small><button data-gs="research" data-id="'+t.id+'" '+(!ok||done(t.id)||z.research?"disabled":"")+'>'+(done(t.id)?"تکمیل شده":active?"در حال پژوهش":!ok?"پیش‌نیاز لازم است":z.research?"پژوهش دیگری فعال است":"آغاز پژوهش")+'</button></article>'}).join("")+'</div>');
 }
 if(tab==="crises"){
  const crisis=z.crisis;
  const crisisTemplate=crisis&&CRISES.find(x=>x.id===crisis.id);
  return panel("شورای بحران","تصمیم‌های دشوار و پیامدهای بلندمدت",crisis?'<div class="crisis-sheet"><small>فرمان فوری · تصمیم سلطنتی</small><h2>'+crisis.title+'</h2><p>'+crisis.text+'</p><div class="crisis-choices">'+(crisisTemplate?crisisTemplate.choices:[]).map(c=>'<article><b>'+c.label+'</b><p class="mutedline">'+c.desc+'</p><button data-gs="crisis" data-id="'+c.id+'">صدور فرمان</button></article>').join("")+'</div></div>':'<div class="empty-state"><div class="seal">⚖</div><h3>در حال حاضر بحران فعالی وجود ندارد</h3><p>بحران‌ها بر اساس وضعیت خزانه، بازار، وفاداری خاندان‌ها و شرایط استان‌ها پدیدار می‌شوند. تصمیم‌های شتاب‌زده ممکن است پیامدهای چندماهه داشته باشند.</p><p class="mutedline">آخرین بحران: '+(z.history[0]||"هنوز ثبت نشده")+'</p></div>')+
  panel("دفتر تعهدات","بدهی‌ها و وضعیت ملی",'<div class="grand-metrics"><span>بدهی سلطنتی <b>'+money(z.debt)+' طلا</b></span><span>اعتبار بازار <b>'+money(z.market.reputation)+'٪</b></span><span>تعداد قراردادها <b>'+money(z.routes.filter(r=>r.active).length)+'</b></span><span>فناوری تکمیل‌شده <b>'+money(Object.values(z.tech).filter(v=>v>0).length)+'</b></span></div>');
 }
 return "";
}
function panel(title,sub,body){return '<section class="panel grand-panel"><div class="panelhead"><div><p class="eyebrow">'+sub+'</p><h2>'+title+'</h2></div></div>'+body+'</section>'}
function bind(s,render,toast,log){
 document.querySelectorAll("[data-gs]").forEach(b=>b.onclick=()=>{
  const a=b.dataset.gs,id=b.dataset.id,n=Number(id),z=s.systems;
  if(a==="policy"){enactPolicy(s,id,toast,log,render);return;}
  if(a==="invest"){let r=s.regions[n],p=z.provinces[n];if(s.gold<100)return toast("خزانه برای سرمایه‌گذاری کافی نیست.");s.gold-=100;p.investment+=1;p.prosperity=clamp(p.prosperity+7,0,100);r.dev+=1;r.loyalty=clamp(r.loyalty+2,0,100);log("سرمایه‌گذاری استانی","در "+r.name+" سرمایه‌گذاری شد؛ ظرفیت تولید و رونق افزایش یافت.");}
  if(a==="governor"){let p=z.provinces[n],r=s.regions[n];if(s.influence<12)return toast("برای انتصاب فرماندار به ۱۲ نفوذ نیاز است.");s.influence-=12;let candidates=s.advisors.filter(x=>x.job!=="governor");let cur=p.governor;p.governor=cur?null:candidates[(n+s.stats.days)%candidates.length].name;log("انتصاب استانی",p.governor?("فرماندار "+p.governor+" به "+r.name+" منصوب شد."):"اداره مستقیم "+r.name+" به دربار بازگشت.");}
  if(a==="relief"){let r=s.regions[n];if(s.gold<60)return toast("خزانه کافی نیست.");s.gold-=60;r.loyalty=clamp(r.loyalty+6,0,100);z.provinces[n].unrest=clamp(z.provinces[n].unrest-8,0,100);z.provinces[n].prosperity=clamp(z.provinces[n].prosperity+2,0,100);log("تخفیف مالیاتی","فشار مالیاتی در "+r.name+" برای یک دوره کاهش یافت.");}
  if(a==="route"){let r=z.routes.find(x=>x.id===id);if(!r)return;if(r.active){r.active=false;r.remaining=0;log("تعلیق قرارداد","مسیر "+r.name+" متوقف شد.");}else{if(s.gold<35)return toast("برای تجهیز کاروان به ۳۵ طلا نیاز است.");s.gold-=35;r.active=true;r.remaining=r.days;r.profit=calcProfit(s,r);log("گشایش مسیر تجاری","کاروان "+r.name+" به حرکت درآمد.");}}
  if(a==="housegift"){let h=z.houses.find(x=>x.id===id);if(s.gold<80)return toast("خزانه کافی نیست.");s.gold-=80;h.loyalty=clamp(h.loyalty+10,0,100);h.ambition=clamp(h.ambition-4,0,100);h.wealth=clamp(h.wealth+3,0,100);log("هدیه خاندان","هدیه سلطنتی روابط با "+h.name+" را بهبود داد.");}
  if(a==="househearing"){let h=z.houses.find(x=>x.id===id);if(s.influence<8)return toast("نفوذ کافی نیست.");s.influence-=8;h.loyalty=clamp(h.loyalty+5,0,100);h.ambition=clamp(h.ambition-6,0,100);z.court.favor=clamp(z.court.favor+2,0,100);log("جلسه دربار","نمایندگان "+h.name+" در شورای سلطنتی شنیده شدند.");}
  if(a==="housecharter"){let h=z.houses.find(x=>x.id===id);if(s.influence<30)return toast("نفوذ کافی نیست.");s.influence-=30;h.influence=clamp(h.influence+10,0,100);h.loyalty=clamp(h.loyalty+8,0,100);h.land=clamp(h.land+2,0,100);s.legitimacy=clamp(s.legitimacy-1,0,100);log("منشور خاندان","امتیازهای تازه‌ای به "+h.name+" اعطا شد؛ توازن قدرت تغییر کرد.");}
  if(a==="appoint"){let role=id;let idx=z.court.appointments[role];let next=(idx+1)%s.advisors.length;z.court.appointments[role]=next;log("تغییر منصب","مسئولیت "+({treasurer:"خزانه‌داری",steward:"املاک",envoy:"سفارت",judge:"دادگستری",scholar:"دانش"}[role])+" به "+s.advisors[next].name+" واگذار شد.");}
  if(a==="rewardadvisor"){let x=s.advisors[n];if(s.gold<40)return toast("خزانه کافی نیست.");s.gold-=40;x.loyalty=clamp(x.loyalty+8,0,100);z.court.favor=clamp(z.court.favor+2,0,100);log("پاداش دربار","به "+x.name+" پاداش پرداخت شد.");}
  if(a==="research"){let t=TECH.find(x=>x.id===id);if(!t||!t.requires.every(k=>z.tech[k]>0)||z.research||z.tech[id]>0)return toast("شرایط آغاز این پژوهش فراهم نیست.");if(s.knowledge<t.cost)return toast("دانش کافی نیست.");s.knowledge-=t.cost;z.research={id:t.id,name:t.name,remaining:t.days,total:t.days};log("آغاز پژوهش","پژوهش "+t.name+" آغاز شد و "+t.days+" روز زمان می‌برد.");}
  if(a==="crisis"){let c=z.crisis;if(!c)return;let template=CRISES.find(x=>x.id===c.id);let choice=template&&template.choices.find(x=>x.id===id);if(!choice)return;choice.apply(s);z.history.unshift(c.title+" — "+choice.label);z.history=z.history.slice(0,20);z.crisis=null;z.crisisCooldown=12;log("تصمیم شورای بحران",c.title+"؛ "+choice.label);}
  render();
 });
}
function calcProfit(s,r){const price=s.systems.market.prices[r.good]||GOODS[r.good].base;return Math.max(8,Math.round(price*r.amount*.32*(1+r.level*.12)*(s.systems.tech.banks?1.18:1)));}
function daily(s,log){
 const z=s.systems;z.turn++;
 z.neighbors.forEach((n,i)=>{if(s.countries&&s.countries[i]){n.relation=s.countries[i].relation;n.trust=s.countries[i].trust;n.trade=s.countries[i].trade;}});
 z.provinces.forEach((p,i)=>{
  const r=s.regions[i],base=2+Math.floor(r.dev*.8)+(z.tech.crop||0),bonus=z.policies.includes("grain")?2:0;
  const output=base+bonus+(p.specialty==="grain"?3:p.specialty==="iron"?2:1);
  p.stocks[p.specialty]=(p.stocks[p.specialty]||0)+output;
  if(p.specialty==="grain"){z.goods.grain+=output;}
  if(p.specialty==="iron"){z.goods.iron+=output;s.iron+=Math.max(0,Math.floor(output*.5));const stoneByproduct=Math.floor(output*.2);z.goods.stone+=stoneByproduct;s.stone+=stoneByproduct}
  if(p.specialty==="timber"){z.goods.timber+=output;s.wood+=Math.max(0,Math.floor(output*.5))}
  if(p.specialty!=="grain"&&p.specialty!=="iron"&&p.specialty!=="timber"&&GOODS[p.specialty])z.goods[p.specialty]=(z.goods[p.specialty]||0)+output
  p.stocks.grain=Math.max(0,(p.stocks.grain||0)-Math.ceil(r.pop/4500));
  const foodNeed=Math.ceil(r.pop/3200);if(p.stocks.grain<foodNeed&&z.goods.grain>0){const transfer=Math.min(foodNeed*2,z.goods.grain);p.stocks.grain+=transfer;z.goods.grain-=transfer;}const localFood=p.stocks.grain;
  if(localFood<foodNeed){p.prosperity=clamp(p.prosperity-.7,0,100);p.unrest=clamp(p.unrest+1,0,100);r.loyalty=clamp(r.loyalty-.25,0,100)}
  else{p.prosperity=clamp(p.prosperity+.025,0,100);p.unrest=clamp(p.unrest-.03,0,100)}
  if(p.governor){let a=s.advisors.find(x=>x.name===p.governor);if(a){p.prosperity=clamp(p.prosperity+(a.skill-60)*.003,0,100);a.loyalty=clamp(a.loyalty-.01,0,100)}}
  r.loyalty=clamp(r.loyalty+(p.prosperity-55)*.0015-p.unrest*.001,0,100);
 });
 if(z.turn%5===0){
  Object.keys(GOODS).forEach(k=>{let stock=z.goods[k]||0,base=GOODS[k].base,scarcity=clamp(1.7-(stock/180),.55,2.4);let trend=(Math.random()-.48)*.08;z.market.prices[k]=clamp(Math.round(base*scarcity*(1+trend)),Math.round(base*.45),Math.round(base*3.2));});
  z.market.history.unshift({day:s.day,month:s.month,year:s.year,prices:Object.assign({},z.market.prices)});z.market.history=z.market.history.slice(0,12);
 }
 z.routes.forEach(r=>{if(!r.active)return;if(r.remaining>0){r.remaining--;return}
  const price=z.market.prices[r.good]||GOODS[r.good].base;const revenue=Math.round(r.amount*price*.6);const cost=Math.round(r.amount*price*.18+12);
  if((z.goods[r.good]||0)<r.amount){r.remaining=1;r.risk=clamp(r.risk+1,4,35);return}
  z.goods[r.good]-=r.amount;s.gold+=revenue-cost;r.profit=revenue-cost;z.yearStats.trade+=r.profit;z.market.reputation=clamp(z.market.reputation+.2,0,100);
  if(Math.random()*100<r.risk){s.gold=Math.max(0,s.gold-Math.round(cost*.8));r.remaining=2;r.risk=clamp(r.risk-2,4,35);log("اختلال در مسیر تجاری","کاروان "+r.name+" با تأخیر روبه‌رو شد و هزینه اضافی ایجاد کرد.");}
  else{r.remaining=r.days;z.goods[r.good]+=Math.round(r.amount*.1);log("بازگشت کاروان","کاروان "+r.name+" با سود "+money(r.profit)+" طلا بازگشت.");}
 });
 if(z.research){z.research.remaining--;if(z.research.remaining<=0){z.tech[z.research.id]=1;log("پژوهش تکمیل شد","فناوری "+z.research.name+" به دست پژوهشگران دربار تکمیل شد.");z.research=null;}}
 z.houses.forEach(h=>{if(h.loyalty<35)h.ambition=clamp(h.ambition+.4,0,100);if(h.loyalty>75)h.ambition=clamp(h.ambition-.15,0,100);if(h.ambition>82&&z.turn%7===0){s.legitimacy=clamp(s.legitimacy-1,0,100);log("تنش اشرافی",h.name+" خواهان سهم بیشتری در تصمیم‌گیری سلطنتی است.");}});
 if(z.turn%5===0)z.neighbors.forEach((n,i)=>{if(n.offer&&n.offer.expires<z.turn){n.offer=null;n.trust=clamp(n.trust-2,0,100);}const change=(Math.random()-.5)*3;n.relation=clamp(n.relation+change,-100,100);n.stability=clamp(n.stability+(Math.random()-.48)*2,20,95);if(n.trade&&n.relation<-35){n.trade=false;log("پیمان تجاری لغو شد","دربار "+n.name+" به دلیل تیرگی روابط، مبادلات رسمی را متوقف کرد.");}if(z.turn-n.lastMove>15&&n.relation>35&&!n.trade&&!n.offer&&Math.random()<.22){n.lastMove=z.turn;n.offer={type:"trade",expires:z.turn+10};log("پیشنهاد همسایه","دربار "+n.name+" پیمان تجاری تازه‌ای پیشنهاد کرده است.");}
  if(s.countries&&s.countries[i]){s.countries[i].relation=n.relation;s.countries[i].trust=n.trust;s.countries[i].trade=n.trade;}});
 z.policies=z.policies.filter(id=>{
  const p=POLICIES.find(x=>x.id===id);if(!p)return false;
  z.policyDuration[id]=(z.policyDuration[id]||p.days)-1;
  if(z.policyDuration[id]<=0){delete z.policyDuration[id];Object.keys(p.effects).forEach(k=>z.policyEffects[k]=Math.max(0,(z.policyEffects[k]||0)-p.effects[k]));log("پایان سیاست",p.name+" به پایان دوره اجرا رسید.");return false;}
  if(id==="land")s.gold+=2;
  if(id==="guild")z.market.reputation=clamp(z.market.reputation+.12,0,100);
  if(id==="roads")s.gold=Math.max(0,s.gold-2);
  if(id==="grain")s.food+=2;
  if(id==="justice")s.legitimacy=clamp(s.legitimacy+.04,0,100);
  if(id==="charter")z.provinces.forEach(p=>p.prosperity=clamp(p.prosperity+.08,0,100));
  return true;
 });
 z.debt=Math.max(0,z.debt-Math.min(z.debt,Math.max(0,Math.floor((s.gold>0?3:1)))));
 if(z.debt>0)s.gold-=Math.min(3,z.debt);
 if(z.turn%30===0){
  z.ledger.unshift({year:s.year,month:s.month,gold:s.gold,food:s.food,stability:s.stable,loyalty:s.regions.reduce((a,r)=>a+r.loyalty,0)/s.regions.length});
  z.ledger=z.ledger.slice(0,24);
 }
 if(!z.crisis&&z.crisisCooldown<=0){
  let candidate=null;
  if(s.food<280)candidate=CRISES.find(x=>x.id==="drought");
  else if(s.gold<90)candidate=CRISES.find(x=>x.id==="royal_debt");
  else if(z.houses.some(h=>h.loyalty<48&&h.ambition>65))candidate=CRISES.find(x=>x.id==="noble_petition");
  else if(z.market.reputation<40||z.provinces[1].unrest>55)candidate=CRISES.find(x=>x.id==="guild_dispute");
  else if(z.turn%19===0)candidate=pick(CRISES);
  if(candidate){z.crisis={id:candidate.id,title:candidate.title,text:candidate.text};log("بحران تازه",candidate.title+"؛ شورای سلطنتی منتظر فرمان توست.");}
 }else if(z.crisisCooldown>0)z.crisisCooldown--;
 z.court.favor=clamp(z.court.favor+(s.stable>65?.05:-.08),0,100);
 s.prestige=Math.max(0,s.prestige+(s.stable>75?.08:-.03));
}
function enactPolicy(s,id,toast,log,render){
 const z=s.systems,p=POLICIES.find(x=>x.id===id);if(!p||z.policies.includes(id))return toast("این سیاست از قبل فعال است.");
 if(s.gold<p.cost)return toast("خزانه برای اجرای این سیاست کافی نیست.");
 if((z.policyCooldown[id]||0)>z.turn)return toast("برای اجرای دوباره این سیاست باید مدتی صبر کنی.");
 s.gold-=p.cost;z.policies.push(id);z.policyDuration[id]=p.days;Object.keys(p.effects).forEach(k=>z.policyEffects[k]=(z.policyEffects[k]||0)+p.effects[k]);log("سیاست سلطنتی",p.name+" برای "+p.days+" روز اجرا شد.");
 render();
}
function policiesHtml(s){
 const z=s.systems;
 return panel("سیاست‌های ملی و اصلاحات","فرمان‌های دارای هزینه و پیامد",'<div class="policy-grid">'+POLICIES.map(p=>'<article class="grand-card"><small>هزینه تصویب '+money(p.cost)+' طلا · '+money(p.days)+' روز اثر</small><h3>'+p.name+'</h3><p class="mutedline">'+p.desc+'</p><button data-gs="policy" data-id="'+p.id+'" '+(z.policies.includes(p.id)?"disabled":"")+'>'+(z.policies.includes(p.id)?"در حال اجرا":"تصویب سیاست")+'</button></article>').join("")+'</div>');
}
function doAction(s,a,id,toast,log,render){
 const z=s.systems;
 if(a==="policy"){enactPolicy(s,id,toast,log,render);return}
}

/* Additional production and construction layer */
const BUILDINGS=[
 {id:"farm",name:"مزرعه آبی",cost:125,wood:35,stone:0,days:4,desc:"افزایش تولید غله."},
 {id:"granary",name:"انبار غله",cost:105,wood:45,stone:10,days:3,desc:"افزایش تاب‌آوری غذایی استان."},
 {id:"mine",name:"معدن توسعه‌یافته",cost:170,wood:55,stone:20,days:6,desc:"افزایش تولید آهن."},
 {id:"market",name:"بازار سرپوشیده",cost:145,wood:20,stone:35,days:5,desc:"افزایش اعتبار و رونق بازار."},
 {id:"school",name:"مدرسه وقفی",cost:190,wood:20,stone:65,days:7,desc:"افزایش تولید دانش."},
 {id:"road",name:"ایستگاه راه شاهی",cost:120,wood:25,stone:35,days:4,desc:"بهبود پایداری کاروان‌ها."}
];
const ensureBase=ensure;
ensure=function(s){
 const out=ensureBase(s);
 if(s.systems){
  s.systems.construction=s.systems.construction||[];
  s.systems.yearStats=s.systems.yearStats||{income:0,expense:0,trade:0,food:0};
  s.systems.ledger=s.systems.ledger||[];
  s.systems.policyDuration=s.systems.policyDuration||{};
  s.systems.provinces=s.systems.provinces||[];
  PROVINCES.forEach((p,i)=>{
   if(!s.regions.some(r=>r.name===p.name)){
    const index=s.regions.length,id="province_expansion_"+i;
    const r={id,name:p.name,kind:p.kind,terrain:p.terrain,specialty:p.specialty,pop:p.pop,dev:p.dev,loyalty:p.loyalty,food:2,gold:5,buildings:[],prosperity:p.prosperity,unrest:100-p.loyalty,stocks:{grain:100,timber:25,stone:20,iron:10}};
    s.regions.push(r);
    s.systems.provinces.push({id,name:p.name,terrain:p.terrain,specialty:p.specialty,prosperity:p.prosperity,unrest:r.unrest,stocks:r.stocks,buildings:r.buildings,buildingTypes:[],tax:1,governor:null,investment:0});
   }
  });
  s.pop=s.regions.reduce((total,r)=>total+(r.pop||0),0);
  s.systems.provinces=s.regions.map((r,i)=>{
   r.id=r.id||("province_migration_"+i);r.prosperity=r.prosperity===undefined?60:r.prosperity;r.unrest=r.unrest===undefined?100-r.loyalty:r.unrest;r.terrain=r.terrain||"دشت";r.specialty=r.specialty||"grain";r.stocks=r.stocks||{grain:100,timber:25,stone:20,iron:10};r.buildings=r.buildings||[];
   const p=s.systems.provinces[i]||{};
   const merged=Object.assign(p,{id:r.id,name:r.name,terrain:r.terrain,specialty:r.specialty,prosperity:p.prosperity===undefined?r.prosperity:p.prosperity,unrest:p.unrest===undefined?r.unrest:p.unrest,stocks:p.stocks||r.stocks,buildings:p.buildings||r.buildings,buildingTypes:p.buildingTypes||[],tax:p.tax||1,governor:p.governor||null,investment:p.investment||0});
   r.buildings=merged.buildings;r.stocks=merged.stocks;r.prosperity=merged.prosperity;r.unrest=merged.unrest;r.governor=merged.governor;r.specialty=merged.specialty;
   return merged;
  });
 }
 return out;
};
const tabHtmlBase=tabHtml;
tabHtml=function(s,tab){
 const z=s.systems;
 if(tab==="estates"){
  const cards=s.regions.map((r,i)=>{
   const p=z.provinces[i];
   const options=BUILDINGS.map(b=>'<option value="'+b.id+'">'+b.name+' · '+money(b.cost)+' طلا</option>').join("");
   return '<article class="grand-card"><div class="grand-card-head"><span class="seal">♜</span><div><b>'+r.name+'</b><small>'+r.terrain+' · '+r.kind+'</small></div><strong>سطح '+money(r.dev)+'</strong></div><div class="grand-metrics"><span>جمعیت <b>'+money(r.pop)+'</b></span><span>وفاداری <b>'+money(r.loyalty)+'٪</b></span><span>رونق <b>'+money(p.prosperity)+'٪</b></span><span>ناآرامی <b>'+money(p.unrest)+'٪</b></span></div><div class="grand-meter"><i style="width:'+p.prosperity+'%"></i></div><p class="mutedline">تخصص: '+goodsName(p.specialty)+' · فرماندار: '+(p.governor||"اداره مستقیم تاج")+'</p><div class="grand-actions"><button data-gs="invest" data-id="'+i+'">سرمایه‌گذاری · ۱۰۰ طلا</button><button data-gs="governor" data-id="'+i+'">تغییر فرماندار</button><button data-gs="relief" data-id="'+i+'">تخفیف مالیاتی</button></div><small>بناها: '+(p.buildings.join("، ")||"بدون بنای ویژه")+'</small><div class="build-controls"><select data-build-select="'+i+'">'+options+'</select><button data-gsx="construct" data-id="'+i+'">ثبت پروژه</button></div></article>';
  }).join("");
  const queue=z.construction.length?'<div class="route-list">'+z.construction.map(c=>{const b=BUILDINGS.find(x=>x.id===c.type);return '<article class="route-card"><b>'+(b?b.name:c.type)+'</b><small> · '+s.regions[c.province].name+'</small><div class="route-spec"><span>'+money(c.remaining)+' روز تا تکمیل</span><span>پیشرفت '+money(100*(c.total-c.remaining)/c.total)+'٪</span></div><div class="grand-meter"><i style="width:'+100*(c.total-c.remaining)/c.total+'%"></i></div></article>'}).join("")+'</div>':'<p class="mutedline">هیچ پروژه‌ای در حال ساخت نیست. برای هر استان می‌توان یک برنامه عمرانی تعریف کرد.</p>';
  return panel("استان‌ها و املاک","شبکه اداره سرزمین",'<p class="mutedline">استان‌ها جمعیت، رونق، وفاداری، تخصص تولیدی و ذخایر مستقل دارند. توسعه هر استان روی اقتصاد و توازن سیاسی کل پادشاهی اثر می‌گذارد.</p><div class="grand-grid">'+cards+'</div>')+panel("صف پروژه‌های عمرانی","سرمایه‌گذاری و ساخت‌وساز",queue);
 }
 if(tab==="trade"){
  const manual=Object.keys(GOODS).map(k=>'<div class="market-row"><span>'+GOODS[k].name+'</span><b>'+money(z.market.prices[k])+' طلا</b><small>موجودی: '+money(z.goods[k])+'</small><div class="market-actions"><button data-gs="buy" data-id="'+k+'">خرید ۱۰</button><button data-gs="sell" data-id="'+k+'">فروش ۱۰</button></div></div>').join("");
  return tabHtmlBase(s,tab)+panel("بازار آزاد و مبادلات دستی","خرید و فروش کالاها",'<p class="mutedline">قیمت هر کالا بر اساس کمیابی تغییر می‌کند. خرید، موجودی خزانه را افزایش می‌دهد؛ فروش با کسر کارمزد بازار انجام می‌شود.</p><div class="market-grid">'+manual+'</div>');
 }
 return tabHtmlBase(s,tab);
};
const bindBase=bind;
bind=function(s,render,toast,log){
 bindBase(s,render,toast,log);
 document.querySelectorAll("[data-gsx='construct']").forEach(b=>b.onclick=()=>{
  const i=Number(b.dataset.id),p=s.systems.provinces[i],select=document.querySelector('[data-build-select="'+i+'"]'),type=select&&select.value,building=BUILDINGS.find(x=>x.id===type);
  if(!p||!building)return;
  p.buildingTypes=p.buildingTypes||[];
  if(p.buildingTypes.includes(type)||s.systems.construction.some(x=>x.province===i&&x.type===type))return toast("این بنا در این استان ساخته شده یا در صف ساخت است.");
  if(s.gold<building.cost||s.wood<building.wood||s.stone<building.stone)return toast("منابع لازم برای این پروژه کافی نیست.");
  s.gold-=building.cost;s.wood-=building.wood;s.stone-=building.stone;
  s.systems.construction.push({type,province:i,remaining:building.days,total:building.days});
  log("آغاز پروژه عمرانی","ساخت "+building.name+" در "+s.regions[i].name+" آغاز شد.");
  render();
 });
 document.querySelectorAll("[data-gs='buy'],[data-gs='sell']").forEach(b=>b.onclick=()=>{
  const key=b.dataset.id,price=s.systems.market.prices[key]||GOODS[key].base,qty=10;
  if(!GOODS[key])return;
  if(b.dataset.gs==="buy"){
   const cost=Math.ceil(price*qty);
   if(s.gold<cost)return toast("خزانه برای خرید این مقدار کافی نیست.");
   s.gold-=cost;s.systems.goods[key]=(s.systems.goods[key]||0)+qty;
   if(key==="grain")s.food+=qty;if(key==="timber")s.wood+=qty;if(key==="stone")s.stone+=qty;if(key==="iron")s.iron+=qty;
   log("خرید بازار",qty+" واحد "+goodsName(key)+" از بازار خریداری شد.");
  }else{
   if((s.systems.goods[key]||0)<qty)return toast("موجودی کافی برای فروش نداری.");
   s.systems.goods[key]-=qty;const revenue=Math.floor(price*qty*.82);s.gold+=revenue;
   if(key==="grain")s.food=Math.max(0,s.food-qty);if(key==="timber")s.wood=Math.max(0,s.wood-qty);if(key==="stone")s.stone=Math.max(0,s.stone-qty);if(key==="iron")s.iron=Math.max(0,s.iron-qty);
   log("فروش بازار",qty+" واحد "+goodsName(key)+" به ارزش "+money(revenue)+" طلا فروخته شد.");
  }
  render();
 });
};
const dailyBase=daily;
daily=function(s,log){
 dailyBase(s,log);
 const z=s.systems;
 z.provinces.forEach((p,i)=>{
  const types=p.buildingTypes||[];
  if(types.includes("farm"))s.food+=3;
  if(types.includes("mine"))s.iron+=2;
  if(types.includes("school"))s.knowledge+=1;
  if(types.includes("market"))z.market.reputation=clamp(z.market.reputation+.15,0,100);
  if(types.includes("road"))z.routes.forEach(r=>r.risk=clamp(r.risk-.03,3,35));
  if(types.includes("granary"))p.stocks.grain=(p.stocks.grain||0)+1;
 });
 z.construction=z.construction.filter(c=>{
  c.remaining--;
  if(c.remaining>0)return true;
  const b=BUILDINGS.find(x=>x.id===c.type),p=z.provinces[c.province];
  if(!b||!p)return false;
  p.buildingTypes=p.buildingTypes||[];
  p.buildingTypes.push(c.type);p.buildings.push(b.name);
  log("پروژه تکمیل شد",b.name+" در "+p.name+" آماده بهره‌برداری است.");
  return false;
 });
 const tech=z.tech;
 if(tech.irrigation)s.food+=1;
 if(tech.mills)s.food+=2;
 if(tech.ledger)s.gold+=2;
 if(tech.bureau)s.stable=clamp(s.stable+.05,0,100);
 if(tech.law)z.provinces.forEach(p=>p.unrest=clamp(p.unrest-.12,0,100));
 if(tech.caravan)z.routes.forEach(r=>r.risk=clamp(r.risk-.05,3,35));
 if(tech.weights)z.market.reputation=clamp(z.market.reputation+.06,0,100);
 if(tech.schools)s.knowledge+=1;
 if(tech.medicine)z.provinces.forEach(p=>p.prosperity=clamp(p.prosperity+.035,0,100));
 if(tech.archives){s.influence+=.2;s.prestige+=.05;}
 const app=z.court.appointments||{};
 const advisor=role=>{const a=s.advisors[app[role]||0];return a?Math.max(0,(a.skill-50)/30)*(a.loyalty/100):0;};
 s.gold+=advisor("treasurer")*.8;
 z.provinces.forEach(p=>{p.prosperity=clamp(p.prosperity+advisor("steward")*.025,0,100);p.unrest=clamp(p.unrest-advisor("judge")*.08,0,100);});
 s.knowledge+=advisor("scholar")*.45;
 if(z.turn%10===0)z.neighbors.forEach((n,i)=>{n.relation=clamp(n.relation+advisor("envoy")*.35,-100,100);n.trust=clamp(n.trust+advisor("envoy")*.25,0,100);if(s.countries&&s.countries[i]){s.countries[i].relation=n.relation;s.countries[i].trust=n.trust;}});
 const pressure=z.houses.reduce((v,h)=>v+Math.max(0,50-h.loyalty)*.018+Math.max(0,h.ambition-70)*.012,0);
 const harmony=z.houses.reduce((v,h)=>v+h.loyalty,0)/Math.max(1,z.houses.length);
 s.stable=clamp(s.stable-pressure+(harmony>75?.035:0),0,100);
 s.legitimacy=clamp(s.legitimacy-pressure*.22,0,100);
 z.houses.forEach(h=>{h.loyalty=clamp(h.loyalty+(s.stable>70?.025:s.stable<40?-.05:0),0,100);});
};


function offersHtml(s){
 const offers=s.systems.neighbors.map((n,i)=>n.offer?'<article class="route-card"><b>پیشنهاد دربار '+n.name+'</b><div class="route-spec"><span>پیمان بازرگانی دوجانبه</span><span>رابطه فعلی: '+money(n.relation)+' · اعتماد: '+money(n.trust)+'</span><span>مهلت پاسخ: '+money(Math.max(0,n.offer.expires-s.systems.turn))+' روز</span></div><button data-offer="accept" data-id="'+i+'">پذیرش · ۲۰ نفوذ</button><button data-offer="decline" data-id="'+i+'">رد پیشنهاد</button></article>':'').join("");
 return panel("پیام‌های دیپلماتیک","پیشنهادهای فعال همسایگان",offers?'<div class="route-list">'+offers+'</div>':'<p class="mutedline">در حال حاضر پیشنهاد رسمی بازی برای پاسخ وجود ندارد. رفتار همسایگان بر اساس روابط، پیمان‌ها و وضعیت داخلی آن‌ها تغییر می‌کند.</p>');
}
function resolveOffer(s,index,decision,toast,log){
 const z=s.systems,n=z.neighbors[index];if(!n||!n.offer)return toast("این پیشنهاد دیگر معتبر نیست.");
 if(n.offer.expires<z.turn){n.offer=null;return toast("مهلت پاسخ به پیشنهاد به پایان رسیده است.");}
 if(decision==="accept"){
  if(s.influence<20)return toast("برای پذیرش پیمان به ۲۰ نفوذ نیاز است.");
  s.influence-=20;n.trade=true;n.relation=clamp(n.relation+7,-100,100);n.trust=clamp(n.trust+12,0,100);
  if(s.countries&&s.countries[index]){s.countries[index].trade=true;s.countries[index].relation=n.relation;s.countries[index].trust=n.trust;}
  log("پیمان تجاری تازه","پادشاهی با "+n.name+" پیمان بازرگانی دوجانبه امضا کرد.");
 }else{
  n.relation=clamp(n.relation-4,-100,100);n.trust=clamp(n.trust-6,0,100);
  if(s.countries&&s.countries[index]){s.countries[index].relation=n.relation;s.countries[index].trust=n.trust;}
  log("رد پیشنهاد دیپلماتیک","پیشنهاد تجاری دربار "+n.name+" رد شد.");
 }
 n.offer=null;
}


/* Royal fiscal ledger */
const tabHtmlLedgerBase=tabHtml;
tabHtml=function(s,tab){
 if(tab!=="ledger")return tabHtmlLedgerBase(s,tab);
 const z=s.systems;
 const rows=z.ledger.map(m=>'<div class="market-row"><span>سال '+money(m.year)+' · ماه '+money(m.month+1)+'</span><b>خزانه '+money(m.gold)+'</b><small>درآمد '+money(m.income||0)+' · هزینه '+money(m.expense||0)+' · تجارت '+money(m.trade||0)+'</small></div>').join("");
 return panel("دفتر مالی سلطنت","گزارش‌های دوره‌ای خزانه",'<div class="grand-metrics"><span>بدهی جاری <b>'+money(z.debt)+' طلا</b></span><span>اعتبار بازار <b>'+money(z.market.reputation)+'٪</b></span><span>درآمد دوره جاری <b>'+money(z.yearStats.income)+'</b></span><span>هزینه دوره جاری <b>'+money(z.yearStats.expense)+'</b></span></div>'+(rows?'<div class="market-grid">'+rows+'</div>':'<p class="mutedline">گزارش نخستین ماه هنوز ثبت نشده است.</p>'));
};
const dailyLedgerBase=daily;
daily=function(s,log){
 const before=s.gold;
 dailyLedgerBase(s,log);
 const z=s.systems;z.yearStats=z.yearStats||{income:0,expense:0,trade:0,food:0};
 const net=s.gold-before;
 if(net>=0)z.yearStats.income+=net;else z.yearStats.expense+=-net;
 if(z.turn%30===0&&z.ledger.length){
  z.ledger[0].income=z.yearStats.income;z.ledger[0].expense=z.yearStats.expense;z.ledger[0].trade=z.yearStats.trade;
  z.yearStats={income:0,expense:0,trade:0,food:0};
 }
};

window.CrownSystems={version:1,goods:GOODS,buildings:BUILDINGS,tech:TECH,policies:POLICIES,ensure,tabHtml,bind,daily,policiesHtml,offersHtml,resolveOffer,doAction};
})();