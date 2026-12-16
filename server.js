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
const COLLECTIONS = ["strategies","compositions","analyses","replays","teams","sessions","matches"];
const SHARES = {}; // token -> strategyId (persistido em db.shares)
let db = { academy: { done:{}, attempts:{} }, shares: {} };
COLLECTIONS.forEach(c => db[c] = []);
try { const old = JSON.parse(fs.readFileSync(DB_FILE, "utf8")); db = { ...db, ...old }; } catch {}
try { const legacy = JSON.parse(fs.readFileSync(path.join(DATA_DIR,"strategies.json"),"utf8"));
  if (legacy.strategies?.length && !db.strategies.length) db.strategies = legacy.strategies; } catch {}
function saveDb(){ const t=DB_FILE+".tmp"; fs.writeFileSync(t, JSON.stringify(db)); fs.renameSync(t, DB_FILE); }
const MIME = {".html":"text/html; charset=utf-8",".js":"text/javascript",".css":"text/css",".json":"application/json",".webp":"image/webp",".png":"image/png",".jpg":"image/jpeg",".svg":"image/svg+xml",".ico":"image/x-icon",".webmanifest":"application/manifest+json"};
function send(res,code,body,type="application/json",extra={}){
 res.writeHead(code,{"Content-Type":type,"Cache-Control":"no-store",...extra});res.end(body);}
// Cache: HTML/sw.js/manifest nunca guardados (deploy novo aparece na hora);
// JS/CSS/JSON revalidam via ETag; imagem COM ?v= e imutavel por 1 ano (a URL
// muda a cada revisao); imagem SEM versao revalida sempre, nunca segura copia
// antiga por 1 dia como antes.
function serveStatic(req,res,file,url){
 const st=fs.statSync(file),type=MIME[path.extname(file)]||"application/octet-stream";
 const etag=`"${st.size.toString(36)}-${Math.floor(st.mtimeMs).toString(36)}"`;
 const base=path.basename(file);
 let cc;
 if(base==="index.html"||base==="sw.js"||base.endsWith(".webmanifest"))
  cc="no-cache, no-store, must-revalidate";
 else if(type.startsWith("image/")&&url.searchParams.has("v"))
  cc="public, max-age=31536000, immutable";
 else cc="no-cache";
 const headers={"Content-Type":type,"Cache-Control":cc,"ETag":etag};
 if(req.headers["if-none-match"]===etag&&cc!=="no-cache, no-store, must-revalidate"){
  res.writeHead(304,headers);return res.end();}
 res.writeHead(200,headers);res.end(fs.readFileSync(file));}
const json=(res,code,obj)=>send(res,code,JSON.stringify(obj));
function readBody(req){return new Promise((resolve,reject)=>{let size=0;const chunks=[];
 req.on("data",c=>{size+=c.length;if(size>8e6){reject(new Error("grande demais"));req.destroy();}else chunks.push(c);});
 req.on("end",()=>{try{resolve(JSON.parse(Buffer.concat(chunks).toString()||"{}"));}catch{reject(new Error("json invalido"));}});});}

// ===== API pública v1 do Tactical Coach =====
// API própria sobre os dados DESTA ferramenta (heróis, mapas, estratégias e
// replays registrados manualmente) + estatísticas públicas de perfil via
// OverFast API. NÃO acessa replay interno da Blizzard: não existe API pública
// oficial de replay; códigos/momentos aqui são registro manual do usuário.
const API_KEY = process.env.API_KEY || "";
const OVERFAST_BASE = (process.env.OVERFAST_API_URL || "https://overfast-api.tekrop.fr").replace(/\/$/,"");
const BLIZZARD_BASE = (process.env.BLIZZARD_CAREER_URL || "https://overwatch.blizzard.com/en-us").replace(/\/$/,"");
const PROFILE_CACHE_MS = 60*60*1000;
const profileCache = new Map(); // battletag -> {at, body}
const rateBuckets = new Map(); // ip -> [timestamps]
const slugify = s => String(s).normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
function loadJsonCached(file){ try{ const st=fs.statSync(file);
  if(loadJsonCached.c?.[file]?.mtime===st.mtimeMs) return loadJsonCached.c[file].data;
  const data=JSON.parse(fs.readFileSync(file,"utf8"));
  (loadJsonCached.c??={})[file]={mtime:st.mtimeMs,data}; return data; }catch{ return null; } }
function heroesData(){ const d=loadJsonCached(path.join(PUBLIC,"data","herois.json"));
  return { meta:d?._meta||null, heroes:d?.heroes||[] }; }
function mapsData(){
  // Catálogo canônico vive no app.js; lê dele para nunca divergir da interface.
  let catalog=[];
  try{ const app=fs.readFileSync(path.join(PUBLIC,"app.js"),"utf8");
    const block=app.match(/const CATALOG=\[([\s\S]*?)\]\.map/);
    if(block) catalog=[...block[1].matchAll(/\["([^"]+)","([^"]+)","([^"]+)"\]/g)]
      .map(m=>({name:m[1],mode:m[2],kind:m[3],slug:slugify(m[1])}));
  }catch{}
  const pontos=loadJsonCached(path.join(PUBLIC,"data","pontos.json"))||{};
  const callouts=loadJsonCached(path.join(PUBLIC,"data","callouts.json"))||{};
  const hg=loadJsonCached(path.join(PUBLIC,"data","high-grounds.json"))?.mapas||{};
  const galerias=loadJsonCached(path.join(PUBLIC,"data","galerias.json"))||{};
  const count=v=>Array.isArray(v)?v.length:(v&&typeof v==="object"?Object.values(v).reduce((a,x)=>a+count(x),0):0);
  return catalog.map(m=>({...m,
    counts:{points:count(pontos[m.name]),callouts:count(callouts[m.name]),
      highGrounds:count(hg[m.name]),galleryImages:count(galerias[m.name])},
    images:{thumb:`/maps/${m.slug}-thumb.webp`,principal:`/maps/${m.slug}-principal.webp`}}));
}
function apiError(res,code,error,extra={}){ return json(res,code,{error,...extra}); }
function keyOk(req){
  if(!API_KEY) return true;
  const given=String(req.headers["x-api-key"]||req.headers.authorization?.replace(/^Bearer\s+/i,"")||"");
  const a=Buffer.from(given), b=Buffer.from(API_KEY);
  return a.length===b.length && crypto.timingSafeEqual(a,b);
}
function rateOk(req,limit=60,windowMs=60000){
  const ip=String(req.headers["x-forwarded-for"]||req.socket.remoteAddress||"?").split(",")[0].trim();
  const now=Date.now(), arr=(rateBuckets.get(ip)||[]).filter(t=>now-t<windowMs);
  arr.push(now); rateBuckets.set(ip,arr); return arr.length<=limit;
}
function pageParams(url,total){
  const limit=Math.min(200,Math.max(1,parseInt(url.searchParams.get("limit"))||50));
  const offset=Math.max(0,parseInt(url.searchParams.get("offset"))||0);
  return {limit,offset,total};
}
const API_DOC={
  name:"Overwatch Tactical Coach API", version:"v1",
  disclaimer:"API própria da ferramenta. Não acessa replay interno da Blizzard (não existe API pública oficial de replay); replays aqui são códigos e momentos registrados manualmente. Estatísticas de perfil vêm da OverFast API (não oficial) e, como fonte alternativa, da página oficial de carreira da Blizzard; só perfis públicos.",
  auth:"Leitura pública. Se a variável API_KEY estiver definida no servidor, escrita (POST/PUT/DELETE) exige header x-api-key ou Authorization: Bearer.",
  endpoints:[
    "GET /api/v1/heroes?role=Tank&q=ana&limit=50&offset=0",
    "GET /api/v1/heroes/:key",
    "GET /api/v1/maps?mode=Híbrido&q=paraiso",
    "GET /api/v1/maps/:slug",
    "GET|POST /api/v1/replays · GET|PUT|DELETE /api/v1/replays/:id",
    "POST /api/v1/replays/:id/moments · PUT|DELETE /api/v1/replays/:id/moments/:momentId",
    "GET|POST /api/v1/strategies · GET|PUT|DELETE /api/v1/strategies/:id",
    "GET /api/v1/profile/:battletag  (ex.: FrostPiovan6-2971 ou FrostPiovan6%232971)",
    "GET|POST /api/v1/matches · PUT|DELETE /api/v1/matches/:id",
    "GET /api/v1/patch-status",
    "GET /api/v1/openapi.json",
  ]};
function openApiDoc(){ return {openapi:"3.0.3",
  info:{title:API_DOC.name,version:"1.0.0",description:API_DOC.disclaimer},
  paths:Object.fromEntries([
    ["/api/v1/heroes","Lista heróis"],["/api/v1/heroes/{key}","Herói por chave"],
    ["/api/v1/maps","Lista mapas"],["/api/v1/maps/{slug}","Mapa por slug"],
    ["/api/v1/replays","Replays registrados manualmente"],
    ["/api/v1/replays/{id}","Replay por id"],
    ["/api/v1/replays/{id}/moments","Momentos de um replay"],
    ["/api/v1/strategies","Estratégias salvas"],["/api/v1/strategies/{id}","Estratégia por id"],
    ["/api/v1/profile/{battletag}","Estatísticas públicas via OverFast ou página oficial de carreira da Blizzard"],
    ["/api/v1/matches","Histórico de partidas"],["/api/v1/patch-status","Alerta de patch oficial"],
  ].map(([path,summary])=>[path,{get:{summary,responses:{200:{description:"OK"}}}}]))}; }

// Fonte alternativa REAL: página oficial de carreira da Blizzard (a mesma que
// a OverFast lê). Usada quando a OverFast não acha o perfil (busca vazia /
// summary 404 com cache negativo). Só lê o que a página pública publica.
const htmlText=h=>String(h||"").replace(/<[^>]+>/g," ").replace(/&amp;/g,"&")
  .replace(/&#39;|&apos;/g,"'").replace(/&quot;/g,'"').replace(/\s+/g," ").trim();
function parseBlizzardCareer(html,tag){
  const name=htmlText(html.match(/class="Profile-player--name"[^>]*>([\s\S]*?)<\//)?.[1]);
  if(!name) return null;
  const title=htmlText(html.match(/class="Profile-player--title"[^>]*>([\s\S]*?)<\//)?.[1])||null;
  const avatar=html.match(/class="Profile-player--portrait"[^>]*src="([^"]+)"/)?.[1]||null;
  const endorsement=Number(html.match(/icons\/endorsement\/(\d+)\./)?.[1])||null;
  const competitive={};
  for(const[cls,platform]of[["mouseKeyboard-view","pc"],["controller-view","console"]]){
    const seg=html.split(cls+" Profile-playerSummary--rankWrapper")[1]?.split("Profile-player--filters")[0]||"";
    const roles={};
    for(const m of seg.matchAll(/icons\/role\/(\w+)\.[^"]*"[\s\S]{0,400}?icons\/rank\/Rank_(\w+?)Tier\.[^"]*"[^>]*>\s*(?:<img class="Profile-playerSummary--rank" src="[^"]*TierDivision_(\d+)\.)?/g))
      roles[m[1]]={division:m[2].toLowerCase(),tier:m[3]?Number(m[3]):null,
        rank_icon:(seg.slice(m.index).match(/icons\/rank\/Rank_\w+Tier\.[^"]+/)||[])[0]
          ?"https://static.playoverwatch.com/images/pages/career/"+seg.slice(m.index).match(/icons\/rank\/Rank_\w+Tier\.[^"]+/)[0]:null};
    if(Object.keys(roles).length)competitive[platform]=roles;
  }
  // Heróis mais jogados (competitivo; se vazio, quick play) da página oficial.
  const heroes={};
  const view=html.split("Profile-heroSummary--view competitive-view")[1]
    ||html.split("Profile-heroSummary--view quickPlay-view")[1]||"";
  const bars=view.split('data-category-id="0x0860000000000021"')[1]?.split("Profile-progressBars")[0]||"";
  for(const m of bars.matchAll(/data-hero-id="([^"]+)"[\s\S]{0,300}?Profile-progressBar-description">([^<]+)</g)){
    const parts=m[2].trim().split(":").map(Number);
    const secs=parts.length===3?parts[0]*3600+parts[1]*60+parts[2]
      :parts.length===2?parts[0]*60+parts[1]:0;
    heroes[m[1]]={time_played:secs};
  }
  const last=Number(html.match(/data-lastUpdate="(\d+)"/)?.[1])||null;
  return {battletag:tag,privacy:"public",
    summary:{username:name,avatar,title,
      endorsement:endorsement?{level:endorsement}:null,
      competitive:Object.keys(competitive).length?competitive:null,
      last_updated_at:last?new Date(last*1000).toISOString():null},
    stats:Object.keys(heroes).length?{heroes}:null,
    statsNote:Object.keys(heroes).length?null:"Estatísticas por herói indisponíveis na página oficial.",
    source:"Página oficial de carreira da Blizzard (fonte alternativa à OverFast)",
    note:"Não inclui partidas nem replays: a Blizzard não publica API de replay."};
}
async function blizzardProfile(tag){
  try{
    const r=await fetch(`${BLIZZARD_BASE}/career/${encodeURIComponent(tag)}/`,
      {headers:{"user-agent":"Mozilla/5.0 overwatch-tactical-coach/1.0",accept:"text/html"},
       signal:AbortSignal.timeout(20000)});
    if(!r.ok) return null;
    return parseBlizzardCareer(await r.text(),tag);
  }catch{ return null; }
}
async function blizzardSearch(name){
  try{
    const r=await fetch(`${BLIZZARD_BASE}/search/account-by-name/${encodeURIComponent(name)}/`,
      {headers:{"user-agent":"Mozilla/5.0 overwatch-tactical-coach/1.0",accept:"application/json"},
       signal:AbortSignal.timeout(15000)});
    if(!r.ok) return [];
    const d=await r.json().catch(()=>[]);
    return Array.isArray(d)?d:[];
  }catch{ return []; }
}
async function profileProxy(res,rawTag,forceRefresh=false){
  // Aceita Nome#1234, Nome-1234 e só o nome (quando a busca acha um único).
  const input=decodeURIComponent(rawTag).replace(/\s+/g,"").replace("#","-").trim();
  if(!/^[\p{L}\p{N}_.-]{2,40}$/u.test(input))
    return apiError(res,400,"BattleTag inválida; use Nome#1234");
  const hit=forceRefresh?null:profileCache.get(input);
  if(hit&&Date.now()-hit.at<(hit.ttl||PROFILE_CACHE_MS))
    return json(res,200,{...hit.body,cached:true});
  const ofetch=async url=>{ const r=await fetch(url,
      {headers:{accept:"application/json","user-agent":"overwatch-tactical-coach/1.0"},
       signal:AbortSignal.timeout(15000)});
    const data=await r.json().catch(()=>({}));
    if(r.status===404) return {notFound:true,retryAfter:data.retry_after||data.error?.retry_after||null};
    if(!r.ok) throw new Error("OverFast respondeu "+r.status);
    return data; };
  const search=async name=>{ const d=await ofetch(
      `${OVERFAST_BASE}/players?name=${encodeURIComponent(name)}`);
    return d.notFound?[]:(d.results||[]); };
  let tag=input, found=null;
  try{
    if(!/-\d{3,7}$/.test(input)){ // só o nome: resolve pela busca
      const results=await search(input);
      const exact=results.filter(x=>x.name===input);
      if(exact.length===1){ found=exact[0]; tag=found.player_id; }
      else if(results.length===1){ found=results[0]; tag=found.player_id; }
      else if(results.length>1)
        return apiError(res,400,"vários jogadores com esse nome; informe a BattleTag completa, ex.: Nome#1234");
      else { const bz=(await blizzardSearch(input)).filter(x=>x.name===input);
        if(bz.length===1&&bz[0].url){ const body=await blizzardProfile(bz[0].url);
          if(body){ body.battletag=input; profileCache.set(input,{at:Date.now(),body});
            return json(res,200,{...body,cached:false}); } }
        return apiError(res,404,"perfil não encontrado na OverFast nem na página oficial da Blizzard; confira o nome e o número da BattleTag e deixe o perfil público no jogo (Opções > Social > Visibilidade do perfil de carreira)"); }
    }
    const get=suffix=>ofetch(`${OVERFAST_BASE}/players/${encodeURIComponent(tag)}${suffix}`);
    let summary=await get("/summary");
    if(summary.notFound){
      // A OverFast pode achar o jogador na busca mas responder 404 no
      // /summary (cache negativo dela, com retry_after). Nesse caso conecta
      // com os dados públicos da busca, sem inventar rank/estatísticas.
      if(!found){ const results=await search(tag);
        found=results.find(x=>x.player_id===tag)||null; }
      if(!found){ const body=await blizzardProfile(tag);
        if(body){ profileCache.set(input,{at:Date.now(),body});
          return json(res,200,{...body,cached:false}); }
        // Causa real (16/12/2026, FrostPiovan6-2971): a Blizzard redireciona
        // /career/<tag>/ para /career/<hash>/ mas responde 404 na página, e a
        // busca oficial e a OverFast vêm vazias — o perfil de carreira ainda
        // não foi PUBLICADO como público (propagação exige sair do jogo e às
        // vezes jogar uma partida), mesmo com a opção marcada. Em vez de
        // recusar a conexão, conecta parcial pela BattleTag declarada, sem
        // inventar rank/stats, e Atualizar tenta de novo.
        const mins=summary.retryAfter?Math.max(1,Math.round(summary.retryAfter/60)):null;
        const partial={battletag:tag,privacy:"unknown",partial:true,
          summary:{username:tag.replace(/-\d{3,7}$/,""),avatar:null,title:null,
            competitive:null,last_updated_at:null},
          stats:null,
          statsNote:"BattleTag conectada, mas a Blizzard ainda não publicou o perfil de carreira como público (a página oficial responde 404 e a busca vem vazia). Confira Opções > Social > Visibilidade do perfil de carreira = Público, saia do jogo, jogue uma partida e use Atualizar"
            +(mins?` (a OverFast libera nova checagem em ~${mins} min).`:"."),
          source:"BattleTag declarada; aguardando publicação do perfil público na Blizzard/OverFast",
          note:"Não inclui partidas nem replays: a Blizzard não publica API de replay."};
        profileCache.set(input,{at:Date.now(),ttl:5*60*1000,body:partial});
        return json(res,200,{...partial,cached:false}); }
      let stats=null;
      try{ const st=await get("/stats/summary"); stats=st.notFound?null:st; }catch{}
      const bz=await blizzardProfile(tag);
      if(bz&&(bz.summary.competitive||bz.stats)){ profileCache.set(input,{at:Date.now(),body:bz});
        return json(res,200,{...bz,cached:false}); }
      const mins=summary.retryAfter?Math.max(1,Math.round(summary.retryAfter/60)):null;
      const body={battletag:/-\d{3,7}$/.test(tag)?tag:input,
        privacy:found.is_public===false?"private":"public",
        summary:{username:found.name,avatar:found.avatar||null,
          namecard:found.namecard||null,title:found.title||null,
          competitive:null,last_updated_at:found.last_updated_at||null},
        stats,partial:true,
        statsNote:stats?null:"Perfil encontrado e conectado, mas a OverFast ainda não liberou rank e estatísticas dele"
          +(mins?` (nova tentativa em ~${mins} min; use Atualizar depois).`:". Use Atualizar em alguns minutos."),
        source:"OverFast API (não oficial), dados públicos do perfil",
        note:"Não inclui partidas nem replays: a Blizzard não publica API de replay."};
      // Cache curto: quando a OverFast liberar, Atualizar já traz o completo.
      profileCache.set(input,{at:Date.now(),ttl:5*60*1000,body});
      return json(res,200,{...body,cached:false});
    }
    const privacy=summary.privacy||"public";
    let stats=null, statsNote=null;
    if(privacy==="private"){ statsNote="perfil privado: estatísticas não públicas"; }
    else{ try{ const st=await get("/stats/summary"); stats=st.notFound?null:st;
          if(!stats)statsNote="estatísticas indisponíveis no momento"; }
          catch{ statsNote="estatísticas indisponíveis no momento"; } }
    const body={battletag:/-\d{3,7}$/.test(tag)?tag:input,privacy,summary,stats,statsNote,
      source:"OverFast API (não oficial), dados públicos do perfil",
      note:"Não inclui partidas nem replays: a Blizzard não publica API de replay."};
    profileCache.set(input,{at:Date.now(),body});
    return json(res,200,{...body,cached:false});
  }catch(e){ // OverFast fora do ar: tenta a página oficial antes de desistir.
    if(/-\d{3,7}$/.test(tag)){ const body=await blizzardProfile(tag);
      if(body){ profileCache.set(input,{at:Date.now(),body});
        return json(res,200,{...body,cached:false}); } }
    return apiError(res,502,"falha ao consultar a OverFast API e a página oficial da Blizzard; tente de novo em instantes",
    {detail:String(e.message||e)}); }
}

const PATCH_URL=process.env.PATCH_NOTES_URL||"https://overwatch.blizzard.com/en-us/news/patch-notes/live/";
let patchCache=null;
function dataDate(){const dates=[heroesData().meta?.coletado_em,
  loadJsonCached(path.join(PUBLIC,"data","high-grounds.json"))?._meta?.data].filter(Boolean).sort();
 return dates[dates.length-1]||"2026-12-15";}
async function patchStatus(){
 if(patchCache&&Date.now()-patchCache.at<6*3600*1000)return patchCache.body;
 const base=dataDate();let latest=null,error=null;
 try{const now=new Date(),months=[now,new Date(now.getFullYear(),now.getMonth()-1,1)];
  for(const d of months){const url=`${PATCH_URL}${d.getFullYear()}/${String(d.getMonth()+1).padStart(2,"0")}/`;
   const r=await fetch(url,{headers:{"user-agent":"overwatch-tactical-coach/1.0"},
    signal:AbortSignal.timeout(10000)});
   if(!r.ok)continue;const html=await r.text();
   const text=html.replace(/<script[\s\S]*?<\/script>/gi," ").replace(/<style[\s\S]*?<\/style>/gi," ")
    .replace(/<[^>]+>/g," ").replace(/&nbsp;/g," ").replace(/\s+/g," ");
   const re=/(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2}),\s+(\d{4})\s+(Overwatch(?: 2)? Retail Patch Notes[^-–—]*[-–—]\s*[^.]{0,80})/g;
   let m;const found=[];
   while((m=re.exec(text))){const date=new Date(`${m[1]} ${m[2]}, ${m[3]} UTC`);
    if(!isNaN(date))found.push({date:date.toISOString().slice(0,10),title:m[4].trim(),url,index:m.index});}
   found.sort((a,b)=>b.date.localeCompare(a.date));
   if(found.length){const f=found[0];let end=text.length;
    const next=text.slice(f.index+20).search(/(January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},\s+\d{4}\s+Overwatch/);
    if(next>0)end=f.index+20+next;
    const section=text.slice(f.index,Math.min(end,f.index+30000));
    const heroNames=heroesData().heroes.map(h=>h.name);
    const mapNames=mapsData().map(x=>x.name);
    latest={...f,heroes:heroNames.filter(n=>section.includes(n)),
     maps:mapNames.filter(n=>section.includes(n)),
     heroChanges:/Hero Updates|Hero Balance|Tank|Damage|Support/.test(section),
     mapChanges:/Map Updates|Maps/.test(section)};break;}}
 }catch(e){error=String(e.message||e);}
 const alert=!!latest&&latest.date>base&&(latest.heroes.length||latest.maps.length||latest.heroChanges||latest.mapChanges);
 const body={dataDate:base,latest,alert,error,
  source:"Patch notes oficiais da Blizzard",url:PATCH_URL};
 patchCache={at:Date.now(),body};return body;}
async function handleApiV1(req,res,url,p){
  res.setHeader("Access-Control-Allow-Origin","*");
  res.setHeader("Access-Control-Allow-Headers","content-type,x-api-key,authorization");
  res.setHeader("Access-Control-Allow-Methods","GET,POST,PUT,DELETE,OPTIONS");
  if(req.method==="OPTIONS"){ res.writeHead(204); return res.end(); }
  if(!rateOk(req)) return apiError(res,429,"muitas requisicoes; tente de novo em 1 minuto");
  const write=req.method!=="GET";
  if(write&&!keyOk(req)) return apiError(res,401,"chave de API necessaria (header x-api-key)");
  const seg=p.split("/").filter(Boolean).slice(2); // depois de api/v1
  if(!seg.length&&req.method==="GET") return json(res,200,API_DOC);
  if(seg[0]==="openapi.json"&&req.method==="GET") return json(res,200,openApiDoc());
  if(seg[0]==="heroes"&&req.method==="GET"){
    const {heroes}=heroesData();
    if(seg[1]){ const h=heroes.find(x=>x.key===seg[1]||slugify(x.name)===seg[1]);
      return h?json(res,200,h):apiError(res,404,"heroi nao encontrado"); }
    const role=(url.searchParams.get("role")||"").toLowerCase();
    const q=(url.searchParams.get("q")||"").toLowerCase();
    const list=heroes.filter(h=>(!role||String(h.role_official).toLowerCase()===role)
      &&(!q||h.name.toLowerCase().includes(q)||h.key.includes(q)));
    const pg=pageParams(url,list.length);
    return json(res,200,{...pg,data:list.slice(pg.offset,pg.offset+pg.limit)});
  }
  if(seg[0]==="maps"&&req.method==="GET"){
    const maps=mapsData();
    if(seg[1]){ const m=maps.find(x=>x.slug===seg[1]);
      if(!m) return apiError(res,404,"mapa nao encontrado");
      const pontos=loadJsonCached(path.join(PUBLIC,"data","pontos.json"))||{};
      const callouts=loadJsonCached(path.join(PUBLIC,"data","callouts.json"))||{};
      const hg=loadJsonCached(path.join(PUBLIC,"data","high-grounds.json"))?.mapas||{};
      return json(res,200,{...m,points:pontos[m.name]||[],callouts:callouts[m.name]||[],
        highGrounds:hg[m.name]||[]}); }
    const mode=(url.searchParams.get("mode")||"").toLowerCase();
    const q=slugify(url.searchParams.get("q")||"");
    const list=maps.filter(m=>(!mode||m.mode.toLowerCase()===mode)&&(!q||m.slug.includes(q)));
    const pg=pageParams(url,list.length);
    return json(res,200,{...pg,data:list.slice(pg.offset,pg.offset+pg.limit)});
  }
  if(seg[0]==="profile"&&seg[1]&&req.method==="GET")
    return profileProxy(res,seg[1],url.searchParams.get("refresh")==="1");
  if(seg[0]==="patch-status"&&req.method==="GET") return json(res,200,await patchStatus());
  if(seg[0]==="replays"||seg[0]==="strategies"||seg[0]==="matches"){
    const col=db[seg[0]];
    if(!seg[1]){
      if(req.method==="GET"){ const pg=pageParams(url,col.length);
        return json(res,200,{...pg,data:col.slice(pg.offset,pg.offset+pg.limit)}); }
      if(req.method==="POST"){ const b=await readBody(req);
        if(seg[0]==="replays"&&!b.code&&!b.map)
          return apiError(res,400,"informe ao menos code ou map do replay");
        const it={...b,id:crypto.randomUUID(),createdAt:new Date().toISOString(),
          ...(seg[0]==="replays"?{moments:Array.isArray(b.moments)?b.moments:[]}:{})};
        col.unshift(it); saveDb(); return json(res,201,it); }
    }
    const it=col.find(x=>x.id===seg[1]);
    if(!it) return apiError(res,404,"nao encontrado");
    if(seg[0]==="replays"&&seg[2]==="moments"){
      it.moments=Array.isArray(it.moments)?it.moments:[];
      if(req.method==="GET") return json(res,200,{total:it.moments.length,data:it.moments});
      if(req.method==="POST"&&!seg[3]){ const b=await readBody(req);
        const mo={...b,id:crypto.randomUUID(),createdAt:new Date().toISOString()};
        it.moments.push(mo); it.updatedAt=new Date().toISOString(); saveDb();
        return json(res,201,mo); }
      const i=it.moments.findIndex(x=>x.id===seg[3]);
      if(i<0) return apiError(res,404,"momento nao encontrado");
      if(req.method==="PUT"){ const b=await readBody(req);
        it.moments[i]={...it.moments[i],...b,id:seg[3]}; saveDb();
        return json(res,200,it.moments[i]); }
      if(req.method==="DELETE"){ it.moments.splice(i,1); saveDb();
        return json(res,200,{ok:true}); }
      return apiError(res,405,"metodo nao suportado");
    }
    if(req.method==="GET") return json(res,200,it);
    if(req.method==="PUT"){ const b=await readBody(req);
      Object.assign(it,b,{id:seg[1],updatedAt:new Date().toISOString()});
      saveDb(); return json(res,200,it); }
    if(req.method==="DELETE"){ db[seg[0]]=col.filter(x=>x.id!==seg[1]); saveDb();
      return json(res,200,{ok:true}); }
    return apiError(res,405,"metodo nao suportado");
  }
  return apiError(res,404,"rota nao existe",{docs:"/api.html"});
}
const server=http.createServer(async(req,res)=>{
 const url=new URL(req.url,"http://x"), p=decodeURIComponent(url.pathname);
 try{
  if(p==="/api/v1"||p.startsWith("/api/v1/")) return handleApiV1(req,res,url,p);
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
  if(!fs.existsSync(file)||fs.statSync(file).isDirectory()){
   // Só rotas de página caem no SPA. Asset ausente precisa ser 404:
   // devolver index.html para um .js/.json faz o navegador executar HTML
   // como script e pode deixar uma tela inteira em branco sem diagnóstico.
   if(path.extname(p)) return send(res,404,"nao encontrado","text/plain");
   file=path.join(PUBLIC,"index.html");}
  serveStatic(req,res,file,url);
 }catch(e){json(res,500,{error:String(e.message||e)});}
});
server.listen(PORT,()=>console.log(`Tactical Coach em http://localhost:${PORT} (dados em ${DATA_DIR})`));
