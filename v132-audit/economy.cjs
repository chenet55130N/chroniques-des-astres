/* V13.2: isolated economy transactions using actual game functions. */
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const [root,output]=process.argv.slice(2);
const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
const modules=[...html.matchAll(/<script\b[^>]*\bsrc="\.\/v13\/([^"]+)"[^>]*><\/script>/g)].map(m=>m[1]);
const engine=modules.slice(0,modules.indexOf("core.js")+1).map(n=>fs.readFileSync(path.join(root,"v13",n),"utf8")).join("\n");
const nodes={},stub=()=>({innerHTML:"",value:"",classList:{add(){},remove(){},toggle(){}},style:{},querySelector(){return null}});
const doc={body:stub(),getElementById(id){return nodes[id]??=stub()},querySelector(){return null},querySelectorAll(){return []},addEventListener(){}};
const mem=new Map(),storage={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)};
const test=String.raw`
render=()=>{};sound=()=>{};enqueue=()=>{};showModal=()=>{};closeModal=()=>{};persist=()=>{};
let seed=20261205;
const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const pick=a=>a[Math.floor(rng()*a.length)];
const copy=x=>JSON.parse(JSON.stringify(x));
const stock=s=>Object.values(s.economy.owned).reduce((a,b)=>a+b,0);
const ranks=["C","B","A","S"];
const rarities=["Commune","Peu commune","Rare","Épique","Légendaire"];
const positions=[0,3,6,9,15,18,24,27];
const catalog=C11.cards;
const freshState=(n,stars=1000)=>{
  let s=E11.normalize(A11.initial(null,"restart"),C11);
  s.completed=Array.from({length:n},(_,i)=>i);
  s.fragments=(1<<Math.min(8,Math.floor(n/3)))-1;
  s.stars=stars;return E11.sync(s,C11);
};
save=fresh();sync11();save.sound=false;fxSpeed=0;
const originalDeck=JSON.stringify(save.deck);
const pools=pack124Pools();
const fusionOutputs=pack124FusionOutputs();
const knownOutputs=new Set(activeRecipes123().map(([,id])=>id));
const group={market:0,packs:0,rewards:0,quests:0};
const stats={newRewards:0,duplicateRewards:0,earlyPackCards:0,packCards:0,packUnknownFusion:0,rewardUnknownFusion:0,
              rankTotals:{C:{n:0,power:0},B:{n:0,power:0},A:{n:0,power:0},S:{n:0,power:0}}};
const stageStats=positions.map(n=>({completed:n,packCards:0,earlyPackCards:0,rewardCards:0,uniqueRewards:0}));
function checkState(s){assert.ok(Number.isSafeInteger(s.stars)&&s.stars>=0);assert.ok(Object.entries(s.economy.owned).every(([id,n])=>cards[id]&&Number.isSafeInteger(n)&&n>=0));}
for(let t=0;t<2500;t++){
 const n=positions[t%positions.length],s=freshState(n),available=catalog.filter(c=>E11.available(s,c));
 const c=pick(available),cost=E11.price(c),qty=1+Math.floor(rng()*5);
 const before=JSON.stringify(s);let next=s;
 for(let j=0;j<qty;j++)next=E11.buy(next,C11,c.id);
 assert.equal(JSON.stringify(s),before);
 assert.equal(next.stars,s.stars-cost*qty);assert.equal(stock(next)-stock(s),qty);
 assert.equal(next.economy.owned[c.id],(s.economy.owned[c.id]||0)+qty);
 assert.equal(next.metrics.purchases,(s.metrics.purchases||0)+qty);
 assert.throws(()=>E11.buy({...s,stars:cost-1},C11,c.id));
 const locked=catalog.find(c=>!E11.available(s,c));if(locked)assert.throws(()=>E11.buy(s,C11,locked.id));
 checkState(next);group.market++;
}
for(let t=0;t<2500;t++){
 const n=positions[t%positions.length],s=freshState(n),stage=stageStats[t%positions.length];
 const [key,g]=pick(Object.entries(pack124Grades).filter(([,g])=>n>=g.unlock&&pack124Ready(g,pools)));
 const before=JSON.stringify(s),r=pack124Transaction(s,key,pools,rng);assert.ok(r);
 assert.equal(JSON.stringify(s),before);assert.equal(r.state.stars,s.stars-g.cost);
 assert.equal(r.ids.length,3);assert.ok(new Set(r.ids).size>=2);
 assert.equal(stock(r.state)-stock(s),3);
 assert.equal(r.state.metrics.purchases,(s.metrics.purchases||0)+3);
 assert.equal(pack124Transaction({...s,stars:g.cost-1},key,pools,rng),null);
 for(const [k,v] of Object.entries(pack124Grades))if(n<v.unlock)assert.equal(pack124Transaction(s,k,pools,rng),null);
 for(const id of r.ids){
   assert.ok(cards[id]&&!/^CEL_|^PR12|^R_/.test(id));
   const c=cards[id];stats.packCards++;stage.packCards++;
   if(!E11.available(s,c)){stats.earlyPackCards++;stage.earlyPackCards++;}
   if(fusionOutputs.has(id)&&!knownOutputs.has(id))stats.packUnknownFusion++;
 }
 checkState(r.state);group.packs++;
}
assert.equal(stats.packUnknownFusion,0);
for(let t=0;t<2500;t++){
 const n=positions[t%positions.length],s=freshState(n),stage=stageStats[t%positions.length];
 s.economy.serial=t;const rank=ranks[Math.floor(t/positions.length)%4],duel=A11.duels[Math.min(n,26)];
 const before=JSON.stringify(s),r=E11.award(s,C11,{cards:1,stars:0,guaranteed:false},duel,rank);
 assert.equal(JSON.stringify(s),before);assert.equal(r.cards.length,1);
 assert.equal(stock(r.state)-stock(s),1);assert.equal(r.state.stars,s.stars);
 const id=r.cards[0],c=cards[id];
 assert.ok(c&&c.type!=="relic");assert.ok(!/^CEL_|^PR12|^R_/.test(id));
 assert.ok(rarities.indexOf(c.rarity)<=rewardCap112(s));
 assert.ok(rewardBand112(catalog.filter(x=>x.type!=="relic"&&Math.max(0,rarities.indexOf(x.rarity))<=rewardCap112(s)),rank).some(x=>x.id===id));
 stage.rewardCards++;
 if(s.economy.owned[id])stats.duplicateRewards++;else{stats.newRewards++;stage.uniqueRewards++;}
 if(fusionOutputs.has(id)&&!knownOutputs.has(id))stats.rewardUnknownFusion++;
 stats.rankTotals[rank].n++;stats.rankTotals[rank].power+=rewardPower112(c);
 checkState(r.state);group.rewards++;
}
for(let t=0;t<2500;t++){
 const n=positions[t%positions.length],s=freshState(n);
 // Set synthetic metrics to a known completed challenge, then use actual claim API.
 const q=E11.challenges.find(x=>x.metric==="fusions");s.metrics[q.metric]=q.target;
 const before=JSON.stringify(s),r=E11.claim(s,C11,q.id);
 assert.equal(JSON.stringify(s),before);assert.equal(r.stars,s.stars+q.stars);
 assert.equal(r.economy.claims.filter(x=>x===q.id).length,1);
 assert.throws(()=>E11.claim(r,C11,q.id));
 checkState(r);group.quests++;
}
assert.equal(JSON.stringify(save.deck),originalDeck);
assert.equal(Object.values(group).reduce((a,b)=>a+b,0),10000);
for(const r of Object.values(stats.rankTotals))r.meanPower=Math.round(r.power/r.n);
return {group,stats,stageStats,scope:"isolated market, pack, reward and challenge transactions; no actual player saves, not a longitudinal economy simulation; locked individual-market cards in packs measured separately"};
`;
const report=new Function("document","window","localStorage","setTimeout","clearTimeout","navigator","module","assert",engine+"\n"+test)(doc,{},storage,()=>0,()=>{},{},undefined,assert);
fs.writeFileSync(output,JSON.stringify(report,null,2)+"\n");
console.log("PASS economy: 10000 cases across purchases, packs, reward distribution and duplicate claim rejection.");
console.log("ECONOMY "+JSON.stringify(report));
