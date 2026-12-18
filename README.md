# NEXUS MERIDIAN — versão Railway

Central tática multi-jogo (Overwatch, Deadlock, Fortnite, Marvel Rivals,
League of Legends e Dead by Daylight): biblioteca de mapas,
camadas táticas (kits, spawns, objetivos, callouts, rotas, coberturas e
**high grounds com área e filtro por parte**), paleta dos 55 heróis,
desenho, estratégias salvas no servidor e exportação PNG/JSON.

Stack: **Node puro, zero dependências** + imagens WebP otimizadas.
Custo típico no Railway Hobby: só o consumo real (site leve, sem banco pago).

## Deploy no Railway (sem interferir no Vanguarda RPG)

O Vanguarda é outro serviço/projeto — este entra **separado**, com domínio,
variáveis e volume próprios. Um não derruba nem altera o outro; só dividem
a fatura da conta.

1. Suba esta pasta para um repositório GitHub novo (ex.: `overwatch-tactical-coach`).
   ```bash
   cd overwatch-tactical-coach-railway
   git init && git add . && git commit -m "Nexus Meridian v1"
   git remote add origin https://github.com/SEU-USUARIO/overwatch-tactical-coach.git
   git push -u origin main
   ```
2. No Railway: **New Project → Deploy from GitHub repo** → escolha o repo.
   (Não adicione dentro do projeto do Vanguarda; projeto novo = isolamento total.)
3. O Railway detecta o `Dockerfile`/`railway.json` sozinho. Aguarde o build.
4. **Volume para as estratégias** (senão apagam a cada deploy):
   serviço → **Settings → Volumes → Add Volume**, mount path: `/data`.
5. **Variáveis** (serviço → Variables):
   - `DATA_DIR=/data`
   - `ADMIN_TOKEN=` (opcional; se definir, apagar estratégia exige o token)
   - Não defina `PORT` — o Railway injeta.
6. **Domínio**: serviço → Settings → Networking → **Generate Domain**.
   Pronto: o link público abre a ferramenta para qualquer pessoa.
7. Healthcheck já configurado em `/healthz` (railway.json).

Atualizar depois: `git push` → o Railway redeploya sozinho.
As estratégias ficam no volume `/data/strategies.json` e sobrevivem ao deploy.

## Rodar local

```bash
node server.js          # http://localhost:3000
DATA_DIR=./data node server.js
```

## Estrutura

- `server.js` — servidor HTTP + API de estratégias (`/api/strategies`)
- `public/` — interface (index.html, app.js, style.css), `maps/` e `heroes/`
  em WebP, `data/` com os JSON táticos e de heróis
- `scripts/build-assets.py` — regenera os assets a partir dos originais
  (só roda na máquina de origem; no Railway os assets já vão prontos)

## O que esta versão tem / o que falta portar do espaço Muse

Tem: biblioteca completa (clássicos SB High/Annotated, mapas novos,
Stadium/Arcade/evento), camadas desligadas por padrão com acesso rápido,
high grounds com área + filtro por parte, pins de heróis aliado/inimigo,
desenho (caneta/seta/borracha/undo), estratégias salvas no servidor,
exportar PNG/JSON e importar JSON, fichas dos 55 heróis com parâmetros
de 5 bolinhas e dados oficiais Blizzard 2026.

Falta portar (existe no Muse, não nesta v1): simulador com timeline/
keyframes, Academia, Coach IA, Team Center, editor
completo (formas/texto/rotas tipadas), comparador de composições,
exportar PDF/GIF e seletor de submapa Mapa 1/2/3 com recorte
(aqui o mapa de Controle abre na imagem composta).

## Ferramenta completa (paridade com o espaço Muse)
Board com hub Ver/Montar/Analisar (Camadas, Lado, Heróis, Editor, Simular, Comparar, Coach, Exportar),
Mapa 1/2/3, filtro de high grounds por parte, editor completo, simulador com timeline/keyframes,
Academia (32 aulas), Coach IA, Team Center, Scanner e exportações PNG/PDF/GIF/JSON.
Persistência JSON no volume `/data` (estratégias, composições, análises, equipes, progresso).

## Dead by Daylight (16/12/2026, patch 10.3.2)

6º jogo: 47 mapas em 22 realms com layout top-down/callouts clock
(Hens333/Lethiuh, crédito no Board), 45 killers, 55 survivors, 330 perks,
58 itens, 954 add-ons, 114 offerings (wiki oficial wiki.gg), Board editável
com camadas clock/objetivos/estruturas, composições de survivors + builds
recomendadas, aba Habilidades (árvore Bloodweb/prestige por personagem) e
Academia. Dados gerados por `scripts/build-dbd.py`; teste em `test-dbd.js`.
Cache: `2026-12-16-37`. DBD: só mapas reais da web (ortogonais u/DrBabyhead, renderizados SamoelColt, callouts Hens333), sem recriação; variante só com arquivo exato no manifesto. Ferramentas+ adaptadas ao jogo selecionado (treino/meta/comunidade só Overwatch). Assets em 5 partes (`assets.zip.part-aa`…`ae`).

## Calculadora, counters e atualizações automáticas (16/12/2026)

Ferramentas+ ganharam Calculadora de dano/build (por jogo, só números
registrados + entradas do usuário), Counters (estimativa do Coach por
função/parâmetros/traços) e Notícias. `GET /api/v1/updates` verifica a
cada 6h as fontes oficiais dos 6 jogos (Blizzard, Riot Data Dragon,
notícias oficiais no Steam para Deadlock/Marvel/DBD, MOTDs do Fortnite
via espelho declarado) e alerta no site quando sai novidade posterior
aos dados incorporados. Teste em `test-updates.js`.

## Performance (16/12/2026)

Servidor com brotli/gzip + cache em memoria e URL versionada imutavel
(1 ano); service worker cache-first nas URLs versionadas. Dados divididos
por jogo (`public/data/games/<jogo>.json` + manifest por jogo, gerados por
`scripts/split-games-data.py` a partir de `games.json`): abrir um jogo
baixa so ele, com pre-carregamento ao selecionar na landing. Busca global
usa indice leve de nomes, buscado ao abrir a busca. Teste:
`test-performance.js`. Ao atualizar `games.json`/manifest, rode o split.

## Valorant e Counter-Strike 2 (16/12/2026)
Valorant patch 13.11: 18 mapas (13 padrão + 5 TDM; pool Abyss, Bind, Corrode, Haven, Lotus, Summit, Sunset), 300 callouts com coordenadas, 30 agentes, 21 armas, economia, composições, Academia e Board editável. CS2 Premier Season Five: 22 mapas (Active Duty Ancient, Anubis, Cache, Dust II, Inferno, Mirage, Nuke), 413 callouts, 36 armas, 9 utilitários/equipamentos, economia, composições CT/TR, Academia e Board. Imagens reais da web com créditos (Riot via valorant-api.com; Valve/GGSkins). Notícias automáticas dos 8 jogos.

## Rainbow Six Siege — 9º jogo (18/12/2026)
Y11S4 Operation Vital Signal (patch Y11S4.1): 27 mapas (15 no pool ranqueado) com plantas vistas de cima por andar e filtro Andar 1/2/3 (+porão/telhado), 78 operadores (39/39) com gadget — Sentry (Gadget Kit) e Denari (T.R.I.P. Connector) verificados na wiki — 79 armas catalogadas (78 + MBZ-19), meta oficial de bans Y11S3.3, modos, composições Ataque/Defesa, Academia, Board editável e Ferramentas por jogo. Plantas: blueprints oficiais Ubisoft via SiegeStrats (ranked), r6maps MIT/Ubisoft/Fandom (demais), com ausências marcadas (ex.: Calypso 3F/4F sem planta verificada). Notícias automáticas dos 9 jogos (Siege via Steam/Ubisoft). Correção junto: arrastar pins no Board dos jogos não-Overwatch (Deadlock, Valorant etc.) — drag aceito também na ferramenta Pin e camada de pins sem engolir cliques.
