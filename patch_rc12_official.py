from pathlib import Path
import sys, hashlib, shutil, tempfile, json, re, subprocess
repo=Path.cwd()
site=Path(sys.argv[1])
preview=site/'astralys-rc12-test'; official=site/'astralys-beta'
parts=[repo/f'rc12-m1.part{i:02d}' for i in range(1,10)]
if not all(p.is_file() for p in parts):
    print('RC12 officielle en attente des neuf parties M1; version active inchangée.'); sys.exit(0)
expected=[(25139977,'1439b2a5ba57002bf64d6daa639a514dcbe7f003fa7febc95ef5b88f112910d1'),(34295854,'c4050b9972ae6dd3e0a8416629630bff0fdf58635fec228ac579d679dd0d41b4'),(14990730,'c37b80ab888ceeb5172ffea0fff5461e50440a648f9e1a36d830c4edefa2baf0'),(18323373,'29d540df83aa0f7b07fb5792cfc88511ccac1e9fa3872adb1bdd79d09536c659'),(27463293,'6620f5138dddd502eff08a3689b645072c4821cf862de6ca97de8a9d77edce20'),(35583349,'c94ea3fc4691f7cf7380bb12004cfed48fb1704b546bc769040831b09f686279'),(30768350,'9492443dc12df26f8945b9117c3df1274952cb80e3326f8967800feccff6ba0c'),(31491590,'be49f4b573551e24bc16cb59040c722b866bac307d3d0b2970f3b51c55a339a5')]
assert sum(p.stat().st_size for p in parts)==sum(n for n,h in expected)
assert all(p.stat().st_size==24500000 for p in parts[:-1]) and parts[-1].stat().st_size==22056516
assert 'RC12 · TEST R7' in (preview/'index.html').read_text() and (preview/'prologue/gardien-v7.webp').is_file()
assert 'astralys_alpha5_v1' in (official/'index.html').read_text()
def replace(s,a,b):
    if s.count(a)!=1: raise RuntimeError('Anchor mismatch: '+a[:120])
    return s.replace(a,b,1)
chapter_js=r'''
// RC12: chapter films unlock only through actual campaign progress.
PR12_VIDEOS[12]=6;PR12_VIDEOS[13]=7;PR12_VIDEOS[14]=8;
PR12_STAGES.push('Les échos de la Couronne','L’alignement des astres','La renaissance des astres');
PR12_TRANSCRIPTS[12]='Les huit fragments sont réunis, mais leur union reste dangereuse sans les quatre sceaux. Les Souverains célestes les protègent. Adapte ton deck aux forces de chaque royaume.';
PR12_TRANSCRIPTS[13]='Les sceaux répondent à l’appel des fragments. Néantor s’éveille. Orévan t’invite à perfectionner ta stratégie avant le dernier affrontement.';
PR12_TRANSCRIPTS[14]='Néantor est vaincu. La Couronne retrouve sa lumière et l’équilibre des cinq royaumes est rétabli. Orévan te remercie. La légende s’achève, ton aventure continue.';
function pr12ChapterReached(n){if(pendingMigrationB1)return false;switch(Number(n)){case 12:return state11().fragments===255;case 13:return celUnion();case 14:return celState().final===true;default:return false;}}
function pr12ChapterSeen(){if(!Array.isArray(save.chapterCinema12))save.chapterCinema12=[12,13,14].filter(pr12ChapterReached);return save.chapterCinema12;}
const pr12ChapterValidOld=validSaveB1;validSaveB1=function(p){let a=p?.chapterCinema12;return (a===undefined||Array.isArray(a)&&a.length<=3&&new Set(a).size===a.length&&a.every(n=>[12,13,14].includes(n)))&&pr12ChapterValidOld(p);};
const pr12ChapterOpenOld=pr12OpenVideo;pr12OpenVideo=function(stage,replay=false){stage=Number(stage);if(stage>=12){if(!pr12ChapterReached(stage))return false;return pr12ChapterOpenOld(stage,true);}return pr12ChapterOpenOld(stage,replay);};
const pr12ChapterDoneOld=pr12VideoDone;pr12VideoDone=function(){const n=pr12Video?.stage;if(n>=12&&pr12ChapterReached(n)){let a=pr12ChapterSeen();if(!a.includes(n)){a.push(n);persist();}}return pr12ChapterDoneOld();};
const pr12ChapterGoOld=go;go=function(s){const r=pr12ChapterGoOld(s);if(s==='campaign'&&screen==='campaign'&&!modalOpen&&(!game||game.over)&&!pendingMigrationB1&&pr12State().stage===12){let seen=pr12ChapterSeen(),n=[12,13,14].find(n=>pr12ChapterReached(n)&&!seen.includes(n));if(n!==undefined)pr12OpenVideo(n,true);}return r;};
if(!pendingMigrationB1)pr12ChapterSeen();
'''
transcripts=json.loads((repo/'rc12-m1-transcripts.json').read_text())
assert set(transcripts)=={'12','13','14'} and all(isinstance(t,str) and len(t)>500 for t in transcripts.values())
for n in (12,13,14):
    chapter_js=re.sub(r'PR12_TRANSCRIPTS\['+str(n)+r'\]=.*?;\n',lambda _:f'PR12_TRANSCRIPTS[{n}]='+json.dumps(transcripts[str(n)],ensure_ascii=False)+';\n',chapter_js,count=1)
with tempfile.TemporaryDirectory() as td:
    td=Path(td); stream=td/'stream.bin'
    with stream.open('wb') as out:
        for part in parts:
            with part.open('rb') as f:shutil.copyfileobj(f,out)
    media=td/'media-m1';media.mkdir()
    with stream.open('rb') as f:
        for i,(size,digest) in enumerate(expected,1):
            b=f.read(size);assert len(b)==size and hashlib.sha256(b).hexdigest()==digest,f'MP4 {i:02d} checksum mismatch'
            (media/f'{i:02d}.mp4').write_bytes(b)
        assert not f.read(1)
    s=(preview/'index.html').read_text();sw=(preview/'sw.js').read_text()
    s=replace(s,'./prologue/media/'+chr(36)+'{num}.mp4','./prologue/media-m1/'+chr(36)+'{num}.mp4')
    s=replace(s,'Object.keys(PR12_VIDEOS).map(s=>','Object.keys(PR12_VIDEOS).filter(s=>Number(s)<12||pr12ChapterReached(Number(s))).map(s=>')
    s=replace(s,'// Repair ownership after early legacy normalization.',chapter_js+'\n// Repair ownership after early legacy normalization.')
    s=replace(s,'RC12 · TEST R7</div>','RC12 · TEST M1</div>')
    sw=replace(sw,'v11-rc12-prologue-preview-7','v11-rc12-m1-preview-1')
    prod=s.replace('rc12preview_','')
    prod=replace(prod,"try{const raw=localStorage.getItem('astralys_alpha5_v1');", "try{const backup=localStorage.getItem('astralys_alpha5_v1');if(backup&&!localStorage.getItem('astralys_before_rc12_m1'))localStorage.setItem('astralys_before_rc12_m1',backup);}catch(e){}\ntry{const raw=localStorage.getItem('astralys_alpha5_v1');")
    prod=replace(prod,'aria-label="Version de test"','aria-label="Version officielle"')
    prod=replace(prod,'RC12 · TEST M1</div>','RC12 · OFFICIELLE</div>')
    prod=prod.replace('V11.0 RC12 · Prologue','V11.0 RC12')
    prod_sw=replace(sw,"const PREFIX='astralys-rc12-preview-only-'","const PREFIX='astralys-beta-local-'")
    prod_sw=replace(prod_sw,'v11-rc12-m1-preview-1','v11-rc12-m1-official-1')
    assert 'rc12preview_' not in prod and 'astralys_alpha5_v1' in prod and 'astralys_before_rc12_m1' in prod
    assert 'rc12preview_astralys_alpha5_v1' in s and 'astralys-rc12-preview-only-' in sw
    for label,html,worker in [('test',s,sw),('official',prod,prod_sw)]:
        scripts=re.findall(r'<script(?:\s[^>]*)?>(.*?)</script>',html,re.S)
        for j,script in enumerate(scripts):
            if not script.strip():continue
            check=td/f'{label}-{j}.js';check.write_text(script);subprocess.run(['node','--check',str(check)],check=True)
        check=td/f'{label}-sw.js';check.write_text(worker);subprocess.run(['node','--check',str(check)],check=True)
    shutil.copytree(media,preview/'prologue/media-m1',dirs_exist_ok=True)
    shutil.rmtree(preview/'prologue/media',ignore_errors=True)
    (preview/'index.html').write_text(s);(preview/'sw.js').write_text(sw)
    staging=td/'official';shutil.copytree(preview,staging)
    (staging/'index.html').write_text(prod);(staging/'sw.js').write_text(prod_sw)
    for name in ['manifest.webmanifest','manifest-astralys-icon2.webmanifest']:
        p=staging/name;obj=json.loads(p.read_text());obj['name']='Astralys — La Couronne brisée';obj['short_name']='Astralys';p.write_text(json.dumps(obj,ensure_ascii=False,indent=2))
    refs=set(re.findall(r'"(\./[^"\n]+)"',prod_sw));assert all((staging/r).is_file() for r in refs)
    for i,(_,digest) in enumerate(expected,1):assert hashlib.sha256((staging/f'prologue/media-m1/{i:02d}.mp4').read_bytes()).hexdigest()==digest
    shutil.rmtree(official);shutil.copytree(staging,official)
print('RC12 OFFICIELLE: 8 MP4 M1 checksums verified, isolated test, official legacy save keys preserved, chapters unlocked by campaign progression.')
