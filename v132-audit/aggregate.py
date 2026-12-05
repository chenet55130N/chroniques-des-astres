#!/usr/bin/env python3
"""Aggregate independent batches. No individual card or hidden recipe is exported."""
import csv,json,sys
from pathlib import Path
src,out=map(Path,sys.argv[1:3]);out.mkdir(parents=True,exist_ok=True)
base_offset=int(sys.argv[3]) if len(sys.argv)>3 else 0
batches=[json.loads(p.read_text()) for p in sorted(src.rglob("batch-*.json"))]
assert len(batches)==7, "Missing batches"
assert {b["offset"] for b in batches}=={base_offset+i*28 for i in range(7)}
assert all(b["repeat"]==28 and b["total"]==2940 for b in batches)
rows={}
fields=["wins","losses","timeouts","turns","playerHp","enemyHp","fusions","attacks","crownActivations"]
for b in batches:
    for r in b["rows"]:
        key=(r["position"],r["profile"])
        row=rows.setdefault(key,{k:r[k] for k in ("id","name","position","profile")}|{k:0 for k in fields})
        for k in fields:row[k]+=r[k]
for r in rows.values():
    n=r["wins"]+r["losses"]+r["timeouts"];assert n==196
    r["attempts"]=n
    r["winRate"]=round(100*r["wins"]/n,2)
    r["meanTurns"]=round(r["turns"]/n,2)
    r["crownRate"]=round(100*r["crownActivations"]/n,2)
total=sum(r["attempts"] for r in rows.values());assert total==20580 and len(rows)==105
result={"total":total,"timeouts":sum(r["timeouts"] for r in rows.values()),"scope":batches[0]["scope"],"profiles":batches[0]["profiles"],"rows":list(rows.values()),"production_deployment":False}
(out/"balance-baseline.json").write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n")
with (out/"balance-baseline.csv").open("w",encoding="utf-8-sig",newline="") as f:
    writer=csv.DictWriter(f,fieldnames=list(next(iter(rows.values()))),delimiter=";");writer.writeheader();writer.writerows(rows.values())
print("PASS aggregate: "+str(total)+" duels, "+str(result["timeouts"])+" unresolved timeouts.")
for r in rows.values():
    if r["id"]==26:print("NEANTOR "+json.dumps({k:r[k] for k in ["profile","attempts","wins","losses","timeouts","winRate","crownRate","meanTurns"]},ensure_ascii=False))

for r in rows.values():
    if r["profile"]=="Expérimenté": print("VALIDATION "+json.dumps({k:r[k] for k in ["id","name","position","profile","attempts","wins","losses","timeouts","winRate","crownRate"]},ensure_ascii=False))
