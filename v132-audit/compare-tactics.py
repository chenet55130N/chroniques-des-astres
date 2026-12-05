#!/usr/bin/env python3
"""Compare tactical player with baseline, same scenario counts and seeds."""
import json,sys,csv
from pathlib import Path
base,new,out=map(Path,sys.argv[1:]);out.mkdir(parents=True,exist_ok=True)
a,b=(json.loads(p.read_text()) for p in (base,new))
assert a["total"]==b["total"]==20580
prev={(r["id"],r["profile"]):r for r in a["rows"]}
assert len(prev)==len(b["rows"])==105
rows=[]
for r in b["rows"]:
    p=prev[(r["id"],r["profile"])]
    assert r["attempts"]==p["attempts"]==196
    rows.append({"position":r["position"],"id":r["id"],"name":r["name"],"profile":r["profile"],
        "before":p["winRate"],"after":r["winRate"],"delta":round(r["winRate"]-p["winRate"],2),
        "wins":r["wins"],"losses":r["losses"],"timeouts":r["timeouts"],
        "crownBefore":p["crownRate"],"crownAfter":r["crownRate"],
        "turnsBefore":p["meanTurns"],"turnsAfter":r["meanTurns"]})
rows.sort(key=lambda r:(r["position"],r["profile"]))
with (out/"tactics-comparison.csv").open("w",encoding="utf-8-sig",newline="") as f:
    w=csv.DictWriter(f,fieldnames=list(rows[0]),delimiter=";");w.writeheader();w.writerows(rows)
(out/"tactics-comparison.json").write_text(json.dumps({"totalPerPolicy":20580,"scope":b["scope"],"rows":rows},ensure_ascii=False,indent=2)+"\n")
for r in rows:
    if r["profile"]=="Expérimenté" or r["id"]==26:
        print("TACTICAL_COMPARISON "+json.dumps(r,ensure_ascii=False))
print("PASS paired-scenario aggregate: 105 groups, 20580 attempts per policy.")
