import json,datetime
B={
'A':dict(file='Main',name='Goat Board',wm='Goat Board',wmcss="font-family: Nohemi, Outfit, -apple-system, sans-serif; font-weight: 600; letter-spacing: -0.035em",
 font='Outfit:wght@400;500;600',fontname='Nohemi (a do Goat Meet); na falta, Outfit',body="Outfit, -apple-system, sans-serif",
 terr='A · Família Goat',tag='Your boards. Your rules.',
 idea='Mais um app da casa. O mesmo preto, branco e um ponto de cor do Goat Meet: quem vê os dois ícones lado a lado entende que são irmãos.',
 diz='Ferramenta de estúdio, direta, sem enfeite.',nao='App colorido de produtividade.',outros='Goat Space · Goat Canvas · Goat Desk',
 obs='Só achei apps de fazenda com "goat" e "board" juntos. Nada parecido com o seu.',
 bg='#fafafa',surf='#ffffff',ink='#0a0a0a',text='#6b6b6b',line='#e6e6e6',acc='#ff4a2b',acctext='#ffffff',canvas='#f2f2f2',card='#ffffff',
 pal=[('#fafafa','Fundo'),('#ffffff','Cartão'),('#0a0a0a','Tinta'),('#6b6b6b','Texto'),('#ff4a2b','Sinal')],
 ibg='<rect x="1" y="1" width="118" height="118" rx="27" fill="#ffffff" stroke="#e6e6e6" stroke-width="2"/>',
 ifg='<rect x="24" y="24" width="32" height="72" rx="9" fill="#0a0a0a"/><rect x="62" y="24" width="34" height="30" rx="9" fill="#0a0a0a"/><circle cx="79" cy="79" r="17" fill="#ff4a2b"/>',
 imono='<rect x="24" y="24" width="32" height="72" rx="9"/><rect x="62" y="24" width="34" height="30" rx="9"/><circle cx="79" cy="79" r="17"/>',
 icondesc='Um quadro com três blocos. O ponto vermelho é o mesmo do Goat Meet.'),
'B':dict(file='Tela',name='Tela',wm='tela',wmcss="font-family: 'Bricolage Grotesque', sans-serif; font-weight: 700; letter-spacing: -0.04em",
 font='Bricolage+Grotesque:wght@500;700&family=Inter:wght@400;500;600',fontname='Bricolage Grotesque',body="Inter, -apple-system, sans-serif",
 terr='B · A tela em branco',tag='Everything on one canvas.',
 idea='Tela é canvas em português: curto, fácil de falar aqui e lá fora, e diz o que o app é. O ícone é o gesto de selecionar uma coisa no quadro.',
 diz='Lugar de criar, claro e convidativo.',nao='Arquivo morto, pasta de referências.',outros='Quadro · Prancha · Mesa',
 obs='Existe uma empresa tela.com (IA para documentos). Outra área; pra uso pessoal não atrapalha.',
 bg='#f6f1e7',surf='#fffdf8',ink='#14151a',text='#55565e',line='#e3dccd',acc='#2f3cf0',acctext='#ffffff',canvas='#efe8da',card='#fffdf8',
 pal=[('#f6f1e7','Papel'),('#fffdf8','Cartão'),('#14151a','Tinta'),('#2f3cf0','Cobalto'),('#ff7a45','Tangerina')],
 ibg='<rect width="120" height="120" rx="27" fill="#2f3cf0"/>',
 ifg='<path d="M30 54V38a8 8 0 0 1 8-8h16M90 66v16a8 8 0 0 1-8 8H66" fill="none" stroke="#ffffff" stroke-width="8" stroke-linecap="round"/><rect x="45" y="45" width="30" height="30" rx="8" fill="#f6f1e7" transform="rotate(-10 60 60)"/>',
 imono='<path d="M30 54V38a8 8 0 0 1 8-8h16M90 66v16a8 8 0 0 1-8 8H66" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round"/><rect x="45" y="45" width="30" height="30" rx="8" transform="rotate(-10 60 60)"/>',
 icondesc='Dois cantos de seleção em volta de um cartão solto na tela.'),
'C':dict(file='Acervo',name='Acervo',wm='ACERVO',wmcss="font-family: 'IBM Plex Mono', monospace; font-weight: 500; letter-spacing: 0.14em",
 font='IBM+Plex+Mono:wght@400;500&family=Inter:wght@400;500;600',fontname='IBM Plex Mono',body="Inter, -apple-system, sans-serif",
 terr='C · O acervo',tag='Save everything. Find it later.',
 idea='Acervo é a coleção de um museu: tudo que você salva passa a fazer parte dele. Combina com a extensão do Chrome, que joga tudo pra cá.',
 diz='Coleção pessoal, escura, estúdio à noite.',nao='Quadro branco de reunião.',outros='Varal · Baú · Gaveta',
 obs='Achei um app pequeno chamado Acervo (diário de visitas culturais). Outra proposta.',
 bg='#16171a',surf='#222327',ink='#ededea',text='#a9aab0',line='#34353a',acc='#c8f031',acctext='#16171a',canvas='#1b1c1f',card='#26272b',
 pal=[('#16171a','Grafite'),('#222327','Cartão'),('#ededea','Tinta'),('#7c7d82','Apoio'),('#c8f031','Lima')],
 ibg='<rect x="1" y="1" width="118" height="118" rx="27" fill="#16171a" stroke="#34353a" stroke-width="2"/>',
 ifg='<rect x="38" y="28" width="44" height="10" rx="5" fill="#c8f031" opacity="0.35"/><rect x="30" y="45" width="60" height="10" rx="5" fill="#c8f031" opacity="0.6"/><rect x="22" y="62" width="76" height="32" rx="9" fill="#c8f031"/>',
 imono='<rect x="38" y="28" width="44" height="10" rx="5" opacity="0.35"/><rect x="30" y="45" width="60" height="10" rx="5" opacity="0.6"/><rect x="22" y="62" width="76" height="32" rx="9"/>',
 icondesc='Uma pilha: o que você guardou por último fica na frente.'),
}
def icon(b,px,lab=True):
    a=f'role="img" aria-label="Ícone {b["name"]}"' if lab else 'aria-hidden="true"'
    return f'<svg width="{px}" height="{px}" viewBox="0 0 120 120" {a} style="flex: none">{b["ibg"]}{b["ifg"]}</svg>'
def mono(b,px,fg,bg):
    return f'<div style="width: {px}px; height: {px}px; border-radius: {round(px*.225)}px; background: {bg}; color: {fg}; flex: none; display: flex"><svg width="{px}" height="{px}" viewBox="0 0 120 120" aria-hidden="true" fill="currentColor">{b["imono"]}</svg></div>'
def lab(b,t): return f'<div style="font-size: 12px; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: {b["text"]}">{t}</div>'
def page(k,b):
    sw=''.join(f'<div style="display: flex; flex-direction: column; gap: 8px"><div style="height: 64px; border-radius: 12px; background: {h}; border: 1px solid {b["line"]}"></div><div style="font-size: 13px; font-weight: 600; color: {b["ink"]}">{n}</div><div style="font-size: 12px; color: {b["text"]}; font-family: ui-monospace, Menlo, monospace">{h}</div></div>' for h,n in b['pal'])
    sizes=''.join(f'<div style="display: flex; flex-direction: column; align-items: center; gap: 8px">{icon(b,p,False)}<div style="font-size: 12px; color: {b["text"]}">{p}</div></div>' for p in (96,64,32,16))
    dock=''.join(f'<div style="width: 52px; height: 52px; border-radius: 12px; background: {b["line"]}"></div>' for _ in range(2))
    card=f'background: {b["card"]}; border: 1px solid {b["line"]}; border-radius: 8px'
    return f'''<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>Marca {k} — {b["name"]}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family={b["font"]}&display=swap">
<style>
body{{margin:0}}
a{{color:{b["text"]}}}a:hover{{color:{b["ink"]}}}
</style>
</helmet>
<div style="width: 960px; height: 1500px; box-sizing: border-box; padding: 56px; display: flex; flex-direction: column; gap: 40px; background: {b["bg"]}; color: {b["ink"]}; font-family: {b["body"]}">
<div style="display: flex; justify-content: space-between; align-items: center">
{lab(b,b["terr"])}
<div style="font-size: 12px; color: {b["text"]}">Space · proposta de marca</div>
</div>
<div style="display: flex; align-items: center; gap: 48px">
{icon(b,200)}
<div style="display: flex; flex-direction: column; gap: 16px; min-width: 0">
<div style="font-size: 84px; line-height: 1; color: {b["ink"]}; {b["wmcss"]}">{b["wm"]}</div>
<div style="font-size: 22px; font-weight: 500; color: {b["ink"]}">{b["tag"]}</div>
<div style="font-size: 16px; line-height: 1.5; color: {b["text"]}; max-width: 520px">{b["idea"]}</div>
</div>
</div>
<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 40px">
<div style="display: flex; flex-direction: column; gap: 16px">
{lab(b,'Ícone nos tamanhos')}
<div style="display: flex; align-items: flex-end; gap: 24px">{sizes}</div>
<div style="font-size: 14px; line-height: 1.5; color: {b["text"]}">{b["icondesc"]}</div>
</div>
<div style="display: flex; flex-direction: column; gap: 16px">
{lab(b,'Uma cor só')}
<div style="display: flex; align-items: center; gap: 16px">{mono(b,64,'#0a0a0a','#ffffff')}{mono(b,64,'#ffffff','#0a0a0a')}
<div style="display: flex; align-items: center; gap: 10px; margin-left: 12px">{icon(b,36,False)}<div style="font-size: 30px; line-height: 1; color: {b["ink"]}; {b["wmcss"]}">{b["wm"]}</div></div>
</div>
<div style="font-size: 14px; line-height: 1.5; color: {b["text"]}">Letra: {b["fontname"]}.</div>
</div>
</div>
<div style="display: flex; flex-direction: column; gap: 16px">
{lab(b,'Cores')}
<div style="display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 16px">{sw}</div>
</div>
<div style="display: flex; flex-direction: column; gap: 16px">
{lab(b,'No app, no Dock e na extensão')}
<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px">
<div style="grid-column: span 2; border: 1px solid {b["line"]}; border-radius: 14px; overflow: hidden; background: {b["canvas"]}">
<div style="display: flex; align-items: center; gap: 10px; padding: 10px 14px; background: {b["surf"]}; border-bottom: 1px solid {b["line"]}">
{icon(b,22,False)}<div style="font-size: 17px; line-height: 1; color: {b["ink"]}; {b["wmcss"]}">{b["wm"]}</div>
<div style="font-size: 13px; color: {b["text"]}; margin-left: 8px">Home / Nero Savassi</div>
</div>
<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; padding: 16px">
<div style="{card}; padding: 12px; display: flex; flex-direction: column; gap: 8px"><div style="font-size: 13px; font-weight: 600; color: {b["ink"]}">Shot list</div><div style="display: flex; align-items: center; gap: 8px; font-size: 13px; color: {b["text"]}"><div style="width: 14px; height: 14px; border-radius: 4px; background: {b["acc"]}"></div>Opening drone</div><div style="display: flex; align-items: center; gap: 8px; font-size: 13px; color: {b["text"]}"><div style="width: 14px; height: 14px; border-radius: 4px; border: 1.5px solid {b["text"]}; box-sizing: border-box"></div>Lobby pan</div></div>
<div style="{card}; padding: 8px; display: flex; flex-direction: column; gap: 8px; outline: 2px solid {b["acc"]}; outline-offset: 2px"><div style="height: 62px; border-radius: 5px; background: {b["line"]}"></div><div style="font-size: 12px; color: {b["text"]}">Reference 01</div></div>
<div style="{card}; padding: 12px; font-size: 13px; line-height: 1.45; color: {b["text"]}">Warm light, slow moves. Keep the tower as the hero.</div>
</div>
</div>
<div style="display: flex; flex-direction: column; gap: 16px">
<div style="display: flex; align-items: center; justify-content: center; gap: 10px; padding: 12px; border: 1px solid {b["line"]}; border-radius: 22px; background: {b["surf"]}">{dock[:len(dock)//2]}{icon(b,52,False)}{dock[len(dock)//2:]}</div>
<div style="padding: 6px; border: 1px solid {b["line"]}; border-radius: 12px; background: {b["surf"]}; font-size: 13px; color: {b["ink"]}; display: flex; flex-direction: column; gap: 2px">
<div style="padding: 7px 10px; color: {b["text"]}">Copy image</div>
<div style="padding: 7px 10px; border-radius: 7px; background: {b["acc"]}; color: {b["acctext"]}; display: flex; align-items: center; gap: 8px; font-weight: 500">Save image to {b["name"]}</div>
<div style="padding: 7px 10px; color: {b["text"]}">Inspect</div>
</div>
</div>
</div>
</div>
<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 24px; padding-top: 28px; border-top: 1px solid {b["line"]}">
<div style="display: flex; flex-direction: column; gap: 8px">{lab(b,'Diz')}<div style="font-size: 15px; line-height: 1.45; color: {b["ink"]}">{b["diz"]}</div>{lab(b,'Não diz')}<div style="font-size: 15px; line-height: 1.45; color: {b["ink"]}">{b["nao"]}</div></div>
<div style="display: flex; flex-direction: column; gap: 8px">{lab(b,'Outros nomes na mesma linha')}<div style="font-size: 15px; line-height: 1.45; color: {b["ink"]}">{b["outros"]}</div></div>
<div style="display: flex; flex-direction: column; gap: 8px">{lab(b,'Nome já existe?')}<div style="font-size: 15px; line-height: 1.45; color: {b["ink"]}">{b["obs"]}</div></div>
</div>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":960,"height":1500}}}}'>
class Component extends DCLogic {{
renderVals() {{
return {{}};
}}
}}
</script>
</body>
</html>
'''
boards={};order=[]
for i,(k,b) in enumerate(B.items()):
    fn=b['file']+'.dc.html'
    open('project/'+fn,'w',encoding='utf-8').write(page(k,b))
    boards[fn]={"x":i*1040,"y":0,"w":960,"h":1500,"title":f"{k} · {b['name']}"}; order.append(fn)
cv={"v":3,"createdOnFiles":{"v":1,"at":datetime.datetime.utcnow().strftime('%Y-%m-%dT%H:%M:%SZ')},"title":"Space — 3 marcas para escolher","launch":{"view":"canvas"},"pages":[],"boards":boards,"order":order,
 "notes":{"t1":{"x":0,"y":-300,"text":"Space — 3 marcas para escolher","kind":"title1","maxW":3040}},"designSystems":[]}
json.dump(cv,open('project/canvas.json','w',encoding='utf-8'),ensure_ascii=False)
for f in order: print(f,len(open('project/'+f,encoding='utf-8').read()))
