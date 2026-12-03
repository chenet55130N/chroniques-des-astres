from pathlib import Path
import re,sys,tempfile,subprocess
root=Path(sys.argv[1]);p=root/'index.html';sw=root/'sw.js'
s=p.read_text();w=sw.read_text()
assert 'rc12preview_astralys_alpha5_v1' in s and 'RC12.2 · TEST R3' in s
def replace(a,b):
    global s
    if s.count(a)!=1: raise RuntimeError('RC12.3 anchor mismatch: '+a[:120])
    s=s.replace(a,b,1)
replace("invocation91={stars:c.stars.slice(),star:c.stars[0],hidden:false,mode:'atk',forced,zone,i}","invocation91={stars:c.stars.slice(),star:c.stars[0],hidden:!forced,mode:'atk',forced,zone,i}")
replace("Invoque jusqu’à 3 monstres aléatoires du cimetière en défense visible ; ATK et DEF divisées par deux définitivement. Pas d’attaque ce tour. Recharge : 3 de tes tours.","Nécessite 3 monstres dans ton cimetière du duel en cours et 3 zones de monstre libres. Invoque exactement 3 de ces monstres au hasard, en défense visible ; ils quittent le cimetière. ATK et DEF divisées par deux définitivement. Pas d’attaque ce tour. Recharge : 3 de tes tours.")
replace("case'rebirth':return (f.rebirthNext??0)<=clock10(s)&&p.mon.some(m=>!m)&&p.grave.some(id=>cards[id].type==='monster');","case'rebirth':return (f.rebirthNext??0)<=clock10(s)&&p.mon.filter(m=>m===null).length>=3&&p.grave.filter(id=>cards[id]?.type==='monster'&&id!=='CEL_X01').length>=3;")
replace("case'rebirth':{f.rebirthNext=clock10(s)+3;let pool=shuffle(p.grave.map((id,i)=>({id,i})).filter(x=>cards[x.id].type==='monster')).slice(0,Math.min(3,p.mon.filter(m=>!m).length));pool.sort((a,b)=>b.i-a.i).forEach(({id,i})=>{p.grave.splice(i,1);let m=unit10(id);m.half10=1;m.used=true;p.mon[p.mon.indexOf(null)]=m;});break}","case'rebirth':{let pool=shuffle(p.grave.map((id,i)=>({id,i})).filter(x=>cards[x.id]?.type==='monster'&&x.id!=='CEL_X01')).slice(0,3);if(pool.length!==3||p.mon.filter(m=>m===null).length<3)return false;f.rebirthNext=clock10(s)+3;pool.sort((a,b)=>b.i-a.i).forEach(({id,i})=>{p.grave.splice(i,1);let m=unit10(id);m.half10=1;m.used=true;p.mon[p.mon.indexOf(null)]=m;});break}")
replace("p.grave.filter(id=>cards[id].type==='monster').length>=2&&applyRitual('e','rebirth',[])","p.grave.filter(id=>cards[id]?.type==='monster'&&id!=='CEL_X01').length>=3&&applyRitual('e','rebirth',[])")
# Keep the existing rules, including the hidden option toggle, forced visibility for fusion,
# and the separate tutorial / official save namespaces.
replace('RC12.2 · TEST R3','RC12.3 · TEST')
s=s.replace('V11.0 RC12.2 TEST R3','V11.0 RC12.3 TEST')
assert w.count('v11-rc12-gestures-preview-3')==1
w=w.replace('v11-rc12-gestures-preview-3','v11-rc12-rules-preview-4')
with tempfile.TemporaryDirectory() as d:
    d=Path(d)
    for i,script in enumerate(re.findall(r'<script(?:\s[^>]*)?>(.*?)</script>',s,re.S)+[w]):
        f=d/f'{i}.js';f.write_text(script);subprocess.run(['node','--check',str(f)],check=True)
    # Execute exact functions from the patched game with isolated duel fixtures.
    def section(a,b):
        i=s.index(a);j=s.index(b,i);return s[i:j]
    inv=section('function invocationHTML91(','function refreshInvocation91(')
    player=section('function player(deck)','function opponentDeck(')
    logic=section('const oldPossible10=ritualPossible;','const oldRenderR10=renderRitual;')
    test=d/'rules.cjs'
    test.write_text("""
const assert=require('node:assert/strict');
const cards={A:{type:'monster',stars:[0]},B:{type:'monster',stars:[1]},C:{type:'monster',stars:[2]},D:{type:'monster',stars:[0]},M:{type:'magic'},CEL_X01:{type:'monster',stars:[0]}};
let game,invocation91;
const shuffle=a=>[...a].reverse(),astralMemoHTML=()=>'',ritualAllowed=()=>true,ritualSources=()=>[],flags10=p=>p.flags10??(p.flags10={}),clock10=s=>flags10(game[s]).clock??0,NEW_RITUALS10={rebirth:true},RITUALS={rebirth:{cost:0,label:'Renaissance collective',icon:'x'}},log=()=>{},enqueue=()=>{},name=s=>s,unit10=(id,star=cards[id].stars[0],mode='def')=>({id,star,mode,hidden:false,used:false});
let ritualPossible=()=>false,applyRitual=()=>false;
"""+inv+player+logic+"""
invocationHTML91(cards.A,'mon',0,false);assert.equal(invocation91.hidden,true);assert.equal(invocation91.mode,'atk');
invocationHTML91(cards.A,'mon',0,true);assert.equal(invocation91.hidden,false);
function duel(p,e){game={p:player([]),e:player([]),turn:5};game.p.grave=[...p];game.e.grave=[...e];}
for(const g of [[],['A'],['A','B'],['A','B','M'],['A','M','M'],['A','B','CEL_X01']]){
 duel(g,['A','B','C','D']);assert.equal(ritualPossible('p','rebirth'),false);
 assert.equal(applyRitual('p','rebirth',[]),false);assert.deepEqual(game.p.grave,g);assert.deepEqual(game.p.mon,Array(5).fill(null));
}
duel(['A','B','C'],['D']);game.p.mon[0]={id:'D'};game.p.mon[1]={id:'D'};game.p.mon[2]={id:'D'};assert.equal(ritualPossible('p','rebirth'),false);
duel(['A','A','B','M'],['C','D']);assert.equal(ritualPossible('p','rebirth'),true);assert.equal(applyRitual('p','rebirth',[]),true);
assert.deepEqual(game.p.mon.filter(Boolean).map(m=>m.id).sort(),['A','A','B']);
assert.deepEqual(game.p.grave,['M']);assert.deepEqual(game.e.grave,['C','D']);
assert.ok(game.p.mon.filter(Boolean).every(m=>m.mode==='def'&&!m.hidden&&m.used&&m.half10===1));assert.equal(game.p.flags10.rebirthNext,3);
duel(['A','B','C','D','M'],['A','B','C']);assert.equal(applyRitual('p','rebirth',[]),true);assert.equal(game.p.mon.filter(Boolean).length,3);assert.equal(game.p.grave.length,2);assert.equal(game.p.grave.includes('M'),true);
duel(['D'],['A','B','C']);assert.equal(applyRitual('e','rebirth',[]),true);assert.deepEqual(game.p.grave,['D']);assert.equal(game.e.grave.length,0);
duel([],[]);assert.equal(ritualPossible('p','rebirth'),false);assert.equal(ritualPossible('e','rebirth'),false);
console.log('RC12.3: hidden direct placement; visible fusion; 0-2 monsters blocked; spells excluded; insufficient space blocked; exact three local grave entries removed; duplicates preserved; enemy isolated; next duel empty.');
""")
    subprocess.run(['node',str(test)],check=True)
p.write_text(s);sw.write_text(w)
print('RC12.3 TEST: hidden direct placement and strict current-duel resurrection; touch controls preserved.')
