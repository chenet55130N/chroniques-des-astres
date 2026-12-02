from pathlib import Path
import sys, base64
root=Path(sys.argv[1]); p=root/'index.html'; sw=root/'sw.js'; source=root/'prologue/gardien.webp'
s=p.read_text(); js=sw.read_text()
def replace_once(text,old,new):
    if text.count(old)!=1: raise SystemExit('RC12 anchor mismatch: '+old[:100])
    return text.replace(old,new,1)
assert 'rc12preview_astralys_alpha5_v1' in s and "const PREFIX='astralys-rc12-preview-only-'" in js
assert source.stat().st_size>10000
b64=base64.b64encode(source.read_bytes()).decode('ascii')
uri='data:image/webp;base64,'+b64
svg=f'''<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="710" height="630" viewBox="0 0 710 630"><defs><filter id="blur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="34"/></filter></defs><rect width="710" height="630" fill="#241539"/><image x="-80" y="-80" width="870" height="790" preserveAspectRatio="xMidYMid slice" filter="url(#blur)" xlink:href="{uri}"/><rect width="710" height="630" fill="#170d2a" opacity=".48"/><image x="177" y="12" width="356" height="606" preserveAspectRatio="xMidYMid meet" xlink:href="{uri}"/></svg>'''
(root/'prologue/gardien-v6.svg').write_text(svg)
s=replace_once(s,'./prologue/gardien.webp','./prologue/gardien-v6.svg')
css='<style id="pr12-gardien-fit-v6">img[src$="/gardien-v6.svg"]{object-fit:contain!important;object-position:center!important;background:radial-gradient(ellipse,#573578,#241539)!important}</style>'
s=replace_once(s,'</head>',css+'</head>')
s=replace_once(s,'RC12 · TEST</div>','RC12 · TEST R6</div>')
s=replace_once(s,'serviceWorker.register("./sw.js")','serviceWorker.register("./sw.js",{updateViaCache:"none"})')
js=replace_once(js,'v11-rc12-prologue-preview-4','v11-rc12-prologue-preview-6')
js=replace_once(js,'const known=new Set','FILES.push("./prologue/gardien-v6.svg");\nconst known=new Set')
js=replace_once(js,'await c.addAll(FILES.slice(i,i+25));}})()','await c.addAll(FILES.slice(i,i+25));}await self.skipWaiting();})()')
js=replace_once(js,'return await fetch(e.request);','return await fetch(e.request,{cache:"no-store"});')
p.write_text(s);sw.write_text(js)
print('RC12 TEST R6: full-height versioned card artwork, original untouched, independent cache refresh.')
