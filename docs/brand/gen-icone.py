# Goat Space — mosaico com o ponto: três graus de arredondamento na mesma grade (duas colunas, respiro de 6).
RED='#ff4a2b'
# caixas: (x,y,w,h). Grade em 120: coluna esquerda 18..64, direita 70..104; ponto no alto da direita.
BOX=[(18,16,46,56),(18,78,46,26),(70,52,34,52)]; DOT=(87,31,15)
def shapes(kind,fg):
    s=''
    if kind=='ovais':   s=''.join(f'<ellipse cx="{x+w/2}" cy="{y+h/2}" rx="{w/2}" ry="{h/2}" fill="{fg}"/>' for x,y,w,h in BOX)
    if kind=='pilulas': s=''.join(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{min(w,h)/2}" fill="{fg}"/>' for x,y,w,h in BOX)
    if kind=='cartoes': s=''.join(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{round(min(w,h)*0.36,1)}" fill="{fg}"/>' for x,y,w,h in BOX)
    if kind.startswith('r') and kind[1:].isdigit(): s=''.join(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{round(min(w,h)*int(kind[1:])/100,1)}" fill="{fg}"/>' for x,y,w,h in BOX)
    if kind=='final': return ''.join(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{round(min(w,h)*0.24,1)}" fill="{fg}"/>' for x,y,w,h in BOX)+f'<rect x="70" y="16" width="34" height="30" rx="7.2" fill="{RED}"/>'
    return s+f'<circle cx="{DOT[0]}" cy="{DOT[1]}" r="{DOT[2]}" fill="{RED}"/>'
KINDS=['ovais','pilulas','cartoes']
def mark(kind,px,fg='#0a0a0a',label=None):
    a=f'role="img" aria-label="{label}"' if label else 'aria-hidden="true"'
    return f'<svg width="{px}" height="{px}" viewBox="0 0 120 120" {a} style="display: block; flex: none">{shapes(kind,fg)}</svg>'
def icon(kind,px,dark=False,label=None):
    a=f'role="img" aria-label="{label}"' if label else 'aria-hidden="true"'
    bg,fg=('#0a0a0a','#ffffff') if dark else ('#ffffff','#0a0a0a'); edge='' if dark else '<rect x="0.75" y="0.75" width="118.5" height="118.5" rx="26.4" fill="none" stroke="#e2e2e6" stroke-width="1.5"/>'
    return f'<svg width="{px}" height="{px}" viewBox="0 0 120 120" {a} style="display: block; flex: none"><rect width="120" height="120" rx="27" fill="{bg}"/>{edge}<g transform="translate(60 60) scale(0.78) translate(-61 -60)">{shapes(kind,fg)}</g></svg>'
def clean(s): return s.replace(' style="display: block; flex: none"','').replace(' aria-hidden="true"','').replace('<svg width=','<svg xmlns="http://www.w3.org/2000/svg" width=')
if __name__=='__main__':
    for k in KINDS:
        open(f'svg/GoatSpace-{k}-formas.svg','w').write(clean(mark(k,512)))
        open(f'svg/GoatSpace-{k}-icone-claro.svg','w').write(clean(icon(k,512)))
        open(f'svg/GoatSpace-{k}-icone-escuro.svg','w').write(clean(icon(k,512,True)))
    h='<body style="margin:0;background:#ececf0;display:flex;flex-wrap:wrap;gap:14px;padding:14px;width:1020px;align-items:flex-end">'+''.join(icon(k,200)+icon(k,200,True)+icon(k,32)+icon(k,16)+icon(k,16,True) for k in KINDS)+'</body>'
    open('sheet.html','w').write(h)
