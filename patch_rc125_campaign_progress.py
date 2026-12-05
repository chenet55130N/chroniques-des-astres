from pathlib import Path
import re,sys,tempfile,subprocess
root=Path(sys.argv[1]);p=root/'index.html';sw=root/'sw.js'
s=p.read_text();w=sw.read_text()
official=root.name=='astralys-beta'
assert official or root.name=='astralys-rc12-test'
assert ('rc12preview_astralys_alpha5_v1' in s)==(not official)
label='RC12.5 · OFFICIELLE R3' if official else 'RC12.5 · TEST R3'
new_label=label[:-1]+'4'
cache='v11-rc125-sanctuaire-official-3' if official else 'v11-rc125-sanctuaire-preview-3'
assert s.count(label)==1 and w.count(cache)==1
def replace(a,b):
 global s
 assert s.count(a)==1,'Campaign anchor mismatch: '+a[:120]
 s=s.replace(a,b,1)
# Match campaign's canonical completion predicate, including celestial masters and the final.
a=s.index('function celTile(d,free){')
b=s.index('\n',a)
tile=s[a:b]
assert "let replay=!free&&won&&lock;" in tile
tile=tile.replace("let replay=!free&&won&&lock;","").replace("lock&&!replay","lock").replace("free||replay","free").replace("replay?'Rejouer':lock?", "lock?")
assert 'replay' not in tile
s=s[:a]+tile+s[b:]
a=s.index("campaign=function(){let free=screen==='free',s=state11(),titles=")
b=s.index('\n',a)
old=s[a:b]
assert "celOrder.filter(id=>celChapter(id)===i&&(!free||A11.canPlay(s,id,true)))" in old
helper="""function campaignIds125(s,free,chapter){return celOrder.filter(id=>celChapter(id)===chapter&&(free?A11.canPlay(s,id,true):!celWon(id,s)));}
"""
new=old.replace('${celStatus()}',"${free?'':celStatus()}").replace("titles.map((t,i)=>\x60<section", "titles.map((t,i)=>campaignIds125(s,free,i).length?\x60<section").replace("celOrder.filter(id=>celChapter(id)===i&&(!free||A11.canPlay(s,id,true)))","campaignIds125(s,free,i)").replace("</div></section>\x60).join('')","</div></section>\x60:'').join('')")
assert new!=old and "titles.map((t,i)=>campaignIds125(s,free,i).length?" in new and "</div></section>\x60:'').join('')" in new
s=s[:a]+helper+new+s[b:]
# Non-free starts/dialogues already use canPlay. Keep that central gate, and
# make free eligibility use the same true completion definition (including final).
anchor="A11.canPlay=function(s,id,free=false){if(free)return id==='mirror'||(id>=27?celState().completed.includes(id):s.completed.includes(id));return celNext(s)?.id===id"
replace(anchor,"A11.canPlay=function(s,id,free=false){if(free)return id==='mirror'||(celOrder.includes(id)&&celWon(id,s));return !celWon(id,s)&&celNext(s)?.id===id")
replace(label,new_label)
w=w.replace(cache,cache[:-1]+'4',1)
assert all(x in s for x in ('sanctuaire125','choc125scene','choc125pregrid','enemyCinemaFactor124','mirrorNext124'))
with tempfile.TemporaryDirectory() as d:
 d=Path(d)
 scripts=re.findall(r'<script(?:\s[^>]*)?>(.*?)</script>',s,re.S)
 for i,script in enumerate(scripts+[w]):
  f=d/f'{i}.js';f.write_text(script);subprocess.run(['node','--check',str(f)],check=True)
 test=d/'campaign.cjs'
 test.write_text(r"""const fs=require('fs'),assert=require('node:assert/strict');
const h=fs.readFileSync(process.argv[2],'utf8'),src=[...h.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]).sort((a,b)=>b.length-a.length)[0];
const nodes={},stub=()=>({innerHTML:'',value:'',classList:{add(){},remove(){},toggle(){}},style:{},querySelector(){return null}});
const doc={body:stub(),getElementById(id){return nodes[id]??=stub()},querySelector(){return null},querySelectorAll(){return []},addEventListener(){}};
const storage=new Map();
const tests=String.raw`
{
 render=()=>{};sound=()=>{};enqueue=()=>{};let modals=0;showModal=()=>{modals++};closeModal=()=>{};
 function buttons(h){return [...h.matchAll(/<button([^>]*?)onclick="dialogue11\('([^']+)',(true|false)\)"[^>]*>/g)].map(m=>({id:m[2]==='mirror'?'mirror':Number(m[2]),free:m[3]==='true',disabled:/\bdisabled\b/.test(m[1])}));}
 assert.equal(celOrder.length,35);
 for(let n=0;n<=celOrder.length;n++){
  save=fresh();sync11();save.sound=false;fxSpeed=0;pr12State().stage=12;
  const done=celOrder.slice(0,n),remaining=celOrder.slice(n);
  save.c11.completed=done.filter(id=>id<27);save.c11.fragments=n>=24?255:(1<<Math.floor(n/3))-1;
  celState().completed=done.filter(id=>id>=27);celState().final=done.includes(26);sync11();
  const deck=JSON.stringify(save.deck),owned=JSON.stringify(save.owned),progress=JSON.stringify([save.c11.completed,celState().completed,celState().final,save.c11.fragments]);
  screen='campaign';const ch=campaign(),cb=buttons(ch);
  assert.deepEqual([...new Set(cb.map(b=>b.id))],remaining,'campaign list n='+n);
  assert.ok(cb.every(b=>!b.free));assert.ok(!ch.includes('>Rejouer</button>'));
  const unlocked=cb.filter(b=>!b.disabled);
  if(remaining.length){assert.ok(unlocked.length>=1&&unlocked.every(b=>b.id===remaining[0]),'only next enabled n='+n);}
  else {assert.ok(ch.includes('Campagne terminée'));assert.equal(cb.length,0);}
  assert.equal((ch.match(/class="celestialChapter"/g)||[]).length,new Set(remaining.map(celChapter)).size);
  for(const id of done){assert.equal(A11.canPlay(state11(),id,false),false);game=null;modals=0;dialogue11(id,false);start(id,false);assert.equal(modals,0);assert.equal(game,null);}
  for(const id of remaining.slice(1))assert.equal(A11.canPlay(state11(),id,false),false);
  screen='free';const fb=buttons(campaign());
  assert.ok(fb.every(b=>b.free));assert.deepEqual(fb.map(b=>b.id),['mirror',...done],'free list n='+n);
  assert.ok(fb.filter(b=>b.free).every(b=>!b.disabled));
  for(const id of done)assert.equal(A11.canPlay(state11(),id,true),true);
  for(const id of remaining)assert.equal(A11.canPlay(state11(),id,true),false);
  assert.equal(JSON.stringify(save.deck),deck);assert.equal(JSON.stringify(save.owned),owned);assert.equal(JSON.stringify([save.c11.completed,celState().completed,celState().final,save.c11.fragments]),progress);
 }
 save=fresh();sync11();save.sound=false;pr12State().stage=0;screen='campaign';assert.ok(campaign().includes('PROLOGUE'));assert.equal(buttons(campaign()).length,0);
 console.log('PASS all 36 campaign progression states: defeated hidden, only next playable, future locked, completed chapters hidden, free duel retains defeated and Mirror, final and prologue handled, progress/deck/ownership unchanged.');
}
`;
new Function('document','window','localStorage','setTimeout','clearTimeout','navigator','module','assert',src+'\n'+tests)(doc,{},{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,String(v)),removeItem:k=>storage.delete(k)},()=>0,()=>{},{},undefined,assert);
""")
 staged=d/'index.html';staged.write_text(s)
 subprocess.run(['node',str(test),str(staged)],check=True)
p.write_text(s);sw.write_text(w)
print(new_label+': defeated campaign opponents available only in free duels; all previous features retained.')
