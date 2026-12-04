from pathlib import Path
import sys,re,tempfile,subprocess
root=Path(sys.argv[1]);p=root/'index.html';sw=root/'sw.js'
s=p.read_text();w=sw.read_text()
official=root.name=='astralys-beta'
assert official or root.name=='astralys-rc12-test'
label='RC12.4 · OFFICIELLE' if official else 'RC12.4 · TEST'
new_label=label+' R2'
cache='v11-rc12-rules-official-13' if official else 'v11-rc12-rules-preview-13'
assert s.count(label)==1 and w.count(cache)==1
assert ('rc12preview_astralys_alpha5_v1' in s)==(not official)
def replace(a,b):
    global s
    assert s.count(a)==1,'Animation anchor mismatch: '+a[:120]
    s=s.replace(a,b,1)
helper="function enemyCinemaFactor124(e){return e?.side==='e'&&(e.kind==='fusion'||e.kind==='battle')?0.6:1;}\n"
replace('function nextCinema(){',helper+'function nextCinema(){')
replace("let e=cinemaQueue.shift();cinemaCurrent=e;","let e=cinemaQueue.shift();cinemaCurrent=e;const eventSpeed124=fxSpeed*enemyCinemaFactor124(e);")
replace('--rate:'+chr(36)+'{1/fxSpeed};--duration:'+chr(36)+'{dur/fxSpeed}ms','--rate:'+chr(36)+'{1/eventSpeed124};--duration:'+chr(36)+'{dur/eventSpeed124}ms')
replace('nextCinema()},dur/fxSpeed);','nextCinema()},dur/eventSpeed124);')
replace('const scale=fxSpeed>1?1/fxSpeed:1;', 'const scale=fxSpeed?1/(fxSpeed*enemyCinemaFactor124(e)):1;')
replace(label,new_label)
w=w.replace(cache,cache[:-2]+'14',1)
with tempfile.TemporaryDirectory() as d:
    d=Path(d)
    for i,script in enumerate(re.findall(r'<script(?:\s[^>]*)?>(.*?)</script>',s,re.S)+[w]):
        f=d/f'{i}.js';f.write_text(script);subprocess.run(['node','--check',str(f)],check=True)
    a=s.index('function enemyCinemaFactor124(')
    b=s.index('function skipCinematics()',a)
    actual=s[a:b]
    a=s.index('function audio11Event(e)')
    b=s.index('function audio11FlushResult()',a)
    audio=s[a:b]
    t=d/'speed.cjs'
    t.write_text("""const assert=require('node:assert/strict');
let game={},screen='duel',modalOpen=false,fxSpeed=1,cinemaRunning=false,cinemaScheduled=false,cinemaTimer=null,cinemaCurrent=null;
const cinemaQueue=[],root={innerHTML:''},$=()=>root;
const callbacks=[],audioCalls=[];
const setTimeout=(fn,ms)=>{callbacks.push({fn,ms});return callbacks.length;};
const clearTimeout=()=>{},audio11FlushResult=()=>{},render=()=>{},name=s=>s,esc=s=>s,fxCard=id=>'<card>'+id+'</card>',fxImage=fxCard;
const cards={A:{name:'A'},B:{name:'B'},C:{name:'C'}};
const document={querySelector:()=>null};
const audio11Plan=e=>[[4,.08,1],[7,.28,.8],[13,.42,.8]],audio11Cue=(...a)=>audioCalls.push(a);
"""+actual+'\n'+audio+"""
const fusion={kind:'fusion',steps:[{kind:'fusion',a:'A',b:'B',out:'C'}],id:'C'};
const battle={kind:'battle',a:'A',b:'B',ap:1500,dp:1000,stance:'ATK',target:'p',result:'500 PV'};
const direct={...battle,b:null};
function near(a,b){assert.ok(Math.abs(a-b)<1e-7,a+' != '+b)}
for(const speed of [1,2]){
 fxSpeed=speed;
 for(const kind of [fusion,battle,direct,{kind:'summon',id:'A'},{kind:'hidden'}]){
  for(const side of ['p','e']){
   const e={...kind,g:game,side};
   const slower=side==='e'&&['fusion','battle'].includes(e.kind);
   const multiplier=slower?1/.6:1;
   const base=e.kind==='summon'?1850:e.kind==='hidden'?1350:2300;
   callbacks.length=0;audioCalls.length=0;cinemaQueue.push(e);nextCinema();
   assert.equal(cinemaCurrent,e);assert.equal(callbacks.length,1);
   const duration=Number(root.innerHTML.match(/--duration:([0-9.]+)ms/)[1]);
   const rate=Number(root.innerHTML.match(/--rate:([0-9.]+)/)[1]);
   near(duration,base*multiplier/speed);near(callbacks[0].ms,duration);near(rate,multiplier/speed);
   near(audioCalls[0][1],.08*multiplier/speed);
   callbacks[0].fn();assert.equal(cinemaRunning,false);assert.equal(root.innerHTML,'');
  }
 }
}
fxSpeed=1;callbacks.length=0;cinemaQueue.push({...fusion,side:'e',g:game},{...fusion,side:'e',g:game},{...battle,side:'p',g:game});nextCinema();
near(callbacks[0].ms,2300/.6);callbacks[0].fn();near(callbacks[1].ms,2300/.6);callbacks[1].fn();near(callbacks[2].ms,2300);callbacks[2].fn();assert.equal(cinemaRunning,false);
fxSpeed=0;callbacks.length=0;audioCalls.length=0;nextCinema();assert.equal(callbacks.length,0);audio11Event({...battle,side:'e'});near(audioCalls[0][1],.08);
console.log('Enemy animation: 0.6x each fusion step, targeted/direct attacks; CSS animation, timeout and audio offsets aligned; player and other events unchanged; fast and disabled modes preserved.');
""")
    subprocess.run(['node',str(t)],check=True)
p.write_text(s);sw.write_text(w)
print(new_label+': enemy fusion and attack animation speed 60% of player.')
