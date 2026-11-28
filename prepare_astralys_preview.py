import json, hashlib, sys, zipfile
from pathlib import Path, PurePosixPath
site=Path(sys.argv[1]); package=Path(sys.argv[2]); target=site/'astralys-beta'
assert site.is_dir() and not target.exists()
def digest(data): return hashlib.sha256(data).hexdigest()
with zipfile.ZipFile(package) as z:
    manifest=json.loads(z.read('sha256.json'))
    assert len(manifest)==610 and len(set(z.namelist()))==len(z.namelist())
    assert 'index.html' in manifest and 'sw.js' in manifest and 'manifest.webmanifest' in manifest
    names=set(z.namelist()); assert names-{'sha256.json'} <= {'overlay/'+p for p in manifest}
    target.mkdir()
    for name,expected in manifest.items():
        p=PurePosixPath(name)
        assert not p.is_absolute() and '..' not in p.parts and '\\' not in name and p.as_posix()==name
        assert name not in ('sha256.json',) and p.parts[0]!='astralys-beta'
        overlay='overlay/'+name
        data=z.read(overlay) if overlay in names else (site/name).read_bytes()
        assert digest(data)==expected, f'Hash mismatch: {name}'
        out=target/name; out.parent.mkdir(parents=True,exist_ok=True); out.write_bytes(data)
    assert len(list(p for p in target.rglob('*') if p.is_file()))==len(manifest)
print(f'Astralys RC1 : {len(manifest)} verified files in {target}')
