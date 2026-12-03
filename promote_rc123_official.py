from pathlib import Path
import re,sys,tempfile,subprocess,shutil,hashlib
repo=Path.cwd()
site=Path(sys.argv[1])
official=site/'astralys-beta'
preview=site/'astralys-rc12-test'
base=(official/'index.html').read_text()
worker=(official/'sw.js').read_text()
assert 'RC12.1 · OFFICIELLE' in base and 'rc12preview_' not in base
assert 'astralys_alpha5_v1' in base and 'astralys_before_rc12_m1' in base
assert "const PREFIX='astralys-beta-local-'" in worker
assert 'RC12.3 · TEST R2' in (preview/'index.html').read_text()
assert 'rc12preview_astralys_alpha5_v1' in (preview/'index.html').read_text()
assert "const PREFIX='astralys-rc12-preview-only-'" in (preview/'sw.js').read_text()
def digest(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()
videos={str(p.relative_to(official)):digest(p) for p in (official/'prologue/media-m1').glob('*.mp4')}
assert len(videos)==8
# Replay exactly the tested patches on the official HTML and service worker.
# Only adapt revision labels and storage/cache namespaces, never game logic.
mapping={
    'rc12preview_astralys_alpha5_v1':'astralys_alpha5_v1',
    'rc12preview_astralys_controls_v122':'astralys_controls_v122',
    'RC12.1 · TEST M1':'RC12.1 · OFFICIELLE',
    'RC12.2 · TEST R3':'RC12.2 · OFFICIELLE',
    'V11.0 RC12.2 TEST R3':'V11.0 RC12.2',
    'RC12.3 · TEST R2':'RC12.3 · OFFICIELLE',
    'RC12.3 · TEST':'RC12.3 · OFFICIELLE',
    'V11.0 RC12.3 TEST R2':'V11.0 RC12.3',
    'V11.0 RC12.3 TEST':'V11.0 RC12.3',
    'v11-rc12-m1-preview-2':'v11-rc12-m1-official-2',
    'v11-rc12-gestures-preview-3':'v11-rc12-gestures-official-3',
    'v11-rc12-rules-preview-4':'v11-rc12-rules-official-4',
    'v11-rc12-rules-preview-5':'v11-rc12-rules-official-5',
    'rc122-gesture-test':'rc122-gesture-controls',
}
# The fusion patch needs a distinct intermediate official revision marker.
# Keep the intermediate R1 label until its final transformation.
mapping['RC12.3 · TEST']='RC12.3 · OFFICIELLE R1'
mapping['V11.0 RC12.3 TEST']='V11.0 RC12.3 R1'
pattern=re.compile('|'.join(re.escape(k) for k in sorted(mapping,key=len,reverse=True)))
with tempfile.TemporaryDirectory() as d:
    d=Path(d);stage=d/'official';stage.mkdir()
    (stage/'index.html').write_text(base);(stage/'sw.js').write_text(worker)
    for name in ['patch_rc122_duel_test.py','patch_rc123_rules_test.py','patch_rc123_fusion_ui.py']:
        src=(repo/name).read_text()
        adapted=pattern.sub(lambda m:mapping[m.group()],src)
        script=d/name;script.write_text(adapted)
        subprocess.run([sys.executable,str(script),str(stage)],check=True)
    s=(stage/'index.html').read_text();w=(stage/'sw.js').read_text()
    assert s.count('RC12.3 · OFFICIELLE')==1 and 'RC12.3 · OFFICIELLE R1' not in s
    assert 'V11.0 RC12.3 R1' not in s
    assert 'rc12preview_' not in s and 'astralys_alpha5_v1' in s
    assert 'astralys_before_rc12_m1' in s and "const KEY='astralys_controls_v122';" in s
    assert "const PREFIX='astralys-beta-local-'" in w and 'v11-rc12-rules-official-5' in w
    assert 'const ROTATION_THRESHOLD=45;' in s and 'hidden:!forced' in s
    assert 'rc122-gesture-controls' in s and 'fusion-actions123' in s
    assert "p.grave.filter(id=>cards[id]?.type==='monster'&&id!=='CEL_X01').length>=3" in s
    assert all(digest(official/name)==h for name,h in videos.items())
    # No assets or save data files are replaced.
    shutil.copyfile(stage/'index.html',official/'index.html')
    shutil.copyfile(stage/'sw.js',official/'sw.js')
assert 'RC12.3 · TEST R2' in (preview/'index.html').read_text()
print('RC12.3 OFFICIELLE: all three validated patches replayed; 8 videos unchanged; official and TEST storage/cache namespaces separate.')
