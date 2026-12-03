/* Teletext Reborn — vanilla JS, tanpa framework. Grid 40x25, palet 8 warna. */
"use strict";
const $=s=>document.querySelector(s);
const screenEl=$("#screen"),numEl=$("#num");
const COLS=40,ROWS=25;
const CAROUSEL=[100,110,120,130,200,300,400,800];
let cur=100,typed="",carTimer=null,lastFx={};
const pad=(s,n=COLS)=>{s=String(s??"");return s.length>=n?s.slice(0,n):s+" ".repeat(n-s.length)};
const kb=b=>(b/1024).toFixed(1)+" KB";

async function data(name,url,ttl){
  const k="ttx-"+name,now=Date.now();
  try{
    const r=await fetch(url,{cache:"no-store"});
    if(!r.ok)throw 0;
    const j=await r.json();
    const raw=JSON.stringify(j);
    localStorage.setItem(k,JSON.stringify({t:now,raw}));
    return{j,bytes:raw.length,stale:false,at:now};
  }catch(e){
    const old=localStorage.getItem(k);
    if(old){const o=JSON.parse(old);return{j:JSON.parse(o.raw),bytes:o.raw.length,stale:true,at:o.t}}
    return{j:null,bytes:0,stale:true,at:0};
  }
}
const span=(t,c="w")=>({t:String(t),c});
const row=(...spans)=>spans;
const empty=()=>[];
function line(t,c="w"){return row(span(pad(t),c))}
function kv(l,v,c1="c",c2="w"){return row(span(pad(l,14),c1),span(pad(v,26),c2))}
function wrap(t,c="w",maxLines=3){
  const words=String(t??"").split(/\s+/).filter(Boolean);
  const ls=[];let cur="";
  for(const w of words){const nx=cur?cur+" "+w:w;if(nx.length>COLS){ls.push(cur);cur=w}else cur=nx}
  if(cur)ls.push(cur);
  if(!ls.length)ls.push("-");
  if(ls.length>maxLines){ls.length=maxLines;ls[maxLines-1]=ls[maxLines-1].slice(0,COLS-2)+"…"}
  return ls.map(l=>line(l,c));
}
function bar(val,max,w=24,c="g"){
  const n=Math.max(1,Math.round(w*Math.min(val,max)/max));
  return row(span("█".repeat(n),c),span(" "+val,"y"));
}
function ago(ts){if(!ts)return"-";const m=Math.round((Date.now()-ts)/60000);return m<1?"baru saja":m<60?m+" mnt lalu":Math.round(m/60)+" jam lalu"}
function logoRows(){
  const L=(t,c)=>row(span("  "+pad(t,38),c));
  return[
    L("▀█▀ █▀▀ █   █▀▀ ▀█▀ █▀▀ ▀▄ ▄▀ ▀█▀","y"),
    L(" █  █▀▀ █   █▀▀  █  █▀▀  ▄▀▄   █ ","y"),
    L(" ▀  ▀▀▀ ▀▀▀ ▀▀▀  ▀  ▀▀▀ ▀   ▀  ▀ ","y"),
    L("            R E B O R N","m"),
  ];
}

const PAGES={
100:async()=>({title:"INDEKS",rows:[
  ...logoRows(),empty(),
  kv("110","GEMPA TERBARU (BMKG)","g"),
  kv("120","GEMPA DIRASAKAN","g"),
  kv("130","CUACA KOTA BESAR","c"),
  kv("200","BERITA HARI INI","y"),
  kv("300","KURS MATA UANG","m"),
  kv("400","JADWAL SALAT","c"),
  kv("800","TENTANG + UKURAN","w"),
  empty(),
  line("Ketik 3 angka, halaman langsung terbuka.","w"),
  line("Setiap halaman di bawah 20 KB.","g"),
],fastext:{r:110,g:130,y:200,b:800},src:"Teletext Reborn"}),

110:async()=>{
  const d=await data("q1","/api/quake-latest");
  if(!d.j)return{title:"GEMPA TERBARU",rows:[line("Data belum tersedia.","r"),line("Coba lagi nanti.")],fastext:{r:100,g:120,y:130,b:800},src:"BMKG",d};
  const g=d.j.Infogempa.gempa;
  const ts=parseFloat(g.Magnitude)>=5||/dirasakan/i.test(g.Potensi||"");
  const rows=[
    kv("Tanggal",g.Tanggal+" "+g.Jam),
    kv("Magnitudo",g.Magnitude+" SR",ts?"r":"y"),
    kv("Kedalaman",g.Kedalaman),
    empty(),
    line("WILAYAH:","c"),
    ...wrap(g.Wilayah,"w",2),
    empty(),
    line("SKALA","c"),
    bar(parseFloat(g.Magnitude),7,26,parseFloat(g.Magnitude)>=5?"r":"g"),
    empty(),
    line("POTENSI:","c"),
    ...wrap(g.Potensi||"-",/tsunami/i.test(g.Potensi||"")&&!/tidak/i.test(g.Potensi||"")?"r":"y",2),
  ];
  if(g.Dirasakan)rows.push(empty(),line("DIRASAKAN:","c"),...wrap(g.Dirasakan,"y",2));
  rows.push(empty(),line("Bukan peringatan resmi. Sumber: BMKG.","b"));
  return{title:"GEMPA TERBARU",rows,flash:ts,fastext:{r:100,g:120,y:130,b:800},src:"BMKG data.bmkg.go.id",d};
},

120:async()=>{
  const d=await data("q2","/api/quake-felt");
  const rows=[line("Gempa yang dirasakan masyarakat:","c"),empty()];
  if(!d.j)rows.push(line("Data belum tersedia.","r"));
  else{
    const list=d.j.Infogempa.gempa.slice(0,9);
    list.forEach((g,i)=>{
      const n=121+i;
      PAGES[n]=quakeDetail(i);
      rows.push(row(span(pad(n+" ",6),"y"),span(pad("M"+g.Magnitude,6),"g"),span(pad(g.Jam.slice(0,5),7),"c"),span(pad(g.Wilayah.replace(/^Pusat gempa berada di /,""),21),"w")));
    });
    rows.push(empty(),line("Ketik 121-12"+list.length+" untuk detail.","w"));
  }
  rows.push(empty(),line("Bukan peringatan resmi. Sumber: BMKG.","b"));
  return{title:"GEMPA DIRASAKAN",rows,fastext:{r:110,g:130,y:200,b:100},src:"BMKG data.bmkg.go.id",d};
},

130:async()=>{
  const d=await data("wx","/api/weather");
  const rows=[line("Cuaca saat ini (Open-Meteo):","c"),empty()];
  if(!d.j)rows.push(line("Data belum tersedia.","r"));
  else d.j.cities.forEach(ct=>{
    rows.push(row(span(pad(ct.name,12),"y"),span(pad(ct.temp+"°C",7),"g"),span(pad(ct.text,21),"w")));
  });
  rows.push(empty(),line("Sumber: Open-Meteo (CC BY 4.0)","b"));
  return{title:"CUACA",rows,fastext:{r:110,g:200,y:300,b:100},src:"Open-Meteo",d};
},

200:async()=>{
  const d=await data("news","/api/news");
  const rows=[line("ANTARA — ketik 201 dst untuk ringkasan:","c"),empty()];
  if(!d.j)rows.push(line("Data belum tersedia.","r"));
  else d.j.items.slice(0,8).forEach((it,i)=>{
    PAGES[201+i]=newsDetail(i);
    rows.push(row(span(pad((201+i)+" ",6),"y"),span(pad(it.title,34),"w")));
    if(it.time)rows.push(row(span("      ","w"),span(pad(it.time,34),"b")));
  });
  rows.push(empty(),line("Judul milik ANTARA, tautan sumber di 201+.","b"));
  return{title:"BERITA",rows,fastext:{r:100,g:130,y:300,b:400},src:"ANTARA News RSS",d};
},

300:async()=>{
  const d=await data("fx","/api/rates");
  const rows=[line("Nilai tukar terhadap Rupiah:","c"),empty()];
  if(!d.j)rows.push(line("Data belum tersedia.","r"));
  else{
    d.j.rows.forEach(r=>rows.push(row(span(pad(r.code,7),"y"),span(pad("Rp "+r.idr,15),"g"),span(pad(r.chg,18),String(r.chg).startsWith("-")?"r":"w"))));
    rows.push(empty(),line("Pembaruan harian. Sumber: open.er-api.com","b"));
  }
  return{title:"KURS",rows,fastext:{r:200,g:400,y:130,b:100},src:"exchangerate-api (gratis)",d};
},

400:async()=>{
  const d=await data("sh","/api/prayer");
  const rows=[line("Kota lain: ketik 401-40"+(d.j?d.j.cities.length:0),"c"),empty()];
  if(!d.j)rows.push(line("Data belum tersedia.","r"));
  else{
    d.j.cities.forEach((c,i)=>{PAGES[401+i]=prayerCity(i)});
    rows.push(...prayerRows(d.j.cities[0]));
  }
  return{title:"JADWAL SALAT",rows,fastext:{r:300,g:130,y:200,b:100},src:"MyQuran / Kemenag",d};
},

800:async()=>{
  const shell=(performance.getEntriesByType("resource")||[]).reduce((a,e)=>a+(e.transferSize||0),0);
  const rows=[
    line("Teletext mati, sinyal 2G tidak.","y"),empty(),
    line("Info penting dalam halaman teks ringan:","w"),
    line("gempa, cuaca, salat, kurs, berita.","w"),empty(),
    kv("Shell aplikasi",kb(shell||3500)),
    kv("Portal berita","± 2.400 KB","c","r"),
    kv("Hemat","ratusan kali lebih ringan","c","g"),
    empty(),
    line("PWA: bisa dipasang, halaman terakhir","c"),
    line("tersimpan offline, berlabel 'data lama'.","c"),
    empty(),
    line("Dibangun dengan Kiro: specs, hooks,","m"),
    line("steering, MCP 'teletext-pages'.","m"),
    empty(),
    line("Sumber: BMKG, Open-Meteo, ANTARA,","b"),
    line("er-api, MyQuran. Bukan peringatan resmi.","b"),
  ];
  return{title:"TENTANG",rows,fastext:{r:100,g:110,y:200,b:300},src:"Teletext Reborn"};
},
};

function prayerRows(c){
  return[
    line("KOTA: "+c.name,"y"),empty(),
    kv("Imsak",c.imsak,"c","g"),kv("Subuh",c.subuh,"c","g"),kv("Terbit",c.terbit,"c","g"),
    kv("Dzuhur",c.dzuhur,"c","g"),kv("Ashar",c.ashar,"c","g"),kv("Maghrib",c.maghrib,"c","g"),kv("Isya",c.isya,"c","g"),
    empty(),line(c.tanggal,"w"),empty(),line("Sumber: api.myquran.com (Kemenag)","b"),
  ];
}
function prayerCity(i){
  return async()=>{
    const d=await data("sh","/api/prayer");
    if(!d.j)return{title:"JADWAL SALAT",rows:[line("Data belum tersedia.","r")],fastext:{r:400,g:130,y:200,b:100},src:"MyQuran",d};
    return{title:"SALAT · "+d.j.cities[i].name,rows:prayerRows(d.j.cities[i]),fastext:{r:400,g:130,y:200,b:100},src:"MyQuran / Kemenag",d};
  };
}
function quakeDetail(i){
  return async()=>{
    const d=await data("q2","/api/quake-felt");
    if(!d.j||!d.j.Infogempa.gempa[i])return{title:"GEMPA DIRASAKAN",rows:[line("Data belum tersedia.","r")],fastext:{r:120,g:110,y:130,b:100},src:"BMKG",d};
    const g=d.j.Infogempa.gempa[i];
    const rows=[
      kv("Tanggal",g.Tanggal+" "+g.Jam),
      kv("Magnitudo",g.Magnitude+" SR"),
      kv("Kedalaman",g.Kedalaman||"-"),
      kv("Koordinat",(g.Lintang||"")+" "+(g.Bujur||"")),
      empty(),line("WILAYAH:","c"),...wrap(g.Wilayah,"w",2),empty(),
      line("DIRASAKAN:","c"),...wrap(g.Dirasakan||"-","y",3),
      empty(),line("Bukan peringatan resmi. Sumber: BMKG.","b"),
    ];
    return{title:"GEMPA "+(121+i),rows,fastext:{r:120,g:110,y:130,b:100},src:"BMKG data.bmkg.go.id",d};
  };
}
function newsDetail(i){
  return async()=>{
    const d=await data("news","/api/news");
    if(!d.j||!d.j.items[i])return{title:"BERITA",rows:[line("Data belum tersedia.","r")],fastext:{r:200,g:130,y:300,b:100},src:"ANTARA",d};
    const it=d.j.items[i];
    const rows=[empty()];
    (it.title.match(/.{1,38}(\s|$)/g)||[it.title]).forEach(t=>rows.push(line(t,"y")));
    rows.push(empty());
    (it.summary||"").split(/\n/).forEach(t=>(t.match(/.{1,38}(\s|$)/g)||[]).forEach(x=>rows.push(line(x,"w"))));
    rows.push(empty(),line(it.time||"","c"),empty(),
      line("Selengkapnya di sumber:","b"),line((it.link||"").replace(/^https?:\/\//,""),"b"),
      empty(),line("Judul & ringkasan milik ANTARA News.","b"));
    return{title:"BERITA "+(201+i),rows,fastext:{r:200,g:130,y:300,b:100},src:"ANTARA News RSS",d};
  };
}

/* ---------- render ---------- */
function render(model){
  const d=new Date();
  const head=row(span(pad("P"+cur+" TELETEXT REBORN",25),"w"),span(pad(d.toLocaleDateString("id-ID",{day:"2-digit",month:"short"})+" "+d.toLocaleTimeString("id-ID",{hour:"2-digit",minute:"2-digit"}),15),"c"));
  const rows=[head,row(span(pad(model.title,40),"y"))];
  rows.push(...model.rows);
  while(rows.length<ROWS-2)rows.push(empty());
  const staleTxt=model.d&&model.d.stale?("DATA LAMA "+ago(model.d.at)):ago(model.d&&model.d.at);
  const shortSrc=(model.src||"").replace(/ data\.bmkg\.go\.id| News RSS| \(gratis\)| \/ Kemenag/,"");
  rows[ROWS-2]=row(span(pad((shortSrc?shortSrc+" · ":"")+staleTxt+(model.d?" · "+kb(model.d.bytes):""),40),model.d&&model.d.stale?"r":"b"));
  const fx=model.fastext||{};lastFx=fx;
  rows[ROWS-1]=row(span(pad("● "+(fx.r??""),10),"r"),span(pad("● "+(fx.g??""),10),"g"),span(pad("● "+(fx.y??""),10),"y"),span(pad("● "+(fx.b??""),10),"b"));
  screenEl.innerHTML="";
  rows.slice(0,ROWS).forEach((r,ri)=>{
    const div=document.createElement("div");div.className="row";
    let used=0;
    r.forEach(s=>{
      const el=document.createElement("span");el.className=s.c;
      let t=s.t;if(used+t.length>COLS)t=t.slice(0,COLS-used);
      used+=t.length;el.textContent=t;div.appendChild(el);
    });
    if(model.flash&&ri>=2&&ri<=5)div.classList.add("flash");
    screenEl.appendChild(div);
  });
}

async function go(n){
  if(!PAGES[n])return;
  stopCarousel();cur=n;
  numEl.value=String(n);
  render({title:"MEMUAT…",rows:[line("Halaman sedang disusun…","c")]});
  try{render(await PAGES[n]())}catch(e){render({title:"GANGGUAN",rows:[line("Halaman gagal disusun.","r")]})}
}

/* ---------- input ---------- */
function digit(ch){
  typed=(typed+ch).slice(-3);numEl.value=typed;
  if(typed.length===3){const n=+typed;typed="";if(PAGES[n])go(n);else numEl.value=""}
}
document.addEventListener("keydown",e=>{
  if(e.target===numEl)return;
  if(/^[0-9]$/.test(e.key))digit(e.key);
  else if(e.key==="Backspace"){typed=typed.slice(0,-1);numEl.value=typed}
  else if(e.key.toLowerCase()==="r")fast("r");
  else if(e.key.toLowerCase()==="g")fast("g");
  else if(e.key.toLowerCase()==="y")fast("y");
  else if(e.key.toLowerCase()==="b")fast("b");
});
function fast(k){if(lastFx[k])go(lastFx[k])}
numEl.addEventListener("input",()=>{
  numEl.value=numEl.value.replace(/\D/g,"").slice(0,3);
  if(numEl.value.length===3){const n=+numEl.value;if(PAGES[n]){numEl.value="";go(n)}}
});
document.querySelectorAll("#bar button[data-k]").forEach(b=>b.onclick=()=>fast(b.dataset.k));

/* ---------- carousel / toggle ---------- */
function startCarousel(){let i=CAROUSEL.indexOf(cur);$("#car").classList.add("on");carTimer=setInterval(async()=>{i=(i+1)%CAROUSEL.length;cur=CAROUSEL[i];render(await PAGES[cur]())},9000)}
function stopCarousel(){$("#car").classList.remove("on");if(carTimer){clearInterval(carTimer);carTimer=null}}
$("#car").onclick=()=>carTimer?stopCarousel():startCarousel();
$("#big").onclick=()=>{document.body.classList.toggle("big");$("#big").classList.toggle("on")};
$("#scn").onclick=()=>{document.body.classList.toggle("noscan");$("#scn").classList.toggle("on")};

/* ---------- PWA ---------- */
if("serviceWorker"in navigator)navigator.serviceWorker.register("sw.js").catch(()=>{});

/* ---------- mulai ---------- */
const startPage=+((location.hash||"").replace("#",""))||100;
go(PAGES[startPage]?startPage:100);
