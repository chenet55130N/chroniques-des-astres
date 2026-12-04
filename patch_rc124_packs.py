from pathlib import Path
import sys,re,tempfile,subprocess
root=Path(sys.argv[1]);p=root/'index.html';sw=root/'sw.js'
s=p.read_text();w=sw.read_text()
official=root.name=='astralys-beta'
assert official or root.name=='astralys-rc12-test'
label='RC12.3 · OFFICIELLE R8' if official else 'RC12.3 · TEST R9'
new_label='RC12.4 · OFFICIELLE' if official else 'RC12.4 · TEST'
cache='v11-rc12-rules-official-12' if official else 'v11-rc12-rules-preview-12'
assert s.count(label)==1 and w.count(cache)==1
assert ('rc12preview_astralys_alpha5_v1' in s)==(not official)
helper=r'''
const pack124Grades={
 bronze:{name:'Bronze',cost:25,unlock:0,color:'#bf8b60',normal:[90,10,0,0],bonus:[70,30,0,0]},
 argent:{name:'Argent',cost:45,unlock:6,color:'#b7c8df',normal:[65,35,0,0],bonus:[0,85,15,0]},
 or:{name:'Or',cost:65,unlock:15,color:'#efd076',normal:[45,55,0,0],bonus:[0,55,35,10]}
};
const pack124Rarities=['Commune','Rare','Épique','Légendaire'];
let pack124FusionIds=null,pack124Pending=null,pack124Busy=false,pack124Receipt=null;
function pack124FusionOutputs(){
 if(pack124FusionIds)return pack124FusionIds;
 const result=new Set(Object.values(supportRecipes8));
 const m=C11.cards.filter(c=>c.type==='monster');
 for(let i=0;i<m.length;i++)for(let j=i;j<m.length;j++){
  const f=fusePair(m[i].id,m[j].id);if(f.kind==='fusion')result.add(f.id);
 }
 for(const c of C11.cards)if(c.id.startsWith('F')||c.ingredients?.length)result.add(c.id);
 pack124FusionIds=result;return result;
}
function pack124Pools(){
 const known=new Set(activeRecipes123().map(([,id])=>id)),fusion=pack124FusionOutputs();
 const unlocked={completed:Array.from({length:27},(_,i)=>i)};
 return pack124Rarities.map(r=>C11.cards.filter(c=>c.rarity===r&&c.type!=='relic'&&!/^CEL_|^PR12|^R_/.test(c.id)&&E11.available(unlocked,c)&&(!fusion.has(c.id)||known.has(c.id))));
}
function pack124Ready(g,pools){return !!g&&g.normal.every((w,i)=>!(w||g.bonus[i])||pools[i].length>=2);}
function pack124Pick(weights,rng){let n=rng()*100;for(let i=0;i<weights.length;i++){n-=weights[i];if(n<0)return i;}throw Error('Probabilités invalides');}
function pack124Draw(g,pools,rng=Math.random){
 if(!pack124Ready(g,pools))throw Error('Pochette indisponible');
 const out=[];
 for(const weights of [g.normal,g.normal,g.bonus]){
  const i=pack124Pick(weights,rng);
  const pool=pools[i].filter(c=>out.filter(id=>id===c.id).length<2);
  if(!pool.length)throw Error('Tirage indisponible');
  out.push(pool[Math.floor(rng()*pool.length)].id);
 }
 return out;
}
function pack124Random(){
 if(typeof crypto!=='undefined'&&crypto.getRandomValues)return crypto.getRandomValues(new Uint32Array(1))[0]/4294967296;
 return Math.random();
}
function pack124Transaction(s,key,pools,rng=Math.random){
 const g=pack124Grades[key];
 if(!g||s.completed.length<g.unlock||s.stars<g.cost||!pack124Ready(g,pools))return null;
 const next=E11.normalize(s,C11),ids=pack124Draw(g,pools,rng);
 next.stars-=g.cost;
 for(const id of ids)next.economy.owned[id]=(next.economy.owned[id]||0)+1;
 next.economy.serial++;
 next.metrics.purchases=(next.metrics.purchases||0)+3;
 return {state:E11.sync(next,C11),ids};
}
function pack124Tabs(active){return '<div class="pack124tabs"><button class="'+(active?'':'primary')+'" onclick="openMarket11()">Achat individuel</button><button class="'+(active?'primary':'')+'" onclick="openPacks124()">Pochettes mystères</button></div>';}
function pack124Art(g){return '<svg class="pack124art" viewBox="0 0 110 145" aria-hidden="true"><rect x="7" y="3" width="96" height="139" rx="8" fill="#231c32" stroke="'+g.color+'" stroke-width="2"/><path d="M12 12H98M12 133H98" stroke="'+g.color+'" stroke-width="4" stroke-dasharray="3 3"/><circle cx="55" cy="68" r="32" fill="#131728" stroke="'+g.color+'" stroke-width="2"/><circle cx="55" cy="68" r="25" fill="none" stroke="'+g.color+'"/><path d="M55 35L62 60L87 68L62 76L55 101L48 76L23 68L48 60Z" fill="'+g.color+'"/><text x="55" y="27" text-anchor="middle" fill="'+g.color+'" font-size="10">ASTRALYS</text><text x="55" y="119" text-anchor="middle" fill="'+g.color+'" font-size="14" font-weight="bold">'+g.name.toUpperCase()+'</text></svg>';}
function pack124Odds(g){return '<details class="pack124odds"><summary>Probabilités</summary><table><thead><tr><th>Rareté</th><th>Cartes 1 et 2<br>chacune</th><th>Carte 3</th></tr></thead><tbody>'+pack124Rarities.map((r,i)=>'<tr><td>'+r+'</td><td>'+g.normal[i]+' %</td><td>'+g.bonus[i]+' %</td></tr>').join('')+'</tbody></table></details>';}
function openPacks124(message=''){
 pack124Pending=null;marketPending126=null;
 const s=push11(),pools=pack124Pools();
 const items=Object.entries(pack124Grades).map(([key,g])=>{
 const unlocked=s.completed.length>=g.unlock,ready=pack124Ready(g,pools),affordable=s.stars>=g.cost;
 const note=!unlocked?'Déblocage : '+g.unlock+' adversaires principaux vaincus':!ready?'Tirages indisponibles pour le moment':!affordable?'Solde insuffisant':key==='or'?'Rare garantie · 10 % légendaire':key==='argent'?'Rare garantie · 15 % épique':'43,3 % de chance d’au moins une rare';
 return '<article class="pack124offer" style="--pack-color:'+g.color+'">'+pack124Art(g)+'<div class="pack124info"><h3>'+g.name+' · '+g.cost+' étoiles</h3><p>3 cartes mystères</p><p>'+note+'</p>'+pack124Odds(g)+'<button class="primary" onclick="confirmPack124(\''+key+'\')" '+(unlocked&&ready&&affordable?'':'disabled')+'>Acheter · '+g.cost+' étoiles</button></div></article>';
 }).join('');
 showModal('<div class="pack124"><h2>Marché</h2>'+pack124Tabs(true)+'<p class="marketBalance126">Solde : <strong>'+s.stars+' étoiles</strong></p>'+(message?'<p role="status">'+esc(message)+'</p>':'')+'<p>Trois cartes de types variés. Les cartes exclusives et les fusions inconnues sont exclues. Les doublons sont possibles (maximum deux identiques).</p>'+items+(pack124Receipt?'<button onclick="showPack124()">Revoir la dernière ouverture</button>':'')+'<button onclick="closeModal()">Fermer le marché</button></div>');
}
function confirmPack124(key){
 if(pack124Busy||pendingMigrationB1)return false;
 const g=pack124Grades[key],s=push11();
 if(!g||s.completed.length<g.unlock||s.stars<g.cost||!pack124Ready(g,pack124Pools())){openPacks124('Pochette indisponible.');return false;}
 pack124Pending=key;
 showModal('<div class="pack124"><h2>Confirmer l’achat</h2>'+pack124Art(g)+'<p>Pochette '+g.name+' · 3 cartes</p><p>Prix : '+g.cost+' étoiles · Solde après achat : '+(s.stars-g.cost)+' étoiles</p>'+pack124Odds(g)+'<div class="pack124tabs"><button onclick="openPacks124()">Annuler</button><button class="primary" onclick="purchasePack124()">Confirmer</button></div></div>');return true;
}
function purchasePack124(){
 if(pack124Busy||pendingMigrationB1||!pack124Pending)return false;
 const key=pack124Pending;pack124Pending=null;pack124Busy=true;
 try{
  const result=pack124Transaction(push11(),key,pack124Pools(),pack124Random);
  if(!result){openPacks124('Achat impossible : vérifie ton solde.');return false;}
  save.c11=result.state;sync11();persist();
  pack124Receipt={key,ids:result.ids,revealed:[false,false,false]};
  render();showPack124();return true;
 }catch(e){console.warn('Pochette',e);openPacks124('Ouverture impossible.');return false;}
 finally{pack124Busy=false;}
}
function revealPack124(i){
 if(!pack124Receipt)return;
 if(i===-1)pack124Receipt.revealed.fill(true);
 else if(Number.isInteger(i)&&i>=0&&i<3)pack124Receipt.revealed[i]=true;
 showPack124();
}
function showPack124(){
 const r=pack124Receipt;if(!r)return openPacks124();
 const g=pack124Grades[r.key];
 const items=r.ids.map((id,i)=>{const c=cards[id];return r.revealed[i]?'<div class="pack124revealed pack124rarity'+pack124Rarities.indexOf(c.rarity)+'">'+cardHTML(c)+'<small>'+esc(c.rarity)+'</small></div>':'<button class="pack124back" aria-label="Révéler la carte '+(i+1)+'" onclick="revealPack124('+i+')"><span>✦</span><strong>?</strong><small>Révéler</small></button>';}).join('');
 showModal('<div class="pack124"><h2>Pochette '+g.name+'</h2><p>3 cartes ajoutées à ta collection.</p><div class="pack124reveal">'+items+'</div>'+(!r.revealed.every(Boolean)?'<button class="primary" onclick="revealPack124(-1)">Tout révéler</button>':'')+'<button onclick="openPacks124()">Retour au marché</button></div>');
}
'''
css=r'''<style id="rc124-packs">
.pack124,.pack124info{display:grid;gap:8px;min-width:0}.pack124 h2,.pack124 h3,.pack124 p{margin:0}.pack124 h2{text-align:center}.pack124 p{font-size:13px;line-height:1.4}.pack124tabs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}.pack124tabs button{min-width:0;min-height:44px;padding:7px 4px;white-space:normal}
.pack124offer{display:grid;grid-template-columns:minmax(76px,29%) minmax(0,1fr);align-items:center;gap:10px;padding:9px;border:1px solid var(--pack-color);border-radius:10px;background:linear-gradient(130deg,#252139,#101827)}.pack124offer h3{color:var(--pack-color);font-size:17px}.pack124art{display:block;width:100%;max-width:145px;margin:auto}.pack124info button{width:100%;min-height:44px;white-space:normal}.pack124odds{font-size:11px;min-width:0}.pack124odds summary{cursor:pointer;color:#ecd198;padding:6px}.pack124odds table{width:100%;font-size:10px}.pack124odds td,.pack124odds th{padding:3px;text-align:right}.pack124odds td:first-child,.pack124odds th:first-child{text-align:left}
.pack124reveal{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;align-items:start}.pack124back{width:100%;min-width:0;aspect-ratio:2/3;display:grid;place-items:center;align-content:center;gap:8px;background:radial-gradient(ellipse,#44305c,#141527);border:1px solid #d6b571;color:#f5dc9c}.pack124back span{font-size:24px}.pack124back strong{font-size:30px}.pack124revealed{min-width:0;display:grid;gap:4px;padding:3px;border:1px solid #aeb8c7;border-radius:6px;text-align:center;animation:pack124flash .55s ease-out}.pack124revealed .card{width:100%;min-width:0;margin:0;box-sizing:border-box}.pack124revealed .cardname{font-size:clamp(8px,2.1vw,12px);overflow-wrap:anywhere}.pack124revealed .numbers{font-size:9px}.pack124rarity1{border-color:#6eaeff}.pack124rarity2{border-color:#c691ff;box-shadow:0 0 13px #b365ff55}.pack124rarity3{border-color:#ffe19b;box-shadow:0 0 24px #ffd36388;animation:pack124flash .8s ease-out}.pack124revealed small{font-size:11px}.pack124>button{min-height:44px}
@keyframes pack124flash{from{opacity:.3;transform:scale(.88);filter:brightness(2)}to{opacity:1;transform:scale(1);filter:brightness(1)}}@media(prefers-reduced-motion:reduce){.pack124revealed{animation:none}}
</style>'''
anchor="shop=function(){openMarket11()};buyPack=function(){openMarket11()};"
assert s.count(anchor)==1
s=s.replace(anchor,helper+"\nshop=function(){openMarket11()};buyPack=function(){openPacks124()};",1)
anchor="showModal('<div class=\"market126\"><h2>Marché</h2><p"
assert s.count(anchor)==1
s=s.replace(anchor,"showModal('<div class=\"market126\"><h2>Marché</h2>'+pack124Tabs(false)+'<p",1)
assert s.count('</head>')==1
s=s.replace('</head>',css+'</head>',1).replace(label,new_label,1)
s=s.replace('V11.0 RC12.3','V11.0 RC12.4')
w=w.replace(cache,cache[:-2]+'13',1)
with tempfile.TemporaryDirectory() as d:
    d=Path(d)
    scripts=re.findall(r'<script(?:\s[^>]*)?>(.*?)</script>',s,re.S)
    for i,script in enumerate(scripts+[w]):
        f=d/f'{i}.js';f.write_text(script);subprocess.run(['node','--check',str(f)],check=True)
    t=d/'packs.cjs'
    t.write_text("""const fs=require('fs'),assert=require('node:assert/strict');
const h=fs.readFileSync(process.argv[2],'utf8'),src=[...h.matchAll(/<script(?:\\s[^>]*)?>([\\s\\S]*?)<\\/script>/g)].map(m=>m[1]).sort((a,b)=>b.length-a.length)[0];
let nodes={};let stub=()=>({innerHTML:'',value:'',classList:{add(){},remove(){},toggle(){}},style:{},querySelector(){return null}});let doc={body:stub(),getElementById(id){return nodes[id]??=stub()},querySelector(){return null},querySelectorAll(){return []},addEventListener(){}};
const tests=String.raw`
{
save=fresh();sync11();render=()=>{};persist=()=>{};showModal=h=>{globalThis.lastModal=h;};save.stars=500;push11();
const pools=pack124Pools(),eligible=new Set(pools.flat().map(c=>c.id)),fusion=pack124FusionOutputs();
assert.ok(pools.every(p=>p.length>=2));
assert.ok(pools.flat().every(c=>!fusion.has(c.id)&&c.type!=='relic'&&!/^CEL_|^PR12|^R_/.test(c.id)));
let seed=1234567;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const expect={bronze:[20.5,0.433,0,0],argent:[36.7,1,.15,0],or:[52,1,.45,.10]};
for(const [key,g] of Object.entries(pack124Grades)){
 let sum=0,rare=0,epic=0,legend=0;
 for(let i=0;i<200000;i++){const ids=pack124Draw(g,pools,rand);assert.equal(ids.length,3);assert.ok(new Set(ids).size>=2&&ids.every(id=>eligible.has(id)));let best=Math.max(...ids.map(id=>pack124Rarities.indexOf(cards[id].rarity)));sum+=ids.reduce((n,id)=>n+E11.price(cards[id]),0);rare+=best>=1;epic+=best>=2;legend+=best>=3;}
 let result=[sum/200000,rare/200000,epic/200000,legend/200000];assert.ok(Math.abs(result[0]-expect[key][0])<.25&&result[0]<g.cost);for(let i=1;i<4;i++)assert.ok(Math.abs(result[i]-expect[key][i])<.006);
 console.log(key,JSON.stringify(result));
}
let state=push11(),before=JSON.stringify(state);assert.equal(pack124Transaction(state,'argent',pools,rand),null);assert.equal(pack124Transaction(state,'or',pools,rand),null);assert.equal(pack124Transaction({...state,stars:24},'bronze',pools,rand),null);
let tx=pack124Transaction(state,'bronze',pools,rand);assert.equal(JSON.stringify(state),before);assert.equal(tx.state.stars,475);assert.equal(tx.ids.length,3);
for(const id of new Set(tx.ids))assert.equal(tx.state.economy.owned[id],(state.economy.owned[id]||0)+tx.ids.filter(x=>x===id).length);
let deck=JSON.stringify(save.deck);assert.equal(confirmPack124('bronze'),true);assert.equal(save.stars,500);assert.equal(purchasePack124(),true);assert.equal(save.stars,475);assert.equal(purchasePack124(),false);revealPack124(-1);assert.equal(save.stars,475);assert.equal(JSON.stringify(save.deck),deck);assert.ok(validSaveB1(save));
save.c11.completed=Array.from({length:6},(_,i)=>i);assert.ok(pack124Transaction(push11(),'argent',pools,rand));assert.equal(pack124Transaction(push11(),'or',pools,rand),null);
save.c11.completed=Array.from({length:15},(_,i)=>i);assert.ok(pack124Transaction(push11(),'or',pools,rand));
let found=false;for(const k of Object.keys(supportRecipes8)){const pair=k.split('|');if(pair.length!==2||!cards[pair[0]]||!cards[pair[1]])continue;const f=fusePair(...pair);if(f.kind==='fusion'&&C11.cards.some(c=>c.id===f.id&&pack124Rarities.includes(c.rarity))){save.discovered[k]=f.id;assert.ok(pack124Pools().flat().some(c=>c.id===f.id));found=true;break;}}assert.ok(found);
console.log('Packs: 600000 openings, exact prices, odds, unlocks, exclusive/unknown fusion exclusions, active discovery inclusion, no triple duplicate, debit and inventory, no duplicate charge, valid save and unchanged deck.');
}
`;
new Function('document','window','localStorage','setTimeout','clearTimeout','navigator','module','assert',src+'\\n'+tests)(doc,{},{getItem:()=>null,setItem(){}},()=>0,()=>{},{},undefined,assert);
""")
    staged=d/'index.html';staged.write_text(s)
    subprocess.run(['node',str(t),str(staged)],check=True)
p.write_text(s);sw.write_text(w)
print(new_label+': three mystery pack tiers with verified odds and inventory.')
