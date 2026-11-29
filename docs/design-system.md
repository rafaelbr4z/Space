# Design system — Space Apple (v0.9)

Fonte da verdade: o artifact **Space Apple** (Design System) no claude.ai — tokens, componentes com preview e regras de uso. Este arquivo resume o que o app aplica.

Origem: estilos da Apple compilados no Refero (styles.refero.design): apple.com, Apple (España) MacBook Pro / obsidian, iPhone 18 Pro, AirPods 5, Apple Watch Ultra 4 e o app Things.

## Princípios
- Tom, não sombra: profundidade por superfície (`canvas` → `column` → `surface`) e contornos de 0,5px. Sombra só no que flutua.
- Vidro plano: `backdrop-filter: blur(20px) saturate(180%)`; `glass-bar` em barras fixas, `glass-pop` em popovers/menus/modais. Sem brilho de borda.
- Um azul: `accent` (#2997ff escuro / #0071e3 claro) para seleção, links e foco; `action` (#0071e3) para o único botão principal.
- SF Pro do sistema, títulos em 600, tracking negativo.
- Ícones Heroicons v2 outline, monocromáticos.

## Tokens (escuro / claro)
| Token | Escuro | Claro | Uso |
|---|---|---|---|
| canvas | #141415 | #f5f5f7 | fundo do quadro |
| surface | #1d1d1f | #ffffff | cartões |
| column | #1b1b1d | #ebebef | colunas |
| control | #333336 | #e8e8ed | pílulas, segmentado, hover |
| glass-bar | rgba(29,29,31,.72) | rgba(250,250,252,.72) | header, barra, Unsorted |
| glass-pop | rgba(44,44,46,.88) | rgba(255,255,255,.9) | popovers, menus, modais |
| text / text-2 / text-3 | #f5f5f7 / #a1a1a6 / #6e6e73 | #1d1d1f / #6e6e73 / #86868b | texto |
| accent / action | #2997ff / #0071e3 | #0071e3 / #0071e3 | seleção / botão principal |

Raios: cartão 8, item 6, popover 12, barra lateral 18, botões 980 (pílula).
No código: bloco "v0.9 — Space Apple" no fim de `src/style.css`; os tokens novos alimentam as variáveis antigas (`--bg`, `--card`, `--ink`…).

## Ícones
`build.py` usa Heroicons outline (`vendor/node_modules/heroicons/24/outline`) pelo mapa `src/icons_heroicons.py` — todos os ícones, sem mistura. `SPACE_ICONS=phosphor` ou `SPACE_ICONS=lucide` troca o conjunto.

## Atualização de 29/11 — componentes novos
- **Lixeira (dock)**: botão sozinho no rodapé esquerdo, 66×54, raio 18, vidro `glass-bar`. A barra lateral agora tem a altura do conteúdo.
- **Barra flutuante de seleção** (`#selbar`): pílula de vidro acima da seleção, com Row, Column, Grid, Tidy e Connect.
- **Galeria de templates** (`.box.gal`): modal 1080×760, lista de categorias à esquerda (212px, item selecionado com `select-fill` + contorno `accent`), busca em pílula, grade de cartões de 190px com miniatura esquemática (colunas em `control`, imagens e notas em `text-3`, quadros em `accent`).
- **Perfil** (`.pop.profpop`): popover de 288px; avatar redondo (foto ou inicial sobre `control`), números em blocos `control` raio 10 com valor em 18/600, ações em pílulas.
- **Boas-vindas** (`.box.welbox`): modal de 420px, centralizado, avatar de 72px, campos em pílula `control` com foco em `accent`, botão principal `action`.
- **Versões** (`.snapl`): lista simples, linha com hover `control`; o botão Restore pede um segundo clique e vira `action`.
- **Cartão de local**: mapa em imagem de 176px, pino `#ff3b30` com sombra, crédito pequeno no canto, nome em 600 e endereço em `text-2` 12px. No escuro o mapa recebe filtro de inversão; sem mapa, fundo `control` com pontilhado.

## Templates (29/11): poucos e bons
Três templates na galeria (*Goat Space*) e no seletor do canto: Moodboard, Storyboard e Project plan. Regras para um template: nada encostado (mínimo de 20px entre duas peças, 40px entre colunas), textos curtos que dizem o que pôr ali, e espaços de imagem com a proporção do que vai entrar (`.ph.tph`: fundo `control`, ícone de 22px e *Double-click to add an image*). Template novo só entra se for diferente dos que já existem; o teste `test/curated.mjs` cobra sobreposição, respiro e diferença.

## Espaço (29/11): nada apertado
Escala 4 · 8 · 12 · 16 · 20 · 24 · 32, em `--sp-1` a `--sp-8` no fim do `style.css`, mais `--row-h: 36px`. Em painéis e popovers: 20px de margem interna; 20px entre blocos (com fio quando muda de assunto); 8px do título de seção ao conteúdo; 12px do texto aos botões; botões de ação empilhados, largura inteira, 36px de altura e 8px entre eles (nunca três na mesma linha); linhas de menu com 36px; ação perigosa por último, separada, vermelha e sem fundo. Janelas de instrução: 32px de margem.
- **Perfil** (`.pop.profpop`, 320px): abre pela bolinha `#me` (28px, última à direita na barra). Números, *Edit profile* e *Browser extension* lado a lado, e a seção Backup: duas linhas de texto (o que está guardado; onde e quando foi o último arquivo de backup) e os botões empilhados, com *Show the backup folder* antes do *Reset*. A lixeira não aparece no perfil.
- **Exportar** (`.pop.xpop`, 304px): seções com 16px em cima e embaixo, linhas de 36px; termina em Share.

## Tarefas: label e lembrete (29/11)
- **Chips da tarefa**: a linha embaixo do texto junta a data e as labels, com 6px entre elas e quebra de linha quando não cabe. A label usa a mesma pílula dos cartões (20px, raio 10, 11,5/600, cor da label). Com lembrete, a data ganha um sino de 12px na frente.
- **Lembrete no calendário**: linha embaixo da hora, sino de 16px + seletor de 30px em `card-2` (raio 7). Sem data fica a 45%. Com lembrete escolhido, uma linha de 11,5px em `text-2` diz quando ele funciona.
- **Cartão de lembrete** (`#reminders .remc`): canto de cima à direita, abaixo do botão Unsorted, 340px, vidro forte, raio 14. Sino num círculo de 28px, tarefa em 13,5/600 (até 2 linhas), embaixo a data e onde ela mora em 12px `text-2`, botão *Show* em pílula e um x. Entra em 320ms descendo 8px; fica até a pessoa fechar. *Show* leva até a tarefa e pisca a linha em `accent` por 1,6s.

## Extensão do navegador (29/11)
- **Janela "Save from your browser"** (`.box.capbox`, 580px, respiro de 32px): título em 24px, um parágrafo curto em 14,5px, depois 4 passos em lista com um fio fino entre eles (sem caixas). Cada passo tem 16px de respiro em cima e embaixo, o número num círculo de 28px em `control`, o nome do passo em 14,5/600 e uma linha de explicação em 13,5px `text-2`; quando tem ação, o botão fica à direita (pílula de 30px em `control`). Abaixo, uma nota em 12,5px e o rodapé: estado da conexão à esquerda (ponto de 9px, `text-3` esperando, `#34c759` conectado) e os botões à direita, *Do this later* e *Done* (`action`) na primeira vez ou só *Close* pelo perfil. Em tela estreita o botão do passo desce para baixo do texto.
- **Pergunta de conectar** (`.box.capask`, 480px, respiro de 30/32px): título em 24px, um parágrafo em 14,5px, botões à direita com 26px de distância do texto: *Not now* e *Connect* (`action`).
- **Popup da extensão** (320px, respiro de 22px): marca de 22px + nome em 16/600; bloco de estado em cinza claro (raio 12, 14/16px por dentro) com ponto verde `#1f9d55` ou vermelho da marca `#ff4a2b`; botão *Save this page* em tinta, 40px, raio 10; dica em 12,5px. Claro e escuro seguem o sistema.
- **Aviso na página**: pílula de tinta `#0a0a0a` no canto de baixo à direita, raio 12, 13/500, some sozinha em 2,2s; com o app fechado ganha uma barra `#ff4a2b` à esquerda e fica 4,2s.
- **Ícone da extensão**: o ícone de app escuro (`GoatSpace-icone-escuro.svg`) em 16, 32, 48 e 128. O número de itens esperando aparece em `#ff4a2b`.
- Textos sempre dizem onde o item foi parar (*Unsorted*) e o que fazer a seguir; nada de termos técnicos.

## Marca: Goat Space (decidida em 29/11)
- Nome: **Goat Space**, da família Goat (Goat Meet, Goat Finance). Ideia: um lugar seu onde as coisas soltas se juntam.
- Ícone: mosaico de quatro cartões num quadro de 120, duas colunas (46 e 34), respiro de 6 entre todas as peças, canto de 24% do lado menor. Três cartões na cor da tinta e um vermelho no alto à direita. No ícone de app o desenho ocupa 78% do quadrado (raio 27).
- Cores da marca: tinta `#0a0a0a`, branco `#ffffff`, sinal `#ff4a2b` (só a peça vermelha; não é cor de ação). Em uma cor só, a peça vermelha fica da cor das outras.
- Na interface: o desenho aparece no canto de cima em 18px, com os cartões em `text` e a peça em `#ff4a2b`. O azul `accent` continua sendo a cor de seleção e ação.
- Letra do nome: Nohemi 600 (a do Goat Meet); na falta, Outfit ou a fonte do sistema.
- Arquivos: `docs/brand/GoatSpace-icone-claro.svg`, `GoatSpace-icone-escuro.svg`, `GoatSpace-formas.svg` e o gerador `gen-icone.py`. Prancha: https://claude.ai/artifact/37FTsQLCUiq1xCyb2Li4nU
- Pendente para a versão do app: `productName` e ícones do instalador no Tauri; acabamento em vidro (render do Braz no C4D).
