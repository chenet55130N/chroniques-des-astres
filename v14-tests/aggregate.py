"""Aggregate independent batches without silently dropping failures."""
import json,sys
from pathlib import Path
src,out=map(Path,sys.argv[1:])
files=sorted(src.rglob("batch-*.json"))
assert len(files)==4, f"Expected 4 batches, got {len(files)}"
reports=[json.loads(p.read_text()) for p in files]
assert {r["offset"] for r in reports}=={100,125,150,175}
assert all(r["repeat"]==25 and r["total"]==1500 and len(r["rows"])==60 for r in reports)
rows={}
for report in reports:
    seen=set()
    for r in report["rows"]:
        key=(r["id"],r["profile"])
        assert key not in seen
        seen.add(key)
        assert r["wins"]+r["losses"]+r["timeouts"]==25
        assert r["mastered"]<=min(r["goal2"],r["goal3"])<=r["wins"]
        assert r["goal2"]<=r["wins"] and r["goal3"]<=r["wins"]
        x=rows.setdefault(key,{k:r[k] for k in ("id","name","category","profile")}|{k:0 for k in ("wins","losses","timeouts","mastered","goal2","goal3","turns")}|{"metrics":{},"maxima":{}})
        for k in ("wins","losses","timeouts","mastered","goal2","goal3","turns"):x[k]+=r[k]
        for k,v in r["metrics"].items():x["metrics"][k]=x["metrics"].get(k,0)+v
        for k,v in r["maxima"].items():x["maxima"][k]=max(x["maxima"].get(k,0),v)
    assert seen=={(i,p) for i in range(1,31) for p in ("Victoire","Maîtrise")}
assert len(rows)==60
review=[]
for r in rows.values():
    r["attempts"]=100
    r["winRate"]=r["wins"]
    r["masteryRate"]=r["mastered"]
    r["meanTurns"]=round(r["turns"]/100,2)
    if r["profile"]=="Maîtrise":
        issues=[]
        if r["wins"]<20:issues.append("low win rate")
        if r["wins"]>90:issues.append("high win rate")
        if not r["goal2"]:issues.append("goal 2 not achieved")
        if not r["goal3"]:issues.append("goal 3 not achieved")
        if not r["mastered"]:issues.append("full mastery not achieved")
        if r["timeouts"]:issues.append("timeouts")
        if issues:review.append({"id":r["id"],"name":r["name"],"issues":issues})
    print("TRIAL_REPORT "+json.dumps({k:r[k] for k in ("id","name","profile","winRate","masteryRate","goal2","goal3","timeouts","meanTurns")},ensure_ascii=False))
out.mkdir(parents=True,exist_ok=True)
result={"total":6000,"rows":list(rows.values()),"review":review,"scope":"synthetic policies; flagged goals require review, absence of a success is not proof of impossibility"}
(out/"trial-balance.json").write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n")
print("REVIEW "+json.dumps(review,ensure_ascii=False))
print("PASS aggregate: 6000 attempts across 30 trials and two policies.")
