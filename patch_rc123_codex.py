from pathlib import Path
import sys,re,tempfile,subprocess
root=Path(sys.argv[1]);p=root/'index.html';sw=root/'sw.js'
s=p.read_text();w=sw.read_text()
official=root.name=='astralys-beta'
label='RC12.3 · OFFICIELLE R3' if official else 'RC12.3 · TEST R4'
new_label='RC12.3 · OFFICIELLE R4' if official else 'RC12.3 · TEST R5'
cache='v11-rc12-rules-official-7' if official else 'v11-rc12-rules-preview-7'
assert label in s and w.count(cache)==1
assert ('rc12preview_astralys_alpha5_v1' in s)==(not official)
def replace(a,b):
    global s
    assert s.count(a)==1,'Grimoire anchor mismatch: '+a[:120]
    s=s.replace(a,b,1)
helper="""function activeRecipes123(){return Object.entries(save.discovered||{}).filter(([k,id])=>{const pair=k.split('|');if(pair.length!==2||!cards[pair[0]]||!cards[pair[1]]||!cards[id])return false;const result=fusePair(pair[0],pair[1]);return result?.kind==='fusion'&&result.id===id;});}
"""
replace('function codex(){const entries=Object.entries(save.discovered);',helper+'function codex(){const entries=activeRecipes123();')
# Remove the RC7 wrapper which displayed an obsolete status column.
s,n=re.subn(r'^const oldCodex7=codex;codex=function\(\)\{.*\};\n','',s,flags=re.M)
assert n==1
replace('combinaisons exactes découvertes. Les familles et la puissance des ingrédients comptent.','recettes actives découvertes. Toutes les recettes affichées permettent de reproduire le résultat indiqué.')
replace('Les combinaisons réussies en duel sont inscrites ici. Une fusion ne donne pas directement sa carte à ta collection.','Retrouve les ingrédients de tes fusions découvertes. Seules les recettes encore réalisables sont affichées. Une fusion ne donne pas directement sa carte à ta collection.')
replace('Aucune formule découverte pour le moment.','Aucune recette active découverte pour le moment.')
replace('Les anciennes découvertes restent dans le grimoire.','Le grimoire affiche uniquement les recettes découvertes encore réalisables.')
replace(label,new_label)
w=w.replace(cache,cache[:-1]+'8')
assert 'État RC7' not in s and 'Ancienne recette' not in s
with tempfile.TemporaryDirectory() as d:
    d=Path(d)
    for i,script in enumerate(re.findall(r'<script(?:\s[^>]*)?>(.*?)</script>',s,re.S)+[w]):
        f=d/f'{i}.js';f.write_text(script);subprocess.run(['node','--check',str(f)],check=True)
    # Exercise exact grimoire renderer against valid, obsolete, changed, and malformed entries.
    lines=s.splitlines()
    funcs=[next(l for l in lines if l.startswith('function '+name+'(')) for name in ['activeRecipes123','codex']]
    t=d/'codex.cjs'
    t.write_text("""const assert=require('node:assert/strict');
const cards=Object.fromEntries(['A','B','C','D','E','F','G','H','I','J'].map(id=>[id,{name:id}]));
const outcomes={'A|B':{id:'C',kind:'fusion'},'A|D':{id:'E',kind:'fail'},'B|D':{id:'F',kind:'fusion'},'A|A':{id:'G',kind:'fusion'},'H|I':{id:'J',kind:'fusion'}};
const fusePair=(a,b)=>outcomes[[a,b].sort().join('|')]||{id:b,kind:'fail'};
const esc=x=>x;
const save={discovered:{'A|B':'C','A|D':'E','B|D':'G','A|A':'G','H|I':'J','A|missing':'C','A|B|D':'F','B|C':'missing'}};
const before=JSON.stringify(save);
"""+'\n'.join(funcs)+"""
assert.deepEqual(activeRecipes123(),[['A|B','C'],['A|A','G'],['H|I','J']]);
const html=codex();
assert.ok(html.includes('3 recettes actives découvertes'));
assert.ok(html.includes('A + B')&&html.includes('A + A')&&html.includes('H + I'));
assert.ok(!html.includes('A + D')&&!html.includes('B + D')&&!html.includes('missing'));
assert.ok(!html.includes('État RC7')&&!html.includes('Ancienne recette'));
assert.equal((html.match(/<tbody>/g)||[]).length,1);
assert.equal(JSON.stringify(save),before);
save.discovered={'A|D':'E'};
assert.ok(codex().includes('Aucune recette active découverte'));
assert.ok(!codex().includes('<tbody>'));
console.log('Grimoire: valid discoveries only, exact current output, obsolete and changed recipes hidden, repeated ingredient and support recipe kept, no save mutation.');
""")
    subprocess.run(['node',str(t)],check=True)
p.write_text(s);sw.write_text(w)
print(new_label+': grimoire actif uniquement, équilibre et sauvegardes conservés.')
