#!/usr/bin/env python3
"""One-time materialization of the already tested isolated stage 5.

No gameplay edits: only directory organization, script loader and cache paths.
Both R4 variants are retained for exact rollback; Git deduplicates equal blobs.
"""
import json
import re
import shutil
import sys
from pathlib import Path
HERE=Path(__file__).resolve().parent
ROOT=HERE.parent/"v13-source"
sys.path.insert(0,str(ROOT))
from build import inventory,require,check_reference,check_game,SCRIPT,PRECACHE

# Ordered layers follow the proven stage-5 script loading sequence, not a new
# dependency ordering. All legacy modules still share classic-script globals.
MODULES={
 "mirror-profile.js":("domain/ai/mirror-profile.js","IA / profil adaptatif"),
 "cinema-timing.js":("presentation/cinema/timing.js","Cinématiques / temporisation"),
 "campaign-filter.js":("domain/campaign/filter.js","Campagne / progression"),
 "combat-rules.js":("domain/combat/rules.js","Combat / règles extraites"),
 "pack-economy.js":("domain/economy/packs.js","Économie / pochettes"),
 "quest-rewards.js":("domain/economy/rewards.js","Économie / récompenses"),
 "cinema-render.js":("presentation/cinema/render.js","Cinématiques / rendu"),
 "core.js":("core.js","Noyau historique / orchestration et état partagé"),
 "backup.js":("infrastructure/storage/backup.js","Persistance / rotation"),
 "backup-integrate.js":("infrastructure/storage/integrate.js","Persistance / intégration"),
 "recovery.js":("infrastructure/storage/recovery.js","Persistance / restauration"),
 "recovery-ui.js":("presentation/storage/recovery-ui.js","Interface / restauration"),
}
def dump(p,value):
    p.write_text(json.dumps(value,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")

def materialize(baseline,stage5):
    game=ROOT/"game";reference=ROOT/"reference-r4";reports=ROOT/"reports"
    require(not any(p.exists() for p in (game,reference,reports)),"Durable source already exists; refusing overwrite")
    candidate=stage5/"astralys-v13-test"
    require(candidate.is_dir(),"Missing tested stage 5 game")
    differential=json.loads((stage5/"differential-report.json").read_text())
    require(differential["match"] is True and differential["cards"]==536 and differential["orderedPairs"]==287296 and differential["saveCases"]==500,"Unvalidated stage 5")
    require((stage5/"performance-report.json").is_file(),"Missing performance evidence")
    shutil.copytree(baseline,reference)
    check_reference()
    shutil.copytree(candidate,game)
    source_inventory=inventory(candidate)
    html_path=game/"index.html";html=html_path.read_text(encoding="utf-8")
    old_order=SCRIPT.findall(html)
    require(set(old_order)==set(MODULES) and len(old_order)==len(MODULES),"Unexpected stage 5 script list")
    for old,(new,_) in MODULES.items():
        p=game/"v13"/old;q=game/"v13"/new
        if p!=q:q.parent.mkdir(parents=True,exist_ok=True);p.rename(q)
    def replace_tag(match):
        old=match.group(1)
        return match.group(0).replace("./v13/"+old,"./v13/"+MODULES[old][0])
    html=SCRIPT.sub(replace_tag,html);html_path.write_text(html,encoding="utf-8")
    sw_path=game/"sw.js";sw=sw_path.read_text(encoding="utf-8")
    m=PRECACHE.search(sw);require(m is not None,"Missing worker precache")
    cached=json.loads(m.group(1))
    require(all("./v13/"+old in cached for old in MODULES),"Original module absent from precache")
    cached=["./v13/"+MODULES[f[6:]][0] if f.startswith("./v13/") and f[6:] in MODULES else f for f in cached]
    sw=sw[:m.start(1)]+json.dumps(cached,ensure_ascii=False)+sw[m.end(1):]
    require(sw.count("v13-phase1-foundations-3")==1,"Unexpected cache version")
    sw_path.write_text(sw.replace("v13-phase1-foundations-3","v13-phase1-foundations-4"),encoding="utf-8")
    architecture={
      "schema":1,"version":"V13.0 TEST FONDATIONS",
      "deployment_authorized":False,
      "state":"classic-script-compatible hierarchical layout; shared global state still remains in core",
      "load_order":[{"path":MODULES[old][0],"responsibility":MODULES[old][1]} for old in old_order],
      "source_artifact":15936259182,"source_run":47530216729,
    }
    dump(ROOT/"architecture.json",architecture)
    check_game(game,architecture)
    current=inventory(game)
    expected=dict(source_inventory)
    for old,(new,_) in MODULES.items():
        if old!=new:expected["v13/"+new]=expected.pop("v13/"+old)
    for k in ("index.html","sw.js"):expected[k]=current[k]
    require(current==expected,"Unexpected source or asset change")
    reports.mkdir()
    for name in ("candidate-report.json","stage3-report.json","stage4-report.json","differential-report.json","performance-report.json"):
        shutil.copyfile(stage5/name,reports/("stage5-"+name))
    dump(reports/"materialization.json",{"phase":1,"production_deployment":False,
      "original_run":47530216729,"original_artifact":15936259182,
      "files":len(current),"module_count":len(old_order),
      "code_bytes_preserved":True,"changed_content":["index.html","sw.js"],
      "reference_variants":2,"game_inventory":current,
      "pending":["validation of materialized source","complete replacement of remaining shared global state","user approval"]})
    print("PASS hierarchical source: "+str(len(old_order))+" ordered modules, all JavaScript and media bytes preserved.")
if __name__=="__main__":
    materialize(Path(sys.argv[1]),Path(sys.argv[2]))
