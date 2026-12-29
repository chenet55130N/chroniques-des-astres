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
const api=AstralysFusionLab;
const ids=celIngredients.slice(),extra="M0_0";
const owned=Object.fromEntries(Object.keys(cards).map(id=>[id,5]));
const simulate=a=>celExact(a)?{result:{id:celUnique.id,equips:[]},steps:[{kind:"special",out:celUnique.id,materials:a.slice()}],discarded:[]}:playerPlacement141(a,null,false);
const input={balance:0,owned,known:{},chains:{},allowed:id=>!!cards[id]&&cards[id].type!=="relic",publicResult:id=>!!cards[id],simulate};
const before=JSON.stringify(save);
for(const a of [ids.slice(0,2),ids.slice(0,3),ids,ids.concat(extra)]){
 const r=api.trialSequence(input,a),truth=simulate(a);
 assert.equal(r.result,truth.result.id);
 assert.deepEqual(r.equips,truth.result.equips);
 assert.deepEqual(r.steps.map(x=>x.kind),truth.steps.map(x=>x.kind));
 assert.ok(!Object.hasOwn(r,"balance")&&!Object.hasOwn(r,"cost"));
}
const pair=api.trialSequence(input,ids.slice(0,2));
assert.equal(pair.result,"CEL_X02");
assert.equal(pair.discovered.length,1);
assert.equal(api.trialSequence({...input,known:Object.fromEntries(pair.discovered)},ids.slice(0,2)).known,true);
const special=api.trialSequence(input,ids);
assert.equal(special.result,"CEL_X01");assert.equal(special.special,true);assert.equal(special.recordChain,true);
assert.equal(api.trialSequence({...input,chains:{[special.chainKey]:{ids,result:special.result}}},ids).known,true);
for(let n=0;n<100;n++)assert.equal(api.trialSequence({...input,balance:0},ids).result,"CEL_X01");
assert.equal(api.ownedEnough({[extra]:1},[extra,extra]),false);
assert.equal(api.ownedEnough({[extra]:2},[extra,extra]),true);
const groups=api.groupAtlas([{result:"CEL_X02",key:"one",date:1},{result:"CEL_X02",key:"two",date:2},{result:"CEL_X02",key:"two",date:2}],["CEL_X01"]);
assert.equal(groups.length,2);assert.equal(groups.find(x=>x.id==="CEL_X02").recipes.length,2);assert.equal(groups.find(x=>x.id==="CEL_X02").latest,2);
assert.equal(groups.find(x=>x.id==="CEL_X01").recipes.length,0);
assert.throws(()=>api.trialSequence({...input,owned:{[extra]:1}},[extra,extra]));
assert.throws(()=>api.trialSequence(input,ids.concat(extra,extra)));
assert.throws(()=>api.trialSequence(input,[extra]));
const gear=Object.values(cards).find(c=>c.effect==="equip"&&c.f.includes(cards[extra].f));
const wrong=Object.values(cards).find(c=>c.effect==="equip"&&!c.f.includes(cards[extra].f));
const eq=api.trialSequence(input,[wrong.id,extra,gear.id]);
assert.deepEqual(eq.equips,[gear.id]);assert.deepEqual(eq.discarded,[wrong.id]);
assert.equal(JSON.stringify(save),before);
return {size:"2–5",special:special.result,pair:pair.result,equip:gear.id,discard:wrong.id,ownership:"unchanged",tests:"100 attempts with zero legacy credits; grouping and exact ownership"};
`;
const report=new Function("document","window","localStorage","setTimeout","clearTimeout","navigator","module","assert",engine+"\n"+test)(doc,{},storage,()=>0,()=>{},{},undefined,assert);
fs.writeFileSync(output,JSON.stringify(report,null,2)+"\n");
console.log("PASS fusion lab: "+JSON.stringify(report));
