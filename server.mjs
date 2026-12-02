// Dev server lokal: melayani public/ + /api/* lewat handler bersama.
// Jalankan: node server.mjs  →  http://localhost:8788
import{createServer}from"node:http";
import{readFile}from"node:fs/promises";
import{extname,join,normalize}from"node:path";
import{handlers}from"./src/api.js";
const ROOT=new URL("./public/",import.meta.url).pathname;
const MIME={".html":"text/html; charset=utf-8",".css":"text/css",".js":"text/javascript",".webmanifest":"application/manifest+json",".png":"image/png",".svg":"image/svg+xml"};
createServer(async(req,res)=>{
  const u=new URL(req.url,"http://x");
  const m=u.pathname.match(/^\/api\/([a-z-]+)$/);
  if(m&&handlers[m[1]]){const r=await handlers[m[1]]();res.writeHead(r.status,Object.fromEntries(r.headers));res.end(await r.text());return}
  let p=normalize(u.pathname).replace(/^(\.\.[/\\])+/,"");
  if(p==="/"||p==="\\")p="/index.html";
  try{
    const b=await readFile(join(ROOT,p));
    res.writeHead(200,{"content-type":MIME[extname(p)]||"application/octet-stream"});
    res.end(b);
  }catch{res.writeHead(404);res.end("404")}
}).listen(8788,()=>console.log("http://localhost:8788"));
