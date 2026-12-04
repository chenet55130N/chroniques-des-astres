from pathlib import Path
import sys,re,tempfile,subprocess
root=Path(sys.argv[1]);p=root/'index.html';sw=root/'sw.js'
s=p.read_text();w=sw.read_text()
official=root.name=='astralys-beta'
assert official or root.name=='astralys-rc12-test'
label='RC12.3 · OFFICIELLE R4' if official else 'RC12.3 · TEST R5'
new_label='RC12.3 · OFFICIELLE R5' if official else 'RC12.3 · TEST R6'
cache='v11-rc12-rules-official-8' if official else 'v11-rc12-rules-preview-8'
assert label in s and w.count(cache)==1
assert ('rc12preview_astralys_alpha5_v1' in s)==(not official)
assert 'function activeRecipes123()' in s
def replace(a,b):
    global s
    assert s.count(a)==1,'Collection anchor mismatch: '+a[:120]
    s=s.replace(a,b,1)
replace('function discoveredRC2(){return new Set(Object.values(save.discovered||{}).filter(id=>cards[id]))}',
        'function discoveredRC2(){return new Set(activeRecipes123().map(([,id])=>id));}')
replace(label,new_label)
w=w.replace(cache,cache[:-1]+'9')
with tempfile.TemporaryDirectory() as d:
    d=Path(d)
    for i,script in enumerate(re.findall(r'<script(?:\s[^>]*)?>(.*?)</script>',s,re.S)+[w]):
        f=d/f'{i}.js';f.write_text(script);subprocess.run(['node','--check',str(f)],check=True)
    names=['activeRecipes123','stockRC2','copiesRC2','discoveredRC2','totalsRC2','listRC2','rowRC2']
    funcs=[next(l for l in s.splitlines() if l.startswith('function '+name+'(')) for name in names]
    t=d/'collection.cjs'
    t.write_text("""const assert=require('node:assert/strict');
const ids=['A','B','C','D','E','F','G','H','I','J','K','L'];
const all=ids.map(id=>({id,name:'Carte '+id,type:'monster',rarity:'Rare',stars:[0],atk:1000,def:500}));
const cards=Object.fromEntries(all.map(c=>[c.id,c]));
const outcomes={'A|B':{id:'C',kind:'fail'},'A|D':{id:'E',kind:'fusion'},'B|D':{id:'G',kind:'fusion'},'A|A':{id:'H',kind:'fusion'},'B|B':{id:'H',kind:'fail'},'A|I':{id:'J',kind:'fail'},'A|K':{id:'L',kind:'fail'}};
const fusePair=(a,b)=>outcomes[[a,b].sort().join('|')]||{id:b,kind:'fail'};
const save={discovered:{'A|B':'C','A|D':'E','B|D':'F','A|A':'H','B|B':'H','A|I':'J','A|K':'L'},owned:{J:1,L:2},deck:['L']};
let viewRC2='fusion',sortRC2='name',astroRC2='',rarityRC2='',statusRC2='',familyFilter='',filter='';
const rankRC2=['Commune','Peu commune','Rare','Épique','Légendaire'];
const typeRC2=c=>c.type;
const validRC2=()=>false,swapCandidateRC2=()=>null,esc=x=>x;
const cardHTML=c=>'VISIBLE:'+c.id;
const before=JSON.stringify(save);
"""+'\n'.join(funcs)+"""
const idsOf=a=>a.map(c=>c.id);
assert.deepEqual([...discoveredRC2()],['E','H']);
assert.deepEqual(idsOf(listRC2()),['E','H']);
assert.equal(totalsRC2().fusion,2);assert.equal(totalsRC2().known,4);
assert.ok(rowRC2(cards.E,discoveredRC2()).includes('FUSION DÉCOUVERTE'));
for(const id of ['C','F']){
 const h=rowRC2(cards[id],discoveredRC2());
 assert.ok(h.includes('NON DÉCOUVERTE'));assert.ok(!h.includes('VISIBLE:'));assert.ok(!h.includes('FUSION DÉCOUVERTE'));
}
viewRC2='owned';assert.deepEqual(idsOf(listRC2()),['J','L']);
viewRC2='deck';assert.deepEqual(idsOf(listRC2()),['L']);
viewRC2='reserve';assert.deepEqual(idsOf(listRC2()),['J','L']);
assert.ok(rowRC2(cards.J,discoveredRC2()).includes('EN RÉSERVE'));
assert.ok(rowRC2(cards.L,discoveredRC2()).includes('DANS LE DECK'));
viewRC2='all';filter='Carte C';assert.deepEqual(listRC2(),[]);
filter='Carte E';assert.deepEqual(idsOf(listRC2()),['E']);
assert.equal(JSON.stringify(save),before);
save.discovered['A|B']='C';outcomes['A|B']={id:'C',kind:'fusion'};viewRC2='fusion';filter='';
assert.ok(idsOf(listRC2()).includes('C'));
console.log('Collection: obsolete and changed discoveries hidden, active alternate recipe retained, owned cards and deck preserved, catalogue unknown and search consistent, counters updated, no save mutation.');
""")
    subprocess.run(['node',str(t)],check=True)
p.write_text(s);sw.write_text(w)
print(new_label+': collection and grimoire share active recipe filter; save data unchanged.')
