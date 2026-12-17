import json,sys,pathlib
from collections import defaultdict
root=pathlib.Path(sys.argv[1])
def read(kind):
    rows=defaultdict(lambda:[0,0,0])
    for f in sorted(root.glob("**/"+kind+"-*.json")):
        d=json.loads(f.read_text())
        assert len(d["rows"])==105
        for r in d["rows"]:
            k=(r["position"],r["id"],r["profile"])
            v=rows[k]
            v[0]+=r["wins"];v[1]+=r["wins"]+r["losses"]+r["timeouts"];v[2]+=r["timeouts"]
    assert len(rows)==105 and all(v[1]==100 for v in rows.values()), (kind,len(rows))
    return rows
a,b=read("baseline"),read("candidate")
assert a.keys()==b.keys()
issues=[]; groups=defaultdict(lambda:[0,0,0]); report=[]
for k in sorted(a):
    x,y=a[k],b[k]
    delta=y[0]-x[0]
    report.append({"position":k[0],"id":k[1],"profile":k[2],"baseline":x[0],"candidate":y[0],"delta_pp":delta})
    if abs(delta)>(5 if k[1]==26 else 8):issues.append((k,delta))
    if y[2]>x[2]:issues.append((k,"more timeouts"))
    group=(1 if k[0]<=8 else 2 if k[0]<=24 else 3,k[2])
    z=groups[group];z[0]+=x[0];z[1]+=y[0];z[2]+=100
for k,(x,y,n) in groups.items():
    if abs(y-x)*100/n>3:issues.append((k,"chapter delta",(y-x)*100/n))
out={"attempts":21000,"rows":report,"issues":issues,"gate_pass":not issues}
(root/"ai-comparison.json").write_text(json.dumps(out,indent=2))
print(json.dumps(out))
assert not issues, "Balance drift: publication blocked"
