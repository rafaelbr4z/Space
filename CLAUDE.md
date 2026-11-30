# Instruções para sessões de IA

Leia primeiro: [CONTEXT.md](CONTEXT.md) (regras e decisões) e [ARCHITECTURE.md](ARCHITECTURE.md) (código).

## Quem é o usuário
Rafael Braz, motion designer. Não programa. Fale com ele em **português do Brasil**, curto e sem jargão; mostre resultado (preview, screenshot, app) em vez de explicar código. A interface do app é em **inglês**.

## Regras que não mudam
1. **Paridade com o Milanote primeiro.** Recurso novo só depois que o equivalente do Milanote estiver igual e funcionando.
2. **Compare sempre via REA** antes de implementar: leia o código do Milanote (app de desktop → `app.asar` → source maps). Registre fatos novos em `docs/milanote-facts.md` e o placar em `docs/rea-report.html`.
3. Não reintroduza Table, Sketch nem Draw na barra (decisão do Braz).
4. Ícones Heroicons outline (mapa em `src/icons_heroicons.py`), monocromáticos, sem emoji colorido na UI.
5. Toda mudança: teste automatizado + screenshot conferido + CHANGELOG atualizado.

## Comandos
```bash
python3 build.py              # sempre depois de editar src/
node --check test/check.js    # sintaxe do JS montado
node test/round2.mjs          # e test/parity.mjs, linkpv.mjs, imageview.mjs, moveboard.mjs, loops.mjs, place.mjs, labels.mjs, alias.mjs, due.mjs, hover.mjs, arrange.mjs, templates.mjs, extras.mjs, capture.mjs, extension.mjs, remind.mjs, push.mjs, share.mjs, filebackup.mjs, todoenter.mjs, reconnect.mjs, textsel.mjs, zoomsharp.mjs, firststeps.mjs, mnimport.mjs, media.mjs, updater.mjs, stress2.mjs, tour.mjs, new.mjs
npx tauri dev | npx tauri build
```

## Cuidados
- `app.js`, `parity.js`, `parity2.js`, `desktop.js`, `linkpv.js`, `imageview.js`, `moveboard.js`, `place.js`, `labels.js`, `alias.js`, `due.js`, `arrange.js`, `templates.js`, `backup.js`, `profile.js`, `mapcard.js`, `capture.js`, `remind.js`, `share.js`, `filebackup.js`, `guide.js`, `mnimport.js` e `media.js` viram **um escopo só** (IIFE). Antes de criar função ou constante, procure o nome no `test/check.js` montado — nomes repetidos quebram o app inteiro (`Identifier has already been declared`).
- Nunca escreva `while(e){ e=S.els[e.parentId] }` sem guarda: um laço de pais nos dados trava o app inteiro (aconteceu em 28/11). Use `boardChain` ou um contador/Set.
- Antes de trocar o nó de um cartão, o campo em edição precisa ser salvo: `render()`/`refreshEl()` já chamam `flushEdit()`. Se trocar nós por outro caminho (`replaceWith`, `innerHTML`), chame também.
- Atalho de quadro é `type:'alias'` com `content.linkTo`. Onde o código pergunta "é quadro?" para desenhar, abrir, soltar ou contar, use `isBoardish(e)`/`boardEnter(e)`/`physId(id)`; onde varre filhos (copiar, apagar, exportar), **não** siga `linkTo` (vira laço).
- A tela de boas-vindas não abre sozinha quando `navigator.webdriver` é verdadeiro (testes); chame `window.__spaceProf.welcome()`.
- No comparativo (`docs/rea-report.html`), **Templates conta como igual** por decisão do Braz em 30/11; os demais templates entram aos poucos. Placar: 47 de 51.
- Templates à vista são só os de `TPL_PICKS` em `app.js` (Moodboard, Storyboard, Project plan; decisão do Braz em 29/11: qualidade em vez de quantidade). A galeria grande continua no código atrás de `window.__spaceTpl.full(true)`, só para teste. Template novo: sem sobreposição, 20px de respiro, diferente dos outros (`test/curated.mjs`).
- Templates da galeria antiga são gerados por nome em `templates.js` (`tgBuild`): estrutura própria em `TX`, senão cai num arquétipo (moodboard, brief, plano, storyboard, mapa…). Categoria/nome novo: só acrescentar em `TPL_CATS`.
- Chaves `snap:…` na loja `doc` do IndexedDB são as versões automáticas; `main` é o documento.
- O app se chama **Goat Space** desde 29/11 (antes, Space). Na interface o nome é Goat Space; o `productName` do Tauri virou `Goat Space` na v0.9.8 (publicação autorizada pelo Braz em 29/11). O repositório no GitHub foi renomeado de `Space` para `goat-space` em 29/11 (o endereço antigo redireciona; **nunca crie outro repositório chamado `Space` nessa conta**, porque o redirecionamento some e os apps das versões 0.9.7 a 0.9.9 param de achar atualização). Nomes internos (`space-db`, `window.__space`, binário `space`, identificador `com.rafaelbraz.space`) continuam `Space` de propósito: **nunca troque o identificador** (ele é o endereço dos dados salvos e das notificações no computador do usuário).
- Extensão do Chrome (pasta `extension/`): fala com o app por `http://127.0.0.1:47471` (`src-tauri/src/bridge.rs`), que repassa como evento `capture` para `src/capture.js`. Não mude essa porta nem o nome da pasta `Goat Space Extension` (o Chrome guarda o caminho; mudar faz a extensão sumir de quem já instalou). Arquivo novo em `extension/` precisa entrar na lista `FILES` de `src-tauri/src/extension.rs` (tem teste que cobra). `test/extension.mjs` compila a ponte com `rustc` e carrega a extensão de verdade num Chromium; ele usa a porta 47471, então não rode junto com `cargo test`.
- Espaço em painéis: use `--sp-1`…`--sp-8` e `--row-h` (regra no fim do `style.css` e em docs/design-system.md). Botões de ação dentro de painel vão empilhados, nunca espremidos lado a lado. O perfil abre por `#me` (bolinha à direita), não pelo nome do Space; backup mora no perfil, não no painel de exportar.
- Empurrar vizinhos (`parity.js`, bloco 2): quem mede é um `ResizeObserver` de caixa de conteúdo (mudar `padding` do cartão não dispara; mude algo dentro dele). `colQuiet()` cala as medições do próximo desenho (desfazer/refazer). Cartão que nasce e deve empurrar o que encontrou: `colInserts.add(id)` antes do `render()`.
- Ícone novo: além de `src/icons_heroicons.py`, a chave precisa entrar no `MAP` do `build.py`, senão `ICONS.<nome>` sai `undefined` sem erro.
- Lembretes (`src/remind.js`): `content.remind` + `content.reminded` na tarefa; `remFix(c)` depois de qualquer mudança de data ou lembrete. Tarefas não têm nó próprio com `data-id`: para redesenhar os chips use `dueRowSync(tid)`, não `refreshEl`.
- Backup em arquivo (`src/filebackup.js`): só no app de desktop, uma vez por dia, em `Documentos/Goat Space Backups` (cinco últimos), ou em `<pasta de mídia>/backups` quando há pasta de mídia. O estado fica em `S.meta.fileBackup`. Não mude o nome da pasta nem o formato do nome do arquivo: a limpeza dos antigos só apaga o que casa com `goat-space-AAAA-MM-DD.json`. Precisa das permissões `fs:allow-mkdir`, `fs:allow-read-dir` e `fs:allow-remove` (capabilities).
- Sons de interface foram feitos e removidos em 28/11 a pedido do Braz ("não faz falta"). Não reintroduza. A única exceção, pedida por ele em 29/11, é o som da notificação do sistema quando algo chega pela extensão (`capNotify` em `capture.js`).
- **O app instalado roda em WebKit, os testes em Chromium.** Diferença que já causou defeito (v0.9.8): no WebKit um campo que saiu da página deixa de ser `isContentEditable`. Tratador de tecla que resolve a tecla e chama `render()` precisa de `ev.stopPropagation()`, senão a tecla segue para o atalho geral como se ninguém estivesse digitando. `test/todoenter.mjs` faz o Chromium se comportar igual. Mudança em teclado/foco: conferir também no app real (Xvfb + xdotool).
- `user-select` no CSS vai **sempre em par** com `-webkit-user-select` (o WebKit do app instalado só entende a forma com prefixo em várias versões do macOS; `test/textsel.mjs` cobra). `selGuard` em `app.js` mantém a seleção de texto dentro do campo em edição.
- Zoom: `applyView()` liga `will-change:transform` no `#world` só até 100%. Acima disso a camada tem de sair, senão o WebKit do app instalado pinta em 100% e estica (texto borrado). Não ponha `will-change`, `translateZ` ou `translate3d` no `#world` nem nos cartões.
- First steps (`src/guide.js`): estado em `S.meta.firstSteps`; os passos se marcam em `fstCheck()` (roda depois de `save()` e `openBoard()`); o anel é a classe `.fst-hint`. Começa em `fstStart()` (depois das boas-vindas) e volta pelo botão *Show first steps* da janela de atalhos. Não trava a tela, de propósito.
- Extensões já vistas ficam em `localStorage['goat-ext']` (fora do documento, para sobreviver ao Reset); `capKnown()` diz quais ainda não estão conectadas a este Space.
- Importar do Milanote (`src/mnimport.js`): `mnConvert()` é pura e testável; elementos importados têm `mn:1` e id `mn<id do Milanote>` (por isso importar de novo não duplica). A mídia entra por endereço (`image.url`, `preview.image`+`preview.mn`, `board.coverUrl`, `file.remote`/`poster`). **`MNQ.local` só liga quando há pasta de mídia conectada** (`mfConnect` em `media.js`): sem pasta a fila copiaria tudo para o IndexedDB e o backup diário estouraria com gigas. Vídeos só baixam com `MNQ.videos`. Nunca ponha os dados reais do Braz no repositório (o teste usa dados inventados); o arquivo dele fica em `Downloads/milanote-home.json`. As imagens por endereço de fora do Milanote (coladas) continuam sendo copiadas, agora pela mesma fila (`lpvBackfill` chama `mnqStart`).
- Pasta de mídia (`src/media.js`, só desktop): `putBlob/getBlob/blobUrl` são trocados ali. Com a pasta conectada (`MF.ok`), a mídia vira arquivo `<pasta>/media/<id>.<ext>` e no IndexedDB fica um **ponteiro** `{file,type,size}` no mesmo id, mais a miniatura em `th-<id>` (só imagens). Ids `lpv-…` e `th-…` nunca vão para a pasta. Quem lê a loja `blobs` direto precisa saber que o valor pode ser ponteiro (`mfIsPtr`). `blobUrl` devolve endereço `asset://` (não serve para desenhar em canvas e salvar: use `getBlob` + `URL.createObjectURL`, como em `openSketch`). Backup e Export usam `mfBackupBlobs` (ponteiros em `media`, sem os arquivos); `shareBlobs` continua levando a mídia inteira (compartilhar quadro). A pasta é liberada a cada abertura pelo evento `media-allow` (Rust); não aumente o escopo fixo de `fs`/`asset` nas capabilities. Cartão na Lixeira: `mfSyncTrash()` (roda 1,2 s depois de cada `save()`) move o arquivo para `<pasta>/trash` e marca o ponteiro com `t:1`; `mfPathOf(ptr)` sabe em qual das duas pastas ele está, então use sempre ela, não `mfPath(file)`, para ler. `mfDownload()` baixa em pedaços para `.part` e renomeia no fim (vídeos e arquivos acima de 8 MB do Milanote). `MNQ.videos` liga junto com a pasta. Nomes novos nesse arquivo começam com `mf` (já existem `mediaSize`/`mediaElsOf` em `parity2.js`).
- `S.els` tem elementos que não são cartões (`qnroot`, `labeldef`, `parentId:null`): filtre por tipo/seção ao varrer tudo.
- `commit()` antes de qualquer mudança em `S.els` (desfazer). `save()` depois.
- Não mude `GEN` (apaga os dados de todo mundo) nem a porta 47470 do app de desktop (troca a origem e esconde os dados salvos).
- Listeners do stage: o `pointerdown` de `#stage` captura o ponteiro; botões dentro do stage precisam de `stopPropagation` no `pointerdown`, senão o clique se perde.
- Novos popups: use `openPop` ou `.pop` (ganha o glass automaticamente). Variáveis de cor estão no `:root` e nos blocos de tema escuro no fim do `style.css`; não existe `--hover` (use `--card-2`).
- No app de desktop, downloads passam por `saveOut`/`appSave`; não use `<a download>` direto.
- O preview no claude.ai bloqueia embeds do YouTube/Maps (`IS_HOSTED`); teste esses no app ou no `dist/Space.zip`.

## Branches (combinado com o Braz em 2026-10-14)
- **`feat-space-braz`**: todo trabalho novo. Commit e push na `feat-space-braz`, publique o preview (artifact) para o Braz testar. Push na `feat-space-braz` **não** gera instalador nem atualização.
- **`main`**: só a versão estável. Quando o Braz disser que a versão está 100%: suba a versão (package.json, src-tauri/Cargo.toml, src-tauri/tauri.conf.json), feche a seção do CHANGELOG com o número e a data, faça merge da `feat-space-braz` na `main` e push. O Actions publica a release e o app instalado oferece "Update".
- Nunca faça commit direto na `main`. No CHANGELOG, o que ainda não foi lançado fica em `## Próxima versão (dev)`.

## Publicar
- Preview: artifact `https://claude.ai/artifact/1msw9bEboLXJkRHfXVwMvL` (publicar `space.html`).
- App: repositório público `github.com/rafaelbr4z/goat-space` (código e instaladores num repo só). Cada push na `main` dispara o GitHub Actions, que gera `.dmg` (Mac Apple Silicon) e `.exe` e publica em **Releases** com a tag `v<versão>` (o próprio Actions cria a tag; a sessão do Claude não consegue enviar tags nem baixar arquivos do GitHub). O app instalado se atualiza pelo `latest.json` dessas releases, por isso o repositório é público. Nunca coloque chaves ou senhas no repositório. Suba a versão (package.json, Cargo.toml, tauri.conf.json) para gerar uma release nova; mesma versão substitui os arquivos.
