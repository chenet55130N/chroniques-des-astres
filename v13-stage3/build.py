#!/usr/bin/env python3
"""Stage 3: build from validated snapshot; isolate small engine helpers and recovery."""
import hashlib
import json
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path
HERE=Path(__file__).resolve().parent
REPO=HERE.parent
sys.path.insert(0,str(REPO/"v13-foundations"))
from build import build as previous_build, inventory, require, extract_existing_test, write_json

def run(*a): subprocess.run(a,check=True)
def move_between(core,start,end):
    require(core.count(start)==1 and core.count(end)==1,"Module anchor mismatch: "+start)
    a=core.index(start); b=core.index(end,a)
    part=core[a:b]
    require(part.strip().startswith("function "), "Only declaration helpers may be moved")
    return core[:a]+core[b:],part
def move_line(core,start):
    require(core.count(start)==1,"Module anchor mismatch: "+start)
    a=core.index(start);b=core.index("\n",a)+1
    return core[:a]+core[b:],core[a:b]
def build(baseline,output):
    previous_build(baseline,output)
    modules=output/"v13"
    core_path=modules/"core.js"
    original=core_path.read_text()
    core,mirror=move_between(original,"function mirrorProfile124(","const mirrorBeginOld124=")
    # This block is declarations only; no top-level execution.
    require(re.findall(r"^function (\w+)",mirror,re.M)==[
        "mirrorProfile124","mirrorNext124","mirrorIs124","mirrorExpert124","mirrorRecord124"],"Unexpected Mirror helper group")
    core,timing=move_line(core,"function enemyCinemaFactor124(")
    core,campaign=move_line(core,"function campaignIds125(")
    parts={"mirror-profile.js":mirror,"cinema-timing.js":timing,"campaign-filter.js":campaign}
    menu="const storage=action('Exporter la sauvegarde','exportSave()')"
    require(core.count(menu)==1,"Save menu anchor mismatch")
    core=core.replace(menu,"const storage=action('Sauvegardes automatiques','openV13Backups()')+action('Exporter la sauvegarde','exportSave()')",1)
    core_path.write_text(core)
    for name,data in parts.items(): (modules/name).write_text(data)
    for name in ("recovery.js","recovery-ui.js"): shutil.copyfile(HERE/name,modules/name)
    html_path=output/"index.html";html=html_path.read_text()
    core_tag=re.search(r'<script\b[^>]*\bsrc="\./v13/core\.js"[^>]*></script>',html)
    require(core_tag is not None,"Missing external core tag")
    tags="".join('<script src="./v13/'+name+'"></script>' for name in parts)
    html=html[:core_tag.start()]+tags+html[core_tag.start():]
    anchor='<script src="./v13/backup-integrate.js"></script>'
    require(html.count(anchor)==1,"Backup integration anchor mismatch")
    html=html.replace(anchor,anchor+'<script src="./v13/recovery.js"></script><script src="./v13/recovery-ui.js"></script>')
    html_path.write_text(html)
    sw_path=output/"sw.js";sw=sw_path.read_text()
    require(sw.count("v13-phase1-foundations-1")==1,"Cache version mismatch")
    sw=sw.replace("v13-phase1-foundations-1","v13-phase1-foundations-2")
    m=re.search(r"const\s+FILES\s*=\s*(\[[\s\S]*?\]);",sw)
    require(m is not None,"Missing precache manifest")
    files=json.loads(m.group(1))
    for name in [*parts,"recovery.js","recovery-ui.js"]:
        entry="./v13/"+name
        if entry not in files:files.append(entry)
    sw=sw[:m.start(1)]+json.dumps(files,ensure_ascii=False)+sw[m.end(1):]
    sw_path.write_text(sw)
    require(all((output/f).is_file() for f in files),"Missing cached asset")
    for p in [*modules.glob("*.js"),sw_path]:run("node","--check",str(p))
    with tempfile.TemporaryDirectory() as d:
        d=Path(d)
        combined="\n".join(parts.values())+"\n"+core
        harness=d/"candidate.html";harness.write_text("<script>"+combined+"</script>")
        for test,path,sig in [
          ("campaign","patch_rc125_campaign_progress.py","PASS all 36 campaign progression states"),
          ("mirror","patch_rc124_mirror.py","Mirror: exact 50-card multiplicities")]:
            js=d/(test+".cjs");js.write_text(extract_existing_test(REPO/path,sig))
            run("node",str(js),str(harness))
        # Existing backup harness expects core.js to be the complete engine.
        for p in modules.glob("*.js"):shutil.copyfile(p,d/p.name)
        (d/"core.js").write_text(combined)
        run("node",str(REPO/"v13-foundations/test-backup.cjs"),str(d))
        run("node",str(HERE/"test-recovery.cjs"),str(d))
    baseline_report=json.loads((baseline/"manifest.json").read_text())
    old=baseline_report["variants"]["astralys-rc12-test"]["files"];current=inventory(output)
    media={k:v for k,v in current.items() if k.lower().endswith((".mp4",".webm",".mp3",".ogg",".wav",".webp",".png",".jpg",".jpeg",".svg"))}
    require(all(old.get(k)==v for k,v in media.items()),"Unexpected media change")
    report={"phase1_complete":False,"production_deployment":False,
        "stage":"3-recovery-and-helper-separation","backup_limit":3,
        "extracted_helpers":list(parts),"source_engine_sha256":hashlib.sha256(original.encode()).hexdigest(),
        "media":{"files":len(media),"bytes":sum(v["bytes"] for v in media.values()),
                 "largest":sorted(media.items(),key=lambda x:x[1]["bytes"],reverse=True)[:12],
                 "precache_video_count":sum(f.lower().endswith((".mp4",".webm")) for f in files)},
        "tests_passed":["syntax","precache","campaign-36","adaptive-mirror","backup","recovery"],
        "pending":["browser test separate workflow step","further battle/economy modularization","media optimization","full regression","final approval"]}
    write_json(output.parent/"stage3-report.json",report)
    print("PASS stage 3 engine regressions, recovery module, unchanged media. Candidate remains non-publishable.")
if __name__=="__main__":
    build(Path(sys.argv[1]),Path(sys.argv[2]))
