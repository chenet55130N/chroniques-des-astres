from pathlib import Path
import sys, re, json, shutil, hashlib
root=Path(sys.argv[1])
assert root.name=="astralys-beta"
src=Path(__file__).parent
files={
"01_pioche.mp3":"529c5ea37a352072e5ac75ddb118fc9226dcd5fef9e658680dc06fdb18a6f962",
"02_pose.mp3":"a71cbcce4bb8e2e485c84168b259a84d11218a69e9a8b2511faf434664545b0e",
"03_invocation.mp3":"9e9d57f4ac53c8a3df767b3b07fb5f70e23b47e1eb22369736f5dd800c9644f8",
"04_attaque.mp3":"b8403efe8952268bec427322e59a31dc2d3cbe5e7ef729e91efe89d7a6770bb0",
"05_magie.mp3":"8236cfaca626ff25c23e082bd05d69bc92148e1bf116f611f6878d777268c878",
"06_blocage.mp3":"ee680503f4519c2ae10861a98cd4bc1be6e03fe72a5839a02f5213eadc22896c",
"07_destruction.mp3":"161090a1965f3fb0a1fca0d66400c808a8f08db222197dea09a69f5a89ab71f9",
"08_piege.mp3":"bb1124f01e6565c6d144cde0cf85f79c577ed2a224dd41ac683d171957109ecb",
"09_fusion.mp3":"2261fbfae20ade6c0040e6c813ff1b5760fd0f7ac1bdfa982646e9ed772f08cf",
"10_sacrifice.mp3":"d6d8de978e8a0204661bc81e85b3078f20bcbb17b3e84794b1adbf67e1b26c6a",
"11_pacte.mp3":"82548e952c3a47a043173f6a7fbe8f711e5c6082bdb3dd6639efcc487f8e3705",
"12_fragment.mp3":"57349084b7585226de2f9402038b1ae9f08fe2a36990e8c5d35725e3e06e783e",
"13_degats.mp3":"ea53b2bb88ffa9e3922d68d92be648efeaf0790b2d0a45aac229aef48a74211c",
"14_feu.mp3":"a41aeb5aeff1a38b0f30678b0c8739079cbc313738fcb54630efeae5478378bb",
"15_glace.mp3":"09485362332c5d70e65f6cb2796cc75355352d8735efc38a41c83c9e271291a9",
"16_foudre.mp3":"8e7d6cb760dfb62614575d1d998d97ac97e8ec858cca018d9b54ad09b2a5e0ac",
"17_tenebres.mp3":"7d3187995ec7c5418f936916a3dbae86a5a5208984d7c1461f14147d8dfe5b81",
"18_victoire.mp3":"fed31f12465bf842f2232832cac9d75eb737616fc7f9e6be45af082c6b116213",
"19_defaite.mp3":"f7eaa736ae156296353280a74e54ebe736fbd754968d76c73a9cb7c948659fca",
"20_accueil.mp3":"a9d3f7de3ebed213cce2b363d5eb828f91b9f1dcc49ab7fa19c61925830a435c",
"21_duel.mp3":"ba992fb31bbd3f3d0ff506659bd0ebaaa961b8c106bc627b8594ff12928a3628",
"22_critique.mp3":"bdca5b2ff364d1e960f1a0037d177524b085987d56334330fc56bc13c9637009",
"23_neantor.mp3":"de71e5f6622a17f952b418dce4cee0c9ea73a0a22c48c273075459c5cdf458d7"}
dest=root/"audio_rc11"
dest.mkdir(exist_ok=True)
for name,sha in files.items():
    p=src/"audio_rc11"/name
    assert hashlib.sha256(p.read_bytes()).hexdigest()==sha,name
    shutil.copyfile(p,dest/name)
p=root/"index.html";s=p.read_text()
def rep(a,b):
    global s
    assert s.count(a)==1,(a,s.count(a))
    s=s.replace(a,b,1)
s,count=re.subn(r"function sound\(freq=440,dur=\.1\)\{.*?catch\(e\)\{\}\}","function sound(freq=440,dur=.1){}",s,count=1,flags=re.S)
assert count==1 and "createOscillator()" not in s,"legacy oscillator still present"
rep("sound(e.kind==='battle'?155:e.kind==='fusion'?760:420,.16);","audio11Event(e);")
rep("kind:'battle',a:a.id,b:","kind:'battle',lost1,lost2,removed:(!g[s].mon[ai]||!!(d&&di!==null&&!o.mon[di])),removedDefender:!!(d&&di!==null&&!o.mon[di]),a:a.id,b:")
rep("if(!fxSpeed||!cinemaQueue.length){cinemaRunning=false;","if(!fxSpeed||!cinemaQueue.length){cinemaRunning=false;audio11FlushResult();")
# The RC10 build exposes the visual settings in both menus.
button='<button onclick="visualSettings()">Effets</button>'
assert s.count(button)==2,("visual settings menus",s.count(button))
s=s.replace(button,button+'<button onclick="audioSettings11()">Audio</button>')
assert "V11.0 RC10" in s
s=s.replace("V11.0 RC10","V11.0 RC11")
marker="\nrender();\n</script>"
rep(marker,"\n"+(src/"rc11_audio.js").read_text()+marker)
p.write_text(s)
sw=root/"sw.js";w=sw.read_text()
assert "v11-rc10-icon2" in w
w=w.replace("v11-rc10-icon2","v11-rc11-icon2-audio3")
marker="const known=new Set(FILES.map"
assert w.count(marker)==1
w=w.replace(marker,"FILES.push(..."+json.dumps(["./audio_rc11/"+name for name in files])+");\n"+marker)
sw.write_text(w)
print("RC11 : 23 MP3 V3 authentiques (SHA-256 vérifiés), interface audio et cache hors connexion.")
