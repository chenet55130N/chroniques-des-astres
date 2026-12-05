#!/usr/bin/env python3
"""Gate the integrated V13.2 candidate on independent reward-aware samples."""
import json,sys
from pathlib import Path
src,out=map(Path,sys.argv[1:])
report=json.loads(src.read_text())
assert report["variant"]=="reward-aware" and report["calibration"]=="base"
assert report["offset"]==1372 and report["repeat"]==784 and report["total"]==7840
assert all(r["timeouts"]==0 and r["wins"]+r["losses"]==784 for r in report["rows"])
rows=[]
for r in report["rows"]:
    rate=100*r["wins"]/784
    rows.append({"id":r["id"],"name":r["name"],"profile":r["profile"],"wins":r["wins"],"attempts":784,"winRate":round(rate,2)})
    print("FINAL "+json.dumps(rows[-1],ensure_ascii=False))
boss=next(r for r in rows if r["id"]==26 and r["profile"]=="Expérimenté")
master=[r for r in rows if r["id"] in [28,30,32,34] and r["profile"]=="Expérimenté"]
result={"boss_target_met":25<=boss["winRate"]<=35,"masters_in_review_band":all(30<=r["winRate"]<=60 for r in master),"rows":rows,"scope":"synthetic reward-aware policies, independent seeds; not human measurements","production_deployment":False}
out.write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n")
print("GATE "+json.dumps(result,ensure_ascii=False))
assert result["boss_target_met"],"Boss target outside 25-35%"
assert result["masters_in_review_band"],"Master outside provisional 30-60% review band"
