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

## Marca (em aberto)
Três propostas aguardando escolha do Braz no canvas "Space — 3 marcas para escolher": **Goat Board** (família Goat, branco/preto/ponto `#ff4a2b`, Nohemi), **Tela** (cobalto `#2f3cf0` sobre papel `#f6f1e7`, Bricolage Grotesque) e **Acervo** (grafite `#16171a` com lima `#c8f031`, IBM Plex Mono). A escolhida troca nome, ícone, `accent` e a fonte de título; o gerador das pranchas está em `docs/brand/gen-propostas.py`.
