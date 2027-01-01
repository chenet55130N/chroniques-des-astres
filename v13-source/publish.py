#!/usr/bin/env python3
"""Build the authorized V14 official site from the already-tested consolidated source.

R4 remains immutable. Production uses a new namespace seeded once from the previous
official save (never from the preview). Legacy save and settings are never overwritten.
"""
import json,re,shutil,subprocess,sys
from pathlib import Path
from build import build,check_reference,inventory,require,sha256
ROOT=Path(__file__).resolve().parent
OLD="astralys_alpha5_v1"
NEW="v14official_astralys_alpha5_v1"
TEST_PREFIX="v13phase1_"
PROD_PREFIX="v14official_"
BOOTSTRAP=r"""
/* Official V14 migration: preserve the entire previous save before loading the engine. */
(function(){
  const old='astralys_alpha5_v1',target='v14official_astralys_alpha5_v1';
  try {
    const source=localStorage.getItem(old);
    if(localStorage.getItem(target)===null&&source!==null){
      const value=JSON.parse(source);
      if(!value||!Array.isArray(value.deck)||!value.owned||typeof value.owned!=='object')throw Error('Sauvegarde RC12 invalide');
      localStorage.setItem(target,source);
      if(localStorage.getItem(target)!==source)throw Error('Copie non confirmée');
    }
    for(const k of ['astralys_fx_speed','astralys_audio_rc11','astralys_arena_quality_v1','astralys_controls_v122','chroniques_astres_v1']){
      const dest='v14official_'+k,raw=localStorage.getItem(k);
      if(raw!==null&&localStorage.getItem(dest)===null)localStorage.setItem(dest,raw);
    }
  }catch(e){
    document.body.innerHTML='<main style="padding:24px;color:#fff"><h1>Migration Astralys interrompue</h1><p>La sauvegarde d’origine n’a pas été modifiée. Vérifie que le stockage du navigateur est disponible, puis recharge le jeu. Ne réinitialise pas ta progression.</p><button onclick="location.reload()">Réessayer</button></main>';
    throw e;
  }
})();
"""
def materialize_online(dest):
    """Reuse the solo rendering modules without loading the solo engine in the lobby."""
    duel=dest/"duel"
    cine=dest/"v13/presentation/cinema"
    parts=[(cine/n).read_text(encoding="utf-8") for n in ("timing.js","render.js","celestial18.js","harmony183.js")]
    parts.append((duel/"cinema-adapter.js").read_text(encoding="utf-8"))
    (duel/"cinematics.js").write_text("const AstralysDuelEffects=(()=>{\n"+"\n;\n".join(parts)+"\n})();",encoding="utf-8")
    ref=ROOT.parent/"multiplayer/engine.cjs"
    catalogue=subprocess.check_output(["node","-e","process.stdout.write(JSON.stringify(require(process.argv[1]).powerCatalogue()))",str(ref)],encoding="utf-8")
    powers=duel/"power-view.js"
    powers.write_text("const AstralysDuelPowerData="+catalogue+";\n"+powers.read_text(encoding="utf-8"),encoding="utf-8")
    keys={"choc125-test","choc125-preview-test","sanctuaire125","premium15-cinema","official152-cinema-fix"}
    html=(dest/"index.html").read_text(encoding="utf-8")
    rules={key:css for key,css in re.findall(r'<style id="([^"]+)">(.*?)</style>',html,re.S) if key in keys}
    require(set(rules)==keys,"Missing solo cinematic stylesheet")
    css="\n".join(rules.values()).replace("url(\"./assets/","url(\"../assets/").replace("url('./assets/","url('../assets/")
    (duel/"solo-cine.css").write_text(css,encoding="utf-8")

def official(dest):
    build(dest)
    materialize_online(dest)
    before=inventory(dest)
    # Content-address artwork URLs so updated images bypass older browser/PWA caches.
    art_versions={"./"+p.relative_to(dest).as_posix():sha256(p)[:12] for directory in (dest/"art",dest/"celestial/cards") for p in sorted(directory.glob("*.webp"))}
    special_art=("V11X0","V11E0","V11H0","V11X1","V11E1")
    for card in special_art:
        p=dest/"assets"/(card+".webp")
        require(p.is_file(),"Missing special fusion artwork: "+card)
        art_versions["./"+p.relative_to(dest).as_posix()]=sha256(p)[:12]
    art_json=json.dumps(art_versions,separators=(",",":"))
    for p in [dest/"index.html",*sorted((dest/"v13").rglob("*.js"))]:
        s=p.read_text(encoding="utf-8")
        s=s.replace(TEST_PREFIX,PROD_PREFIX)
        if p.name=="index.html":
            require(s.count("V18.3 · TEST HARMONISATION")==1,"Version marker mismatch")
            s=s.replace("V18.3 · TEST HARMONISATION","V18.3 · OFFICIELLE").replace('aria-label="Version de test"','aria-label="Version officielle"').replace("TEST RC12 — Astralys","Astralys")
            marker='<script src="./v13/presentation/campaign/trial-ui.js"></script>'
            require(s.count(marker)==1,"Boot completion marker missing")
            s=s.replace(marker,marker+'<script>v14Booting=false;</script>')
        if p.name=="core.js":
            require(s.lstrip("\ufeff\n\r\t ").startswith("'use strict';"),"Unexpected core header")
            s=s.replace("'use strict';","'use strict';\nlet v14Booting=true;\n"+BOOTSTRAP,1)
            acquisition="if(stockRC2(c.id)>(previousStockRC2[c.id]||0))save.acquiredRC2[c.id]=Date.now();"
            require(s.count(acquisition)==1,"Acquisition tracking anchor missing")
            s=s.replace(acquisition,"if(stockRC2(c.id)>(previousStockRC2[c.id]||0)&&(!v14Booting||!Object.hasOwn(save.acquiredRC2,c.id)))save.acquiredRC2[c.id]=Date.now();")
            s=s.replace("V11.0 RC12.4 TEST R2","V18.3").replace("Version de test public.","Version officielle V18.3.")
            entry='onclick="openFriendlyDuel()" aria-label="Multijoueur en ligne"'
            require(s.count(entry)==1,"Illustrated online entry point is missing")
            handoff="  try { sessionStorage.setItem('astralys.duel.active-deck', JSON.stringify(save.deck)); } catch {}\n"
            require(s.count(handoff)==1,"Unexpected online navigation source")
            s=s.replace(handoff,"",1)
            # Wrap the final art resolver after all game adapters and before initial render.
            prefix,marker,suffix=s.rpartition("\nrender();")
            require(bool(marker) and not suffix.strip(),"Final render anchor missing")
            s=prefix+"\nconst officialArtVersions="+art_json+";\nconst officialArtBase=art;\nart=function(c){const url=officialArtBase(c),v=officialArtVersions[url];return v?url+'?v='+v:url;};"+marker+suffix

        p.write_text(s,encoding="utf-8")
    # Older installed apps may still answer unversioned script requests from their
    # old cache while the new worker downloads. Use content-specific URLs so the
    # current HTML boots correctly on the first online navigation.
    versioned=[]
    index=dest/"index.html"
    html=index.read_text(encoding="utf-8")
    for path in ("v13/domain/combat/fusion-lab.js","v13/presentation/combat/fusion-lab-ui.js","v13/domain/profile/player.js","v13/presentation/home/profile-ui.js","v13/domain/combat/field-fusion.js","v13/presentation/combat/field-fusion-ui.js","v13/domain/campaign/tournament.js","v13/presentation/campaign/tournament-ui.js","v13/presentation/economy/recycling-ui.js","v13/domain/ai/personalities.js","v13/presentation/home/dashboard.js","v13/domain/decks/performance.js","v13/presentation/decks/performance-ui.js","v13/domain/combat/duel-report.js","v13/presentation/combat/duel-report-ui.js","v13/domain/ai/deck-balance.js","v13/infrastructure/storage/duel-checkpoint.js","v13/core.js","v13/presentation/cinema/render.js","v13/presentation/cinema/harmony183.js","v13/domain/combat/rules.js","v13/presentation/combat/preview.js","v13/domain/campaign/trials.js","v13/domain/campaign/trial-decks.js","v13/domain/campaign/trial-runtime.js","v13/presentation/campaign/trial-ui.js","v13/domain/combat/history.js","v13/presentation/combat/history-ui.js","v13/presentation/campaign/route-ui.js","v13/domain/decks/analyzer.js","v13/presentation/decks/manager.js","v13/domain/economy/packs.js"):
        url="./"+path
        tag='src="'+url+'"'
        require(html.count(tag)==1,"Missing official script "+url)
        fresh=url+"?v="+sha256(dest/path)[:12]
        html=html.replace(tag,'src="'+fresh+'"',1)
        versioned.append(fresh)
    index.write_text(html,encoding="utf-8")

    sw=dest/"sw.js"
    s=sw.read_text(encoding="utf-8")
    require("astralys-v13-phase1-only-" in s,"Missing cache prefix")
    s=s.replace("astralys-v13-phase1-only-","astralys-beta-local-").replace("v18-endgame-ramp-test-1","v18-official-classic-art-hd-55-final")
    files=["./assets/profile-portraits.webp","./assets/duel-jcj.svg","./duel/arena.css?v=3","./duel/power-view.js?v=2","./duel/arena-view.js?v=power1","./duel/solo-cine.css?v=1",
        "./duel/pose-cine.css?v=1","./duel/cinematics.js?v=3","./duel/touch.css?v=online1",
        "./v13/domain/ai/deck-balance.js?v=starter1","./duel/deck-source.js?v=online2","./duel/touch.js?v=online1","./duel/client.js?v=profile1","./duel/guide.js?v=2"]
    anchor="const known=new Set"
    require(s.count(anchor)==1,"PWA cache anchor missing")
    s=s.replace(anchor,"FILES.push(..."+json.dumps(files+versioned)+");\n"+anchor,1)
    # Cache the versioned network response under its canonical URL only (no duplicate image storage).
    version_helpers="const artworkVersions="+art_json+";\n"+r"""const artworkURL=f=>{const u=new URL(f,self.registration.scope);u.searchParams.set('v',artworkVersions[f]);return u.href;};
const revisionPaths=new Map(Object.keys(artworkVersions).map(f=>[artworkURL(f),new URL(f,self.registration.scope).href]));
"""
    s=s.replace("const known=new Set",version_helpers+"const known=new Set",1)
    old_install="for(let i=0;i<FILES.length;i+=25){await c.addAll(FILES.slice(i,i+25));}"
    require(s.count(old_install)==1,"PWA install anchor missing")
    s=s.replace(old_install,r"""for(let i=0;i<FILES.length;i+=25){
 const batch=FILES.slice(i,i+25),plain=batch.filter(f=>!Object.hasOwn(artworkVersions,f)),images=batch.filter(f=>Object.hasOwn(artworkVersions,f));
 if(plain.length)await c.addAll(plain);
 await Promise.all(images.map(async f=>{
  const response=await fetch(artworkURL(f));
  if(!response.ok)throw Error('Artwork unavailable: '+f);
  await c.put(new URL(f,self.registration.scope).href,response);
 }));
}""",1)
    old_fetch="if(known.has(u.href))e.respondWith((async()=>{const c=await caches.open(CACHE);return await c.match(e.request)||fetch(e.request);})());"
    require(s.count(old_fetch)==1,"PWA fetch anchor missing")
    s=s.replace(old_fetch,"if(known.has(u.href)||revisionPaths.has(u.href))e.respondWith((async()=>{const c=await caches.open(CACHE);return await c.match(revisionPaths.get(u.href)||e.request)||fetch(e.request);})());",1)
    sw.write_text(s,encoding="utf-8")
    for p in dest.glob("*.webmanifest"):
        data=json.loads(p.read_text(encoding="utf-8"))
        data["name"]="Astralys — La Couronne brisée";data["short_name"]="Astralys"
        p.write_text(json.dumps(data,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    for p in dest.rglob("*.js"):subprocess.run(["node","--check",str(p)],check=True)
    after=inventory(dest)
    require(set(before)==set(after),"Production changed file inventory")
    for name in before:
        if name=="index.html" or name=="sw.js" or name.endswith(".webmanifest") or name.startswith("v13/"):continue
        require(before[name]==after[name],"Unexpected asset modification "+name)
    require(NEW in (dest/"v13/core.js").read_text(),"Production key missing")
    require(not any(TEST_PREFIX in p.read_text(encoding="utf-8") for p in [dest/"index.html",*(dest/"v13").rglob("*.js")]),"Test namespace leaked")
    print("PASS official V14 conversion: identical game assets, independent official storage, R4 seed and stable PWA identity.")
if __name__=="__main__":
    site=Path(sys.argv[1]).resolve()
    check_reference()
    require(site.is_dir(),"Missing root site")
    official(site/"astralys-beta")
    shutil.copytree(ROOT/"reference-r4/snapshot/astralys-rc12-test",site/"astralys-rc12-test")
    print("PASS retained R4 preview and published-game path.")

