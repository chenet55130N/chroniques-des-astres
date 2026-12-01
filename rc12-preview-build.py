#!/usr/bin/env python3
"""Build a separate test preview from the already built RC11.5 site.
Run from repository root after the official site has been built, before Pages upload.
Never modify files in the official application directory.
"""
from pathlib import Path, PurePosixPath
import sys, hashlib, shutil, tempfile, zipfile, re
repo=Path.cwd()
site=Path(sys.argv[1] if len(sys.argv)>1 else 'site').resolve()
source=site/'astralys-beta'
target=site/'astralys-rc12-test'
expected='f784fbd7faaa8d5f77ad76ae1aa051f9282ef296c0415406d557233769ee1241'
parts=[repo/f'rc12-preview.part{i:02d}' for i in range(1,7)]
if not all(p.is_file() for p in parts):
    raise SystemExit('RC12 preview incomplete: six parts required; official deployment not modified.')
if not (source/'index.html').is_file() or 'V11.0 RC11.5' not in (source/'index.html').read_text():
    raise SystemExit('Expected RC11.5 source not found; preview not built.')
if target.exists():
    raise SystemExit('Target already exists; refusing to overwrite it.')
with tempfile.TemporaryDirectory() as td:
    temp=Path(td)/'overlay.zip';digest=hashlib.sha256()
    with temp.open('wb') as out:
        for p in parts:
            with p.open('rb') as f:
                for block in iter(lambda:f.read(1024*1024),b''):
                    out.write(block);digest.update(block)
    if digest.hexdigest()!=expected:raise SystemExit('Overlay checksum mismatch.')
    staging=Path(td)/'preview';shutil.copytree(source,staging)
    with zipfile.ZipFile(temp) as z:
        for member in z.infolist():
            path=PurePosixPath(member.filename)
            if path.is_absolute() or '..' in path.parts:raise SystemExit('Unsafe archive path.')
        z.extractall(staging)
    html=(staging/'index.html').read_text();sw=(staging/'sw.js').read_text()
    assert 'rc12preview_astralys_alpha5_v1' in html and "'astralys_alpha5_v1'" not in html
    assert "const PREFIX='astralys-rc12-preview-only-'" in sw
    refs=set(re.findall(r'"(\./[^"\n]+)"',sw));missing=[r for r in refs if not (staging/r).is_file()]
    if missing:raise SystemExit(f'Missing resources: {missing}')
    for i in range(1,6):assert (staging/f'prologue/media/{i:02d}.mp4').stat().st_size>100000
    shutil.copytree(staging,target)
print(f'RC12 preview assembled: {len(refs)} cached resources, 5 videos, independent storage. Official files untouched.')
