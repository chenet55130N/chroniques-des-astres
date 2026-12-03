from pathlib import Path
import sys,re,tempfile,subprocess
root=Path(sys.argv[1]);p=root/'index.html';sw=root/'sw.js'
s=p.read_text();w=sw.read_text()
def replace(a,b):
    global s
    assert s.count(a)==1,'Attack rule anchor mismatch: '+a[:120]
    s=s.replace(a,b,1)
replace("&&game.turn>1&&!(game.turn===3&&game.lastAttackTurn===3)","&&game.turn>1")
replace("return canAttack92()&&game.turn!==3&&!game.e.mon.some(Boolean);","return canAttack92()&&!game.e.mon.some(Boolean);")
replace("||game.turn===1||(s==='p'&&game.turn===3&&(game.lastAttackTurn===3||di===null))","||game.turn===1")
replace("g.turn===3?(g.lastAttackTurn===3?'Attaque effectuée : termine ton tour':g.e.mon.some(Boolean)?'Une attaque contre un monstre autorisée':'Pas d’attaque directe ce tour'):'Choisis un monstre pour attaquer'","'Choisis un monstre disponible pour attaquer ou termine ton tour'")
replace("Au troisième tour du duel, le premier joueur peut effectuer une seule attaque contre un monstre adverse, sans attaque directe. Ensuite, règles normales.","Dès le deuxième tour du duel, chaque monstre disponible peut attaquer, y compris directement si le terrain adverse ne contient aucun monstre.")
replace("Le premier tour et la restriction du troisième tour restent inchangés.","Seul le premier tour interdit les attaques ; aucune restriction particulière au troisième tour.")
assert not re.search(r'(?:game|g)\.turn\s*[!=]==?\s*3\b',s)
if root.name=='astralys-beta':
    assert 'RC12.3 · OFFICIELLE R2' in s and 'rc12preview_' not in s
    replace('RC12.3 · OFFICIELLE R2','RC12.3 · OFFICIELLE R3')
    old='v11-rc12-rules-official-6'
    assert "const PREFIX='astralys-beta-local-'" in w
else:
    assert root.name=='astralys-rc12-test' and 'rc12preview_astralys_alpha5_v1' in s
    replace('RC12.3 · TEST R3','RC12.3 · TEST R4')
    old='v11-rc12-rules-preview-6'
    assert "const PREFIX='astralys-rc12-preview-only-'" in w
assert w.count(old)==1
w=w.replace(old,old[:-1]+'7')
with tempfile.TemporaryDirectory() as d:
    d=Path(d)
    scripts=re.findall(r'<script(?:\s[^>]*)?>(.*?)</script>',s,re.S)
    for i,script in enumerate(scripts+[w]):
        f=d/f'{i}.js';f.write_text(script);subprocess.run(['node','--check',str(f)],check=True)
    # Exercise exact engine and UI functions, with deterministic board fixtures.
    def extract(a,b):
        i=s.index(a);j=s.index(b,i);return s[i:j]
    core=extract('function battleCore(','function enemyMon(')
    ui=extract('function canFight(','function beginPlay(')
    actions=extract('function enemyMon(','function discardPose25(')
    test=d/'attack.cjs'
    test.write_text('''const assert=require('node:assert/strict');
let game,busy=false,cinemaRunning=false,cinemaScheduled=false,attackFrom=null,fieldTarget=null,detail=null;
const cards={A:{name:'A'},B:{name:'B'},C:{name:'C'}};
const other=s=>s==='p'?'e':'p',effective=m=>({atk:m.atk,def:m.def}),trap=()=>false,log=()=>{},render=()=>{},sound=()=>{},damage=(s,n)=>{game[s].hp-=n},destroy=(s,i)=>{game[s].mon[i]=null};
const combatStars94=()=>({bonusA:0,bonusD:0});
'''+core+ui+actions+'''
const battle=battleCore;
const monster=(id,atk,mode='atk')=>({id,atk,def:500,mode,used:false,hidden:false});
function setup(turn=3){game={turn,side:'p',played:true,over:false,lastAttackTurn:0,attacks:0,p:{hp:8000,mon:[monster('A',1500),monster('B',2000),null,null,null]},e:{hp:8000,mon:Array(5).fill(null)}};attackFrom=0;}
for(const turn of [3,5,7]){setup(turn);assert.equal(canAttack92(),true);assert.equal(directReady92(),true);assert.equal(direct(),true);assert.equal(game.e.hp,6500);attackFrom=0;assert.equal(directReady92(),false);assert.equal(battleCore('p',0,null),false);attackFrom=1;assert.equal(canAttack92(),true);assert.equal(directReady92(),true);assert.equal(direct(),true);assert.equal(game.e.hp,4500);assert.equal(game.attacks,2);}
setup(1);assert.equal(canAttack92(),false);assert.equal(direct(),false);assert.equal(battleCore('p',0,null),false);assert.equal(game.e.hp,8000);
setup();game.e.mon[0]=monster('C',500,'def');assert.equal(directReady92(),false);assert.equal(battleCore('p',0,null),false);assert.equal(game.p.mon[0].used,false);
enemyMon(0);assert.equal(game.e.mon[0],null);assert.equal(game.e.hp,8000);assert.equal(game.p.mon[0].used,true);attackFrom=1;assert.equal(directReady92(),true);assert.equal(direct(),true);assert.equal(game.e.hp,6000);
setup();game.p.mon[0].mode='def';assert.equal(directReady92(),false);assert.equal(battleCore('p',0,null),false);
setup();game.lastAttackTurn=3;assert.equal(directReady92(),true);enemyMon(3);assert.equal(game.e.hp,6500);
setup();game.side='e';assert.equal(canAttack92(),false);
setup();game.played=false;assert.equal(directReady92(),false);
console.log('RC12.3 attack: T3/T5/T7 direct at 100%, 2 distinct attackers, clearing last defender then direct attack, used monster refused, first turn protected, occupied enemy field and defense refused. UI and engine agree.');
''');subprocess.run(['node',str(test)],check=True)
p.write_text(s);sw.write_text(w)
print('RC12.3: T3 restriction removed from battle, targeting, UI and guide; original save keys retained.')
