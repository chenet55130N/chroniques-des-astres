from pathlib import Path
import sys
root=Path(sys.argv[1])
p=root/'index.html'; s=p.read_text()
def replace(a,b):
    global s
    if s.count(a)!=1: raise SystemExit('RC12 fullscreen patch anchor mismatch: '+a[:90])
    s=s.replace(a,b,1)
css="""
<style id="pr12-fullscreen-v2">
#overlay:has(.pr12videoBox)>.overlay{position:fixed;inset:0;padding:0;display:block;background:#000;backdrop-filter:none;z-index:1000000}
#overlay:has(.pr12videoBox)>.overlay>.modal{width:100%;height:100vh;height:100dvh;max-width:none;max-height:none;box-sizing:border-box;border:0;border-radius:0;padding:0;background:#000;box-shadow:none;display:block;overflow:hidden}
#overlay:fullscreen{width:100%;height:100%;background:#000}
.pr12videoBox{box-sizing:border-box;width:100%;height:100%;display:flex;flex-direction:column;gap:4px;padding:max(5px,env(safe-area-inset-top)) max(8px,env(safe-area-inset-right)) max(5px,env(safe-area-inset-bottom)) max(8px,env(safe-area-inset-left));overflow:hidden}
.pr12videoBox h2{flex:none;font-size:clamp(15px,3.8vw,25px);line-height:1.15;margin:3px 0;color:#ffe1a1}
.pr12videoBox video{display:block;flex:1 1 0;min-height:0;max-height:none;width:100%;height:0;object-fit:contain;background:#000;border:0;border-radius:0}
.pr12videoBox #pr12err{flex:none;font-size:12px;margin:0;text-align:center;line-height:1.2}
.pr12videoBox details{flex:none;max-height:24dvh;overflow:auto;font-size:12px}
.pr12videoBox .choices{flex:none;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px}
.pr12videoBox .choices button{min-height:40px;padding:5px;font-size:12px;line-height:1.15}
@media(max-width:500px){.pr12videoBox .choices{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-height:500px) and (orientation:landscape){.pr12videoBox h2{font-size:14px;margin:0}.pr12videoBox .choices button{min-height:30px;font-size:11px}.pr12videoBox{gap:2px}.pr12videoBox #pr12err,.pr12videoBox details{font-size:10px}}
</style>
"""
replace('</style></head>', '</style>'+css+'</head>')
replace('let pr12Video=null,pr12Voice=null;', '''let pr12Video=null,pr12Voice=null;
function pr12Fullscreen(){const host=$('overlay');if(!host||document.fullscreenElement===host)return;try{const p=host.requestFullscreen?.();p?.catch?.(()=>{});}catch(e){}}
function pr12ExitFullscreen(){if(document.fullscreenElement!==$('overlay')||!document.fullscreenElement)return;try{const p=document.exitFullscreen?.();p?.catch?.(()=>{});}catch(e){}}
function pr12ToggleVideo(){const v=$('pr12video');if(!v)return;try{if(v.paused){const p=v.play();p?.catch?.(()=>{});}else v.pause();}catch(e){}}''')
replace('pr12Video=null;}const r=pr12CloseOld(...args);','pr12Video=null;if(args[0]!==true)pr12ExitFullscreen();}const r=pr12CloseOld(...args);')
replace('game&&!game.over)return false;closeModal();pr12Video={stage,replay};','game&&!game.over)return false;closeModal(true);pr12Video={stage,replay};')
replace('<p id="pr12err" class="muted">Si la vidéo ne démarre pas, utilise Lecture.</p>','<p id="pr12err" class="muted" aria-live="polite"></p>')
replace('<div class="choices"><button onclick="closeModal()">Fermer / reprendre plus tard</button><button class="primary" onclick="pr12VideoDone()">','<div class="choices"><button onclick="pr12ToggleVideo()">Lecture / pause</button><button onclick="pr12Fullscreen()">Plein écran</button><button onclick="closeModal()">Reprendre plus tard</button><button class="primary" onclick="pr12VideoDone()">')
replace("const q=v?.play?.();q?.catch?.(()=>{});}catch(e){}return true;}\nfunction pr12VideoError", "const q=v?.play?.();q?.catch?.(()=>{const el=$('pr12err');if(el)el.textContent='Appuie sur Lecture pour démarrer.';});pr12Fullscreen();}catch(e){}return true;}\nfunction pr12VideoError")
replace('const {stage,replay}=pr12Video;closeModal();if(replay)return true;','const {stage,replay}=pr12Video;closeModal(!replay&&stage<2&&pr12State().stage===stage);if(replay)return true;')
p.write_text(s)
sw=root/'sw.js'; js=sw.read_text()
old="v11-rc12-prologue-preview-1"
assert js.count(old)==1
sw.write_text(js.replace(old,"v11-rc12-prologue-preview-2"))
# Assert no change to the preview's save key or official cache namespace.
assert 'rc12preview_astralys_alpha5_v1' in s
assert "const PREFIX='astralys-rc12-preview-only-'" in js
print('RC12 TEST: cinema viewport, native fullscreen with fallback, playback controls and isolated cache v2.')
