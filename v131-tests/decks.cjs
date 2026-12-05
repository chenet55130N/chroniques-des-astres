const assert=require("node:assert/strict"),path=require("node:path");
const root=process.argv[2],{create}=require(path.resolve(root,"v13/domain/decks/book.js"));
const {analyze}=require(path.resolve(root,"v13/domain/decks/analyzer.js"));
const rules={exists:id=>["A","B","P","U"].includes(id),combination:d=>d.filter(x=>x==="P").length<=1,limit:id=>id==="P"||id==="U"?1:3};
const m=create(rules),owned={A:3,B:2,P:1,U:1};
let deck=["A","A","B","P"],book=m.initial(deck);
const act=a=>{const r=m.apply(book,deck,owned,a);book=r.book;deck=r.deck;};
assert.equal(book.slots[0].name,"Deck principal");
assert.deepEqual(book.slots[0].cards,deck);
act({type:"duplicate",slot:0,name:"Copie"});
act({type:"create",name:"Vide"});act({type:"activate",slot:2});
assert.deepEqual(deck,[]);deck.push("B");book=m.sync(book,deck,owned);
act({type:"activate",slot:0});assert.deepEqual(deck,["A","A","B","P"]);
assert.deepEqual(book.slots[1].cards,deck);assert.notEqual(book.slots[1].cards,book.slots[0].cards);
act({type:"rename",slot:1,name:"Copie modifiée"});assert.equal(book.slots[1].name,"Copie modifiée");
act({type:"import",data:{format:"astralys-deck-v1",name:"Import",cards:["A","U"]}});
act({type:"create",name:"Cinquième"});
const before=JSON.stringify(book);assert.throws(()=>act({type:"create"}));assert.equal(JSON.stringify(book),before);
assert.throws(()=>act({type:"delete",slot:0}));assert.equal(JSON.stringify(book),before);
act({type:"delete",slot:3});assert.equal(book.slots[3],null);assert.equal(owned.U,1);
for(const cards of [["Z"],["B","B","B"],["P","P"],["U","U"],Array(51).fill("A")]){
 assert.throws(()=>act({type:"import",data:{format:"astralys-deck-v1",name:"Bad",cards}}));
}
assert.deepEqual(m.exportDeck(book,1),{format:"astralys-deck-v1",name:"Copie modifiée",cards:["A","A","B","P"]});
assert.equal(m.valid(book,owned,deck),true);
assert.equal(m.valid(book,owned,["A"]),false);
assert.equal(m.valid({...book,active:3},owned,deck),false);
const cat={A:{name:"A",type:"monster",atk:1000,def:500,stars:[1],family:"Dragon"},B:{name:"B",type:"monster",atk:2000,def:1500,stars:[2],family:"Bête"},P:{name:"P",type:"pact"},U:{name:"U",type:"monster",atk:3000,def:3000},SECRET:{name:"never exposed",type:"monster"}};
const report=analyze(["A","A","B","P"],cat,[["A|B","U"],["B|A","U"],["B|B","SECRET"],["A|U","SECRET"]],true);
assert.equal(report.monsters,3);assert.equal(report.avgAtk,1333);assert.equal(report.avgDef,833);
assert.equal(report.recipes.length,1);assert.equal(report.recipes[0].result,"U");assert.equal(report.openingMonsterProbability,100);
assert.ok(!JSON.stringify(report).includes("never exposed"));assert.equal(report.legal,false);
assert.equal(analyze([],cat,[],false).openingMonsterProbability,0);
console.log("PASS deck domain: five slots, active isolation, edit synchronization, import/export, ownership/unique/Pact limits, known recipes only.");

const advanced=require(path.resolve(root,"v13/domain/decks/analyzer.js"));
assert.deepEqual(advanced.opening(6,2),{draw:5,zero:0,one:33.3,twoPlus:66.7,atLeastOne:100});
assert.deepEqual(advanced.opening(50,0),{draw:5,zero:100,one:0,twoPlus:0,atLeastOne:0});
assert.deepEqual(advanced.opening(50,50),{draw:5,zero:0,one:0,twoPlus:100,atLeastOne:100});
for(let n=1;n<=50;n++)for(let k=0;k<=n;k++){
 const d=advanced.opening(n,k);
 assert.ok(Math.abs(d.zero+d.one+d.twoPlus-100)<=.100001);
 assert.ok(d.atLeastOne>=0&&d.atLeastOne<=100);
}
assert.deepEqual(advanced.terrainProfile({good:[1],bad:[2],a:500,d:500,pa:500,pd:500},
 [{familyId:1},{familyId:1},{familyId:2},{familyId:3}]),{positive:2,negative:1,neutral:1,avgAtk:125,avgDef:125});
const testCatalog={
 A:{name:"Petit",type:"monster",atk:1000,def:700,familyId:1},
 B:{name:"Fort",type:"monster",atk:2200,def:1800,familyId:2},
 C:{name:"Garde",type:"monster",atk:800,def:2400,familyId:3},
 T:{name:"Terrain",effect:"terrain",type:"magic",good:[1],bad:[2],a:500,d:500,pa:500,pd:500},
 P:{name:"Pacte",type:"pact"},SECRET:{name:"secret-unowned",type:"monster",atk:999999,def:999999}
};
const original=["A","A","T","P"],originalCopy=original.slice(),stock={A:2,B:1,C:1,T:1,P:1};
const legal=d=>d.length===original.length&&d.every(id=>d.filter(x=>x===id).length<=(stock[id]||0))&&d.includes("P");
const result=advanced.analyze(original,testCatalog,[],true,{owned:stock,validate:legal,rituals:[{label:"Offrande",cost:1},{label:"Éclipse",cost:2}]});
assert.deepEqual(original,originalCopy);assert.equal(result.terrains[0].positive,2);
assert.equal(result.terrains[0].avgAtk,500);
assert.equal(result.sacrificeCosts.length,2);
assert.ok(result.suggestions.length>=2);
for(const item of result.suggestions){const next=original.slice();next[next.indexOf(item.outgoing)]=item.incoming;assert.ok(legal(next));assert.ok(stock[item.incoming]>0);}
assert.ok(!JSON.stringify(result).includes("secret-unowned"));
assert.equal(result.recipes.length,0);
console.log("PASS advanced analyzer: 1325 opening distributions, terrain arithmetic, legal owned-only suggestions and no hidden data.");
