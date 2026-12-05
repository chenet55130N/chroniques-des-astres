const assert=require("node:assert/strict");
const path=require("node:path"),fs=require("node:fs");
const dir=process.argv[2];
const {create}=require(path.resolve(dir,"backup.js"));
const {create:recover}=require(path.resolve(dir,"recovery.js"));
let reject="",clock=0;
const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem(k,v){if(k===reject)throw Error("quota");data.set(k,String(v));},removeItem:k=>data.delete(k)};
const valid=o=>Number.isSafeInteger(o?.n),raw=n=>JSON.stringify({n}),key="v13-test";
const mgr=create(storage,key,valid,()=>++clock),restore=recover(storage,key,mgr,valid,()=>++clock);
const persist=mgr.wrap(n=>storage.setItem(key,raw(n)));
for(let n=0;n<6;n++)persist(n);
const list=mgr.list(),before=storage.getItem(key),history=storage.getItem(mgr.backupKey);
assert.equal(restore.restore({raw:raw(999),timestamp:0}).ok,false);
assert.equal(restore.restore({raw:"invalid",timestamp:0}).ok,false);
reject=mgr.backupKey;assert.equal(restore.restore(list[2]).ok,false);
assert.equal(storage.getItem(key),before);assert.equal(storage.getItem(mgr.backupKey),history);
reject=key;assert.equal(restore.restore(list[2]).ok,false);
assert.equal(storage.getItem(key),before);assert.equal(storage.getItem(mgr.backupKey),history);
reject="";
assert.equal(restore.restore(list[2]).ok,true);assert.equal(storage.getItem(key),raw(2));
assert.deepEqual(mgr.list().map(e=>e.raw),[raw(5),raw(4),raw(3)]);
assert.equal(restore.restore(list[2]).ok,false);
storage.setItem(key,"corrupt");
assert.equal(restore.restore(mgr.list()[0]).ok,true);assert.equal(storage.getItem(key),raw(5));
assert.ok(mgr.list().every(e=>valid(JSON.parse(e.raw))));
assert.ok(mgr.list().length<=3);
console.log("PASS recovery: valid/invalid/stale selection, failed history/primary writes, current save retained, corrupt primary recovery.");

const sources=["core.js","backup.js","backup-integrate.js","recovery.js","recovery-ui.js"].map(p=>fs.readFileSync(path.join(dir,p),"utf8"));
const nodes={},stub=()=>({innerHTML:"",value:"",classList:{add(){},remove(){},toggle(){}},style:{},querySelector(){return null}});
const doc={body:stub(),getElementById(id){return nodes[id]??=stub()},querySelector(){return null},querySelectorAll(){return []},addEventListener(){}};
const mem=new Map([["astralys_alpha5_v1","OFFICIAL"],["rc12preview_astralys_alpha5_v1","RC12TEST"]]);
const local={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)};
let reloads=0,consent=false;
const win={confirm:()=>consent,location:{reload(){reloads++;}}};
const tests=String.raw`
{
  render=()=>{};sound=()=>{};enqueue=()=>{};
  let markup="";showModal=h=>{markup=h;};
  game=null;save=fresh();sync11();save.sound=false;persist();
  const key="v13phase1_astralys_alpha5_v1";
  for(let i=0;i<5;i++){save.wins++;persist();}
  const manager=globalThis.astralysV13Backup,chosen=manager.list()[2],before=localStorage.getItem(key);
  assert.ok(chosen);
  assert.ok(ui12Nav().includes("openV13Backups()"));
  openV13Backups();assert.ok(markup.includes("Sauvegardes automatiques"));
  assert.ok(markup.includes("restoreV13Backup(2)"));
  restoreV13Backup(2);assert.equal(localStorage.getItem(key),before);
  accept();game={over:false};restoreV13Backup(2);assert.equal(localStorage.getItem(key),before);
  game=null;openV13Backups();restoreV13Backup(2);
  assert.equal(localStorage.getItem(key),chosen.raw);
  assert.equal(JSON.stringify(save),chosen.raw);
  assert.ok(manager.list().some(e=>e.raw===before));
  assert.equal(localStorage.getItem("astralys_alpha5_v1"),"OFFICIAL");
  assert.equal(localStorage.getItem("rc12preview_astralys_alpha5_v1"),"RC12TEST");
  console.log("PASS real engine recovery UI: menu, cancel, active duel guard, restore, isolated saves.");
}
`;
new Function("document","window","localStorage","setTimeout","clearTimeout","navigator","module","assert","accept",
sources.join("\n")+"\n"+tests)(doc,win,local,()=>0,()=>{},{},undefined,assert,()=>{consent=true;});
assert.equal(reloads,1);
