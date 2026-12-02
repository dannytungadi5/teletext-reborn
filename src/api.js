// Teletext Reborn — handler API bersama (dipakai dev server + Cloudflare Pages Functions).
// Semua sumber gratis tanpa kunci. Tidak ada rahasia di file ini.

const J={headers:{"content-type":"application/json; charset=utf-8","cache-control":"public, max-age=120"}};
const ok=(body,extra={})=>new Response(JSON.stringify(body),{headers:{...J,...extra}});
const fail=(name,e)=>ok({error:String(e),source:name},{ "cache-control":"no-store"});

const UA={headers:{"user-agent":"TeletextReborn/1.0 (+kiroween hackathon)"}};

async function getJSON(url,ms=9000){
  const c=new AbortController();const t=setTimeout(()=>c.abort(),ms);
  try{const r=await fetch(url,{signal:c.signal,headers:UA});if(!r.ok)throw new Error("HTTP "+r.status);return await r.json()}
  finally{clearTimeout(t)}
}
async function getText(url,ms=9000){
  const c=new AbortController();const t=setTimeout(()=>c.abort(),ms);
  try{const r=await fetch(url,{signal:c.signal,headers:UA});if(!r.ok)throw new Error("HTTP "+r.status);return await r.text()}
  finally{clearTimeout(t)}
}

const WX_CODES={0:"Cerah",1:"Cerah sebagian",2:"Berawan sebagian",3:"Berawan",45:"Berkabut",48:"Berkabut",51:"Gerimis ringan",53:"Gerimis",55:"Gerimis lebat",61:"Hujan ringan",63:"Hujan",65:"Hujan lebat",71:"Salju ringan",73:"Salju",75:"Salju lebat",80:"Hujan lokal",81:"Hujan lokal",82:"Hujan deras",95:"Badai petir",96:"Badai petir",99:"Badai petir"};
const CITIES=[
  ["Jakarta",-6.21,106.85],["Surabaya",-7.25,112.75],["Bandung",-6.92,107.61],
  ["Medan",3.59,98.67],["Makassar",-5.15,119.43],["Denpasar",-8.65,115.22],
  ["Yogyakarta",-7.80,110.36],["Semarang",-6.99,110.42],
];
const PRAYER_CITIES=[["Jakarta","1301"],["Surabaya","1638"],["Bandung","1219"],["Medan","0228"],["Makassar","2622"],["Denpasar","1709"],["Yogyakarta","1505"],["Semarang","1433"]];

export const handlers={
  async "quake-latest"(){
    try{return ok(await getJSON("https://data.bmkg.go.id/DataMKG/TEWS/autogempa.json"),{"cache-control":"public, max-age=60"})}
    catch(e){return fail("BMKG autogempa",e)}
  },
  async "quake-felt"(){
    try{return ok(await getJSON("https://data.bmkg.go.id/DataMKG/TEWS/gempadirasakan.json"),{"cache-control":"public, max-age=300"})}
    catch(e){return fail("BMKG gempadirasakan",e)}
  },
  async weather(){
    try{
      const res=await Promise.all(CITIES.map(async([name,lat,lon])=>{
        const j=await getJSON(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&timezone=auto`);
        const w=j.current_weather;
        return{name,temp:Math.round(w.temperature),text:WX_CODES[w.weathercode]||("Kode "+w.weathercode),wind:Math.round(w.windspeed)};
      }));
      return ok({cities:res,source:"Open-Meteo (CC BY 4.0)"},{"cache-control":"public, max-age=900"});
    }catch(e){return fail("Open-Meteo",e)}
  },
  async news(){
    try{
      const xml=await getText("https://www.antaranews.com/rss/terkini.xml");
      const items=[...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0,8).map(m=>{
        const b=m[1];
        const tag=t=>{const x=b.match(new RegExp("<"+t+">([\\s\\S]*?)</"+t+">"));return x?x[1].replace(/<!\[CDATA\[|\]\]>/g,"").trim():""};
        const strip=s=>s.replace(/<[^>]+>/g,"").replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&#0?39;|&apos;/g,"'").replace(/&lt;/g,"<").replace(/&gt;/g,">").trim();
        const desc=strip(tag("description"));
        return{title:strip(tag("title")),summary:desc.split(/\s+/).slice(0,45).join(" "),link:tag("link"),time:(tag("pubDate")||"").slice(5,22)};
      });
      return ok({items,source:"ANTARA News RSS (judul & ringkasan milik ANTARA)"},{"cache-control":"public, max-age=300"});
    }catch(e){return fail("ANTARA RSS",e)}
  },
  async rates(){
    try{
      const j=await getJSON("https://open.er-api.com/v6/latest/USD");
      const pick=["USD","EUR","SGD","JPY","AUD","GBP","CNY","MYR","SAR","HKD"];
      const fmt=n=>n>=1000?Math.round(n).toLocaleString("id-ID"):n>=10?n.toFixed(1):n.toFixed(2);
      const rows=pick.map(c=>({code:c,idr:fmt(j.rates.IDR/j.rates[c]),chg:"per 1 "+c}));
      return ok({rows,updated:j.time_last_update_utc,source:"open.er-api.com (gratis)"},{"cache-control":"public, max-age=3600"});
    }catch(e){return fail("er-api",e)}
  },
  async prayer(){
    try{
      const today=new Date().toISOString().slice(0,10).replace(/-/g,"/");
      const cities=await Promise.all(PRAYER_CITIES.map(async([name,id])=>{
        const j=await getJSON(`https://api.myquran.com/v2/sholat/jadwal/${id}/${today}`);
        const s=j.data.jadwal;
        return{name:j.data.lokasi||name,tanggal:s.tanggal,imsak:s.imsak,subuh:s.subuh,terbit:s.terbit,dzuhur:s.dzuhur,ashar:s.ashar,maghrib:s.maghrib,isya:s.isya};
      }));
      return ok({cities,source:"api.myquran.com (jadwal Kemenag)"},{"cache-control":"public, max-age=3600"});
    }catch(e){return fail("MyQuran",e)}
  },
};
