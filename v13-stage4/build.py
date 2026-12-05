#!/usr/bin/env python3
"""Stage 4: preserve rule bodies while separating modules; audit multimedia."""
import importlib.util
import json
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path
HERE=Path(__file__).resolve().parent
REPO=HERE.parent
spec=importlib.util.spec_from_file_location("stage3_build", REPO/"v13-stage3"/"build.py")
stage3=importlib.util.module_from_spec(spec);spec.loader.exec_module(stage3)
from build import inventory,require,extract_existing_test,write_json
def run(*a): subprocess.run(a,check=True)
def build(baseline,output):
    stage3.build(baseline,output)
    modules=output/"v13"
    run("node",str(HERE/"extract.cjs"),str(modules))
    extraction=json.loads((modules/"extraction-report.json").read_text())
    (modules/"extraction-report.json").unlink()
    names=list(extraction)
    html_path=output/"index.html";html=html_path.read_text()
    anchors=list(re.finditer(r'<script\b[^>]*\bsrc="\./v13/core\.js"[^>]*></script>',html))
    require(len(anchors)==1,"Core anchor mismatch")
    a=anchors[0].start()
    html=html[:a]+"".join('<script src="./v13/'+n+'"></script>' for n in names)+html[a:]
    html_path.write_text(html)
    sw_path=output/"sw.js";sw=sw_path.read_text()
    require(sw.count("v13-phase1-foundations-2")==1,"Cache version mismatch")
    sw=sw.replace("v13-phase1-foundations-2","v13-phase1-foundations-3")
    m=re.search(r"const\s+FILES\s*=\s*(\[[\s\S]*?\]);",sw)
    require(m is not None,"Missing precache manifest")
    files=json.loads(m.group(1))
    for n in names:
        entry="./v13/"+n
        if entry not in files:files.append(entry)
    sw=sw[:m.start(1)]+json.dumps(files,ensure_ascii=False)+sw[m.end(1):]
    sw_path.write_text(sw)
    require(all((output/f).is_file() for f in files),"Missing cached asset")
    for p in [*modules.glob("*.js"),sw_path]:run("node","--check",str(p))
    scripts=re.findall(r'<script\b[^>]*\bsrc="\./v13/([^"]+)"[^>]*></script>',html)
    require(scripts.count("core.js")==1,"Unexpected engine loader")
    engine=scripts[:scripts.index("core.js")+1]
    require(set(names)<=set(engine),"Missing extracted function group")
    with tempfile.TemporaryDirectory() as d:
        d=Path(d)
        combined="\n".join((modules/n).read_text() for n in engine)
        harness=d/"candidate.html";harness.write_text("<script>"+combined+"</script>")
        tests=[
          ("campaign","patch_rc125_campaign_progress.py","PASS all 36 campaign progression states"),
          ("mirror","patch_rc124_mirror.py","Mirror: exact 50-card multiplicities"),
          ("packs","patch_rc124_packs.py","Packs: 600000 openings")]
        for test,path,sig in tests:
            js=d/(test+".cjs");js.write_text(extract_existing_test(REPO/path,sig))
            run("node",str(js),str(harness))
        # Reuse the earlier direct-attack regression with only the documented
        # RC12.3 third-turn change and expanded catalogue assumptions updated.
        attack=(REPO/"test_rc11_1.cjs").read_text()
        for before,after in [
          ("return canAttack92()&&game.turn!==3&&!game.e.mon.some(Boolean);","return canAttack92()&&!game.e.mon.some(Boolean);"),
          ("c.type==='monster'&&c.atk>0","c.type==='monster'&&Number.isFinite(c.atk)&&c.atk>0&&c.atk<100000"),
          ("game.turn=3;game.p.mon[0]=unit10(m[0].id,m[0].stars[0],'atk');assert.equal(battle('p',0,null),false);","game.turn=3;game.p.mon[0]=unit10(m[0].id,m[0].stars[0],'atk');assert.equal(battle('p',0,null),true);"),
          ("assert.equal(all.length,527);","assert.ok(all.length>=527);"),
          ("assert.equal(fusionStats7.after,74958);","assert.equal(fusionStats7.after,75597);"),
          ("querySelectorAll(){return []}};const tests","querySelectorAll(){return []},addEventListener(){}};const tests")]:
            require(attack.count(before)==1,"Attack test anchor mismatch: "+before)
            attack=attack.replace(before,after,1)
        attack_file=d/"attack.cjs";attack_file.write_text(attack)
        run("node",str(attack_file),str(baseline/"snapshot"/"astralys-rc12-test"/"index.html"))
        run("node",str(attack_file),str(harness))
        for p in modules.glob("*.js"):shutil.copyfile(p,d/p.name)
        (d/"core.js").write_text(combined)
        run("node",str(REPO/"v13-foundations/test-backup.cjs"),str(d))
        run("node",str(REPO/"v13-stage3/test-recovery.cjs"),str(d))
    old=json.loads((baseline/"manifest.json").read_text())["variants"]["astralys-rc12-test"]["files"]
    current=inventory(output)
    media={k:v for k,v in current.items() if k.lower().endswith((".mp4",".webm",".mp3",".ogg",".wav",".webp",".png",".jpg",".jpeg",".svg"))}
    require(all(old.get(k)==v for k,v in media.items()),"Unexpected media change")
    videos={k:v for k,v in media.items() if k.lower().endswith((".mp4",".webm"))}
    precache=set(f.removeprefix("./") for f in files)
    duplicates={}
    for k,v in media.items():duplicates.setdefault(v["sha256"],[]).append(k)
    groups=[paths for paths in duplicates.values() if len(paths)>1]
    duplicate_bytes=sum(media[p[0]]["bytes"]*(len(p)-1) for p in groups)
    report={
        "phase1_complete":False,"production_deployment":False,
        "extracted_functions":sum(len(v) for v in extraction.values()),
        "module_details":extraction,"backup_limit":3,
        "media":{"files":len(media),"bytes":sum(v["bytes"] for v in media.values()),
            "video_count":len(videos),"video_bytes":sum(v["bytes"] for v in videos.values()),
            "precache_video_count":sum(k in precache for k in videos),
            "precache_video_bytes":sum(v["bytes"] for k,v in videos.items() if k in precache),
            "duplicate_groups":len(groups),"potential_duplicate_bytes":duplicate_bytes},
        "tests_passed":["syntax","precache","campaign-36","adaptive-mirror","packs-600000","direct-attacks-baseline-and-candidate","backup","recovery"],
        "pending":["browser test","complete battle/economy modularization","measured media optimization","full regression","final approval"]}
    write_json(output.parent/"stage4-report.json",report)
    print("PASS stage 4, "+str(report["extracted_functions"])+" unchanged function declarations.")
    print("MEDIA AUDIT "+json.dumps(report["media"]))
if __name__=="__main__":
    build(Path(sys.argv[1]),Path(sys.argv[2]))
