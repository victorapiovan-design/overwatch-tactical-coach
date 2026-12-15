// OVERWATCH TACTICAL COACH — servidor Node puro (zero dependencias).
// Persistencia JSON no DATA_DIR (volume Railway): estrategias, composicoes,
// analises do Coach, replays, equipes e progresso da Academia.
const http = require("http"), fs = require("fs"), path = require("path"), crypto = require("crypto");
const PORT = process.env.PORT || 3000;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, "data");
const PUBLIC = path.join(__dirname, "public");
const DB_FILE = path.join(DATA_DIR, "db.json");
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || "";
fs.mkdirSync(DATA_DIR, { recursive: true });
const COLLECTIONS = ["strategies","compositions","analyses","replays","teams","sessions"];
const SHARES = {}; // token -> strategyId (persistido em db.shares)
let db = { academy: { done:{}, attempts:{} }, shares: {} };
COLLECTIONS.forEach(c => db[c] = []);
try { const old = JSON.parse(fs.readFileSync(DB_FILE, "utf8")); db = { ...db, ...old }; } catch {}
try { const legacy = JSON.parse(fs.readFileSync(path.join(DATA_DIR,"strategies.json"),"utf8"));
  if (legacy.strategies?.length && !db.strategies.length) db.strategies = legacy.strategies; } catch {}
function saveDb(){ const t=DB_FILE+".tmp"; fs.writeFileSync(t, JSON.stringify(db)); fs.renameSync(t, DB_FILE); }
const MIME = {".html":"text/html; charset=utf-8",".js":"text/javascript",".css":"text/css",".json":"application/json",".webp":"image/webp",".png":"image/png",".jpg":"image/jpeg",".svg":"image/svg+xml",".ico":"image/x-icon",".webmanifest":"application/manifest+json"};
function send(res,code,body,type="application/json"){res.writeHead(code,{"Content-Type":type,"Cache-Control":type.includes("image")?"public, max-age=86400":"no-cache"});res.end(body);}
const json=(res,code,obj)=>send(res,code,JSON.stringify(obj));
function readBody(req){return new Promise((resolve,reject)=>{let size=0;const chunks=[];
 req.on("data",c=>{size+=c.length;if(size>8e6){reject(new Error("grande demais"));req.destroy();}else chunks.push(c);});
 req.on("end",()=>{try{resolve(JSON.parse(Buffer.concat(chunks).toString()||"{}"));}catch{reject(new Error("json invalido"));}});});}
const server=http.createServer(async(req,res)=>{
 const url=new URL(req.url,"http://x"), p=decodeURIComponent(url.pathname);
 try{
  if(p==="/healthz") return json(res,200,{ok:true,strategies:db.strategies.length,teams:db.teams.length,replays:db.replays.length});
  if(p==="/api/academy"&&req.method==="GET") return json(res,200,db.academy);
  if(p==="/api/academy"&&req.method==="PUT"){db.academy=await readBody(req);saveDb();return json(res,200,{ok:true});}
  const m=p.match(/^\/api\/(\w+)(?:\/([\w-]+))?$/);
  if(m&&COLLECTIONS.includes(m[1])){
   const col=db[m[1]];
   if(req.method==="GET"&&!m[2]) return json(res,200,col);
   if(req.method==="GET"&&m[2]){const it=col.find(x=>x.id===m[2]);return it?json(res,200,it):json(res,404,{error:"nao encontrado"});}
   if(req.method==="POST"&&!m[2]){const b=await readBody(req);const it={...b,id:crypto.randomUUID(),createdAt:new Date().toISOString()};col.unshift(it);saveDb();return json(res,201,it);}
   if(req.method==="PUT"&&m[2]){const b=await readBody(req);const i=col.findIndex(x=>x.id===m[2]);if(i<0)return json(res,404,{error:"nao encontrado"});col[i]={...col[i],...b,id:m[2],updatedAt:new Date().toISOString()};saveDb();return json(res,200,col[i]);}
   if(req.method==="DELETE"&&m[2]){if(ADMIN_TOKEN&&req.headers["x-admin-token"]!==ADMIN_TOKEN)return json(res,401,{error:"token necessario"});
    db[m[1]]=col.filter(x=>x.id!==m[2]);saveDb();return json(res,200,{ok:true});}
  }
  const sh=p.match(/^\/api\/strategies\/([\w-]+)\/share$/);
  if(sh&&req.method==="POST"){const it=db.strategies.find(x=>x.id===sh[1]);
   if(!it)return json(res,404,{error:"nao encontrado"});
   let token=Object.keys(db.shares||{}).find(t=>db.shares[t]===sh[1]);
   if(!token){token=crypto.randomBytes(9).toString("base64url");db.shares=db.shares||{};db.shares[token]=sh[1];saveDb();}
   return json(res,200,{token,url:"/s/"+token});}
  const pub=p.match(/^\/api\/shared\/([\w-]+)(\/fork)?$/);
  if(pub){const id=(db.shares||{})[pub[1]];const it=db.strategies.find(x=>x.id===id);
   if(!it)return json(res,404,{error:"link nao encontrado"});
   if(req.method==="GET"&&!pub[2])return json(res,200,{name:it.name,map:it.map,state:it.state,createdAt:it.createdAt,readonly:true});
   if(req.method==="POST"&&pub[2]){const copy={...it,id:crypto.randomUUID(),name:it.name+" (fork)",createdAt:new Date().toISOString()};
    db.strategies.unshift(copy);saveDb();return json(res,201,copy);}}
  if(p.startsWith("/api/")) return json(res,404,{error:"rota nao existe"});
  let file=path.join(PUBLIC,p==="/"?"index.html":p);
  if(!file.startsWith(PUBLIC)) return send(res,403,"proibido","text/plain");
  if(!fs.existsSync(file)||fs.statSync(file).isDirectory()) file=path.join(PUBLIC,"index.html");
  send(res,200,fs.readFileSync(file),MIME[path.extname(file)]||"application/octet-stream");
 }catch(e){json(res,500,{error:String(e.message||e)});}
});
server.listen(PORT,()=>console.log(`Tactical Coach em http://localhost:${PORT} (dados em ${DATA_DIR})`));
