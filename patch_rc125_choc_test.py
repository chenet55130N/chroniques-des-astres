from pathlib import Path
import sys,re,tempfile,subprocess
root=Path(sys.argv[1]);p=root/'index.html';sw=root/'sw.js'
s=p.read_text();w=sw.read_text()
official=root.name=='astralys-beta'
assert official or root.name=='astralys-rc12-test'
assert ('rc12preview_astralys_alpha5_v1' in s)==(not official)
label='RC12.4 · OFFICIELLE R3' if official else 'RC12.4 · TEST R3'
new_label='RC12.5 · OFFICIELLE CHOC ASTRAL' if official else 'RC12.5 · TEST CHOC ASTRAL'
cache='v11-rc12-rules-official-15' if official else 'v11-rc12-rules-preview-15'
assert s.count(label)==1 and w.count(cache)==1
helper=r'''/* RC12.5 visual trial: use the existing battle event, never alter rules or queue. */
function choc125Body(e){
 const hasTarget=!!(e.b&&cards[e.b]),attacker=cards[e.a];
 const enemy=e.side==='e',opponent=enemy?'p':'e';
 const role=(side)=>side==='p'?'Ton jeu':name('e');
 const badge=(id,label,power,kind,side,cls)=>'<div class="choc125rail '+cls+'"><div class="choc125thumb">'+(id?fxImage(id):'<span aria-hidden="true">✦</span>')+'</div><div class="choc125label"><small>'+esc(role(side))+' · '+label+'</small><strong>'+esc(id&&cards[id]?cards[id].name:e.target||role(side))+'</strong></div><div class="choc125stat"><small>'+kind+'</small><b>'+esc(String(power))+'</b></div></div>';
 const attack=badge(e.a,'Attaquant',e.ap,'ATK',e.side,'attack');
 const guard=badge(hasTarget?e.b:null,hasTarget?'Cible':'Attaque directe',hasTarget?e.dp:'PV',hasTarget?(e.stance==='DEF'?'DEF':'ATK'):'CIBLE',opponent,'guard');
 return '<section class="choc125scene'+(hasTarget?'':' direct')+'">'+(enemy?attack:guard)+'<div class="choc125stage"><div class="choc125stars" aria-hidden="true"></div><div class="choc125portrait left">'+fxImage(e.a)+'</div><div class="choc125portrait right">'+(hasTarget?fxImage(e.b):'<div class="choc125direct"><i></i><b>✧</b><span>POINTS DE VIE</span></div>')+'</div><div class="choc125energy" aria-hidden="true"><i></i><i></i><i></i><span>✦</span></div><div class="choc125beam" aria-hidden="true"></div><div class="choc125vs">'+(hasTarget?'CHOC ASTRAL':'ATTAQUE DIRECTE')+'</div></div>'+(enemy?guard:attack)+'</section>';
}
'''
css=r'''<style id="choc125-test">
.cine-screen.choc125{--gold125:#efd39a;--blue125:#79d9ff;--warm125:#ffb16e;background:radial-gradient(ellipse at 50% 48%,#462d68 0%,#151b3d 45%,#050916 82%);padding:clamp(8px,2.4vw,25px);gap:clamp(5px,1.3vh,12px);grid-template-rows:auto auto minmax(0,1fr) auto}
.cine-screen.choc125:before{opacity:.34}
.choc125 .cine-top{max-width:980px;width:100%;margin:auto;box-sizing:border-box}
.choc125 .cine-top span{font:700 clamp(12px,2.4vw,18px) Georgia,serif;letter-spacing:3px}
.choc125 .cine-title{font:700 clamp(21px,5.1vw,38px) Georgia,serif;letter-spacing:1.6px;text-shadow:0 2px 6px #000,0 0 22px #efc178}
.choc125scene{z-index:2;display:grid;grid-template-rows:auto minmax(0,1fr) auto;gap:7px;width:min(100%,980px);height:100%;min-height:0;margin:auto;box-sizing:border-box}
.choc125rail{display:grid;grid-template-columns:clamp(34px,10vw,62px) minmax(0,1fr) auto;align-items:center;gap:9px;min-width:0;padding:5px 8px;border:1px solid #977447;border-radius:10px;background:linear-gradient(110deg,#141c35f5,#0b0e1bec);box-shadow:0 3px 12px #0007;color:#fff4db;position:relative;overflow:hidden}
.choc125rail.attack{border-color:var(--blue125);box-shadow:0 0 12px #69c9ff36}
.choc125rail.guard{border-color:var(--warm125);box-shadow:0 0 12px #ffae6330}
.choc125thumb{width:100%;aspect-ratio:1;display:grid;place-items:center;overflow:hidden;border:1px solid #dcbf80;border-radius:5px;background:#282240}
.choc125thumb .cine-art{width:100%;height:100%;object-fit:cover;box-shadow:none;border:0}
.choc125thumb span{font-size:28px;color:var(--gold125)}
.choc125label{display:grid;gap:3px;min-width:0}
.choc125label small,.choc125stat small{font:600 clamp(9px,2.6vw,12px) system-ui;color:#c5cce2}
.choc125label strong{font:700 clamp(11px,3.2vw,17px)/1.15 Georgia,serif;color:#fce4b7;overflow-wrap:anywhere}
.choc125stat{display:grid;text-align:right;gap:1px;padding:3px 5px}
.choc125stat b{font:800 clamp(18px,5.3vw,31px)/1 system-ui;font-variant-numeric:tabular-nums;color:#fff}
.choc125stage{position:relative;isolation:isolate;overflow:hidden;min-height:0;border:1px solid #ceab6d88;border-radius:12px;background:radial-gradient(ellipse at 50% 50%,#b4a1f845,transparent 58%),linear-gradient(120deg,#162d54,#28173f 50%,#482634);box-shadow:inset 0 0 25px #080915,0 3px 18px #0008}
.choc125stars{position:absolute;inset:0;z-index:-1;background:radial-gradient(circle at 7% 15%,#fff 0 1px,transparent 2px),radial-gradient(circle at 66% 30%,#ffdca4 0 1px,transparent 2px),radial-gradient(circle at 31% 73%,#bce3ff 0 1px,transparent 2px);background-size:67px 79px,89px 101px,113px 97px;opacity:.5}
.choc125portrait{position:absolute;top:0;bottom:0;width:63%;overflow:hidden;display:grid;place-items:center;will-change:transform;animation-duration:var(--duration);animation-timing-function:ease-in-out;animation-fill-mode:both}
.choc125portrait.left{left:0;clip-path:polygon(0 0,100% 0,73% 100%,0 100%);animation-name:choc125left}
.choc125portrait.right{right:0;clip-path:polygon(27% 0,100% 0,100% 100%,0 100%);animation-name:choc125right}
.choc125portrait .cine-art{width:100%;height:100%;max-width:none;max-height:none;object-fit:cover;object-position:center;border:0;box-shadow:none}
.choc125portrait:after{content:'';position:absolute;inset:0;pointer-events:none;background:linear-gradient(0deg,#070919a8,transparent 26%,transparent 77%,#10102144)}
.choc125portrait.left:after{background:linear-gradient(105deg,transparent 58%,#83cbff55 86%,#d1e8ff98)}
.choc125portrait.right:after{background:linear-gradient(285deg,transparent 58%,#ff8e4d44 86%,#ffe8a6aa)}
.choc125energy{position:absolute;z-index:2;left:50%;top:46%;width:clamp(85px,27vw,200px);aspect-ratio:1;transform:translate(-50%,-50%);pointer-events:none;animation:choc125impact var(--duration) ease-out both}
.choc125energy i{position:absolute;inset:4%;border:1px solid #ffdc8d;border-radius:50%;box-shadow:0 0 8px #f7a94d, inset 0 0 10px #f6b762;transform:rotate(25deg)}
.choc125energy i:nth-child(2){inset:-9%;border-style:dashed;opacity:.72}
.choc125energy i:nth-child(3){inset:20%;border:2px solid #fff4bb;transform:rotate(65deg);border-radius:8%}
.choc125energy span{position:absolute;inset:0;display:grid;place-items:center;color:#fff3cd;font-size:clamp(48px,15vw,120px);text-shadow:0 0 15px #fff3da,0 0 35px #ffc060,0 0 65px #c784ff}
.choc125beam{position:absolute;inset:-10% -30%;z-index:1;pointer-events:none;transform:rotate(-16deg);background:linear-gradient(0deg,transparent 45%,#8eacff00 47%,#f3d9aeb0 49.5%,#fff9ecbb 50%,#f8cb7b55 51%,transparent 54%);animation:choc125beam var(--duration) ease-out both}
.choc125vs{position:absolute;bottom:5%;left:50%;transform:translateX(-50%);z-index:3;max-width:94%;width:max-content;padding:6px clamp(14px,5vw,36px);border:1px solid #edc37f;border-radius:5px;background:linear-gradient(100deg,#19172beb,#332243f5,#19172beb);color:#fff0c8;text-align:center;font:700 clamp(12px,3.5vw,21px) Georgia,serif;letter-spacing:1px;box-shadow:0 0 16px #f9b86155;white-space:nowrap}
.choc125direct{display:grid;align-content:center;justify-items:center;gap:10px;width:100%;height:100%;position:relative;color:#ffe4ae;background:radial-gradient(circle,#50304d,#12192e 65%);text-align:center}
.choc125direct i{position:absolute;width:60%;aspect-ratio:1;top:50%;left:50%;transform:translate(-50%,-50%);border:2px solid #d6ad75;border-radius:50%;box-shadow:0 0 20px #ffc77966,inset 0 0 20px #ffc77933}
.choc125direct b{font-size:clamp(50px,17vw,160px);text-shadow:0 0 20px #ffad68}
.choc125direct span{font-size:clamp(9px,2.5vw,14px);font-weight:700}
.choc125 .cine-sub{margin:0 auto;width:min(100%,980px);box-sizing:border-box;border:1px solid #dbb878;border-radius:8px;background:linear-gradient(90deg,#101728,#3a2648,#101728);font:800 clamp(13px,3.6vw,23px)/1.2 system-ui;color:#ffe6b0;overflow-wrap:anywhere;animation:choc125result var(--duration) ease-out both}
@keyframes choc125left{0%{transform:translateX(-8%) scale(1.02)}28%{transform:translateX(-1%) scale(1.04)}43%{transform:translateX(4%) scale(1.12)}65%,100%{transform:translateX(0) scale(1.04)}}
@keyframes choc125right{0%{transform:translateX(8%) scale(1.02)}28%{transform:translateX(1%) scale(1.04)}43%{transform:translateX(-4%) scale(1.12)}65%,100%{transform:translateX(0) scale(1.04)}}
@keyframes choc125impact{0%,16%{opacity:0;transform:translate(-50%,-50%) scale(.55)}32%{opacity:.7;transform:translate(-50%,-50%) scale(.8)}44%{opacity:1;transform:translate(-50%,-50%) scale(1.1)}72%,100%{opacity:.8;transform:translate(-50%,-50%) scale(.95)}}
@keyframes choc125beam{0%,20%{opacity:0}44%{opacity:.75}72%,100%{opacity:.2}}
@keyframes choc125result{0%,32%{opacity:.12;transform:translateY(4px)}54%,100%{opacity:1;transform:none}}
@media(max-height:500px) and (orientation:landscape){.choc125scene{gap:4px}.choc125rail{grid-template-columns:28px minmax(0,1fr) auto;padding:2px 7px}.choc125stat b{font-size:18px}.choc125label strong{font-size:12px}.choc125 .cine-title{font-size:18px}.choc125 .cine-sub{font-size:13px;padding:4px}.choc125vs{padding:3px 14px;font-size:12px}.cine-screen.choc125{gap:3px;padding:6px 12px}}
@media(prefers-reduced-motion:reduce){.choc125portrait,.choc125energy,.choc125beam,.choc125 .cine-sub{animation:none!important;opacity:1;will-change:auto}.choc125beam{opacity:.2}}
</style>'''
anchor='function enemyCinemaFactor124(e){'
assert s.count(anchor)==1
s=s.replace(anchor,helper+'\n'+anchor,1)
anchor="if(e.kind==='battle'){title=e.trapped?"
assert s.count(anchor)==1
s=s.replace(anchor,"if(e.kind==='battle'&&!e.trapped){title=e.b?'CHOC ASTRAL':'ATTAQUE DIRECTE';sub=e.result;body=choc125Body(e);cl+=' choc125';dur=2300;}\n else "+anchor,1)
assert s.count('</head>')==1
s=s.replace('</head>',css+'</head>',1).replace(label,new_label,1)
w=w.replace(cache,'v11-rc125-choc-official-1' if official else 'v11-rc125-choc-preview-1',1)
with tempfile.TemporaryDirectory() as d:
 d=Path(d)
 for i,script in enumerate(re.findall(r'<script(?:\s[^>]*)?>(.*?)</script>',s,re.S)+[w]):
  f=d/f'{i}.js';f.write_text(script);subprocess.run(['node','--check',str(f)],check=True)
 a=s.index('function enemyCinemaFactor124(')
 b=s.index('function skipCinematics()',a)
 actual=s[a:b]
 t=d/'choc.cjs'
 t.write_text("""const assert=require('node:assert/strict');
let game={},screen='duel',modalOpen=false,fxSpeed=1,cinemaRunning=false,cinemaScheduled=false,cinemaTimer=null,cinemaCurrent=null;
const cinemaQueue=[],root={innerHTML:''},$=()=>root;
const callbacks=[];let renders=0;
const setTimeout=(fn,ms)=>{callbacks.push({fn,ms});return callbacks.length;};
const clearTimeout=()=>{},audio11FlushResult=()=>{},audio11Event=()=>{},render=()=>{renders++},name=s=>s==='e'?'Miroir':'Toi',esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;'),fxCard=id=>'<card>'+id+'</card>',fxImage=id=>'<img class="cine-art" data-id="'+id+'">';
const cards={A:{name:'Dragon A'},B:{name:'Gardien B'},C:{name:'Fusion C'}};
const document={querySelector:()=>null};
"""+helper+'\n'+actual+"""
function near(a,b){assert.ok(Math.abs(a-b)<1e-7,a+' != '+b)}
const attack={kind:'battle',g:game,a:'A',b:'B',ap:3000,dp:2600,stance:'DEF',target:'Miroir',result:'Miroir −400 PV'};
function check(e,speed,ms,newVisual){
 callbacks.length=0;fxSpeed=speed;cinemaQueue.push(e);nextCinema();
 assert.equal(cinemaCurrent,e);assert.equal(cinemaRunning,true);assert.equal(callbacks.length,1);near(callbacks[0].ms,ms);
 assert.equal(root.innerHTML.includes('choc125scene'),newVisual);
 if(newVisual){assert.ok(root.innerHTML.includes('Dragon A')&&root.innerHTML.includes('3000')&&root.innerHTML.includes(e.result));assert.ok(root.innerHTML.includes('Passer'));assert.ok(root.innerHTML.includes(e.b?'Gardien B':'POINTS DE VIE'));if(e.b)assert.ok(root.innerHTML.includes('2600')&&root.innerHTML.includes('DEF'));}
 callbacks[0].fn();assert.equal(cinemaRunning,false);assert.equal(root.innerHTML,'');
}
for(const speed of [1,2]){
 check({...attack,side:'p'},speed,2300/speed,true);
 check({...attack,side:'e'},speed,2300/.6/speed,true);
 check({...attack,side:'p',b:null,dp:0},speed,2300/speed,true);
 check({...attack,side:'e',b:null,dp:0},speed,2300/.6/speed,true);
 check({...attack,side:'e',trapped:true},speed,2300/.6/speed,false);
 check({kind:'fusion',g:game,side:'e',steps:[{kind:'fusion',a:'A',b:'B',out:'C'}],id:'C'},speed,2300/.6/speed,false);
}
fxSpeed=0;callbacks.length=0;nextCinema();assert.equal(callbacks.length,0);assert.equal(root.innerHTML,'');
assert.ok(renders>=12);
console.log('Choc astral TEST: real card art and values, direct and targeted attacks, defense, opponent speed, fast mode, trap and fusion legacy visuals, queue and return to board intact.');
""")
 subprocess.run(['node',str(t)],check=True)
p.write_text(s);sw.write_text(w)
print(new_label+': battle cinematic validated for this build.')
