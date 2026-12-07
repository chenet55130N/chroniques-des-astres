#!/usr/bin/env python3
"""Astralys V13.0: build from the durable, consolidated source, without historic patches.

Default action only copies the isolated TEST source to a NEW directory.
No network, no deploy, no conversion of save keys to production.
"""
import argparse
import hashlib
import json
import re
import shutil
import subprocess
from pathlib import Path

ROOT=Path(__file__).resolve().parent
BASE_COMMIT="c65f9d269eaf4afa86bb63a16c25bffe9b2e922a"
PRIMARY="v13phase1_astralys_alpha5_v1"
PREFIX="astralys-v13-phase1-only-"
SCRIPT=re.compile(r'<script\b[^>]*\bsrc="\./v13/([^"]+)"[^>]*></script>')
PRECACHE=re.compile(r"const\s+FILES\s*=\s*(\[[\s\S]*?\]);")

def require(ok,message):
    if not ok: raise RuntimeError(message)

def sha256(p):
    h=hashlib.sha256()
    with p.open("rb") as f:
        for chunk in iter(lambda:f.read(1024*1024),b""):h.update(chunk)
    return h.hexdigest()

def inventory(root):
    require(root.is_dir(),"Missing directory: "+str(root))
    result={}
    for p in sorted(root.rglob("*")):
        require(not p.is_symlink(),"Unexpected symlink: "+str(p))
        if p.is_file():result[p.relative_to(root).as_posix()]={"bytes":p.stat().st_size,"sha256":sha256(p)}
    require(bool(result),"Empty directory: "+str(root))
    return result

def check_reference(root=ROOT):
    ref=root/"reference-r4"
    report=json.loads((ref/"manifest.json").read_text(encoding="utf-8"))
    require(report["base_commit"]==BASE_COMMIT,"Incorrect reference commit")
    require(set(report["variants"])=={"astralys-beta","astralys-rc12-test"},"Missing reference variant")
    for name,value in report["variants"].items():
        require(inventory(ref/"snapshot"/name)==value["files"],"Reference corruption: "+name)
    print("PASS permanent R4 reference: both original variants match their SHA-256 inventory.")
    return report

def check_game(game,architecture,syntax=True):
    paths=[m["path"] for m in architecture["load_order"]]
    require(len(paths)==len(set(paths)) and paths.count("core.js")==1,"Bad module manifest")
    html=(game/"index.html").read_text(encoding="utf-8")
    sw=(game/"sw.js").read_text(encoding="utf-8")
    require(SCRIPT.findall(html)==paths,"HTML module order differs from manifest")
    require("RC12.5 · TEST R4" not in html and "V18.3 · TEST HARMONISATION" in html,"Incorrect TEST label")
    require(PREFIX in sw and "astralys-rc12-preview-only-" not in sw,"Cache isolation failed")
    require(PRIMARY in (game/"v13/core.js").read_text(encoding="utf-8"),"Save isolation failed")
    m=PRECACHE.search(sw);require(m is not None,"Missing precache")
    cached=json.loads(m.group(1))
    require(all((game/f).is_file() for f in cached),"Precache has missing files")
    require(all("./v13/"+p in cached for p in paths),"Modules not precached")
    require(all("./v13/presentation/cinema/"+f in cached for f in ["celestial18.css","harmony183.css"]),"Celestial HD stylesheets not precached")
    require(not any(f.lower().endswith((".mp4",".webm")) for f in cached),"Videos must stay out of initial precache")
    for name in paths:
        p=game/"v13"/name
        require(p.is_file() and not p.is_symlink(),"Missing module: "+name)
        if syntax:subprocess.run(["node","--check",str(p)],check=True)
    if syntax:subprocess.run(["node","--check",str(game/"sw.js")],check=True)
    return paths

def build(output,root=ROOT,syntax=True):
    source=root/"game"
    require(not output.exists(),"Output must be a NEW directory")
    require(not output.resolve().is_relative_to(root.resolve()),"Output cannot be inside the source")
    architecture=json.loads((root/"architecture.json").read_text(encoding="utf-8"))
    check_game(source,architecture,syntax)
    original=inventory(source)
    shutil.copytree(source,output)
    require(inventory(output)==original,"Copy integrity failed")
    print("PASS direct build from consolidated source: "+str(len(original))+" files; no legacy patches or temporary artifacts.")

if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output",type=Path)
    parser.add_argument("--verify-reference",action="store_true")
    args=parser.parse_args()
    require(args.output or args.verify_reference,"Select --output and/or --verify-reference")
    if args.verify_reference:check_reference()
    if args.output:build(args.output)
