const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const dir = process.argv[2];
const {create, LIMIT} = require(path.resolve(dir,"backup.js"));
assert.equal(LIMIT, 3);
const mem = new Map();
let denied = false;
const storage = {
  getItem: k => mem.get(k) ?? null,
  setItem(k,v) { if(denied && k.endsWith(":history")) throw Error("quota"); mem.set(k,String(v)); },
  removeItem: k => mem.delete(k)
};
const key = "test-save", valid = obj => Number.isInteger(obj?.n) && obj.n >= 0;
const raw = n => JSON.stringify({n});
let clock = 0;
const api = create(storage,key,valid,()=>++clock);
const persist = api.wrap(n => { storage.setItem(key,raw(n)); return n; });
for(let i=0;i<6;i++) assert.equal(persist(i),i);
assert.deepEqual(api.list().map(e=>e.raw),[raw(4),raw(3),raw(2)]);
persist(5);
assert.deepEqual(api.list().map(e=>e.raw),[raw(4),raw(3),raw(2)]);
assert.equal(api.record("corrupt",raw(5)),false);
assert.equal(api.record(raw(4),"corrupt"),false);
denied=true;assert.equal(persist(6),6);assert.equal(storage.getItem(key),raw(6));
denied=false;
storage.setItem(api.backupKey, "invalid-json");
assert.deepEqual(api.list(),[]);
persist(7);assert.deepEqual(api.list().map(e=>e.raw),[raw(6)]);
storage.setItem(api.backupKey,JSON.stringify([{timestamp:1,raw:raw(1)},{timestamp:2,raw:raw(1)},{timestamp:3,raw:"bad"}]));
assert.deepEqual(api.list().map(e=>e.raw),[raw(1)]);
assert.equal(create(storage,"other",valid).list().length,0);
console.log("PASS backup module: three distinct prior snapshots, unchanged state, invalid data, quota failure, isolated key.");

const core = fs.readFileSync(path.join(dir,"core.js"),"utf8");
const mod = fs.readFileSync(path.join(dir,"backup.js"),"utf8");
const integration = fs.readFileSync(path.join(dir,"backup-integrate.js"),"utf8");
const nodes = {}, stub = () => ({innerHTML:"",value:"",classList:{add(){},remove(){},toggle(){}},style:{},querySelector(){return null}});
const doc = {body:stub(),getElementById(id){return nodes[id]??=stub()},querySelector(){return null},querySelectorAll(){return []},addEventListener(){}};
const isolated = new Map([
  ["astralys_alpha5_v1","OFFICIAL_SENTINEL"],
  ["rc12preview_astralys_alpha5_v1","TEST_SENTINEL"]
]);
const fakeStorage = {getItem:k=>isolated.get(k)??null,setItem:(k,v)=>isolated.set(k,String(v)),removeItem:k=>isolated.delete(k)};
const tests = String.raw`
{
  render=()=>{};sound=()=>{};enqueue=()=>{};
  const keyV13="v13phase1_astralys_alpha5_v1";
  const mgr=globalThis.astralysV13Backup;
  assert.ok(mgr && mgr.limit===3);
  save=fresh();sync11();save.sound=false;persist();
  const snapshots=[localStorage.getItem(keyV13)];
  assert.ok(snapshots[0] && validSaveB1(JSON.parse(snapshots[0])));
  for(let i=0;i<5;i++){
    save.wins+=1;
    save.losses+=i+1;
    persist();
    const next=localStorage.getItem(keyV13);
    assert.ok(next!==snapshots[snapshots.length-1],"real persistence did not change");
    assert.ok(validSaveB1(JSON.parse(next)));
    snapshots.push(next);
  }
  assert.deepEqual(mgr.list().map(x=>x.raw),snapshots.slice(-4,-1).reverse());
  assert.equal(localStorage.getItem("astralys_alpha5_v1"),"OFFICIAL_SENTINEL");
  assert.equal(localStorage.getItem("rc12preview_astralys_alpha5_v1"),"TEST_SENTINEL");
  assert.equal(localStorage.getItem(keyV13),snapshots[snapshots.length-1]);
  console.log("PASS real persistence integration: 3 rotating valid backups and untouched official / RC12 TEST saves.");
}
`;
new Function("document","window","localStorage","setTimeout","clearTimeout","navigator","module","assert",
  core+"\n"+mod+"\n"+integration+"\n"+tests)(doc,{},fakeStorage,()=>0,()=>{},{},undefined,assert);
