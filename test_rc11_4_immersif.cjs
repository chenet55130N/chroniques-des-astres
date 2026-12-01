const fs=require('fs'),assert=require('node:assert/strict'),path=require('path');
const h=fs.readFileSync(process.argv[2],'utf8'),src=[...h.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]).sort((a,b)=>b.length-a.length)[0];
const root=path.dirname(process.argv[2]),sw=fs.readFileSync(path.join(root,'sw.js'),'utf8');
assert(h.includes('V11.0 RC11.4'));
assert(!h.includes('startSim114')&&!h.includes('test_immersive114_'));
assert(h.includes('navigator.serviceWorker.register("./sw.js")'));
assert(sw.includes('v11-rc11-4-immersif-icon2-audio3'));
for(let id of ['neutral','T0','T1','T2','T3','T4'])for(let suffix of ['','-floor','-rift']){
 const file='arenas114-real/'+id+suffix+'.webp';assert(fs.statSync(path.join(root,file)).size>1000);assert(sw.includes('./'+file));
}
let nodes={};let stub=()=>({innerHTML:'',value:'',classList:{add(){},remove(){},toggle(){}},style:{},querySelector(){return null}});let doc={body:stub(),getElementById(id){return nodes[id]??=stub()},querySelector(){return null},querySelectorAll(){return []}};
let data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
const tests=String.raw`
persist=()=>{};showModal=()=>{};closeModal=()=>{};sound=()=>{};enqueue=()=>{};
assert.equal(all.length,527);assert.equal(fusionStats7.after,74958);assert.equal(audio11Files.length,23);
save=fresh();sync11();save.sound=false;fxSpeed=0;start('mirror',true);game.turn=5;game.side='p';busy=false;
assert.equal(arenaQuality114,'balanced');let count=0;
for(let i=0;i<5;i++){let t=cards['T'+i];assert.deepEqual([t.a,t.d,t.pa,t.pd],[500,500,500,500]);for(let c of all.filter(c=>c.type==='monster')){let n=t.good.includes(c.f)?500:t.bad.includes(c.f)?-500:0;game.terrain=t.id;game.terrainOwner='p';assert.deepEqual(terrainStats(c),{atk:n,def:n});game.terrainOwner='e';assert.deepEqual(terrainStats(c),{atk:n,def:n});game.terrain=null;assert.deepEqual(terrainStats(c),{atk:0,def:0});count+=3;}}
for(let i of [null,'T0','T1','T2','T3','T4']){game.terrain=i;let h=duelHTML();assert(h.includes('terrain-'+(i||'neutral')));assert(h.includes('Fin du tour'));assert(h.includes('Passer la pose'));assert(h.includes('Sacrifice astral'));assert(h.includes('orb114'));assert(!h.includes('sim-toolbar114'));assert.equal((h.match(/class="slot(?: |")/g)||[]).length>=20,true);}
assert.equal(typeof startSim114,'undefined');assert.equal(typeof simTerrain114,'undefined');assert.equal(qualityKey114,'astralys_arena_quality_v1');for(let q of ['eco','balanced','spectacular']){assert(setQuality114(q));assert.equal(localStorage.getItem(qualityKey114),q);assert(duelHTML().includes('quality114-'+q));}assert.equal(setQuality114('invalid'),false);
console.log('PASS '+count+' terrain stats checks, six normal duel scenes, 3 quality modes, 527 cards, 74,958 fusions, 23 audio files, no simulator.');
`;
new Function('document','window','localStorage','setTimeout','clearTimeout','navigator','module','assert',src+'\n'+tests)(doc,{},{...storage},()=>0,()=>{},{},undefined,assert);
