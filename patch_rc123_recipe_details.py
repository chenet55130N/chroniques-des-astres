from pathlib import Path
import sys,re,tempfile,subprocess
root=Path(sys.argv[1]);p=root/'index.html';sw=root/'sw.js'
s=p.read_text();w=sw.read_text()
official=root.name=='astralys-beta'
assert official or root.name=='astralys-rc12-test'
label='RC12.3 · OFFICIELLE R5' if official else 'RC12.3 · TEST R6'
new_label='RC12.3 · OFFICIELLE R6' if official else 'RC12.3 · TEST R7'
cache='v11-rc12-rules-official-9' if official else 'v11-rc12-rules-preview-9'
assert label in s and w.count(cache)==1
assert ('rc12preview_astralys_alpha5_v1' in s)==(not official)
assert 'function activeRecipes123()' in s
def replace(a,b):
    global s
    assert s.count(a)==1,'Recipe details anchor mismatch: '+a[:120]
    s=s.replace(a,b,1)
helper=r'''function fusionRecipeRows124(id){
    if(!cards[id])return '';
    const recipes=activeRecipes123().filter(([,out])=>out===id);
    if(!recipes.length)return '';
    const mini=c=>'<figure class="fr124mini"><img loading="lazy" decoding="async" src="'+esc(art(c))+'" alt=""><figcaption>'+esc(c.name)+'</figcaption></figure>';
    const row=([key])=>{const [a,b]=key.split('|');return '<div class="fr124row">'+mini(cards[a])+'<span class="fr124plus" aria-label="plus">+</span>'+mini(cards[b])+'</div>';};
    const remaining=recipes.length-1;
    return '<section class="fr124" aria-label="Recettes de fusion découvertes"><h3>Recette connue</h3>'+row(recipes[0])+(remaining?'<details class="fr124more"><summary>Autres recettes ('+remaining+')</summary><div class="fr124list">'+recipes.slice(1).map(row).join('')+'</div></details>':'')+'</section>';
}
'''
css=r'''<style id="rc123-fusion-recipes">
.modal .fr124{display:grid;gap:8px;min-width:0;padding:10px;border:1px solid #8e7554;border-radius:10px;background:#0d1426a0}
.modal .fr124 h3{margin:0;color:#efd399;font-size:17px}
.modal .fr124row{display:grid;grid-template-columns:minmax(0,1fr) 22px minmax(0,1fr);align-items:center;gap:5px;padding:8px 0}
.modal .fr124mini{margin:0;min-width:0;display:grid;justify-items:center;gap:5px;text-align:center;align-self:start}
.modal .fr124mini img{display:block;width:100%;max-width:112px;aspect-ratio:1/1;object-fit:cover;border:1px solid #c8a86d;border-radius:5px;background:#171426}
.modal .fr124mini figcaption{font-size:12px;line-height:1.25;color:#f0e2c9;overflow-wrap:anywhere}
.modal .fr124plus{text-align:center;color:#e5c27c;font-size:22px;font-weight:bold}
.modal .fr124more{margin:0;padding:0;border:0;background:none;min-width:0}
.modal .fr124more>summary{display:flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:8px;box-sizing:border-box;cursor:pointer;list-style:none;border:1px solid #a68a61;border-radius:8px;background:linear-gradient(180deg,#302b3e,#141625);color:#f5dfb7;font:600 14px/1.2 system-ui}
.modal .fr124more>summary::-webkit-details-marker{display:none}
.modal .fr124more>summary::after{content:'▾';font-size:12px}
.modal .fr124more[open]>summary::after{content:'▴'}
.modal .fr124list>.fr124row{border-top:1px solid #7d6a4755}
.modal:has(.fr124){max-height:calc(100dvh - 24px)}
.modal:has(.fr124)>.inspect-art{max-height:min(34dvh,290px);width:100%;object-fit:contain;justify-self:center}
@media(max-width:420px){.modal .fr124mini img{max-width:96px}.modal .fr124mini figcaption{font-size:11px}}
</style>'''
replace('function inspect(id){if(!cards[id])return;',helper+'function inspect(id){if(!cards[id])return;')
replace('''<div class="details">${describe(id)}</div><button onclick="closeModal()">Fermer</button>''','''<div class="details">${describe(id)}</div>${['collection','catalogue','codex'].includes(screen)?fusionRecipeRows124(id):''}<button onclick="closeModal()">Fermer</button>''')
replace('</head>',css+'</head>')
replace(label,new_label)
w=w.replace(cache,cache[:-1]+'10')
with tempfile.TemporaryDirectory() as d:
    d=Path(d)
    for i,script in enumerate(re.findall(r'<script(?:\s[^>]*)?>(.*?)</script>',s,re.S)+[w]):
        f=d/f'{i}.js';f.write_text(script);subprocess.run(['node','--check',str(f)],check=True)
    active=next(l for l in s.splitlines() if l.startswith('function activeRecipes123('))
    inspect=next(l for l in s.splitlines() if l.startswith('function inspect(id)'))
    t=d/'recipes.cjs'
    t.write_text("""const assert=require('node:assert/strict');
const cards=Object.fromEntries(['A','B','C','D','E','F','G','H','I','J'].map(id=>[id,{id,name:'Carte '+id}]));
cards.A.name='A & <B>';
const outcomes={'A|B':{id:'G',kind:'fusion'},'C|D':{id:'G',kind:'fusion'},'A|E':{id:'G',kind:'fail'},'B|E':{id:'H',kind:'fusion'},'A|A':{id:'G',kind:'fusion'},'E|F':{id:'G',kind:'fusion'},'I|J':{id:'H',kind:'fusion'}};
const fusePair=(a,b)=>outcomes[[a,b].sort().join('|')]||{id:b,kind:'fail'};
const save={discovered:{'A|B':'G','C|D':'G','A|E':'G','B|E':'G','A|A':'G','I|J':'H','A|missing':'G'}};
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const art=c=>'./assets/'+c.id+'.webp',cardHTML=c=>'<div class="card">'+c.id+'</div>',describe=id=>'Stats '+id;
let screen='collection',modal='';
const showModal=h=>{modal=h;};
const before=JSON.stringify(save);
"""+active+'\\n'+helper+'\\n'+inspect+"""
inspect('G');
assert.ok(modal.includes('Recette connue'));
assert.ok(modal.includes('Autres recettes (2)'));
assert.equal((modal.match(/class="fr124row"/g)||[]).length,3);
assert.equal((modal.match(/class="fr124mini"/g)||[]).length,6);
assert.ok(modal.includes('A &amp; &lt;B&gt;')&&modal.includes('Carte B')&&modal.includes('Carte D'));
assert.ok(!modal.includes('./assets/E.webp')&&!modal.includes('./assets/F.webp'));
assert.ok(modal.indexOf('Stats G')<modal.indexOf('Recette connue')&&modal.indexOf('Recette connue')<modal.indexOf('Fermer'));
inspect('H');assert.ok(modal.includes('Recette connue'));assert.ok(!modal.includes('Autres recettes'));
inspect('F');assert.ok(!modal.includes('Recette connue'));
screen='duel';inspect('G');assert.ok(!modal.includes('Recette connue'));
for(const tab of ['catalogue','codex']){screen=tab;inspect('G');assert.ok(modal.includes('Autres recettes (2)'));}
assert.equal(JSON.stringify(save),before);
console.log('Recipe details: first active discovery, expandable remaining recipes, images and names, no undiscovered or obsolete recipes, no change to duel or save.');
""")
    # Python strings used above contain literal newline separators.
    t.write_text(t.read_text().replace('}\\\\nfunction','}\\nfunction'))
    subprocess.run(['node',str(t)],check=True)
p.write_text(s);sw.write_text(w)
print(new_label+': known recipe thumbnails and expandable alternatives.')
