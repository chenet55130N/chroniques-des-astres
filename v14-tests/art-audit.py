from pathlib import Path
from collections import Counter
import json,sys,math,statistics
from PIL import Image,ImageOps,ImageFilter,ImageStat
root=Path(sys.argv[1])
cards=json.load(open(sys.argv[2]))
rows=[]
missing=[]
for c in cards:
    p=root/c['src'].removeprefix('./')
    if not p.is_file():
        missing.append({'id':c['id'],'name':c['name'],'src':c['src']})
        continue
    try:
        with Image.open(p) as original:
            width,height=original.size
            # Normalize resolution before edge analysis: low score is a review flag, not proof of blur.
            im=ImageOps.fit(original.convert('L'),(224,224),Image.Resampling.LANCZOS)
            inner=im.filter(ImageFilter.FIND_EDGES).crop((3,3,221,221))
            edge=ImageStat.Stat(inner).mean[0]
            blur=im.filter(ImageFilter.GaussianBlur(1.0))
            from PIL import ImageChops
            detail=ImageStat.Stat(ImageChops.difference(im,blur)).mean[0]
            rows.append({**c,'width':width,'height':height,'min':min(width,height),'kb':round(p.stat().st_size/1024,1),'edge':round(edge,2),'detail':round(detail,2)})
    except Exception as e:
        missing.append({'id':c['id'],'name':c['name'],'src':c['src'],'error':str(e)})
def band(n):
    return '<256' if n<256 else '256-383' if n<384 else '384-511' if n<512 else '512+'
counts=Counter(band(r['min']) for r in rows)
by_type={}
for t in sorted(set(r['type'] for r in rows)):
    by_type[t]=dict(Counter(band(r['min']) for r in rows if r['type']==t))
# Exclude relics from "low detail" candidates, because their icon art is structurally different.
candidates=sorted((r for r in rows if r['type']!='relic'),key=lambda r:(r['detail'],r['min']))
lowest=sorted(rows,key=lambda r:(r['min'],r['detail']))[:25]
summary={'cards':len(cards),'unique_sources':len(set(c['src'] for c in cards)),'checked':len(rows),'missing':missing,'resolution':dict(counts),'by_type':by_type,'median_min':statistics.median(r['min'] for r in rows),'median_detail':round(statistics.median(r['detail'] for r in rows),2),'lowest_resolution':lowest,'lowest_detail':candidates[:25]}
Path(sys.argv[3]).write_text(json.dumps({'summary':summary,'all':rows},ensure_ascii=False,indent=2))
print('AUDIT_SUMMARY '+json.dumps(summary,ensure_ascii=False))

# Compact machine-readable catalogue, split into small lines for subsequent restoration batches.
ordered=sorted(rows,key=lambda r:(r['min'],r['detail'],r['id']))
for i in range(0,len(ordered),20):
    print('AUDIT_BATCH '+json.dumps(ordered[i:i+20],ensure_ascii=False,separators=(',',':')))
