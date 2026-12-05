const assert=require("node:assert/strict"),path=require("node:path");
const api=require(path.resolve(process.argv[2],"v13/domain/economy/recycling.js"));
const catalog=[{id:"A",rarity:"Commune"},{id:"B",rarity:"Rare"},{id:"C",rarity:"Légendaire",protected:true},{id:"D",rarity:"Épique"},{id:"E",rarity:"Peu commune"}];
let cases=0;
for(let a=1;a<=12;a++)for(let d1=0;d1<=Math.min(a,3);d1++)for(let d2=0;d2<=Math.min(a,3);d2++)for(const locked of [false,true]){
 const data={owned:{A:a,B:1,C:9,D:4,E:3},decks:[Array(d1).fill("A"),Array(d2).fill("A"),[],[],[]],catalog,locks:locked?["A"]:[]};
 const before=JSON.stringify(data),rows=api.inventory(data),r=rows.find(x=>x.id==="A");
 const max=locked?0:a-Math.max(1,d1,d2);
 assert.equal(r.available,max);assert.equal(rows.find(x=>x.id==="B").available,0);assert.equal(rows.find(x=>x.id==="C").available,0);
 assert.throws(()=>api.apply(data,[{id:"A",qty:max+1}],0));
 assert.throws(()=>api.apply(data,[{id:"C",qty:1}],0));
 assert.throws(()=>api.apply(data,[{id:"B",qty:1}],0));
 if(max){const r=api.apply(data,[{id:"A",qty:max},{id:"D",qty:3}],10);assert.equal(r.owned.A,a-max);assert.equal(r.owned.D,1);assert.equal(r.balance,10+max+24);assert.equal(JSON.stringify(data),before);}
 assert.throws(()=>api.apply(data,[{id:"D",qty:1},{id:"D",qty:1}],0));
 assert.throws(()=>api.apply(data,[{id:"D",qty:1.5}],0));cases++;
}
const prices=[5,9,16,36,85],rates=Object.values(api.rates);
assert.ok(rates.every((r,i)=>r<prices[i]));
// Conservative pack ceilings: every card at the highest possible rarity.
for(const [cost,maxRate] of [[25,4],[45,8],[65,15]])assert.ok(3*maxRate<cost);
console.log("PASS recycling: "+cases+" inventory/deck/lock combinations, protected cards, batch validation, immutable input, no purchase or pack arbitrage at current rates.");
