from pathlib import Path
import sys,re,tempfile,subprocess
root=Path(sys.argv[1]);p=root/'index.html';sw=root/'sw.js'
s=p.read_text();w=sw.read_text()
official=root.name=='astralys-beta'
assert official or root.name=='astralys-rc12-test'
label='RC12.3 · OFFICIELLE R7' if official else 'RC12.3 · TEST R8'
new_label='RC12.3 · OFFICIELLE R8' if official else 'RC12.3 · TEST R9'
cache='v11-rc12-rules-official-11' if official else 'v11-rc12-rules-preview-11'
assert s.count(label)==1 and w.count(cache)==1
assert ('rc12preview_astralys_alpha5_v1' in s)==(not official)
helper=r'''let marketFilter11='';
const market126={type:'',family:'',rarity:'',astro:'',sort:'price+',page:0};
const MARKET_PAGE126=24, MARKET_MAX126=99;
let marketPending126=null,marketBusy126=false;
function marketNorm126(x){return String(x).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();}
function marketList126(s){
 const m=market126,query=marketNorm126(marketFilter11);
 const list=C11.cards.filter(c=>E11.available(s,c)&&(!query||marketNorm126(c.name).includes(query))&&(!m.type||typeRC2(c)===m.type)&&(!m.family||(c.type==='monster'&&String(c.f)===m.family))&&(!m.rarity||c.rarity===m.rarity)&&(!m.astro||(c.type==='monster'&&c.stars.map(String).includes(m.astro))));
 const name=(a,b)=>a.name.localeCompare(b.name,'fr');
 const val=c=>m.sort.startsWith('price')?E11.price(c):m.sort.startsWith('atk')?(c.atk??-1):(c.def??-1);
 return list.sort((a,b)=>m.sort==='name'?name(a,b):(val(a)-val(b))*(m.sort.endsWith('-')?-1:1)||name(a,b));
}
function marketPage126(s){const list=marketList126(s),pages=Math.max(1,Math.ceil(list.length/MARKET_PAGE126));market126.page=Math.min(pages-1,Math.max(0,market126.page));return {count:list.length,pages,items:list.slice(market126.page*MARKET_PAGE126,(market126.page+1)*MARKET_PAGE126)};}
function marketSet126(field,value){if(!['type','family','rarity','astro','sort'].includes(field))return;market126[field]=value;market126.page=0;marketRefresh126();}
function marketSearch126(value){marketFilter11=value;market126.page=0;marketRefresh126();}
function marketReset126(){Object.assign(market126,{type:'',family:'',rarity:'',astro:'',sort:'price+',page:0});marketFilter11='';openMarket11();}
function marketMove126(delta){market126.page+=delta;marketRefresh126();$('marketResults126')?.scrollIntoView?.({block:'start'});}
function marketOptions126(items,value){return items.map(([v,n])=>'<option value="'+esc(String(v))+'" '+(String(v)===value?'selected':'')+'>'+esc(n)+'</option>').join('');}
function marketSelect126(label,field,items){return '<label>'+label+'<select aria-label="'+label+'" onchange="marketSet126(\''+field+'\',this.value)">'+marketOptions126(items,market126[field])+'</select></label>';}
function marketMax126(s,c){const p=E11.price(c);return E11.available(s,c)&&p>0?Math.max(0,Math.min(MARKET_MAX126,Math.floor(s.stars/p))):0;}
function marketResultsHTML126(s){
 const p=marketPage126(s);
 const pager='<div class="marketPager126"><button onclick="marketMove126(-1)" '+(!market126.page?'disabled':'')+'>Précédent</button><small>'+p.count+' carte'+(p.count===1?'':'s')+' · '+(market126.page+1)+'/'+p.pages+'</small><button onclick="marketMove126(1)" '+(market126.page+1>=p.pages?'disabled':'')+'>Suivant</button></div>';
 const rows=p.items.map(c=>{const price=E11.price(c),owned=s.economy.owned[c.id]||0;return '<article class="marketItem126">'+cardHTML(c)+'<div class="marketInfo126"><small>'+esc(c.rarity)+'</small><small>Possédées : <b>'+owned+'</b></small></div><button class="marketBuy126" onclick="buy11(\''+esc(c.id)+'\')" '+(!marketMax126(s,c)?'disabled':'')+'>'+price+' étoiles · Acheter</button></article>';}).join('');
 return pager+(rows?'<div class="marketGrid126">'+rows+'</div>':'<p class="muted">Aucune carte disponible avec ces filtres.</p>')+(p.pages>1?pager:'');
}
function marketRefresh126(){const el=$('marketResults126');if(el)el.innerHTML=marketResultsHTML126(push11());}
function openMarket11(message=''){
 marketPending126=null;
 const s=push11();
 const types=[['','Tous'],...['Monstre','Magie','Piège','Équipement','Terrain','Pacte'].map(x=>[x,x])];
 const families=[['','Toutes'],...FAMILIES.map((f,i)=>[String(i),f[0]])];
 const rarities=[['','Toutes'],...['Commune','Peu commune','Rare','Épique','Légendaire'].map(x=>[x,x])];
 const astres=[['','Tous'],...Object.entries(STARS)];
 const sorts=[['price+','Prix croissant'],['price-','Prix décroissant'],['name','Nom A–Z'],['atk-','ATK décroissante'],['atk+','ATK croissante'],['def-','DEF décroissante'],['def+','DEF croissante']];
 showModal('<div class="market126"><h2>Marché</h2><p class="marketBalance126">Solde : <strong>'+s.stars+' étoiles</strong></p>'+(message?'<p class="marketFeedback126" role="status">'+esc(message)+'</p>':'')+'<input aria-label="Rechercher une carte" placeholder="Rechercher une carte" id="marketSearch11" value="'+esc(marketFilter11)+'" oninput="marketSearch126(this.value)"><details class="marketFilters126" '+(market126.type||market126.family||market126.rarity||market126.astro||market126.sort!=='price+'?'open':'')+'><summary>Filtres et tri</summary><div class="marketFields126">'+marketSelect126('Type','type',types)+marketSelect126('Famille','family',families)+marketSelect126('Rareté','rarity',rarities)+marketSelect126('Astre','astro',astres)+marketSelect126('Trier','sort',sorts)+'</div><button onclick="marketReset126()">Effacer les filtres</button></details><div id="marketResults126">'+marketResultsHTML126(s)+'</div><button class="marketReturn126" onclick="closeModal()">Fermer le marché</button></div>');
}
function buy11(id){
 if(marketBusy126||pendingMigrationB1)return false;
 const s=push11(),c=C11.cards.find(c=>c.id===id);
 if(!c||!marketMax126(s,c)){openMarket11('Carte indisponible ou solde insuffisant.');return false;}
 marketPending126={id,qty:1};
 showModal('<div class="marketConfirm126"><h2>Confirmer l’achat</h2><div class="marketConfirmCard126">'+cardHTML(c)+'</div><p>'+esc(c.name)+' · '+E11.price(c)+' étoiles par exemplaire</p><p>Possédées : '+(s.economy.owned[id]||0)+' · Solde : '+s.stars+' étoiles</p><div class="marketQty126"><button onclick="marketQtyStep126(-1)" aria-label="Diminuer la quantité">−</button><label>Quantité<input id="marketQty126" type="number" inputmode="numeric" min="1" max="'+marketMax126(s,c)+'" value="1" oninput="marketQtyUpdate126(this.value)"></label><button onclick="marketQtyStep126(1)" aria-label="Augmenter la quantité">+</button></div><p id="marketTotal126" aria-live="polite"></p><div class="choices"><button onclick="openMarket11()">Annuler</button><button id="marketConfirm126" class="primary" onclick="marketPurchase126()">Confirmer</button></div></div>');
 marketQtyUpdate126('1');return true;
}
function marketQtyUpdate126(value){
 const p=marketPending126;if(!p)return;
 const s=push11(),c=C11.cards.find(c=>c.id===p.id);if(!c)return;
 const qty=Number(value),valid=Number.isSafeInteger(qty)&&qty>=1&&qty<=marketMax126(s,c);
 p.qty=valid?qty:0;
 const total=$('marketTotal126'),button=$('marketConfirm126');
 if(total)total.textContent=valid?'Total : '+(qty*E11.price(c))+' étoiles · Reste : '+(s.stars-qty*E11.price(c)):'Quantité autorisée : 1 à '+marketMax126(s,c);
 if(button)button.disabled=!valid;
}
function marketQtyStep126(delta){const p=marketPending126;if(!p)return;const s=push11(),c=C11.cards.find(c=>c.id===p.id);if(!c)return;const q=Math.min(marketMax126(s,c),Math.max(1,(p.qty||1)+delta));const input=$('marketQty126');if(input)input.value=String(q);marketQtyUpdate126(String(q));}
function marketPurchase126(){
 if(marketBusy126||pendingMigrationB1||!marketPending126)return false;
 const p=marketPending126,s=push11(),c=C11.cards.find(c=>c.id===p.id);
 if(!c||!Number.isSafeInteger(p.qty)||p.qty<1||p.qty>marketMax126(s,c)){openMarket11('Achat impossible : vérifie ton solde et la quantité.');return false;}
 marketPending126=null;marketBusy126=true;
 try{
  let next=E11.normalize(s,C11);
  const oldStars=next.stars,oldStock=next.economy.owned[p.id]||0,oldPurchases=next.metrics.purchases||0;
  for(let i=0;i<p.qty;i++)next=E11.buy(next,C11,p.id);
  if(next.stars!==oldStars-p.qty*E11.price(c)||next.economy.owned[p.id]!==oldStock+p.qty||next.metrics.purchases!==oldPurchases+p.qty)throw Error('Achat incohérent');
  save.c11=next;sync11();persist();render();
  openMarket11(p.qty+' exemplaire'+(p.qty===1?'':'s')+' acheté'+(p.qty===1?'':'s')+' · '+c.name+' · −'+(p.qty*E11.price(c))+' étoiles');return true;
 }catch(e){console.warn('Achat marché',e);openMarket11('Achat impossible. Vérifie ton solde.');return false;}
 finally{marketBusy126=false;}
}
'''
css=r'''<style id="rc123-market">
.modal:has(.market126){width:100%;max-width:720px}
.market126,.marketConfirm126{display:grid;gap:10px;min-width:0}
.market126 h2,.marketConfirm126 h2{margin:0;font-size:clamp(22px,6vw,32px)}
.marketBalance126,.marketFeedback126{margin:0;text-align:center;padding:8px;border:1px solid #a68a61;border-radius:8px;background:#131a2c}
.marketBalance126 strong{color:#f4d18a}
.marketFeedback126{color:#c4e7ca;font-size:13px}
.market126>input{width:100%;box-sizing:border-box;min-width:0}
.marketFilters126{padding:8px;border:1px solid #8e7554;border-radius:8px;background:#111827}
.marketFilters126 summary{cursor:pointer;color:#ecd198;font-weight:600;min-height:30px}
.marketFields126{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;margin:6px 0}
.marketFields126 label{display:grid;gap:3px;min-width:0;font-size:12px}
.marketFields126 select{width:100%;min-width:0;box-sizing:border-box;font-size:12px;min-height:36px}
.marketFilters126>button{width:100%;min-height:38px}
.marketGrid126{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:8px 0}
.marketItem126{display:flex;flex-direction:column;gap:5px;min-width:0;padding:5px;border:1px solid #9a8057;border-radius:8px;background:#121827}
.modal .marketItem126 .card{width:100%;max-width:none;box-sizing:border-box;margin:0 auto}
.marketItem126 .cardname{font-size:clamp(9px,2.7vw,13px)}
.marketItem126 .numbers{font-size:clamp(8px,2.4vw,12px)}
.marketInfo126{display:flex;flex-wrap:wrap;justify-content:space-between;gap:2px;color:#d9cdb6}
.marketInfo126 small{font-size:11px}
.marketBuy126{margin-top:auto;min-height:44px;width:100%;min-width:0;font-size:clamp(11px,3vw,15px);padding:5px 2px;white-space:normal}
.marketPager126{display:grid;grid-template-columns:1fr minmax(0,1.3fr) 1fr;gap:5px;align-items:center;text-align:center}
.marketPager126 button{min-width:0;min-height:40px;padding:4px 2px;font-size:clamp(10px,2.9vw,13px)}
.marketPager126 small{font-size:12px}
.marketReturn126{width:100%;min-height:44px}
.marketConfirm126 p{margin:0;text-align:center}
.modal .marketConfirmCard126 .card{width:min(170px,100%);margin:auto}
.marketQty126{display:grid;grid-template-columns:46px minmax(0,1fr) 46px;align-items:end;gap:8px}
.marketQty126 label{display:grid;gap:4px;text-align:center}
.marketQty126 input{min-width:0;width:100%;box-sizing:border-box;text-align:center}
.marketQty126 button{min-height:44px}
.marketConfirm126 #marketTotal126{padding:9px;color:#f1d59c;border:1px solid #927952;border-radius:8px}
@media(min-width:650px){.marketGrid126{grid-template-columns:repeat(3,minmax(0,1fr))}}
</style>'''
start="let marketFilter11='';function openMarket11()"
end="shop=function(){openMarket11()};buyPack=function(){openMarket11()};"
assert s.count(start)==1 and s.count(end)==1
a=s.index(start);b=s.index(end,a)
assert 'E11.buy(push11(),C11,id)' in s[a:b]
s=s[:a]+helper+'\n'+s[b:]
assert s.count('</head>')==1
s=s.replace('</head>',css+'</head>',1).replace(label,new_label,1)
w=w.replace(cache,cache[:-2]+'12',1)
with tempfile.TemporaryDirectory() as d:
    d=Path(d)
    for i,script in enumerate(re.findall(r'<script(?:\s[^>]*)?>(.*?)</script>',s,re.S)+[w]):
        f=d/f'{i}.js';f.write_text(script);subprocess.run(['node','--check',str(f)],check=True)
    # Execute the existing economy engine, not a simulated pricing implementation.
    a=s.index('const clone=x=>JSON.parse(JSON.stringify(x));const chapter=s=>')
    b=s.index('function award(s,C,reward,d,grade)',a)
    engine=s[a:b]
    price_rules=re.search(r'const prices=\[[^\]]+\], unlock=\[[^\]]+\];',s).group()
    test=d/'market.cjs'
    test.write_text("""const assert=require('node:assert/strict');
const rarity=['Commune','Peu commune','Rare','Épique','Légendaire'];
"""+price_rules+'\n'+engine+"""
const E11={available,price,buy,normalize};
const cards=Array.from({length:31},(_,i)=>({id:'M'+i,name:i===0?'Éclair':'Carte '+i,type:'monster',f:i%2,stars:[i%2],atk:100+i,def:500-i,rarity:'Commune'}));
cards.push({id:'R',name:'Rare',type:'monster',f:1,stars:[1],rarity:'Rare',atk:2000,def:1000},{id:'L',name:'Relique',type:'relic',rarity:'Relique'},{id:'X',name:'Magie',type:'magic',rarity:'Commune'});
const C11={cards,starter:[]},FAMILIES=[['Dragon'],['Foudre']],STARS=['Soleil','Lune'];
let save={deck:['M0'],stars:35,c11:{stars:35,completed:[],claimed:[],metrics:{},stats:{},economy:{owned:{M0:1},claims:[],primordials:[],experts:[],tower:0,towerRecord:0,serial:0}}};
let pendingMigrationB1=false,persistCount=0,renderCount=0,modal='';
const push11=()=>save.c11,sync11=()=>save.stars=save.c11.stars,persist=()=>persistCount++,render=()=>renderCount++,showModal=h=>modal=h,closeModal=()=>{},cardHTML=c=>'<div class="card">'+c.name+'</div>';
const nodes={},$=id=>nodes[id]??(nodes[id]={innerHTML:'',textContent:'',disabled:false,value:''});
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const typeRC2=c=>c.type==='monster'?'Monstre':'Magie';
"""+helper+"""
let s=push11();
assert.equal(marketPage126(s).count,32);assert.equal(marketPage126(s).items.length,24);
market126.page=1;assert.equal(marketPage126(s).items.length,8);
marketSearch126('eclair');assert.deepEqual(marketList126(s).map(c=>c.id),['M0']);
marketReset126();marketSet126('family','1');assert.equal(marketList126(s).length,15);
marketSet126('astro','0');assert.equal(marketList126(s).length,0);
marketReset126();marketSet126('type','Magie');assert.deepEqual(marketList126(s).map(c=>c.id),['X']);
marketReset126();marketSet126('rarity','Rare');assert.equal(marketList126(s).length,0);
marketReset126();marketSet126('sort','atk-');assert.equal(marketList126(s)[0].id,'M30');
assert.ok(modal.includes('Filtres et tri'));
assert.ok(!buy11('R'));assert.ok(!buy11('L'));
assert.equal(buy11('M0'),true);assert.ok(modal.includes('Confirmer'));assert.equal(save.stars,35);
marketQtyUpdate126('8');assert.equal(marketPurchase126(),false);assert.equal(save.stars,35);
buy11('M0');marketQtyUpdate126('3');assert.equal(marketPurchase126(),true);assert.equal(save.stars,20);assert.equal(save.c11.economy.owned.M0,4);assert.equal(save.c11.metrics.purchases,3);assert.deepEqual(save.deck,['M0']);assert.equal(persistCount,1);
assert.equal(marketPurchase126(),false);assert.equal(save.stars,20);assert.equal(persistCount,1);
buy11('M0');marketQtyUpdate126('1.5');assert.equal(marketPurchase126(),false);assert.equal(save.stars,20);
save.c11.completed=[0,1,2];marketReset126();marketSet126('rarity','Rare');assert.deepEqual(marketList126(push11()).map(c=>c.id),['R']);
buy11('R');assert.equal(marketPurchase126(),true);assert.equal(save.stars,4);assert.equal(save.c11.economy.owned.R,1);assert.equal(save.c11.metrics.purchases,4);assert.equal(marketMax126(push11(),cards[0]),0);
assert.equal(buy11('M0'),false);assert.equal(persistCount,2);
console.log('Market: real economy engine, unchanged prices/unlocks, 24-card pagination, accent-insensitive search, type/family/rarity/astro/sort, confirmation, multi-buy, exact debit and ownership, purchase metrics, duplicate and insufficient funds blocked, deck unchanged.');
""")
    subprocess.run(['node',str(test)],check=True)
p.write_text(s);sw.write_text(w)
print(new_label+': modern market with filters and confirmed multi-purchases.')
