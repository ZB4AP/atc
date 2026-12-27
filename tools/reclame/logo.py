"""Maakt het logo: een radardoel met spoor en een lijn naar zijn label. De letters worden vormen, zodat er geen lettertype nodig is."""
import sys, pathlib
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
W = pathlib.Path(__file__).resolve().parents[2]; F = TTFont(W / 'css/lettertype/b612-latin-700-normal.woff2')
def tekst(s, x, y, hoog, spatie=0):
    """Pad van een tekst; hoog is de hoogte van een hoofdletter. Geeft (pad, einde x)."""
    g, m, cap = F.getGlyphSet(), F.getBestCmap(), F['OS/2'].sCapHeight; k = hoog / cap; uit = []
    for c in s:
        n = m[ord(c)]; p = SVGPathPen(g, ntos=lambda v: f'{v:.1f}'.rstrip('0').rstrip('.')); g[n].draw(TransformPen(p, (k, 0, 0, -k, x, y))); uit.append(p.getCommands()); x += g[n].width * k + spatie
    return ''.join(uit), x - spatie
GEEL, WIT, VLOER = '#ffd34e', '#ffffff', '#0a1a2b'
def doel(x, y, k, kleur=GEEL):
    """Het doel met drie punten spoor erachter en de lijn omhoog naar het label; k = halve zijde."""
    d = k * .36; spoor = ''.join(f'<circle cx="{x - k*(1.5+i*.85):.1f}" cy="{y + k*(.55+i*.45):.1f}" r="{k*(.29-i*.05):.1f}" opacity="{1-i*.25:.2f}"/>' for i in range(3))
    return f'<g fill="{kleur}">{spoor}<path fill-rule="evenodd" d="M{x-k} {y-k}h{2*k}v{2*k}h{-2*k}zM{x-k+d} {y-k+d}v{2*(k-d)}h{2*(k-d)}v{-2*(k-d)}z"/></g>'
def icoon(rand=True):
    p, e = tekst('ATC', 0, 0, 132); b = e; x = 256 - b / 2 + 4; p, _ = tekst('ATC', x, 204, 132)
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">' + (f'<rect width="512" height="512" fill="{VLOER}"/>' if rand else '') + f'<path d="M334 318 392 236" stroke="{GEEL}" stroke-width="18"/>{doel(284,368,64)}<path d="{p}" fill="{WIT}"/></svg>'
def liggend(tekstkleur=WIT, doelkleur=GEEL):
    a, e1 = tekst('ATC Tower', 330, 108, 74); b, e2 = tekst('Simulator', 330, 214, 74); br = max(e1, e2) + 24
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="60 14 {br - 60:.0f} 222"><path d="M212 140 246 71H306" fill="none" stroke="{doelkleur}" stroke-width="11"/>{doel(184,172,33,doelkleur)}<path d="{a}{b}" fill="{tekstkleur}"/></svg>'
if __name__ == '__main__':
    (W / 'beeld/icoon.svg').write_text(icoon()); (W / 'beeld/logo.svg').write_text(liggend()); (W / 'beeld/logo-donker.svg').write_text(liggend(VLOER, VLOER))
