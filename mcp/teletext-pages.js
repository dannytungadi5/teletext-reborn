// MCP server "teletext-pages" — stdio JSON-RPC, tanpa dependensi.
// Dipakai Kiro untuk membaca dan memvalidasi halaman teletext saat build.
// Env: TTX_BASE (default http://localhost:8788)
import*as readline from"node:readline";
const BASE=process.env.TTX_BASE||"http://localhost:8788";
const PAGE_MAP={100:"index",110:"quake-latest",120:"quake-felt",130:"weather",200:"news",300:"rates",400:"prayer",800:"about"};
const API_OF={110:"quake-latest",120:"quake-felt",121:"quake-felt",130:"weather",200:"news",201:"news",300:"rates",400:"prayer",401:"prayer"};

function reply(id,result){process.stdout.write(JSON.stringify({jsonrpc:"2.0",id,result})+"\n")}
function replyErr(id,msg){process.stdout.write(JSON.stringify({jsonrpc:"2.0",id,error:{code:-32000,message:msg}})+"\n")}

const TOOLS=[
  {name:"list_pages",description:"Daftar halaman teletext yang tersedia beserta sumber datanya.",inputSchema:{type:"object",properties:{}}},
  {name:"get_page",description:"Ambil data mentah satu halaman (JSON sumber) untuk diperiksa.",inputSchema:{type:"object",properties:{number:{type:"integer",description:"Nomor halaman 100-899"}},required:["number"]}},
  {name:"validate_page",description:"Validasi halaman: nomor dikenal, sumber merespons, muatan < 20 KB.",inputSchema:{type:"object",properties:{number:{type:"integer"}},required:["number"]}},
];

async function callTool(name,args){
  if(name==="list_pages"){
    return Object.entries(PAGE_MAP).map(([n,s])=>({page:+n,source:s}));
  }
  const n=Math.floor(args?.number??NaN);
  const api=API_OF[n]||API_OF[n-(n%10)]||API_OF[Math.floor(n/100)*100];
  const known=api||n===100||n===800||Object.keys(PAGE_MAP).includes(String(n));
  if(!known)throw new Error("Halaman "+n+" tidak dikenal. Halaman dasar: "+Object.keys(PAGE_MAP).join(", "));
  if(!api)return{page:n,note:"Halaman statis (indeks/tentang). Tidak ada muatan data.",staticKB:15};
  const r=await fetch(BASE+"/api/"+api);
  if(!r.ok)throw new Error("Sumber /api/"+api+" menjawab HTTP "+r.status);
  const text=await r.text();
  const bytes=Buffer.byteLength(text);
  if(name==="get_page")return{page:n,api,bytes,payload:JSON.parse(text)};
  return{
    page:n,api,bytes,
    under20KB:bytes<20*1024,
    grid:"40x25 OK (renderer memotong pada 40 kolom, 25 baris)",
    verdict:bytes<20*1024?"LULUS":"GAGAL: muatan melebihi 20 KB",
  };
}

const rl=readline.createInterface({input:process.stdin});
rl.on("line",async line=>{
  let msg;try{msg=JSON.parse(line)}catch{return}
  const{id,method,params}=msg;
  if(method==="initialize")reply(id,{protocolVersion:params?.protocolVersion||"2024-11-05",capabilities:{tools:{}},serverInfo:{name:"teletext-pages",version:"1.0.0"}});
  else if(method==="notifications/initialized"){/* abaikan */}
  else if(method==="tools/list")reply(id,{tools:TOOLS});
  else if(method==="tools/call"){
    try{const out=await callTool(params.name,params.arguments||{});reply(id,{content:[{type:"text",text:JSON.stringify(out,null,2)}]})}
    catch(e){replyErr(id,String(e.message||e))}
  }
  else if(id!==undefined)replyErr(id,"Metode tidak didukung: "+method);
});
