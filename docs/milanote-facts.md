# Milanote — fatos extraídos do código-fonte (REA)

Fonte: app de desktop do Milanote (v3.18.138) → `app.asar` → `build/*.js.map` com `sourcesContent` → 10.068 arquivos originais (`src/client`, `src/common`). Para reextrair: copiar o `app.asar` de `/Applications/Milanote.app/Contents/Resources/`, extrair com `npx @electron/asar extract`, e ler os `sourcesContent` dos `.js.map`.
Placar Space × Milanote: [rea-report.html](rea-report.html).

## Menu de contexto — fundo (canvasContextMenuConfig.ts)
Paste | Undo, Redo | Select All | New Note, Link, To-do, Line, Board, Column, Comment, Table | Change Board Background (Show Dot Grid, cores, Choose Custom Color, Revert to Default) | New Image/File Placeholder | New Public Template.
Paste do menu cola no ponto clicado (getCanvasSpecifiedPasteLocations), só elementos do próprio Milanote.

## Menu de contexto — elemento (elementContextMenuConfig.ts + predicates)
- clipboard: Paste (só coluna selecionada + clipboard cheio), Cut ⌘X, Copy ⌘C, Paste Styles ⌘⌥V, Duplicate ⌘D, Create Synced Copy, Move to Trash ⌫
- naming: Rename ↩ (container exceto to-do, documento, arquivo, link)
- board: Open in New Tab, Find Original Board (alias), Create a Shortcut to This Board, Copy a Link to This Board, Convert to Template / Revert
- media: Download Original Image(s) / Download, Open File / Copy Link to File, Replace Image / Replace Preview (vídeo), Add Image (link sem imagem), Copy Link Address, Crop Image to Fit Dot Grid
- grouping: Group into Column (2+, mesmo quadro), Connect with Lines (2+ no canvas, árvore mínima de Prim)
- conversion: Convert to Note / Document / Board
- lock: Lock/Unlock Position · arrangement: Bring to Front, Send to Back
- metadata: Created by … / modified …

## Atalhos (keyboardShortcuts.js)
⌫/⌘⌫ trash · ⌥` move to Unsorted · setas nudge (⇧ = maior) · ⌘F busca · Esc deselect/sair apresentação · ↩ edita · ⌘Z/⌘⇧Z/⌘Y · ⌘⌥P apresentação · ⌘A · ⌘D duplicar · ⌘⇧↑/↓ ordem · ⌥W/D/S/A/H/V alinhar · ⌘⌥V paste styles · ⌘⌥⇧V / ⌘⌥⇧H distribuir · ⌘↩ novo elemento do mesmo tipo · ⌥↩ ação secundária · ⌘⇧, / ⌘⇧. grade · ⌘⇧D tema · ⌘U quadro pai · ⌘⇧U descer · Space pan · ⌘\ Unsorted · / atalhos · ⌘K connect · ⌘+/−/0 zoom · Z fit · duplo clique = nota · ⌥+arrastar duplica · ctrl+[ / ctrl+] voltar/avançar (no Mac pelo menu History).
Markdown ao digitar: `#` `##` `*` `1.` `[]` `>` `!` ``` `---`

## Toolbar
- Criar (ordem): Note, Link, To-do, Line, Board, Column, Comment, Table, Sketch, Color, Document, Audio, Map, Video, Heading, [More], divisor, Image, Upload, Draw.
- Padrão de ferramentas principais (DEFAULT_PRIMARY_TOOLS): Note, Link, To-do, Line, Board, Column, Table, Comment + Image, Upload, Draw. Desligadas vão sempre para o More; as que não cabem na altura também (collapseItemsToFit). Preferência em Settings → Toolbar.
- Selecionado por tipo: card = Color, Label, Reaction, Comment, Alignment, Distribute, Connect, menu · board = Color, Icon, Rename · column = Color, Rename · link = Color, Media, Display info, Rename, Caption · image = Color, Transparent, Edit drawing, Caption · file = Color, Display mode, Rename, Caption, Loop, Autoplay · line = Color, Start, End, Label, Style, Weight · swatch = Custom color, Color display, Caption · to-do = Color, Title · comment = Color, Detach, Remove, Collapse · document = Color, Display mode, Rename, Caption.
- Texto: Block styles, Insert (board link, divider, emoji, mention), Bold, Italic, Strike, Underline, Bullet, Numbered, Indent, Unindent, Center, Inline code, Hyperlink. Estilos: Large heading, Normal heading, Normal text, Small text, Callout, Quote block, Code block.

## Comportamentos
- Colisão: quando um elemento cresce, os de baixo são empurrados mantendo o gap (gap > 3 unidades vira 2). Máx. 15 movimentos; desligado 5 s após carregar.
- Colar externo: taskList → element → table → file → captionText → taskList → link → html → plainText. Destino: Unsorted, índice 0.
- Larguras em unidades de grade: padrão 34, mínimo 8. Duplo clique na alça de resize alterna 34 ⇄ largura natural.
- Cores: GREY #bbbec3, CYAN #62dbc8, GREEN #7cd651, BROWN #d58558, YELLOW #ffd14d, ORANGE #ff8d48, RED #ff5757, PINK #ff6ed4, PURPLE #ad6fff, BLUE #4ebafd, DEEP_BLUE #5882f8 + transparente + custom. Colunas usam tons claros.
- Comentário anexado: seção ATTACHED; posição padrão x 100%, y 2rem do cartão; anexa após 500ms de mouse parado sobre o cartão (AttachModeHoverWatcher).
- Arrastar vários: preserva os deslocamentos entre os elementos (unscaledElementOffsetsMap).
- Busca (BoardSearchPanel): resultados por quadro com caminho, contagem, até 5 trechos (+N more); vazio mostra recentes; marcadores de data (humanTime); ordenar por last viewed / last modified / relevance; filter_query / filter_ids filtram o quadro.
- Apresentação: chaves hide-comments, disable-editing, allow-focus-mode (localStorage `milanote.presentation.*`); foco amplia o cartão numa camada própria.
- Export do quadro: PDF standard/high, PNG · linear (com sub-boards): DOCX, Markdown, Plain text · Download all files (ZIP). Export do documento: PDF, Word, Markdown, Plain text.
- Arquivos: PDF e texto abrem em visualizador nativo (iframe); mídia no player; demais em vista de detalhe com download.
- Quick Notes: quadro-raiz especial, lista em popup no header, contador.
- Unsorted vazio: "A place to put things while you decide where they should go". Lixeira guarda 7 dias.

## Atalho de quadro — ALIAS (3.46, lido em 28/11/2026)
- Elemento `ALIAS` com `content.linkTo` (id do quadro), `linkAlias:true` (mostra a seta), e `originalTitle/Color/Icon/Image` guardados na criação. Nome de exibição = o de quadro (conta como "board" em colunas).
- O que aparece: original guardado ← conteúdo do quadro ← o que o atalho tem de próprio (título, cor, ícone, imagem). Renomear o atalho grava no atalho. Trava de posição é só do atalho.
- Criar (`createAliasToElement`): só para quadro; no canvas nasce em x+6, y+5 unidades da grade do original; no Unsorted, logo abaixo; fica selecionado.
- Menu: "Create a Shortcut to This Board" (um quadro, não atalho), "Copy a Link to This Board", "Find Original Board" (um atalho), "Duplicate This Shortcut" ⌘D e "Duplicate the Board It Links To" (seleção com exatamente um atalho; a cópia vira quadro com a cara do atalho).
- Abrir o atalho navega para o quadro ligado guardando `preferredAliasId`; o breadcrumb entra pelo quadro do atalho. Caminho preferido que revisita um quadro é descartado. Soltar cartões no atalho usa o id físico (vão para o original).
- Find Original: abre o quadro que contém o original com ele destacado; sem acesso, original na raiz ou na lixeira → aviso "Unable to find the board containing the original".
- Tooltip do selo: "Shortcut". Ferramentas: Color, Icon, Rename (sem Label).
- Diferença combinada com o Braz: no Space o atalho novo nasce à direita do original, alinhado pelo topo, 40 px de espaço, sem sobrepor.
- Não confirmado: posição e desenho exatos do selo (o CSS não vem nos source maps). No Space ele fica no canto inferior esquerdo do ícone.

## Data de entrega nas tarefas (3.46, lido em 28/11/2026)
- Na tarefa: `showDueDate`, `dueDate`, `hasDueDateTime`, `dueReminder`, `dueReminderTimestamp`. A ferramenta "Due date" (com uma tarefa em edição) liga/desliga `showDueDate`; ao ligar abre o popup; desligar zera tudo.
- Chip: sem data "Set due date"; com data "Due " + dia em minúscula: today / tomorrow / yesterday, senão "31 Dec" (com ano se for outro ano) + " (17:00)" quando tem hora (formato 24h por padrão; 12h vira "9am"/"9:30pm"). Vencida hoje com hora: "Due 2 hours ago".
- Cores do chip: concluída = normal; atrasada = error; hoje = warning; futura = success. Atrasada = passou da hora (com hora) ou passou do dia (sem hora). Sino na frente quando tem lembrete.
- Popup (29 unidades de largura, embaixo do chip, centrado): calendário do mês (react-calendar, 6 semanas fixas, dias da semana com uma letra, semana começa no domingo em en-US, passado desabilitado), "Add due time…" / campo de hora + "Clear", e lembrete (No reminder, When it's due, 10 minutes before, 1 hour before, 9:00 the day it's due / the day before).
- Data nova sem hora vale 17:00. Clicar no dia já marcado tira a data e deixa o popup aberto. As mudanças são temporárias enquanto o popup está aberto e viram um passo de desfazer ao fechar. Backspace/Delete com o chip selecionado remove.
- No Space: sem lembrete (não há notificações); hora sempre em 24h no chip. Diferença pedida pelo Braz: o "Set due date" já aparece embaixo de toda tarefa aberta com texto (sem ligar pela barra), e Enter no título do to-do vai para a primeira tarefa.

