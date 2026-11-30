# Changelog

## Próxima versão (feat-space-braz)

## v0.9.15 — 2026-11-30

### Zoom nítido dentro dos quadros, e texto legível em coluna colorida
- **Zoom acima de 100% borrado dentro de quadros** (relato do Braz em 30/11: "você corrigiu apenas na home"). Conferido no Mac dele: um quadro só com notas e to-dos fica nítido; um quadro com vídeos fica borrado, texto e imagens. Causa: um `<video>` dentro do quadro (e o botão de tocar dos links do YouTube, que usava desfoque de fundo) vira camada de composição no WebKit do app instalado, e aí o quadro inteiro é pintado em 100% e esticado. Correção: **vídeo em repouso agora é uma imagem (pôster) com botão de tocar**; o vídeo de verdade só existe enquanto toca, e volta a ser imagem quando você muda o zoom com ele parado. O botão de tocar dos links perdeu o desfoque. O pôster dos vídeos importados é guardado junto (miniatura), então aparece mesmo com a pasta de mídia desligada.
- **Texto invisível dentro de coluna colorida no tema escuro**: a cor escura do título da coluna vazava para os cartões de dentro (to-dos e notas ficavam com texto escuro em cartão escuro). Agora só o cabeçalho da coluna usa a cor escura.
- `test/zoomsharp.mjs` foi de 6 para 9 verificações (nenhum vídeo, iframe, desfoque de fundo ou `will-change` dentro do quadro em repouso; texto legível em coluna colorida; tocar e voltar a pôster).

## v0.9.14 — 2026-11-30

### Vídeos na pasta de mídia e Lixeira dos arquivos
- **Vídeos do Milanote vão para a pasta**: com a pasta de mídia conectada, os vídeos importados (e arquivos acima de 8 MB) são baixados em pedaços direto para o arquivo, sem passar pela memória, e passam a tocar do disco. Download que vem incompleto é descartado e contado na barra como falha, sem deixar resto na pasta.
- **Apagou o cartão, o arquivo sai da pasta de mídia** (pedido do Braz em 30/11): quando um cartão vai para a Lixeira do app, o arquivo dele sai de `media` e vai para `trash`, dentro da mesma pasta `Goat Space`. Vale também para o que está dentro de um quadro apagado. Restaurar o cartão (ou desfazer) traz o arquivo de volta. Esvaziar a Lixeira apaga o arquivo de vez.
- Conferido no app de verdade (Linux): gravar em pedaços, renomear, mover para `trash` e copiar numa pasta fora da pasta do usuário.
- `test/media.mjs` foi de 21 para 28 verificações.

## v0.9.13 — 2026-11-30

### Pasta de mídia (pedido do Braz em 30/11: guardar imagens, vídeos e áudios sem gastar o disco interno)
- No perfil, seção **Media folder**: *Choose a media folder…*. Pode ser um HD ou SSD externo, o Google Drive ou qualquer pasta. O app cria dentro dela a pasta `Goat Space`, com `media` (os arquivos) e `backups`.
- Com a pasta escolhida, imagens, áudios, vídeos e arquivos passam a morar nela como arquivos normais. Dentro do app ficam só os quadros e uma miniatura leve de cada imagem. O que já estava no app é levado para a pasta; o que entra depois já nasce nela.
- Na tela a mídia é lida direto do arquivo (vídeo e áudio tocam do disco, sem ir para a memória).
- Pasta fora do ar (HD desligado): os quadros abrem com as miniaturas e um aviso no topo, com *Try again*. O que for adicionado nesse meio tempo fica no app e vai para a pasta quando ela voltar.
- O backup diário vai para `backups` dentro da pasta e ficou leve: leva os quadros e as miniaturas, e só o nome dos arquivos de mídia (eles já estão na pasta). *Export backup* segue a mesma regra. Sem pasta escolhida, tudo continua como antes.
- Trocar de pasta copia a mídia para a nova e deixa a antiga intacta.
- Apagar um cartão de vez tira o arquivo da pasta, a não ser que outro cartão use a mesma mídia.
- **Importação do Milanote**: com a pasta escolhida, as imagens, prévias de link, capas de quadro, áudios e arquivos importados são copiados do Milanote para a pasta, 4 por vez, com barra de progresso. Vídeos continuam tocando do Milanote (próxima etapa).
- Por baixo: protocolo `asset` do Tauri ligado; o app libera só a pasta escolhida a cada abertura (`media-allow` em `lib.rs`). Conferido no app de verdade (Linux) que gravar, ler e mostrar um arquivo de uma pasta fora da pasta do usuário funciona.
- Teste novo: `test/media.mjs` (21 verificações, com disco simulado).

## v0.9.12 — 2026-11-30

### Importar do Milanote (primeira etapa)
- **Import a file** (no perfil) agora também aceita o arquivo `milanote-home.json`, tirado da conta do Milanote do Braz. Antes de mudar qualquer coisa, uma janela mostra o que vai entrar: quantos quadros, itens, imagens, arquivos e vídeos.
- Entram no lugar em que estavam: quadros e subquadros, colunas com a ordem de dentro, notas com negrito, títulos, listas e links, imagens com legenda, links com a imagem de prévia, arquivos de áudio e vídeo, listas de tarefas, linhas (presas aos cartões), amostras de cor, comentários (com todas as respostas), documentos, a tabela e os desenhos. Conferido contra o Milanote aberto: posição e largura batem em todos os cartões medidos.
- **Por enquanto a mídia continua no Milanote**: imagens aparecem e vídeos e áudios tocam pelo endereço original, sem ocupar espaço no computador. A cópia para o computador já está pronta e testada (fila de 4 por vez, com barra de progresso), mas fica desligada até o backup gravar a mídia em arquivos separados, senão o backup diário não aguentaria os gigas.
- Importar o mesmo arquivo de novo não duplica nada. O que já existe no Home fica onde está; o que vem do Milanote entra à direita.
- Ficam de fora: itens vazios, ícones da biblioteca do Milanote nos quadros (o quadro usa a própria imagem ou a letra) e atalhos para quadros de outras pessoas (entram como atalho sem destino).
- Teste novo: `test/mnimport.mjs` (38 verificações, com dados inventados).


## v0.9.11 — 2026-11-30
- **Zoom nítido.** Acima de 100% o quadro ficava borrado no app instalado (visto no Mac do Braz em 300%, monitor 4K): o app guardava o quadro como uma imagem pronta e só esticava. Agora, acima de 100%, o quadro é desenhado no tamanho real do zoom. Até 100% nada muda.
- **First steps.** Lista de primeiros passos para quem abre o app pela primeira vez: arrastar um quadro, dar nome, abrir, pôr uma nota, imagem ou link, e ver os atalhos. Cada passo se marca sozinho quando a pessoa faz a ação, um anel azul mostra onde é, e a tela não fica travada. Aparece depois das boas-vindas, fecha no X e volta pela janela de atalhos (**?** > *Show first steps*). A ordem segue o tutorial do Milanote.

## v0.9.10 — 2026-11-29
- **Arrastar no quadro não pinta mais tudo de azul.** No app instalado, clicar num espaço vazio e arrastar por cima de um cartão criava uma seleção de texto que cobria o quadro inteiro, como se vários cartões estivessem selecionados. Três correções: o fundo do quadro não começa mais seleção de texto; o texto dos cartões deixa de ser selecionável no motor do app instalado (faltava a forma `-webkit-` da regra); e uma trava devolve qualquer seleção de texto para dentro do campo que está sendo editado, ou a desfaz se nada estiver em edição.
- O repositório no GitHub passou a se chamar **goat-space** (antes, Space). O app passa a procurar atualizações no endereço novo; o antigo continua redirecionando.

## v0.9.9 — 2026-11-29
Primeira rodada de testes do Braz no app instalado.
- **To-do: Enter numa tarefa vai para a próxima tarefa.** No app instalado o Enter voltava para o título (e o texto seguinte era escrito no título). Pelo mesmo defeito, o Backspace numa tarefa vazia podia mandar a lista inteira para a lixeira; agora some só a tarefa. A causa: a tecla já resolvida pela tarefa seguia para o atalho geral, que no motor do app instalado (WebKit) não reconhecia mais o campo e tratava o Enter como "editar o título". Os testes rodavam em outro motor e não viam.
- **Calendário da tarefa: Enter confirma a data**, fecha o calendário e devolve o cursor para a tarefa (antes pulava para o título). O Enter seguinte abre a próxima tarefa.
- **Extensão já instalada: só Connect.** Depois de um *Reset Goat Space* (ou num Space novo) o app pedia para instalar a extensão de novo. Agora ele lembra que a extensão já está no navegador e a janela mostra só o botão **Connect**; os passos de instalação ficam a um clique (*Show the install steps*).
- **Aviso quando chega do navegador.** Ao salvar algo pela extensão com o Goat Space atrás, o sistema mostra uma notificação ("Saved to Goat Space", com o título do item) e toca um som. Com o app na frente continua só o aviso de dentro dele.

## v0.9.8 — 2026-11-29
- **O app instalado passa a se chamar Goat Space**, com o ícone novo (mosaico de quatro cartões). Os dados continuam no mesmo lugar: o identificador do app não mudou. Quem atualizar por dentro do app continua com o arquivo `Space.app` na pasta Aplicativos; para trocar o nome do arquivo, baixe o `.dmg` novo uma vez.
- **Backup automático em arquivo** (app de desktop): uma vez por dia, com o app aberto, o Goat Space grava sozinho uma cópia completa (quadros, cartões e imagens) em **Documentos › Goat Space Backups**, com a data no nome (`goat-space-2026-11-29.json`). Guarda os cinco mais recentes, não grava de novo se nada mudou, e o arquivo é o mesmo do *Export backup*: volta pelo *Import a file*. O perfil mostra quando foi o último e tem o botão **Show the backup folder**. Se o arquivo não puder ser gravado, o perfil avisa. As versões automáticas dentro do app continuam como estavam.
- **Templates: poucos e bons.** A galeria e o seletor do canto passam a mostrar três templates refeitos, cada um diferente do outro e sem nada por cima de nada: **Moodboard** (seis quadros de tamanhos diferentes, paleta, palavras-chave, tipografia e referência de motion), **Storyboard** (seis planos em linha, cada um com quadro 16:9, ação e câmera com tempo) e **Project plan** (briefing, etapas em to-do, pessoas e um quadro para cada fase). Os espaços de imagem já vêm na proporção certa, com o aviso *Double-click to add an image*. As 37 categorias antigas saíram da vista (muitas saíam iguais); *My templates* continua. Sem fotos de exemplo por enquanto.
- **Perfil pela bolinha no canto direito** da barra de cima (foto ou inicial), no lugar de clicar no nome do Space. Saíram do perfil a lixeira (contagem e botão) e a data do cartão mais antigo.
- **Backup dentro do perfil**: *Export backup*, *Import a file*, *Restore a version…* e *Reset Goat Space…*, um embaixo do outro. O painel de exportar (seta para baixo) ficou só com exportar e compartilhar.
- **Mais espaço nos painéis** (perfil e exportar), seguindo uma regra única que agora está no Design System: 20px de margem, 20px entre blocos, botões empilhados de 36px com 8px entre eles.
- **Empurrar vizinhos, versão nova** (como o Milanote 3.46 está fazendo):
  - duas ou mais alturas mudando ao mesmo tempo são resolvidas juntas, de cima para baixo; antes um cartão podia parar em cima do outro;
  - **desfazer e refazer não empurram mais**: cada cartão volta exatamente para onde estava salvo;
  - **⌘↩** cria o cartão embaixo e empurra o que já estava lá (antes ele caía em cima);
  - linha horizontal solta desce junto com o cartão que cresce e volta quando ele encolhe; linha presa a cartões ou inclinada fica onde está;
  - enquanto se digita, variação de até 4 px (troca de fonte, editor abrindo) não mexe em ninguém.
- **Notificação do lembrete pelo sistema** como aviso principal: o título é a própria tarefa e embaixo vão a data e o quadro. Conferido com o app de verdade rodando (Linux): a notificação saiu no sistema na hora certa. O cartão dentro do app continua como complemento.
- **Compartilhar um quadro por arquivo**: botão direito no quadro > *Share as a File* (ou Export > *Share this board as a file*) grava um arquivo com o quadro, tudo dentro dele, as labels e as imagens. Quem recebe usa Export > *Import*: o quadro entra ao lado do que já existe, sem substituir nada. Tudo local, sem conta.
- Corrigido: o backup completo não levava as imagens das prévias de link. Agora leva todas as imagens e arquivos citados.
- Popup da extensão e a pergunta *Connect the browser extension?* com o mesmo respiro da janela de instalação.
- **To-do completo.** Três coisas que faltavam nas tarefas:
  - **Label em cada tarefa**: com o cursor numa tarefa, a barra ganha *Label*. É o mesmo popup de labels dos cartões (criar, marcar, renomear, cor). A label aparece como chip ao lado da data; clicar no chip abre o popup para trocar ou tirar.
  - **Lembrete da data**: no calendário da tarefa, embaixo da hora, dá para escolher *When it's due*, *10 minutes before*, *1 hour before*, *9:00 the day it's due* ou *9:00 the day before* (as opções do Milanote). O chip ganha um sino. Na hora, aparece um cartão no canto de cima do app (com *Show*, que leva até a tarefa) e uma notificação do Mac ou do Windows. Vários lembretes juntos viram um cartão cada e uma notificação só.
  - **Data e label nos exports**: Markdown, Word e texto mostram, em cada tarefa, a data (`Due 16 Dec 2026 (09:30)`) e as labels.
- O lembrete só avisa com o app aberto. O que venceu com ele fechado aparece assim que abrir. Tarefa feita ou na lixeira não avisa. Plugin novo no app: `tauri-plugin-notification`.
- **Extensão do Chrome: Save to Goat Space.** Clique direito numa imagem, vídeo, link, texto selecionado ou na página e escolha *Save to Goat Space*: o item cai no **Unsorted** do Home. O ícone da extensão mostra se o app está aberto e tem o botão *Save this page*. Com o app fechado, a extensão guarda o que foi salvo (o número aparece no ícone) e entrega quando o app abrir. Miniatura do Google Imagens entra como imagem de verdade. Nada passa pela internet: a extensão fala só com o app, neste computador.
- **Janela "Save from your browser"**: aparece logo depois das boas-vindas e fica no perfil (botão *Browser extension*). Ensina a instalar em 4 passos, tem *Copy address*, *Show the folder* (no app) e mostra quando a extensão conectou. Na primeira vez que a extensão fala com o app, ele pergunta *Connect the browser extension?*.
- Janela *Save from your browser* com mais respiro (pedido do Braz): mais larga, texto mais curto, passos em lista com nome e explicação em linhas separadas, estado e botões no rodapé.
- Corrigido: com o Unsorted cheio, os cartões ficavam espremidos (links cortados embaixo) e a lista não rolava. Agora cada cartão mantém a altura e a lista rola.
- A instalação da extensão é manual por enquanto (modo desenvolvedor do Chrome): a pasta **Goat Space Extension** vem dentro do app e é regravada a cada abertura, então atualiza junto com ele. Só funciona no app de desktop; no protótipo a janela aparece, mas não conecta.
- **Marca nova: Goat Space.** O app passa a se chamar Goat Space, da família do Goat Meet. O ícone é um mosaico de quatro cartões de canto médio, três na cor do texto e um vermelho (`#ff4a2b`). No protótipo já trocou o nome no canto de cima, o título da janela, a tela de boas-vindas e os textos do app. Vetores em `docs/brand/`. Falta, para a versão do app instalado: nome do aplicativo e ícones do instalador (ficam para quando publicar, para não mexer no app que já está no Mac).
- **Galeria de templates** (igual ou maior que a do Milanote): as mesmas 37 categorias do milanote.com/templates, na mesma ordem, com 221 templates (294 entradas contando os que repetem em mais de uma categoria), todos com conteúdo próprio do Space. Abre pelo botão **Templates** > **More templates**. Tem busca, miniatura desenhada a partir da estrutura real e a categoria **Space** com os 11 originais. Mapas mentais, fluxos, sitemaps e organogramas já vêm com as linhas ligadas. Em 11 categorias (Brand Workshops, Events, Software Development, Education, Architecture, Home Renovation & DIY, Interior Design, Visual Art, Craft & Makers, Content Creation e parte de Podcasting) não deu para ler a lista exata de nomes no site; foram completadas pelo padrão das outras.
- **Save as Template**: botão direito num quadro guarda uma cópia dele em **My templates**. Usar o template copia tudo (colunas, cartões, linhas) para o quadro aberto; o original não muda. Dá para apagar pela galeria.
- **Versões automáticas** (backup automático): o Space guarda cópias neste aparelho, uma por dia por 14 dias e as últimas duas horas de trabalho (de 20 em 20 min). Em **Export** > **Restore a version…** (ou no perfil) dá para voltar a qualquer uma; o estado de antes fica guardado como "Before a restore". Não substitui o **Export backup**: se o computador pifar, só o arquivo exportado salva. Backup em arquivo, sozinho, numa pasta, fica para a versão do app instalado.
- **Boas-vindas e perfil**: na primeira vez o Space pergunta nome, nome do Space e foto (dá para pular). O nome do Space aparece no canto de cima; clicar nele abre o perfil com os números (quadros, imagens, vídeos, links, notas, arquivos, to-dos feitos, itens na lixeira) e atalhos para editar, abrir a lixeira e ver as versões.
- **Cartão de local novo**: saiu o mapa embutido do Google. Agora é um mapa leve em imagem com um pino, o nome e o endereço embaixo, e o botão de abrir no Google Maps. O lugar é procurado uma vez (OpenStreetMap) e fica guardado; colar coordenadas nem precisa de busca. Sem internet, o cartão continua arrumado, só sem o mapa. No tema escuro o mapa escurece junto.
- Lixeira no rodapé da barra lateral (como no Milanote) e barra lateral do tamanho do conteúdo. Distribute/Connect ficaram só na barra flutuante.
- **Prévia de link de qualquer site** (paridade com o Milanote): no app, colar ou digitar um link de Behance, Pinterest, artigo, X etc. traz título, imagem, favicon e a descrição como legenda (menos em vídeo). Enquanto busca, um spinner aparece no lugar do ícone. A imagem e o ícone ficam guardados no Space, então a prévia aparece mesmo sem internet. Links antigos são completados sozinhos ao abrir o app; o que falhar tenta de novo em 3 dias. *Refresh preview* busca de novo sem apagar uma legenda que você escreveu.
- Link direto de imagem (ou que responde com uma imagem) vira cartão de imagem, baixado para o Space. Imagem colada por endereço também é baixada.
- *Add Image* no botão direito só aparece quando o link não tem imagem.
- A prévia de links funciona só no app de desktop (o preview do claude.ai não acessa outros sites). Plugin novo: `tauri-plugin-http`.
- **Visualizador de imagem com zoom e setas** (paridade com o Milanote): duplo clique numa imagem abre em tela grande. **+** e **−** dão zoom em passos (até 4×), **0** volta ao tamanho inteiro; pinça no trackpad ou ⌘+rolar aproxima no ponto do mouse. Com zoom, arrastar ou rolar move a imagem, sem passar das bordas. **← →** (e ↑ ↓, ou os botões nas laterais) passam pelas imagens do quadro na ordem de leitura, incluindo as de dentro de colunas e as do Unsorted, dando a volta no fim.
- Corrigido: imagem mais alta que a janela (4:3 grande, retrato) abria cortada no visualizador. Agora toda imagem abre inteira, cabendo na janela; imagem pequena abre no tamanho dela.
- **Move to Board** no botão direito (paridade com o Milanote): abre um painel ao lado com busca e a lista de quadros (os vistos por último primeiro). Escolher um quadro manda os cartões selecionados para lá, sem arrastar. Um cartão vai para o topo do Unsorted do quadro; vários cartões num quadro vazio mantêm o desenho, com as linhas que ligam o grupo. Linhas soltas e cartões travados ficam onde estão. Aparece o aviso "Moved to …" por 5 segundos; clicar no nome abre o quadro. ⌘Z desfaz.
- Arrastar cartões para cima de um quadro agora segue a mesma regra do Milanote (antes caíam em posições aleatórias dentro do quadro).
- **Labels** (paridade com o Milanote): etiquetas coloridas em notas, links, imagens, arquivos, documentos, to-dos e cores. Com o cartão selecionado, a ferramenta **Label** abre a lista: digite um nome novo e Enter cria ("Create label '…'"), clique marca e desmarca, e dá para marcar vários cartões de uma vez. As labels aparecem como pílulas no pé do cartão. Em cada label da lista, o botão **…** permite renomear, trocar a cor, ver em quantos cartões ela está (abre a busca) e apagar. Com o cartão selecionado, clicar na pílula seleciona a label (Color, Rename, Trash tira só daquele cartão; ⌫ também); duplo clique renomeia. A busca acha cartões pelo nome da label. A cor da label nova segue o nome (ex.: "azul", "urgente" = vermelho, "aprovado" = verde); senão é sorteada da paleta.
- **Coluna como no Milanote**: título centralizado e maior, contagem embaixo ("2 boards, 1 card"), mais respiro antes dos cartões, botão de recolher no canto (aparece ao passar o mouse).
- **Corrigido: o título da coluna sumia.** Digitar o título e, sem clicar fora, redimensionar a coluna ou dar duplo clique no fundo fazia o texto se perder. Valia para qualquer texto em edição; agora o texto é salvo antes de a tela ser redesenhada.
- **Regra de posição ao criar pela barra** (pedido do Braz; no Milanote só se cria arrastando): o cartão novo nasce à direita do último criado, alinhado pelo topo, com 40 px de espaço. Sem espaço na tela, começa uma linha nova embaixo, alinhada com o começo da linha. Nunca nasce em cima de outro cartão. Quadro vazio: canto superior esquerdo da área visível. Arrastar a ferramenta e o botão direito continuam criando no ponto escolhido.
- **Corrigido travamento grave** (existia desde antes da v0.9.7): arrastar uma coluna para cima de um quadro que estava dentro dela fazia os dois virarem "pai" um do outro. Eles sumiam da tela e, depois disso, a busca e o Move to Board rodavam para sempre até travar o app. Agora isso não acontece mais ao arrastar; nenhuma parte do app trava se encontrar esse dado; e ao abrir, o Space conserta o que já estava assim e devolve os cartões para **Home › Unsorted**, com o aviso "Recovered hidden cards into Home › Unsorted".
- Testes: `test/linkpv.mjs` (28) `test/imageview.mjs` (28) `test/moveboard.mjs` (30), `test/loops.mjs` (10), `test/place.mjs` (21) e `test/labels.mjs` (32); os testes antigos agora rodam de qualquer pasta (PDF de teste em `test/fixtures/`).
- **Ferramentas da barra com movimento no hover** (medido no Milanote): o ícone desliza 5 px, sobe e inclina de leve, com sombra. As partes de cada ícone ainda não se mexem.
- Corrigido: arrastar a ponta de uma linha às vezes parava no meio do caminho.
- **Barra lateral do tamanho do conteúdo** e **lixeira sozinha embaixo**, no canto (como no Milanote): clicar mostra o que foi apagado, e dá para soltar cartões nela. A lixeira saiu da barra de cima.
- *Distribute* e *Connect* saíram da barra lateral: agora ficam só na barra flutuante em cima da seleção (os atalhos continuam).
- Prévia de link: site que não tem imagem de compartilhamento agora mostra **a primeira imagem de conteúdo da página** (pula logos, ícones e menus). Vale no app de desktop.
- **F enquadra o que está selecionado** e **D mostra o quadro inteiro**, com zoom animado (pedido do Braz, como no Spaces do Magnific). ⇧D continua abrindo o modo de desenho.
- **Barra flutuante de organizar**: com dois ou mais cartões selecionados aparece uma barrinha em cima da seleção com *Row*, *Column*, *Grid*, *Tidy* (mantém o desenho e acerta alinhamento e espaços) e *Connect*. Os cartões deslizam até o lugar.
- Cartão de **vídeo, link, áudio ou mapa** criado e deixado vazio **não some mais**: fica no quadro esperando o link (pedido do Braz). Para tirar, selecione e aperte Backspace.
- No to-do, **Enter no título já vai para a primeira tarefa** (pedido do Braz).
- **Data de entrega nas tarefas**: toda tarefa aberta com texto já mostra um *Set due date* discreto embaixo (pedido do Braz; no Milanote é preciso ligar pela barra). Clicar nele abre um calendário; a ferramenta **Due date** da barra esconde ou mostra a data daquela tarefa; dá para marcar a hora (*Add due time…*). O chip mostra *Due today*, *Due tomorrow*, *Due 20 Dec* e muda de cor: verde no prazo, laranja para hoje, vermelho atrasada, cinza quando a tarefa é concluída. Clicar no dia marcado tira a data; Backspace com o chip selecionado tira o chip. Sem lembretes por enquanto.
- **Atalho de quadro** (paridade com o Milanote): botão direito num quadro → *Create a Shortcut to This Board* cria um atalho à direita do quadro, alinhado e sem ficar por cima (no Milanote ele nasce meio por cima do original), com uma setinha no ícone. O atalho abre o quadro original, mostra nome, cor, ícone e contagem dele, e aceita cartões soltos em cima (vão para o original). Dá para dar nome, cor e ícone só para o atalho. No atalho: *Find Original Board*, *Duplicate This Shortcut* (⌘D) e *Duplicate the Board It Links To* (cópia de verdade). *Copy a Link to This Board* copia um link que, colado no Space, vira atalho. Abrindo pelo atalho, o caminho no topo e o ⌘U passam pelo quadro onde o atalho está. Se o original for para a lixeira, o atalho fica apagado e avisa.
- Corrigido: o atalho selecionado mostrava uma alça de redimensionar que esticava a caixa de seleção; agora a caixa é igual à do quadro.
- O caminho no topo não mostra mais a coluna como se fosse um quadro quando o quadro aberto está dentro de uma coluna.
- Corrigido: **Enter no título** de coluna (e de quadro, lista, link, arquivo, documento e tabela) agora termina o título em vez de abrir uma linha nova. Na nota e na legenda o Enter continua quebrando linha.

## v0.9.7 — 2026-10-14
- **Atualização dentro do app**: o Space procura versão nova ao abrir e a cada 6 horas. Quando tem, aparece "Space x.y.z is available" com **Update** (baixa com barra de progresso, salva os quadros e reinicia) ou **Later**. Na janela de atalhos (**?**) aparece a versão e o botão *Check for Updates…*.
- Instaladores publicados em Releases do próprio repositório (que passa a ser público, um repositório só). As atualizações são assinadas.

## v0.9.6 — 2026-10-14
- **Botão fixo "Templates"** no canto inferior direito, logo acima do zoom. Abre o seletor em qualquer quadro, inclusive nos que já têm conteúdo ou em que o seletor foi fechado. Em quadro com conteúdo, o template entra abaixo do que já existe (a prévia mostra onde vai ficar). O botão some enquanto o seletor está aberto.

## v0.9.5 — 2026-10-14
- **Templates no canto inferior direito** (como o Milanote): em quadro vazio aparece "Choose a template"; clicar num template mostra a prévia ao vivo no quadro, "Use this template" aplica (com desfazer), o X dispensa para aquele quadro. Criar um quadro novo não abre mais o modal de templates.
- **Seletor de cor próprio**: "Choose Custom Color" (fundo do quadro) e a cor personalizada dos cartões abrem ao lado de onde foram chamados, com área de cor, matiz, hex e conta-gotas.
- Header mais limpo: saíram os botões Fit (atalho Z continua), Unsorted (a aba no canvas continua) e Templates.

## v0.9.4 — 2026-10-14
- **Distribute** de verdade: Horizontally coloca os cartões selecionados numa linha com espaçamento igual (Vertically, numa coluna). Usa o espaço que já existe entre eles quando dá; senão, 20px.
- Seleção de vários cartões mostra só **Distribute** (a ferramenta Alignment saiu; alinhar texto continua no modo de texto).
- **Lixeira só no header**: a da barra lateral saiu; arrastar um cartão até a lixeira do header também apaga. Com cartões selecionados, o botão Trash da barra continua sendo "apagar seleção".
- Botão de apresentação escondido do header por enquanto (o atalho ⌘⌥P continua).

## v0.9.3 — 2026-10-14
- **Prévia de PDF:** o cartão do PDF mostra a primeira página (com o número de páginas) e o visualizador mostra todas as páginas, roláveis (pdf.js, também offline no app).

## v0.9.2 — 2026-10-14
- Ícone do quadro virou um bloco na cor do quadro com ícone ou letra monocromático (branco nas cores escuras, escuro nas claras; sem cor = cinza). Resolve o quadro invisível dentro de colunas no tema escuro.

## v0.9.1 — 2026-10-13
- **Ícones Heroicons v2 outline** (MIT, heroicons.com), escolha do Braz. Traço de 1,5px. Todos os 170 ícones do app vêm do Heroicons (sem mistura); onde não há desenho exato (alinhamento, recuo, citação, marcas como YouTube), usa o mais próximo da própria biblioteca.

## v0.9.0 — 2026-10-13
- **Design system "Space Apple"**: estilos da Apple compilados no Refero (apple.com, MacBook Pro, iPhone 18 Pro, AirPods, Watch Ultra, Things) unificados num só sistema. Tom em vez de sombra, vidro plano (desfoque + saturação, sem brilho de borda), um azul só para ação e seleção, botões em pílula, menus no padrão macOS.
- Paleta escura Apple (#141415 / #1d1d1f / #333336, texto #f5f5f7 / #a1a1a6) e clara (#f5f5f7 / #ffffff).
- **Ícones Phosphor Regular** (MIT) no lugar do Lucide, mais próximos dos SF Symbols.
- Marca do header sem gradiente (mini ícone do app).
- Corrigido: a lista de ícones de quadro não era definida (ícones dos templates apareciam como texto e o seletor de ícone vinha vazio).

## v0.8.0 — 2026-10-13
- **App de desktop (Tauri 2):** Mac Apple Silicon e Windows a partir do mesmo código. Página servida em `http://localhost:47470` (YouTube toca e os dados persistem), "Salvar como…" nativo para exportações e downloads, links abrem no navegador padrão, tela cheia nativa na apresentação, arrastar arquivos do Finder, libs de export offline.
- **Glass novo** no estilo da referência "Source BTN": borda especular fina e clara, contorno escuro, topo mais escuro e brilho na base; pílulas e botões de vidro (Present, Download, Export, toggles, aba ativa do seletor).
- **Tema escuro ardósia** como padrão (o botão de tema continua alternando e lembrando a escolha).
- Ícone do app (provisório, até a marca própria).
- Repositório organizado com README, CONTEXT, ARCHITECTURE, CLAUDE.md, CHANGELOG e docs/.

## v0.7 — 2026-10-13
Segunda rodada de paridade com o Milanote (conferida via REA):
1. Comentário anexado a cartões (segurar sobre o cartão, ferramenta Comment, Detach).
2. Vários cartões de dentro de uma coluna arrastam juntos.
3. Busca nova: resultados por quadro com trechos destacados, recentes, datas, ordenação, setas, filtro do quadro atual.
4. Voltar/avançar entre quadros (⌘[ ⌘], botões do mouse).
5. Apresentação com opções (esconder comentários, bloquear edição, foco no cartão).
6. Exportação completa: PDF padrão/alta qualidade, PNG, Word, Markdown, texto, ZIP de arquivos.
7. Visualizador de arquivos (PDF, texto, imagem, vídeo, áudio) com download.
8. Quick Notes no topo.
9. Documento em modal grande com export próprio.
10. Barra personalizável com "More".

## v0.6 — 2026-10-13
- Paridade v1 a partir do código do Milanote: menus de contexto (fundo e cartão), atalhos, colisão entre cartões, ordem de colar, linhas (curva, pontas, estilos, espessura, alça rápida), paleta de cores com Background/Top strip, player de áudio, legendas, modos de exibição.
- Removidos Table, Sketch e Draw da barra. Ícones Lucide monocromáticos; cantos menores; mais espaço na barra; primeiro glass com borda.
- v0.6.3: alça de redimensionar dentro do cartão.

## v0.5
- Interface em inglês. Barra com a ordem do Milanote. Cartões novos: Comment, Table, Sketch, Document, Map, Audio, Video, desenho livre. Quadros dentro de colunas.

## v0.3 – v0.4
- Visual Apple (SF Pro, cinzas de sistema, materiais translúcidos), tema claro/escuro.

## v0.1 – v0.2
- Primeiro protótipo: canvas, notas, links com preview, imagens, colunas, listas, quadros aninhados, Unsorted, lixeira, desfazer, export. Teste de estilo Frame.io (descartado).
