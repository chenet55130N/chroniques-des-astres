#!/usr/bin/env python3
"""Astralys V13.0 phase 1 — snapshot and verify the actual RC12.5 R4 deployment.

No source rewrite, no deployment, no access to live browser saves. The static
snapshot is a first consolidated build input, not a completed modular refactor.
"""
import argparse
import ast
import hashlib
import json
import re
import shutil
import subprocess
import tempfile
from pathlib import Path
from html.parser import HTMLParser

BASE_COMMIT = "c65f9d269eaf4afa86bb63a16c25bffe9b2e922a"
BASE_RUN = 47502696449
BASE_ARTIFACT = 15925053561
VARIANTS = {
    "astralys-beta": ("RC12.5 · OFFICIELLE R4", "v11-rc125-sanctuaire-official-4"),
    "astralys-rc12-test": ("RC12.5 · TEST R4", "v11-rc125-sanctuaire-preview-4"),
}
CONFIG = {
    "max_decks": 5, "automatic_backups": 3,
    "lab_unknown_attempts_per_win": 10, "lab_unknown_attempts_cap": 30,
    "attack_preview_default": True, "attack_preview_can_disable": True,
    "recycle_protect_decks": True, "recycle_protect_unique": True,
    "recycle_protect_last_copy": True, "astral_trials": 30,
    "phase": 1, "production_deployment_authorized": False,
    "new_gameplay_implemented": False,
}

def require(condition, message):
    if not condition:
        raise RuntimeError(message)

def sha256(path):
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()

def inventory(root):
    entries = {}
    for p in sorted(root.rglob("*")):
        require(not p.is_symlink(), "Unexpected symlink: " + str(p))
        if p.is_file():
            entries[p.relative_to(root).as_posix()] = {
                "bytes": p.stat().st_size, "sha256": sha256(p)}
    require(bool(entries), "Empty snapshot: " + str(root))
    return entries

class InlineScripts(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=False)
        self.active = None
        self.scripts = []
    def handle_starttag(self, tag, attrs):
        if tag != "script":
            return
        attrs = dict(attrs)
        typ = (attrs.get("type") or "").lower()
        if not attrs.get("src") and typ in ("", "text/javascript", "application/javascript", "module"):
            self.active = (typ, [])
    def handle_data(self, data):
        if self.active is not None:
            self.active[1].append(data)
    def handle_endtag(self, tag):
        if tag == "script" and self.active is not None:
            typ, chunks = self.active
            self.scripts.append((typ, "".join(chunks)))
            self.active = None

def syntax_check(root, temp):
    parser = InlineScripts()
    parser.feed((root / "index.html").read_text(encoding="utf-8"))
    require(bool(parser.scripts), "No inline JavaScript found")
    for i, (typ, script) in enumerate(parser.scripts):
        p = temp / ("inline-%d.%s" % (i, "mjs" if typ == "module" else "js"))
        p.write_text(script, encoding="utf-8")
        subprocess.run(["node", "--check", str(p)], check=True)
    subprocess.run(["node", "--check", str(root / "sw.js")], check=True)
    return [{"index": i, "type": t or "classic", "characters": len(s),
             "sha256": hashlib.sha256(s.encode()).hexdigest()}
            for i, (t, s) in enumerate(parser.scripts)]

def extract_existing_test(path, signature):
    tree = ast.parse(path.read_text(encoding="utf-8"), filename=str(path))
    found = [n.args[0].value for n in ast.walk(tree)
             if isinstance(n, ast.Call) and isinstance(n.func, ast.Attribute)
             and n.func.attr == "write_text" and n.args
             and isinstance(n.args[0], ast.Constant)
             and isinstance(n.args[0].value, str)
             and signature in n.args[0].value]
    require(len(found) == 1, "Could not uniquely extract regression: " + str(path))
    return found[0]

def check_variant(root, name, repo, temp):
    html = (root / "index.html").read_text(encoding="utf-8")
    sw = (root / "sw.js").read_text(encoding="utf-8")
    label, cache = VARIANTS[name]
    require(label in html and cache in sw, "Wrong release/cache: " + name)
    require((root / "manifest.webmanifest").is_file(), "Missing manifest")
    official = name == "astralys-beta"
    require(("rc12preview_astralys_alpha5_v1" in html) == (not official),
            "Wrong save namespace")
    prefix = "astralys-beta-local-" if official else "astralys-rc12-preview-only-"
    require(prefix in sw, "Wrong service worker namespace")
    require("astralys_alpha5_v1" in html, "Missing save key")
    require((root / "assets/sanctuaire-invocation-125.svg").is_file(),
            "Missing sanctuary asset")
    videos = sorted((root / "prologue/media-m1").glob("*.mp4"))
    require(len(videos) == 8 and all(v.stat().st_size > 0 for v in videos),
            "Missing M1 videos")
    scripts = syntax_check(root, temp)
    tests = [
        ("campaign-36", "patch_rc125_campaign_progress.py", "PASS all 36 campaign progression states"),
        ("adaptive-mirror", "patch_rc124_mirror.py", "Mirror: exact 50-card multiplicities"),
    ]
    completed = []
    for test, path, sig in tests:
        js = temp / (test + ".cjs")
        js.write_text(extract_existing_test(repo / path, sig), encoding="utf-8")
        subprocess.run(["node", str(js), str(root / "index.html")], check=True)
        completed.append(test)
    return {"label": label, "cache": cache, "save_namespace": prefix,
            "scripts": scripts, "tests_passed": completed,
            "m1_videos": len(videos)}

def write_json(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2, sort_keys=True) + "\n",
                    encoding="utf-8")

def snapshot(reference, output, repo):
    require(reference.is_dir(), "Reference directory does not exist")
    require(not output.exists(), "Output must be a new directory")
    for name in VARIANTS:
        require((reference / name / "index.html").is_file(), "Missing variant " + name)
    output.mkdir(parents=True)
    report = {"base_commit": BASE_COMMIT, "base_run": BASE_RUN,
              "base_artifact": BASE_ARTIFACT, "phase1_complete": False,
              "deployment_performed": False, "browser_tests_performed": False,
              "variants": {}}
    with tempfile.TemporaryDirectory() as td:
        tmp = Path(td)
        for name in VARIANTS:
            src, dst = reference / name, output / "snapshot" / name
            original = inventory(src)
            shutil.copytree(src, dst)
            copied = inventory(dst)
            require(original == copied, "Snapshot not byte-identical: " + name)
            check = check_variant(dst, name, repo, tmp)
            check.update({"file_count": len(copied),
                          "bytes": sum(x["bytes"] for x in copied.values()),
                          "byte_identical": True, "files": copied})
            report["variants"][name] = check
    write_json(output / "manifest.json", report)
    write_json(output / "validated-parameters.json", CONFIG)
    print("PASS: exact official and test snapshots; final HTML syntax, campaign and Mirror regressions.")
    print("No changes to gameplay, no deployment. Modularization and save rotation still pending.")

def rebuild(baseline, output):
    """Assemble from the snapshot only, without replaying historical patches."""
    require(not output.exists(), "Output must be a new directory")
    report = json.loads((baseline / "manifest.json").read_text(encoding="utf-8"))
    require(report["base_commit"] == BASE_COMMIT, "Wrong baseline commit")
    require(set(report["variants"]) == set(VARIANTS), "Wrong variant inventory")
    for name, metadata in report["variants"].items():
        src = baseline / "snapshot" / name
        require(inventory(src) == metadata["files"], "Baseline integrity failed: " + name)
        dst = output / name
        shutil.copytree(src, dst)
        require(inventory(dst) == metadata["files"], "Rebuild integrity failed: " + name)
    print("PASS: patch-free rebuild is byte-identical to both reference variants.")

if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    sub = p.add_subparsers(dest="action", required=True)
    s = sub.add_parser("snapshot")
    s.add_argument("--reference", type=Path, required=True)
    s.add_argument("--output", type=Path, required=True)
    s.add_argument("--repo", type=Path, default=Path("."))
    r = sub.add_parser("rebuild")
    r.add_argument("--baseline", type=Path, required=True)
    r.add_argument("--output", type=Path, required=True)
    a = p.parse_args()
    if a.action == "snapshot":
        snapshot(a.reference, a.output, a.repo)
    else:
        rebuild(a.baseline, a.output)
