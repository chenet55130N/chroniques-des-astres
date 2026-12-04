from pathlib import Path
import sys,re,tempfile,subprocess
root=Path(sys.argv[1]);p=root/'index.html';sw=root/'sw.js'
s=p.read_text();w=sw.read_text()
official=root.name=='astralys-beta'
assert official or root.name=='astralys-rc12-test'
label='RC12.3 · OFFICIELLE R6' if official else 'RC12.3 · TEST R7'
new_label='RC12.3 · OFFICIELLE R7' if official else 'RC12.3 · TEST R8'
cache='v11-rc12-rules-official-10' if official else 'v11-rc12-rules-preview-10'
assert s.count(label)==1 and w.count(cache)==1
assert ('rc12preview_astralys_alpha5_v1' in s)==(not official)
helper=r'''
function availableQuestRewards125(s){
    const quests=A11.quests.filter(q=>q.chapter<=Math.min(8,Math.floor(s.completed.length/3))&&!s.claimed.includes(q.id)&&A11.progress(s,q)>=q.target).map(q=>({id:q.id,challenge:false,stars:q.stars}));
    const challenges=E11.challenges.filter(q=>!s.economy.claims.includes(q.id)&&E11.progress(s,q)>=q.target).map(q=>({id:q.id,challenge:true,stars:q.stars}));
    return [...quests,...challenges];
}
function questRewardButton125(s){
    const rewards=availableQuestRewards125(s),total=rewards.reduce((n,r)=>n+r.stars,0);
    return '<div class="quest-all125"><button type="button" class="primary" onclick="claimAll125()" '+(rewards.length?'':'disabled')+'>'+(rewards.length?'Tout récupérer · +'+total+' étoiles':'Aucune récompense à récupérer')+'</button><small>'+rewards.length+' récompense'+(rewards.length===1?'':'s')+' disponible'+(rewards.length===1?'':'s')+'</small></div>';
}
let claimingAll125=false;
function claimAll125(){
    if(claimingAll125||pendingMigrationB1)return false;
    claimingAll125=true;
    try{
        let s=E11.normalize(push11(),C11);
        const rewards=availableQuestRewards125(s);
        if(!rewards.length){openQuests11();return false;}
        const total=rewards.reduce((n,r)=>n+r.stars,0);
        const balance=s.stars;
        for(const r of rewards){
            s=r.challenge?E11.claim(s,C11,r.id):A11.claim(s,r.id);
            s=E11.sync(s,C11);
        }
        if(s.stars!==balance+total)throw Error('Total incohérent');
        save.c11=s;sync11();persist();render();
        openQuests11('+'+total+' étoiles récupérées · '+rewards.length+' récompense'+(rewards.length===1?'':'s'));
        return true;
    }catch(e){console.warn('Récupération groupée',e);openQuests11('Impossible de récupérer les récompenses. Réessaie.');return false;}
    finally{claimingAll125=false;}
}
'''
anchor='function openQuests11(){let s=E11.sync(push11(),C11);showModal('
assert s.count(anchor)==1
s=s.replace(anchor,helper+'function openQuests11(message=""){let s=E11.sync(push11(),C11);showModal(',1)
heading='<h2>Quêtes et défis</h2>'
assert s.count(heading)==1
addition=chr(36)+'''{message?'<p class="quest-feedback125" role="status">'+esc(message)+'</p>':''}'''+chr(36)+'{questRewardButton125(s)}'
s=s.replace(heading,heading+addition,1)
css='''<style id="rc123-quest-all">
.modal .quest-all125{display:grid;gap:6px;padding:10px;border:1px solid #927952;border-radius:10px;background:#141829;min-width:0}
.modal .quest-all125 button{width:100%;min-height:48px;white-space:normal;margin:0}
.modal .quest-all125 small{text-align:center;color:#cfc0a7}
.modal .quest-feedback125{margin:0;padding:8px;color:#bce6c5;text-align:center;font-weight:600}
</style>'''
assert s.count('</head>')==1
s=s.replace('</head>',css+'</head>',1).replace(label,new_label,1)
w=w.replace(cache,cache[:-2]+'11',1)
with tempfile.TemporaryDirectory() as d:
    d=Path(d)
    scripts=re.findall(r'<script(?:\s[^>]*)?>(.*?)</script>',s,re.S)
    for i,script in enumerate(scripts+[w]):
        f=d/f'{i}.js';f.write_text(script);subprocess.run(['node','--check',str(f)],check=True)
    renderer=next(l for l in s.splitlines() if l.startswith('function openQuests11('))
    test=d/'quest.cjs'
    test.write_text("""const assert=require('node:assert/strict');
const qs=[{id:0,chapter:0,name:'Q0',description:'D0',metric:'x',target:1,stars:5},{id:1,chapter:0,name:'Q1',description:'D1',metric:'x',target:1,stars:7},{id:2,chapter:1,name:'Q2',description:'D2',metric:'x',target:1,stars:9},{id:3,chapter:0,name:'Q3',description:'D3',metric:'y',target:5,stars:15}];
const cs=[{id:0,name:'C0',metric:'x',target:1,stars:8},{id:1,name:'C1',metric:'y',target:5,stars:20},{id:2,name:'C2',metric:'x',target:1,stars:4}];
const C11={},progress=(s,q)=>s.metrics[q.metric]||0;
const A11={quests:qs,progress,claim(s,id){let q=qs[id];assert.ok(q.chapter<=Math.floor(s.completed.length/3)&&!s.claimed.includes(id)&&progress(s,q)>=q.target);return {...s,stars:s.stars+q.stars,claimed:[...s.claimed,id]};}};
const E11={challenges:cs,progress,normalize:s=>structuredClone(s),sync:s=>s,claim(s,C,id){let q=cs[id];assert.ok(!s.economy.claims.includes(id)&&progress(s,q)>=q.target);s=structuredClone(s);s.stars+=q.stars;s.economy.claims.push(id);return s;}};
let save={stars:100,c11:{stars:100,completed:[],claimed:[0],economy:{claims:[2]},metrics:{x:1,y:0}}};
let pendingMigrationB1=false,persistCount=0,renderCount=0,modal='';
const push11=()=>save.c11,sync11=()=>{save.stars=save.c11.stars;},persist=()=>persistCount++,render=()=>renderCount++,showModal=h=>{modal=h;},esc=x=>x;
"""+helper+'\n'+renderer+"""
openQuests11();assert.ok(modal.includes('Tout récupérer · +15 étoiles'));assert.ok(modal.includes('2 récompenses disponibles'));
assert.equal(claimAll125(),true);assert.equal(save.stars,115);assert.deepEqual(save.c11.claimed,[0,1]);assert.deepEqual(save.c11.economy.claims,[2,0]);assert.equal(persistCount,1);assert.equal(renderCount,1);assert.ok(modal.includes('+15 étoiles récupérées'));
assert.ok(modal.includes('Aucune récompense à récupérer'));assert.ok(modal.includes('0 récompenses disponibles'));
assert.equal(claimAll125(),false);assert.equal(save.stars,115);assert.equal(persistCount,1);
save.c11.completed=[1,2,3];save.c11.metrics.y=5;openQuests11();
assert.ok(modal.includes('Tout récupérer · +44 étoiles'));assert.equal(claimAll125(),true);assert.equal(save.stars,159);assert.equal(persistCount,2);
assert.equal(claimAll125(),false);assert.equal(save.stars,159);
pendingMigrationB1=true;assert.equal(claimAll125(),false);
console.log('Quest rewards: quests and challenges, exact total, unavailable and claimed excluded, one persist, duplicate and migration blocked.');
""")
    subprocess.run(['node',str(test)],check=True)
p.write_text(s);sw.write_text(w)
print(new_label+': collect all available quest and challenge rewards.')
