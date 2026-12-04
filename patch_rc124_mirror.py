from pathlib import Path
import sys,re,tempfile,subprocess
root=Path(sys.argv[1]);p=root/'index.html';sw=root/'sw.js'
s=p.read_text();w=sw.read_text()
official=root.name=='astralys-beta'
assert official or root.name=='astralys-rc12-test'
label='RC12.4 · OFFICIELLE R2' if official else 'RC12.4 · TEST R2'
new_label=label[:-1]+'3'
cache='v11-rc12-rules-official-14' if official else 'v11-rc12-rules-preview-14'
assert s.count(label)==1 and w.count(cache)==1
assert ('rc12preview_astralys_alpha5_v1' in s)==(not official)
helper=r'''
/* Miroir adaptatif : aucune modification des cartes, PV ou règles de combat. */
const mirrorLevels124=['','Accessible','Intermédiaire','Équilibré','Avancé','Expert'];
function mirrorProfile124(value=save.mirror124){
 const recent=Array.isArray(value?.recent)?value.recent.filter(x=>x===true||x===false).slice(-10):[];
 const level=Number.isInteger(value?.level)?Math.max(1,Math.min(5,value.level)):3;
 const since=Number.isInteger(value?.since)?Math.max(0,Math.min(10,value.since)):0;
 return {level,recent,since};
}
function mirrorNext124(profile,won){
 const p=mirrorProfile124(profile);p.recent.push(won===true);p.recent=p.recent.slice(-10);p.since=Math.min(10,p.since+1);
 if(p.recent.length>=5&&p.since>=3){
  const rate=p.recent.filter(Boolean).length/p.recent.length;
  const next=Math.max(1,Math.min(5,p.level+(rate>.55?1:rate<.45?-1:0)));
  if(next!==p.level){p.level=next;p.since=0;}
 }
 return p;
}
function mirrorIs124(g=game){return !!(g?.free&&g.d11?.id==='mirror'&&!g.post11&&!g.pr12);}
function mirrorExpert124(level){return mirrorIs124()&&level>=4;}
function mirrorRecord124(g,won){
 if(!mirrorIs124(g)||g.mirrorRecorded124)return;
 g.mirrorRecorded124=true;save.mirror124=mirrorNext124(mirrorProfile124(),won);
}
const mirrorBeginOld124=begin11;
begin11=function(d,deck,enemy,free,post=null){
 if(d?.id==='mirror'&&free&&!post){
  const level=mirrorProfile124().level;
  return mirrorBeginOld124({...d,aiLevel:level},deck.slice(),deck.slice(),free,post);
 }
 return mirrorBeginOld124(d,deck,enemy,free,post);
};
const mirrorStatsOld124=opponentStatsB2;
opponentStatsB2=function(d,...args){
 const html=mirrorStatsOld124(d,...args);
 if(d?.id!=='mirror')return html;
 const p=mirrorProfile124(),n=p.recent.length,v=p.recent.filter(Boolean).length;
 return html+'<div class="mirror124stats"><strong>Niveau adaptatif '+p.level+'/5 · '+mirrorLevels124[p.level]+'</strong><small>Copie exacte de tes 50 cartes · Mélange indépendant</small><small>'+ (n?'Tes '+n+' derniers duels : '+v+' V · '+(n-v)+' D':'Niveau initial équilibré')+'</small><small>'+ (n<5?'Ajustement à partir de 5 résultats.':'Objectif : 45–55 % de victoires du joueur.')+'</small></div>';
};
'''
# Record only genuine completed free mirror matches, inside the existing result transaction.
a=s.index('function result11(winner,why){')
b=s.index('\n',a)
block=s[a:b]
anchor="save.c11=s;save[won?'wins':'losses']++;"
assert block.count(anchor)==1
s=s[:a]+block.replace(anchor,"mirrorRecord124(g,won);"+anchor)+s[b:]
# Improve the existing AI only for the adaptive Mirror's advanced/expert levels.
a=s.index('function aiTurn(){');b=s.index('function hpHTML(',a)
ai=s[a:b]
assert 'let level=game.i;' in ai
def change_ai(old,new):
 global ai
 assert old in ai,'AI anchor missing: '+old
 ai=ai.replace(old,new)
change_ai('game.final11||game.d11?.id>=27&&level>=4','game.final11||game.d11?.id>=27&&level>=4||mirrorExpert124(level)')
change_ai('game.d11?.id>=27||game.final11?celestialTerrainScore','game.d11?.id>=27||game.final11||mirrorExpert124(level)?celestialTerrainScore')
change_ai('if(field&&calc.steps.every(x=>x.kind===\'fail\'))score-=150;', 'if(field&&calc.steps.every(x=>x.kind===\'fail\'))score-=150;if(mirrorExpert124(level)){score-=indices.length*55;score-=calc.steps.filter(x=>x.kind===\'fail\').length*450;}')
# At the expert level, prefer visible attacks that can end the duel; otherwise use ordinary target priorities.
change_ai(".filter(x=>a>x.power).sort((a,b)=>b.power-a.power);let unknown=", ".filter(x=>a>x.power).sort((x,y)=>{if(mirrorIs124()&&game.i>=5){let lethal=t=>t.v.mode==='atk'&&a-t.power>=o.hp;return Number(lethal(y))-Number(lethal(x))||y.power-x.power;}return y.power-x.power;});let unknown=")
s=s[:a]+ai+s[b:]
marker='// Repair ownership after early legacy normalization.'
assert s.count(marker)==1
s=s.replace(marker,helper+'\n'+marker,1)
css='''<style id="rc124-mirror"><style-placeholder></style-placeholder></style>'''.replace('<style-placeholder></style-placeholder>','.mirror124stats{display:grid;gap:4px;padding:8px;margin:6px 0;border:1px solid #a68a61;border-radius:8px;background:#1a2030;color:#e8d1a0}.mirror124stats small{color:#d8d0c4;font-size:12px}.mirror124stats strong{font-size:14px}')
assert s.count('</head>')==1
s=s.replace('</head>',css+'</head>',1).replace(label,new_label,1)
w=w.replace(cache,cache[:-2]+'15',1)
with tempfile.TemporaryDirectory() as d:
 d=Path(d)
 scripts=re.findall(r'<script(?:\s[^>]*)?>(.*?)</script>',s,re.S)
 for i,script in enumerate(scripts+[w]):
  f=d/f'{i}.js';f.write_text(script);subprocess.run(['node','--check',str(f)],check=True)
 t=d/'mirror.cjs'
 t.write_text(r"""const fs=require('fs'),assert=require('node:assert/strict');
const h=fs.readFileSync(process.argv[2],'utf8'),src=[...h.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]).sort((a,b)=>b.length-a.length)[0];
const nodes={},stub=()=>({innerHTML:'',value:'',classList:{add(){},remove(){},toggle(){}},style:{},querySelector(){return null}});
const doc={body:stub(),getElementById(id){return nodes[id]??=stub()},querySelector(){return null},querySelectorAll(){return []},addEventListener(){}};
const storage=new Map();
const tests=String.raw`
{
 render=()=>{};sound=()=>{};enqueue=()=>{};showModal=()=>{};closeModal=()=>{};
 save=fresh();sync11();save.sound=false;fxSpeed=0;
 const initial=JSON.stringify(save.deck), sorted=a=>JSON.stringify([...a].sort());
 assert.equal(mirrorProfile124().level,3);
 assert.equal(mirrorProfile124({level:90,recent:[true,42,false]}).level,5);
 assert.deepEqual(mirrorProfile124({recent:[true,42,false]}).recent,[true,false]);
 let p=mirrorProfile124();
 for(let i=0;i<4;i++)p=mirrorNext124(p,true);
 assert.equal(p.level,3);
 p=mirrorNext124(p,true);assert.equal(p.level,4);
 p=mirrorNext124(p,true);p=mirrorNext124(p,true);assert.equal(p.level,4);
 p=mirrorNext124(p,true);assert.equal(p.level,5);
 for(let i=0;i<30;i++)p=mirrorNext124(p,false);
 assert.equal(p.level,1);assert.equal(p.recent.length,10);
 for(let i=0;i<30;i++)p=mirrorNext124(p,true);
 assert.equal(p.level,5);
 let steady={level:3,recent:[true,false,true,false,true,false,true,false,true,false],since:0};
 for(let i=0;i<40;i++)steady=mirrorNext124(steady,i%2===0);
 assert.equal(steady.level,3);
 const history=()=>mirrorProfile124().recent;
 const completed=JSON.stringify(state11().completed);
 let different=0;
 for(let i=0;i<8;i++){
  const level=mirrorProfile124().level;
  start('mirror',true);
  assert.equal(game.d11.id,'mirror');assert.equal(game.i,level);
  assert.equal(sorted([...game.p.deck,...game.p.hand]),sorted(save.deck));assert.equal(sorted([...game.e.deck,...game.e.hand]),sorted(save.deck));
  assert.notEqual(game.e.deck,game.p.deck);assert.equal(game.p.hp,8000);assert.equal(game.e.hp,8000);assert.equal(game.terrain,null);
  if(JSON.stringify(game.e.deck)!==JSON.stringify([...game.p.deck,...game.p.hand]))different++;
  game.turn=8;finish('p','Test miroir');
  assert.equal(history().length,i+1);finish('p','Double résultat');assert.equal(history().length,i+1);
 }
 assert.equal(mirrorProfile124().level,5);assert.ok(different>0);
 assert.equal(JSON.stringify(save.deck),initial);assert.equal(JSON.stringify(state11().completed),completed);
 for(let i=0;i<22;i++){start('mirror',true);game.turn=8;finish('e','Test défaite');}
 assert.equal(mirrorProfile124().level,1);assert.equal(history().length,10);assert.ok(validSaveB1(save));
 save.deck.reverse();start('mirror',true);assert.equal(sorted([...game.e.deck,...game.e.hand]),sorted(save.deck));assert.equal(game.i,1);
 let prev=JSON.stringify(save.mirror124);
 start('mirror',true);assert.equal(JSON.stringify(save.mirror124),prev);
 const normal={id:'other',name:'Test',aiLevel:4};begin11(normal,save.deck,save.deck,true);assert.equal(game.i,4);assert.equal(mirrorIs124(),false);assert.equal(mirrorExpert124(4),false);
 mirrorRecord124(game,true);assert.equal(JSON.stringify(save.mirror124),prev);
 assert.ok(opponentStatsB2(A11.mirror).includes('Niveau adaptatif 1/5'));assert.ok(!opponentStatsB2(A11.duels[0]).includes('Niveau adaptatif'));
 persist();
 console.log('Mirror: exact 50-card multiplicities, independent piles, level 1–5, 10-result window, minimum 5 matches, cooldown 3, 50% stable, wins/losses adjust level, duplicate results blocked, no campaign or deck changes.');
}
`;
new Function('document','window','localStorage','setTimeout','clearTimeout','navigator','module','assert',src+'\n'+tests)(doc,{},{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,String(v)),removeItem:k=>storage.delete(k)},()=>0,()=>{},{},undefined,assert);
const stored=[...storage.values()].map(v=>{try{return JSON.parse(v)}catch{return null}}).find(v=>v?.mirror124);
assert.ok(stored);assert.equal(stored.mirror124.level,1);assert.equal(stored.mirror124.recent.length,10);
""")
 staged=d/'index.html';staged.write_text(s)
 subprocess.run(['node',str(t),str(staged)],check=True)
p.write_text(s);sw.write_text(w)
print(new_label+': adaptive Mirror AI, exact player deck and unchanged campaign.')
