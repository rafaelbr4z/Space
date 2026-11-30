# Arquitetura

O Space é **uma única página web** (HTML + CSS + JavaScript puro, sem framework e sem bundler) embrulhada num app de desktop Tauri 2. O mesmo arquivo roda em três lugares:

| Saída do build | Para quê |
|---|---|
| `space.html` | preview publicado como artifact no claude.ai |
| `app/index.html` + `app/libs/` | o que o app de desktop carrega (com libs locais, funciona offline) |
| `test/index.html`, `test/check.js` | testes Playwright e checagem de sintaxe (`node --check test/check.js`) |

## Pastas

```
src/
  markup.html     estrutura da tela (header, barra, stage, Unsorted, modais)
  style.css       todo o CSS, em blocos por versão (o fim do arquivo sobrescreve o começo)
  app.js          núcleo: estado, persistência, render, seleção, drag & drop, edição, menus, teclado, boot
  parity.js       rodada de paridade v0.6 (menus de contexto, atalhos, colisão, colar, linhas, cores, player)
  parity2.js      rodada v0.7 (comentário anexado, busca, ⌘[ ⌘], apresentação, export, visualizador,
                  Quick Notes, documento, barra personalizável)
  desktop.js      ponte com o Tauri (salvar arquivo, abrir links no navegador, tela cheia) — só age com window.__TAURI__
  linkpv.js       prévia de link de qualquer site (título, descrição → legenda, imagem e favicon baixados), fila e backfill
  imageview.js    visualizador de imagem: zoom 1–4× (teclado, pinça, ⌘+roda), arrastar, setas entre as imagens do quadro
  moveboard.js    Move to Board: painel com busca no menu de botão direito, regra de destino, aviso "Moved to"
  place.js        flushEdit (salva o campo em edição antes de redesenhar), contagem da coluna, regra de posição ao criar pela barra
  labels.js       Labels: definições (type 'labeldef'), pílulas no cartão, popup da ferramenta, label selecionada
  alias.js        Atalho de quadro (type 'alias'): o que mostra, criar, abrir, caminho no topo, duplicar, link
  due.js          Data de entrega nas tarefas: chip, calendário, ferramenta Due date
  arrange.js      Enquadrar com F / D (zoom animado) e barra flutuante de organizar a seleção
  templates.js    Galeria de templates por categoria (TPL_CATS, tgBuild), miniaturas, Save as Template / My templates (S.meta.myTpl)
  backup.js       Versões automáticas no IndexedDB (snap:d / snap:r / snap:p) e a tela Versions
  profile.js      Boas-vindas (S.meta.profile) e perfil com números
  mapcard.js      Cartão de local: geocodificação (Nominatim) guardada em content.geo + mapa em ladrilhos
  remind.js       Lembretes das tarefas: confere a cada 20 s, cartão no canto de cima + notificação do sistema
  share.js        Compartilhar um quadro por arquivo: exporta a subárvore com labels e blobs; importa com ids novos
  (capture.js também guarda em localStorage['goat-ext'] as extensões já vistas e manda a notificação do sistema quando algo chega)
  guide.js        First steps: lista de primeiros passos que se marca sozinha (S.meta.firstSteps), anel .fst-hint
  filebackup.js   Backup automático em arquivo (desktop): 1 por dia em Documentos/Goat Space Backups, cinco últimos, estado em S.meta.fileBackup
  capture.js      Receber do navegador: itens da extensão caem no Unsorted do Home; pergunta de conectar; janela "Save from your browser"
build.py          junta tudo num HTML só, embute os ícones Lucide e gera as três saídas
vendor/           package.json com lucide-static (ícones) + vendor/libs (html2canvas, jsPDF, JSZip)
assets/icon.svg   ícone do app (fonte); `npx tauri icon assets/icon.png -o src-tauri/icons` gera os demais
src-tauri/        casca de desktop (Rust): Cargo.toml, tauri.conf.json, capabilities/, src/lib.rs, src/bridge.rs (ponte com a extensão), src/extension.rs (extensão embutida)
extension/        extensão do Chrome (MV3): manifest.json, background.js, popup.html, popup.js, icons/
test/             testes Playwright (round2.mjs, parity.mjs, tour.mjs, new.mjs, stress2.mjs)
docs/             design system, fatos do Milanote (REA), relatório de comparação
.github/workflows build.yml: gera .dmg (Mac) e .exe (Windows)
```

## Como o build monta o JavaScript

`app.js` é uma IIFE. Perto do fim dele existe o marcador `/*@@PARITY@@*/`, logo antes de `seed e boot`. O `build.py` troca o marcador pelo conteúdo de `parity.js` + `parity2.js` + `desktop.js` + `linkpv.js` + `imageview.js` + `moveboard.js` + `place.js` + `labels.js` + `alias.js` + `due.js` + `arrange.js`. Por isso **tudo compartilha o mesmo escopo**: os módulos usam e redefinem funções do núcleo diretamente (`render`, `S`, `drag`, `toolBtn`…). Declarações de função são içadas (hoisting), então o núcleo pode chamar funções definidas nos módulos (ex.: `renderQN()`, `attachComments()`, `applyFilter()`). Variáveis `let/const` dos módulos só existem depois que o código chega nelas — use `var` se o núcleo precisar delas antes.

Os ícones vêm de `lucide-static` (versão fixa 0.460.0). O dicionário `MAP` no `build.py` liga nome interno → arquivo SVG; `bi_*` são ícones de quadro, `br_*` marcas. Na página eles ficam em `window.__ICONS` / `ICONS`.

## Estado e modelo de dados

```js
S = { els, root:'home', cur, sel:Set, view:{[boardId]:{x,y,z}}, undo, redo, clip, editing, inboxOpen,
      meta:{ viewed:{[boardId]:ts}, tools:{[tool]:bool} }, nav:{back,fwd}, filter, ui, present, draw, … }
```

Tudo é um **elemento** num mapa plano `S.els` (igual ao Milanote):

```js
{ id, type, parentId, section, x, y, z, index, w, color, bg, locked, trashed, created, modified, content:{…} }
```

- `section`: `canvas` (posição x/y/z no quadro), `list` (dentro de coluna, lista de tarefas ou Quick Notes; ordem por `index`), `inbox` (Unsorted do quadro), `attached` (comentário preso a um cartão), `root`.
- Tipos: note, link, image, file, board, column, tasks/task, line, swatch, comment, doc, map, drawing (+ table e sketch legados).
- Ids especiais: `home` (quadro raiz) e `quicknotes` (raiz das Quick Notes, tipo `qnroot`).
- Grade de 10px; cartão padrão 340px (`CARD_W`). `color` = faixa/linha/cor do quadro; `bg` = fundo do cartão ou `transparent`.
- Linhas guardam `content.a/b` (ponto ou `el` grudado), `ctrl` (curva), estilos de ponta, traço e espessura.

## Persistência

IndexedDB `space-db`, duas stores:
- `doc` → chave `main`: `{gen, els, view, cur, inboxOpen, meta, savedAt}` (gravado com debounce de 250ms em `save()`).
- `blobs` → arquivos e imagens enviados, por `blobId`.

`GEN` (hoje 3) apaga dados antigos uma única vez quando muda — **não aumente sem querer**. Desfazer/refazer guarda snapshots JSON de `S.els` (`commit()` antes de cada mudança, até 80 passos). Backup completo (JSON com blobs em base64) pelo painel de export.

No app de desktop, o IndexedDB fica dentro do armazenamento do WebView, ligado à origem `http://localhost:47470`. **A porta é fixa de propósito**: mudar a porta muda a origem e o app "perde" os dados (eles continuam no disco, mas noutra origem).

## Render e interação

- `render()` reconstrói o quadro atual (`#world`), as linhas (SVG `#lines`), o Unsorted e as Quick Notes; depois chama `applyView`, `renderTools`, `applyFilter`, `renderQN`. `refreshEl(id)` troca só um nó.
- `elNode(e)` cria o DOM de cada tipo. Comentários anexados entram como `.atts` dentro do cartão.
- Drag & drop é próprio (pointer events, não HTML5): `onElDown` → `drag` → `startGhost`/`findDrop` → `finishPointer`. Alvos: canvas, coluna, quadro, Unsorted, lixeira, Quick Notes (`qnDropTarget`) e anexar comentário (`attachDropTarget`, espera 450ms parado).
- Barra lateral (`renderTools`) muda por modo: criar (`renderCreateTools`, com "More" quando falta altura ou a ferramenta está desligada), seleção (ferramentas por tipo), texto, desenho.
- Colisão (`parity.js`): um ResizeObserver empurra os cartões de baixo quando um cartão cresce (regras do Milanote: gap máx. 3, até 15 movimentos).

## App de desktop (Tauri 2)

`src-tauri/src/lib.rs` sobe o plugin **localhost** na porta 47470 e abre a janela apontando para `http://localhost:47470` (não `tauri://`). Motivos: players do YouTube/Vimeo exigem origem http com Referer (senão dão erro 153) e a origem fixa mantém os dados.

- `withGlobalTauri: true` expõe `window.__TAURI__`. A capability `default` libera IPC para `http://localhost:*` (campo `remote`).
- Plugins: `dialog` + `fs` (salvar exportações e downloads com "Salvar como…"), `opener` (links externos no navegador padrão).
- `desktop.js`: `appSave(nome, dados)` é usado por `saveOut`, `downloadFile` e pelo visualizador; links `http(s)` e `window.open` vão para `opener.openUrl`.
- `disable_drag_drop_handler()` deixa o arrastar de arquivos do Finder chegar na página.
- Libs de export e PDF (html2canvas, jsPDF, JSZip, pdf.js 3.11.174) são carregadas de `app/libs/` quando `window.__SPACE_APP` é verdadeiro (`loadScript`), senão do cdnjs.

**Prévia de links (`linkpv.js`, v0.9.8):** o Milanote busca título, descrição, imagem e favicon no servidor dele. O Space faz no próprio app com `tauri-plugin-http` (`window.__TAURI__.http.fetch`, sem CORS; escopo `http://*` e `https://*` na capability; feature `unsafe-headers` só para mandar `Origin` vazio). `lpvResolve(url)`: YouTube/Vimeo por oEmbed; o resto lê a página até `</head>` e pega Open Graph/Twitter/`<title>`/meta description/maior `<link rel=icon>`; sem tags, tenta de novo como robô de prévia (`facebookexternalhit`, necessário para X/Instagram). A imagem é baixada, reduzida a 1400 px e guardada em `blobs` (`content.pvBlob`); o favicon vira data URL (`preview.favicon`). A descrição vira legenda (`caption`, mostrada se não for vídeo), só se a legenda nunca foi mexida (`capTouched`). Link direto de imagem vira cartão de imagem (`linkToImage`); imagem colada por URL é baixada (`lpvLocalizeImage`, guarda `srcUrl`). Fila de 3 por vez com spinner (`.lpv-busy`); ao abrir, `lpvBackfill()` completa links antigos e tenta de novo as falhas depois de 3 dias. Nada disso entra no desfazer. No preview do claude.ai (`IS_HOSTED`) e no navegador comum não há busca; os testes usam `window.__LPV_FETCH` (test/linkpv.mjs).

**Visualizador de imagem (`imageview.js`, v0.9.8):** `openFileModal` (parity2.js) chama `ivInit(m, e)` quando o arquivo é imagem. Números do Milanote (`element/image/modal`, `canvas/zoom`): escala 1–4; `+`/`−` andam na curva focal de 4 passos (`ivStep`: 1 → 1,231 → 1,6 → 2,286 → 4); animação `escala += (alvo − escala) × 0,25` por quadro; ⌘/pinça + roda aproxima no cursor e afasta pelo centro; roda sem modificador e arrastar movem a imagem com limite nas bordas (`ivClamp`). `ivBoardImages(boardId)` dá a ordem das setas: canvas em ordem de leitura (`ivReadingOrder`, por linhas), imagens de coluna no lugar da coluna, depois o Unsorted. O Milanote ordena por clusters ("document mode", num worker); o Space usa linhas, mais simples. `#fview.img` ocupa a janela toda; estado em `IVS` (zerado em `closeFileModal`).

**Move to Board (`moveboard.js`, v0.9.8):** `elMenuSections` (parity.js) inclui `mtbMenuItem()` quando algum selecionado é movível (`mtbMovable`: não travado, não linha). O painel é um `.flyout.mtbp` dentro do `#cmenu` (320 × até 384 px, como no Milanote); `mtbBoards(q, ids)` lista até 20 quadros: recentes (`S.meta.viewed`) ou, sem histórico, todos em ordem alfabética; a busca filtra por título; ficam de fora o quadro atual, o Home, quadros na lixeira e a própria seleção com seus filhos. `mtbPlace(ids, destId)` aplica a regra do Milanote (`moveElementsToBoardActions`): destino vazio + mais de um cartão = mantém o desenho a partir de (5,5) da grade e leva as linhas que ligam o grupo; qualquer outro caso = topo do Unsorted do destino na ordem de origem. Linhas que ficam para trás têm a ponta solta congelada onde estava. `moveToBoard` faz commit + render + aviso (`mtbToast`, 5 s). Soltar cartões num quadro (`finishPointer`, `t.kind==='board'`) usa o mesmo `mtbPlace`.

**Laço de pais (cuidado):** todo código que sobe por `parentId` precisa parar se o caminho der a volta (`boardChain`, `hostBoardId`, `boardOf`, `renderCrumbs`, `goTo`, `ivBoardOf` têm guarda). Até a v0.9.7, soltar uma coluna sobre um quadro de dentro dela criava coluna ↔ quadro; `mtbPlace` agora recusa destino que esteja dentro do que é movido, e `repairParentLoops()` (parity2.js, chamada em `migrate()`) desfaz laços antigos mandando o cartão para o Unsorted do Home. Testes em test/loops.mjs.

**Edição e redesenho (`place.js`):** o navegador não dispara `blur` quando o campo focado é removido da página. `render()` e `refreshEl()` chamam `flushEdit()` antes de reconstruir os nós, e `stopEdit()` chama `saveField()` antes de desligar o `contentEditable`. Sem isso, texto digitado se perde (foi o bug do título da coluna).

**Regra de posição (`place.js`):** `addEl(e,{atCenter:true})` (clique na barra, More, upload) usa `nextSpot(e)`: âncora = último criado visível; candidato à direita, mesmo topo, `PLACE.GAP` 40 px; passa da área visível (`placeViewport()` desconta barra, cabeçalho e Unsorted aberto) → nova linha em `rowX`; pula quem estiver no caminho. `placeReveal(e)` move a tela se o cartão nasceu fora dela. Linhas continuam nascendo no centro.

**Atalho de quadro (`alias.js`):** elemento `type:'alias'`, `content:{linkTo, orig:{title,color,icon,emoji}, title?, icon?, emoji?, cover?}` e `color` próprio opcional. Não tem filhos. `aliasView(e)` monta o que aparece (do atalho → do original → `orig`); o `elNode` desenha com o mesmo HTML do quadro (classes `board alias`, selo `.alb`). `boardEnter(e)` abre quadro ou atalho; ao abrir por atalho grava `S.via[idDoQuadro]=idDoAtalho` (só na sessão) e `crumbChain()` monta o caminho do topo por ali (se der laço, usa o caminho físico). `aliasDropId()` faz o atalho receber cartões no original. Link copiado: `space://board/<id>`; colar cria atalho (`aliasLinkBoard`).

**Data de entrega (`due.js`):** na tarefa, `content.due` (timestamp ou null), `content.dueTime` (tem hora) e `content.showDue`. `dueShown(t)`: sem `showDue`, a tarefa aberta com texto mostra o "Set due date" sozinha; `false` esconde naquela tarefa; `true` mantém mesmo concluída. `dueChipHtml(t)` desenha o chip dentro de `.task .tb`; `dueRowSync(tid)` troca só o chip, sem redesenhar o cartão (não perde o cursor). Com o cursor numa tarefa (`dueFocus`) ou com um chip selecionado (`dueSel`), o `renderTools` mostra só Done e Due date (`dueTools`). O calendário é um `.pop.duepop` preso ao chip; a primeira mudança de cada abertura faz um `commit()` (um desfazer por sessão).

**Enquadrar e organizar (`arrange.js`, pedidos do Braz, fora do Milanote):** `frameSel()` (tecla F) e `frameAll()` (tecla D, tratada no keydown de captura do `parity.js`) calculam a caixa com `arrBox`, descontam barra lateral/cabeçalho/Unsorted (`arrVisible`) e animam a vista com `viewAnimTo`. A barra `#selbar` aparece com 2+ cartões do canvas selecionados (`selBarUpdate`, chamado depois de `renderTools` e `applyView`, que o arquivo embrulha); `arrange(mode)` aplica Row/Column/Grid/Tidy com espaço de 40 px e anima os cartões (FLIP).

**Hover das ferramentas de criar:** só CSS, no fim do `style.css` (deslizar 5 px, subir 1 px, inclinar −2,25°, sombra; medidas do Milanote).

**Labels (`labels.js`):** a definição é um elemento `type:'labeldef'`, `parentId:null`, `section:'labeldef'`, `content:{name,color}`, id `lbl_…` (fica em `S.els`: entra no desfazer e no backup; nunca é desenhada nem vai para a lixeira). O cartão guarda `e.labels=[ids]`. `LBL.TYPES` diz quem pode ter. `elNode` chama `lblPills(n,e)`; `renderTools` chama `lblSelTools(t)` (label selecionada, `S.selLabel={id,el}`) e `lblCan(els)` (ferramenta Label). Os cliques das ferramentas `label`/`lbl*` são tratados em captura no `#tools`. `pointerdown` em captura numa `.lbl` de cartão já selecionado seleciona a label antes do cartão entrar em edição. `rawText` inclui os nomes das labels (busca e filtro do quadro).

**Atualização:** `tauri-plugin-updater` + `tauri-plugin-process`. O app lê `https://github.com/rafaelbr4z/goat-space/releases/latest/download/latest.json` (por isso o repositório é público: o app não tem como se autenticar). A chave pública fica em `tauri.conf.json → plugins.updater.pubkey`; a privada só no segredo `TAURI_SIGNING_PRIVATE_KEY` do GitHub. Em `desktop.js`: `checkUpdates(manual)` (6 s depois de abrir e a cada 6 h), barra `#updbar` com Update/Later, `installUpdate` grava o documento (`saveDoc()`) antes de instalar e reiniciar; `updHelpRow()` põe versão e *Check for Updates…* no modal de atalhos. A versão da página vem de `tauri.conf.json` (`window.__SPACE_VERSION`, injetada pelo `build.py`).

O CI (`build.yml`) instala Node, Python e Rust, roda `build.py` e `tauri-action`, que publica a release `v<versão>` neste repositório. Mac: alvo `aarch64-apple-darwin` (Apple Silicon). O app não é assinado nem notarizado (ver README para abrir).

## Testes

Playwright, importado do caminho global (`/home/claude/.npm-global/lib/node_modules/playwright/index.mjs` no ambiente do Claude; ajuste para `import { chromium } from 'playwright'` numa máquina com `npm i -D playwright`). Rodar `python3 build.py` antes.

- `test/updater.mjs` (10) — atualização com `window.__TAURI__` simulado. `test/round2.mjs` (96) — itens da v0.7. `test/parity.mjs` (46) — v0.6. `tour.mjs` — passeio geral. `new.mjs` — ferramentas e seed. `stress2.mjs` — linhas e arrastos (1 falso negativo conhecido).
- `window.__space` expõe `S, render, save, mk, addEl, commit, view, applyView, canvasKids, listKids, inboxKids, openBoard, navBack, navFwd` para montar cenários.
- Pegadinhas: pointer capture redireciona o `click`; no Linux use Control no lugar de ⌘; elementos cortados por `overflow` ainda contam como visíveis; CDNs ficam bloqueados no sandbox — os testes de export usam `p.route` para servir `vendor/libs`.

## Extensão do Chrome (Save to Goat Space)
Caminho de um item: clique direito no Chrome → `extension/background.js` monta o item (`{kind:'image'|'video'|'link'|'text'|'page', url, pageUrl, title, text}`) → `POST http://127.0.0.1:47471/capture` com `{items:[…]}` → `src-tauri/src/bridge.rs` confere a origem e emite o evento Tauri `capture` `{origin, body}` → `src/capture.js` (`captureReceive`) cria os cartões no Unsorted do Home.

- **Quem pode mandar:** a ponte escuta só em 127.0.0.1 e só aceita origem `chrome-extension://<32 letras a-p>`. Site nenhum consegue forjar esse cabeçalho. Além disso, o app pergunta *Connect the browser extension?* na primeira vez de cada extensão e guarda as aceitas em `S.meta.capture.allowed`.
- **App fechado ou abrindo:** a ponte só abre a porta depois que a página avisa `capture-ready`. Antes disso a extensão não consegue conectar, guarda o item em `chrome.storage.local` (fila de até 200, número no ícone) e tenta de novo a cada minuto, ao abrir o popup e no próximo item salvo.
- **Imagens:** endereço `http(s)` vira cartão de imagem e o app baixa (`lpvLocalizeImage`); `data:` (miniatura do Google Imagens) até 1,4 MB vem inteira e vira blob; `blob:` não dá para ler, então salva a página.
- **Pasta da extensão:** os arquivos de `extension/` são embutidos no executável (`extension.rs`, `include_bytes!`) e gravados a cada abertura em `<dados do app>/Goat Space Extension` (Mac: `~/Library/Application Support/com.rafaelbraz.space/`). O Chrome carrega dali; o caminho fixo mantém o mesmo id da extensão e ela recebe os arquivos novos quando o app atualiza.
- **Sem comando Tauri novo:** só eventos (`capture`, `capture-ready`) e plugins que já existiam (`path`, `opener.revealItemInDir`).
- **Testes:** `cargo test` (9: regras da ponte + extensão embutida), `test/capture.mjs` (lado do app), `test/extension.mjs` (extensão de verdade + ponte de verdade + app). O que só dá para conferir no app instalado no Mac/Windows: o botão *Show the folder* abrir o Finder/Explorer.

## Importar do Milanote (`src/mnimport.js`)
Entrada: `{app:'milanote-dump', root, elements, comments}` (elementos crus da API do Milanote, tirados da conta do usuário). `mnConvert(dump,{home,dx})` devolve `{els, stats}` sem tocar em `S`: posição e largura são unidades do Milanote × 10; filho de coluna vira `section:'list'`, Unsorted vira `inbox`, comentário preso vira `attached`. Textos vêm em dois formatos (ProseMirror e Draft.js) e saem como HTML escapado. `mnImport()` grava em `S` (ids `mn…`, sem duplicar). `MNQ` é a fila que copia a mídia para o computador (desligada por `MNQ.local=false` até o backup em pasta existir). A janela de resumo abre pelo mesmo botão *Import a file* (`#jsonpick`).

## Pasta de mídia (`src/media.js`)
Só no app de desktop. `S.meta.media.dir` guarda a pasta. `mfConnect(dir)` pede ao Rust (`media-allow` → `media-allowed`) para liberar a pasta no `fs` e no protocolo `asset`, cria `media/` e `backups/`, e testa uma vez se a tela consegue mostrar um arquivo por `asset://` (`MF.asset`; se não, lê o arquivo e usa `blob:`). `putBlob` grava arquivo + ponteiro + miniatura; `getBlob` lê o arquivo; `blobUrl` devolve o endereço. `mfMove()` leva para a pasta o que ainda está no IndexedDB. Fora do ar: `MF.ok=false`, `blobUrl` devolve a miniatura e aparece o aviso `#mfoff`.
