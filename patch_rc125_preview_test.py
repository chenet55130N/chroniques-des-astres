from pathlib import Path
import sys,re,tempfile,subprocess
root=Path(sys.argv[1]);p=root/'index.html';sw=root/'sw.js'
s=p.read_text();w=sw.read_text()
official=root.name=='astralys-beta'
assert official or root.name=='astralys-rc12-test'
assert ('rc12preview_astralys_alpha5_v1' in s)==(not official)
label='RC12.5 · OFFICIELLE CHOC ASTRAL' if official else 'RC12.5 · TEST CHOC ASTRAL'
new_label=label+' R2'
cache='v11-rc125-choc-official-1' if official else 'v11-rc125-choc-preview-1'
assert s.count(label)==1 and w.count(cache)==1
helper=r'''/* RC12.5 preview: full cards for two seconds, then the existing cinematic. */
function choc125Preview(e){
 const hasTarget=!!(e.b&&cards[e.b]),enemy=e.side==='e',opponent=enemy?'p':'e';
 const role=side=>side==='p'?'Ton jeu':name('e');
 const frame=(id,side,label,power,stat)=>'<div class="choc125preunit '+(label==='Attaquant'?'attacker':'defender')+'"><div class="choc125prerole">'+esc(role(side))+' · '+label+'</div><div class="choc125precard">'+(id?cardHTML(cards[id]):'<div class="choc125prepv"><span aria-hidden="true">✦</span><strong>POINTS DE VIE</strong></div>')+'</div><div class="choc125prepower">'+(id?stat+' <b>'+esc(String(power))+'</b>':'Attaque directe')+'</div></div>';
 const a=frame(e.a,e.side,'Attaquant',e.ap,'ATK'),b=frame(hasTarget?e.b:null,opponent,'Cible',e.dp,e.stance==='DEF'?'DEF':'ATK');
 return '<div class="cine-screen choc125pre" style="--rate:1;--duration:2000ms"><div class="cine-vignette"></div><div class="cine-top"><span>ASTRALYS</span><button onclick="skipCinematics()">Passer ▸▸</button></div><div class="cine-title">PRÉPARATION DU COMBAT</div><div class="choc125pregrid">'+a+'<span class="choc125prevs">VS</span>'+b+'</div><div class="choc125prenote">Le choc astral va commencer</div><div class="cine-progress"></div></div>';
}
'''
css=r'''<style id="choc125-preview-test">
.cine-screen.choc125pre{gap:clamp(5px,1.8vh,14px);padding:clamp(8px,2.4vw,25px);background:radial-gradient(ellipse at 50% 48%,#3e2d5a,#141b35 50%,#050916 90%);grid-template-rows:auto auto minmax(0,1fr) auto}
.choc125pre .cine-top{width:min(100%,980px);margin:auto;box-sizing:border-box}
.choc125pre .cine-title{font:700 clamp(16px,4.2vw,29px) Georgia,serif;letter-spacing:1px;text-align:center;color:#ffdf9f;text-shadow:0 2px 6px #000}
.choc125pregrid{display:grid;grid-template-columns:minmax(0,1fr) clamp(22px,6vw,48px) minmax(0,1fr);align-items:center;justify-items:center;gap:clamp(3px,1.5vw,12px);min-height:0;width:min(100%,820px);margin:auto;z-index:2}
.choc125preunit{display:grid;grid-template-rows:auto minmax(0,1fr) auto;gap:5px;align-content:center;justify-items:center;width:100%;min-width:0;min-height:0;max-height:100%}
.choc125prerole,.choc125prepower{width:100%;box-sizing:border-box;text-align:center;border:1px solid #d5b67b77;border-radius:6px;padding:5px 3px;background:#11182de8;color:#ffe4ad;font:600 clamp(10px,2.7vw,15px)/1.2 system-ui;overflow-wrap:anywhere}
.choc125preunit.attacker .choc125prerole{border-color:#85d5ff;color:#b9e8ff}
.choc125preunit.defender .choc125prerole{border-color:#ffa866;color:#ffd2ae}
.choc125precard{min-height:0;width:100%;display:grid;place-items:center}
.choc125precard .card{width:min(100%,34vh,225px);max-width:100%;height:auto;max-height:100%;margin:0;box-sizing:border-box;box-shadow:0 0 15px #e7c78055,0 8px 18px #0008;pointer-events:none}
.choc125precard .card .art{object-fit:contain;min-height:0}
.choc125precard .cardname{font-size:clamp(9px,2.7vw,14px);overflow-wrap:anywhere}
.choc125precard .card .kind,.choc125precard .card .numbers{font-size:clamp(9px,2.3vw,12px)}
.choc125prepower b{font-size:clamp(16px,4.1vw,25px);color:#fff;font-variant-numeric:tabular-nums}
.choc125prevs{font:700 clamp(16px,4vw,25px) Georgia,serif;color:#f5d18a;text-shadow:0 0 12px #f4b65d}
.choc125prepv{display:grid;justify-items:center;align-content:center;gap:10px;width:min(100%,34vh,225px);aspect-ratio:3/4;border:1px solid #e4c47d;border-radius:9px;background:radial-gradient(circle,#4b305c,#13192c 75%);box-shadow:0 0 15px #d5b67944;text-align:center;color:#f8dfaf}
.choc125prepv span{font-size:clamp(32px,12vw,70px)}.choc125prepv strong{font-size:clamp(10px,2.5vw,15px)}
.choc125prenote{font-size:clamp(11px,3vw,15px);text-align:center;color:#dacaa8;padding:5px}
@media(max-height:500px) and (orientation:landscape){.cine-screen.choc125pre{padding:5px 12px;gap:3px}.choc125pre .cine-title{font-size:15px}.choc125preunit{gap:3px}.choc125precard .card,.choc125prepv{width:min(100%,36vh,160px)}.choc125precard .cardname,.choc125precard .card .kind,.choc125precard .card .numbers{font-size:9px}.choc125prerole,.choc125prepower{padding:3px}.choc125prepower b{font-size:15px}.choc125prenote{font-size:10px;padding:2px}}
</style>'''
a=s.index('function nextCinema(){')
b=s.index('function skipCinematics()',a)
actual=s[a:b]
start='root.innerHTML='+chr(96)+'<div class="cine-screen '
end='nextCinema()},dur/eventSpeed124);}'
assert actual.count(start)==1 and actual.count(end)==1
actual=actual.replace(start,'const showImpact125=()=>{'+start,1)
actual=actual.replace(end,end[:-1]+'''};
 if(e.kind==='battle'&&!e.trapped){
  root.innerHTML=choc125Preview(e);
  cinemaTimer=setTimeout(()=>{
   if(cinemaCurrent!==e||!cinemaRunning)return;
   if(e.g!==game||!fxSpeed||screen!=='duel'){nextCinema();return;}
   showImpact125();
  },2000);
 }else showImpact125();
}''',1)
s=s[:a]+helper+'\n'+actual+s[b:]
assert s.count('</head>')==1
s=s.replace('</head>',css+'</head>',1).replace(label,new_label,1)
w=w.replace(cache,'v11-rc125-choc-official-2' if official else 'v11-rc125-choc-preview-2',1)
with tempfile.TemporaryDirectory() as d:
 d=Path(d)
 for i,script in enumerate(re.findall(r'<script(?:\s[^>]*)?>(.*?)</script>',s,re.S)+[w]):
  f=d/f'{i}.js';f.write_text(script);subprocess.run(['node','--check',str(f)],check=True)
 a=s.index('function choc125Body(')
 b=s.index('function commit(',s.index('function skipCinematics()',a))
 actual=s[a:b]
 t=d/'preview.cjs'
 t.write_text("""const assert=require('node:assert/strict');
let game={},screen='duel',modalOpen=false,fxSpeed=1,cinemaRunning=false,cinemaScheduled=false,cinemaTimer=null,cinemaCurrent=null;
const cinemaQueue=[],root={innerHTML:''},$=()=>root;
let serial=0,renders=0;const timers=new Map(),audio=[];
const setTimeout=(fn,ms)=>{const id=++serial;timers.set(id,{fn,ms});return id;};
const clearTimeout=id=>timers.delete(id),audio11FlushResult=()=>{},audio11Event=e=>audio.push(e),render=()=>{renders++};
const cards={A:{name:'Dragon A',atk:2900,def:1800},B:{name:'Gardien B',atk:2300,def:2500},C:{name:'Fusion C'}};
const name=s=>s==='e'?'Miroir':'Toi',esc=s=>String(s),fxCard=id=>'<card>'+id+'</card>',fxImage=id=>'<img data-id="'+id+'">';
const cardHTML=c=>'<div class="card"><strong>'+c.name+'</strong><img data-card="'+c.name+'">ATK '+c.atk+' DEF '+c.def+'</div>';
const document={querySelector:()=>null};
"""+actual+"""
function near(a,b){assert.ok(Math.abs(a-b)<1e-7,a+' != '+b)}
function tick(ms){assert.equal(timers.size,1);const [id,t]=[...timers][0];near(t.ms,ms);timers.delete(id);t.fn();}
const attack={kind:'battle',g:game,a:'A',b:'B',ap:3000,dp:2600,stance:'DEF',target:'Miroir',result:'Miroir −400 PV'};
function check(e,speed,ms){
 fxSpeed=speed;audio.length=0;cinemaQueue.push(e);nextCinema();
 assert.equal(cinemaCurrent,e);assert.equal(cinemaRunning,true);assert.equal(audio.length,0);
 assert.ok(root.innerHTML.includes('choc125pregrid')&&root.innerHTML.includes('Dragon A')&&root.innerHTML.includes('3000'));
 assert.ok(root.innerHTML.includes(e.b?'Gardien B':'POINTS DE VIE'));
 if(e.b)assert.ok(root.innerHTML.includes('2600')&&root.innerHTML.includes('DEF'));
 assert.ok(root.innerHTML.includes('Passer')&&!root.innerHTML.includes(e.result)&&!root.innerHTML.includes('choc125scene'));
 tick(2000);assert.equal(audio.length,1);assert.equal(audio[0],e);
 assert.ok(root.innerHTML.includes('choc125scene')&&root.innerHTML.includes(e.result)&&!root.innerHTML.includes('choc125pregrid'));
 tick(ms);assert.equal(cinemaRunning,false);assert.equal(root.innerHTML,'');
}
for(const speed of [1,2]){
 check({...attack,side:'p'},speed,2300/speed);
 check({...attack,side:'e'},speed,2300/.6/speed);
 check({...attack,side:'p',b:null},speed,2300/speed);
 check({...attack,side:'e',b:null},speed,2300/.6/speed);
}
fxSpeed=1;audio.length=0;
cinemaQueue.push({...attack,side:'e'},{...attack,side:'p'});nextCinema();
tick(2000);tick(2300/.6);assert.ok(root.innerHTML.includes('choc125pregrid'));tick(2000);tick(2300);assert.equal(root.innerHTML,'');assert.equal(audio.length,2);
cinemaQueue.push({...attack,side:'p'});nextCinema();const stale=[...timers.values()][0].fn;skipCinematics();assert.equal(timers.size,0);assert.equal(root.innerHTML,'');stale();assert.equal(root.innerHTML,'');assert.equal(audio.length,2);
cinemaQueue.push({...attack,side:'e'});nextCinema();tick(2000);skipCinematics();assert.equal(timers.size,0);assert.equal(root.innerHTML,'');
cinemaQueue.push({...attack,side:'p',trapped:true});nextCinema();assert.ok(!root.innerHTML.includes('choc125pregrid'));tick(2300);
cinemaQueue.push({kind:'fusion',g:game,side:'e',steps:[{kind:'fusion',a:'A',b:'B',out:'C'}],id:'C'});nextCinema();assert.ok(!root.innerHTML.includes('choc125pregrid'));tick(2300/.6);
cinemaQueue.push({...attack,side:'p'});nextCinema();game={};tick(2000);assert.equal(root.innerHTML,'');assert.equal(timers.size,0);
fxSpeed=0;cinemaQueue.push({...attack,g:game,side:'e'});nextCinema();assert.equal(root.innerHTML,'');assert.equal(timers.size,0);
console.log('Choc astral TEST R2: exactly 2000 ms preview for both sides including fast mode, full cards and real attack values, no early result or audio, then existing impact, enemy 0.6 speed, skip and stale events protected, queue intact; fusion/trap and disabled animations unchanged.');
""")
 subprocess.run(['node',str(t)],check=True)
p.write_text(s);sw.write_text(w)
print(new_label+': full card preview 2 seconds before battle.')
