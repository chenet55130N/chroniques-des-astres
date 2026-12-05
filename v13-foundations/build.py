#!/usr/bin/env python3
"""Build a non-publishable V13 candidate from the verified R4 TEST snapshot."""
import hashlib
import json
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parent
sys.path.insert(0, str(REPO / "v13-phase1"))
from baseline import BASE_COMMIT, inventory, require, extract_existing_test, write_json

PRIMARY = "v13phase1_astralys_alpha5_v1"
PREFIX = "astralys-v13-phase1-only-"
LABEL = "V13.0 · TEST FONDATIONS"
INTEGRATION = """/* Connect the backup module to the existing synchronous persistence path. */
(function () {
  'use strict';
  try {
    const manager = AstralysBackupV13.create(localStorage, 'v13phase1_astralys_alpha5_v1', value => !!validSaveB1(value));
    persist = manager.wrap(persist);
    Object.defineProperty(globalThis, 'astralysV13Backup', {value: manager, configurable: true});
  } catch (error) {
    console.warn('Astralys V13: backup rotation unavailable', error);
  }
})();
"""

def run(*args):
    subprocess.run(args, check=True)

def build(baseline, output):
    require(not output.exists(), "Use a fresh output directory")
    report = json.loads((baseline / "manifest.json").read_text())
    require(report["base_commit"] == BASE_COMMIT, "Unexpected base")
    source = baseline / "snapshot" / "astralys-rc12-test"
    require(inventory(source) == report["variants"]["astralys-rc12-test"]["files"],
            "Baseline integrity failed")
    shutil.copytree(source, output)
    html_path = output / "index.html"
    html = html_path.read_text(encoding="utf-8")
    require("RC12.5 · TEST R4" in html, "Wrong release")
    require("rc12preview_astralys_alpha5_v1" in html, "Wrong source namespace")
    html = html.replace("rc12preview_", "v13phase1_").replace("RC12.5 · TEST R4", LABEL)
    matches = list(re.finditer(r"<script(?:\s[^>]*)?>(.*?)</script>", html, re.S | re.I))
    require(bool(matches), "Missing script")
    main = max(matches, key=lambda m: len(m.group(1)))
    core = main.group(1)
    require("function " in core and "validSaveB1" in core and PRIMARY in core,
            "Unexpected game engine")
    require("document.currentScript" not in core and "document.write(" not in core,
            "Externalizing this script could change its behavior")
    tag = main.group(0).split(">", 1)[0]
    require(not re.search(r"\bsrc\s*=|\btype\s*=\s*['\"]module", tag, re.I),
            "Expected classic inline engine")
    modules = output / "v13"
    modules.mkdir()
    (modules / "core.js").write_text(core, encoding="utf-8")
    shutil.copyfile(HERE / "backup.js", modules / "backup.js")
    (modules / "backup-integrate.js").write_text(INTEGRATION, encoding="utf-8")
    replacement = (tag + ' src="./v13/core.js"></script>'
                   '<script src="./v13/backup.js"></script>'
                   '<script src="./v13/backup-integrate.js"></script>')
    html = html[:main.start()] + replacement + html[main.end():]
    html_path.write_text(html, encoding="utf-8")
    for js in output.rglob("*.js"):
        if js == modules / "core.js":
            continue
        raw = js.read_text(encoding="utf-8")
        new = raw.replace("rc12preview_", "v13phase1_")
        if new != raw:
            js.write_text(new, encoding="utf-8")
    sw_path = output / "sw.js"
    sw = sw_path.read_text(encoding="utf-8")
    require("astralys-rc12-preview-only-" in sw, "Missing test cache prefix")
    sw = sw.replace("astralys-rc12-preview-only-", PREFIX)
    sw = sw.replace("v11-rc125-sanctuaire-preview-4", "v13-phase1-foundations-1")
    file_list = re.search(r"const\s+FILES\s*=\s*(\[[\s\S]*?\]);", sw)
    require(file_list is not None, "Missing precache manifest")
    files = json.loads(file_list.group(1))
    for f in ("./v13/core.js", "./v13/backup.js", "./v13/backup-integrate.js"):
        if f not in files:
            files.append(f)
    sw = sw[:file_list.start(1)] + json.dumps(files, ensure_ascii=False) + sw[file_list.end(1):]
    sw_path.write_text(sw, encoding="utf-8")
    for f in files:
        require((output / f).is_file(), "Missing cached file: " + f)
    for js in (modules / "core.js", modules / "backup.js", modules / "backup-integrate.js", sw_path):
        run("node", "--check", str(js))
    require("rc12preview_" not in html and "rc12preview_" not in core, "Old TEST namespace")
    require(PREFIX in sw and "astralys-rc12-preview-only-" not in sw, "Cache isolation failed")
    # Reuse the exact final engine bytes for the old test harness, which expects inline JS.
    with tempfile.TemporaryDirectory() as td:
        temp = Path(td)
        harness = temp / "candidate.html"
        harness.write_text("<script>" + (modules / "core.js").read_text() + "</script>")
        tests = [
            ("campaign-36", "patch_rc125_campaign_progress.py", "PASS all 36 campaign progression states"),
            ("adaptive-mirror", "patch_rc124_mirror.py", "Mirror: exact 50-card multiplicities"),
        ]
        for test, path, sig in tests:
            js = temp / (test + ".cjs")
            js.write_text(extract_existing_test(REPO / path, sig))
            run("node", str(js), str(harness))
    run("node", str(HERE / "test-backup.cjs"), str(modules))
    current = inventory(output)
    old = report["variants"]["astralys-rc12-test"]["files"]
    changed = sorted(k for k in old if old[k] != current.get(k))
    added = sorted(set(current) - set(old))
    require(set(old) <= set(current), "Unexpected deleted file")
    require(all(k.endswith((".html", ".js")) for k in changed), "Unexpected asset changes")
    write_json(output.parent / "candidate-report.json", {
        "base_commit": BASE_COMMIT, "source": "RC12.5 R4 TEST",
        "status": "phase1-intermediate-not-for-deployment", "production_deployment": False,
        "changed_files": changed, "added_files": added,
        "file_count": len(current), "backup_limit": 3,
        "primary_save_key": PRIMARY, "cache_prefix": PREFIX,
        "validated": ["syntax", "precache-file-existence", "campaign-36", "adaptive-mirror", "backup-module", "backup-integration"],
        "pending": ["module split of core", "restore UI", "browser tests", "media optimization", "full regression"],
    })
    print("V13 intermediate: extracted engine, 3-backup module, isolated cache and save.")
    print("Changed:", changed, "Added:", added)
    print("No deployment. Candidate is not phase1-complete.")

if __name__ == "__main__":
    if len(sys.argv) != 3:
        raise SystemExit("usage: build.py BASELINE NEW_OUTPUT_DIRECTORY")
    build(Path(sys.argv[1]), Path(sys.argv[2]))
