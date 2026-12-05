/* Phase 1 - compare the actual R4 and V13 engines, without revealing recipe contents. */
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),crypto=require("node:crypto");
const [reference,candidate,output]=process.argv.slice(2);
const refHtml=fs.readFileSync(path.join(reference,"index.html"),"utf8");
const candHtml=fs.readFileSync(path.join(candidate,"index.html"),"utf8");
const inline=[...refHtml.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]).sort((a,b)=>b.length-a.length)[0];
const names=[...candHtml.matchAll(/<script\b[^>]*\bsrc="\.\/v13\/([^"]+)"[^>]*><\/script>/g)].map(m=>m[1]);
assert.ok(names.includes("core.js"));
const engine=names.slice(0,names.indexOf("core.js")+1).map(n=>fs.readFileSync(path.join(candidate,"v13",n),"utf8")).join("\n");
function compareSource(source,key){
 const nodes={},stub=()=>({innerHTML:"",value:"",classList:{add(){},remove(){},toggle(){}},style:{},querySelector(){return null}});
 const doc={body:stub(),getElementById(id){return nodes[id]??=stub()},querySelector(){return null},querySelectorAll(){return []},addEventListener(){}};
 const mem=new Map(),storage={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)};
 let seed=38127;
 const math=Object.create(Math);math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 class Clock extends Date{constructor(...a){super(...(a.length?a:[1796475600000]));}static now(){return 1796475600000;}}
 const hashes={catalog:crypto.createHash("sha256"),fusions:crypto.createHash("sha256"),saves:crypto.createHash("sha256")};
 const add=(category,value)=>hashes[category].update(JSON.stringify(value)+"\n");
 const test=String.raw`
 render=()=>{};sound=()=>{};enqueue=()=>{};showModal=()=>{};closeModal=()=>{};
 save=fresh();sync11();save.sound=false;
 const list=all.map(c=>c.id).sort();
 assert.ok(list.length>=527);assert.equal(new Set(list).size,list.length);
 for(const id of list)add("catalog",cards[id]);
 let pairs=0;
 for(const a of list)for(const b of list){
   const f=fusePair(a,b);
   add("fusions",[a,b,f]);pairs++;
 }
 const initial=JSON.parse(JSON.stringify(save));
 let checked=0;
 for(let i=0;i<500;i++){
   save=JSON.parse(JSON.stringify(initial));sync11();
   save.wins=i;save.losses=Math.floor(i/3);save.stars=i*3;
   if(i%2)save.deck.reverse();
   assert.ok(validSaveB1(save),"Generated state invalid: "+i);
   persist();
   const raw=localStorage.getItem(primaryKey);
   assert.ok(raw&&validSaveB1(JSON.parse(raw)),"Persisted state invalid: "+i);
   add("saves",JSON.parse(raw));checked++;
 }
 return {cards:list.length,orderedPairs:pairs,saveCases:checked,fusionCount:fusionStats7.after};
 `;
 const report=new Function("document","window","localStorage","setTimeout","clearTimeout","navigator","module","assert","Math","Date","add","primaryKey",source+"\n"+test)(doc,{},storage,()=>0,()=>{},{},undefined,assert,math,Clock,add,key);
 return {...report,hashes:Object.fromEntries(Object.entries(hashes).map(([k,h])=>[k,h.digest("hex")]))};
}
const baseline=compareSource(inline,"rc12preview_astralys_alpha5_v1");
const current=compareSource(engine,"v13phase1_astralys_alpha5_v1");
assert.deepEqual(current,baseline,"R4 / V13 differential mismatch");
fs.writeFileSync(output,JSON.stringify({match:true,cards:baseline.cards,orderedPairs:baseline.orderedPairs,saveCases:baseline.saveCases,fusionCount:baseline.fusionCount,scope:"deterministic engine comparison; not an exhaustive browser or migration test"},null,2)+"\n");
console.log("PASS identical R4/V13 catalogue, "+baseline.orderedPairs+" ordered pair results and "+baseline.saveCases+" valid persisted states.");
