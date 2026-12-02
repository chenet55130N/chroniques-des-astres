from pathlib import Path
import sys, base64
root=Path(sys.argv[1]); p=root/'index.html'; sw=root/'sw.js'; source=root/'prologue/gardien.webp'
s=p.read_text(); js=sw.read_text(); old='v11-rc12-prologue-preview-4'
assert s.count('</head>')==1 and 'pr12-gardien-fit-v5' not in s
assert 'rc12preview_astralys_alpha5_v1' in s and './prologue/gardien.webp' in s
assert js.count(old)==1 and source.stat().st_size>10000
b64=base64.b64encode(source.read_bytes()).decode('ascii')
svg=f'''<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 470 420"><defs><filter id="blur" x="-25%" y="-25%" width="150%" height="150%"><feGaussianBlur stdDeviation="24"/></filter></defs><rect width="470" height="420" fill="#241539"/><image x="-60" y="-60" width="590" height="540" preserveAspectRatio="xMidYMid slice" filter="url(#blur)" xlink:href="data:image/webp;base64,{b64}"/><rect width="470" height="420" fill="#170d2a" opacity=".48"/></svg>'''
data=base64.b64encode(svg.encode()).decode('ascii')
css=f'''<style id="pr12-gardien-fit-v5">img[src$="/gardien.webp"]{{object-fit:contain!important;object-position:50% 50%!important;background:#241539 url("data:image/svg+xml;base64,{data}") center/cover no-repeat!important}}.summon-projection img[src$="/gardien.webp"]{{background:none!important}}</style>'''
p.write_text(s.replace('</head>',css+'</head>',1)); sw.write_text(js.replace(old,'v11-rc12-prologue-preview-5',1))
print('RC12 TEST: Gardien full-height illustration, original WebP unchanged, soft astral background, cache v5.')
