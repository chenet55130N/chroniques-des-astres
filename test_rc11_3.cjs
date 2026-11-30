const fs=require('fs'),assert=require('node:assert/strict'),path=require('path');
const h=fs.readFileSync(process.argv[2],'utf8'),src=[...h.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]).sort((a,b)=>b.length-a.length)[0];
const css=h.match(/<style id="premium-arenas-rc113">([\s\S]*?)<\/style>/)[1];
const scenes=[...css.matchAll(/\.stage3\.terrain-(neutral|T[0-4])\{--premium-scene:url\("([^"]+)"\)/g)];
assert.equal(scenes.length,6);assert.equal(new Set(scenes.map(x=>x[2])).size,6);
for(const a of scenes)assert(fs.existsSync(path.resolve(path.dirname(process.argv[2]),a[2])),a[2]);
assert(h.includes('V11.0 RC11.3'));
let nodes={};let stub=()=>({innerHTML:'',value:'',classList:{add(){},remove(){},toggle(){}},style:{},querySelector(){return null}});
let doc={body:stub(),getElementById(id){return nodes[id]??=stub()},querySelector(){return null},querySelectorAll(){return []}};
const tests = [
"render=()=>{};persist=()=>{};showModal=()=>{};closeModal=()=>{};sound=()=>{};enqueue=()=>{};",
"save=fresh();sync11();save.sound=false;fxSpeed=0;start('mirror',true);game.turn=5;game.side='p';busy=false;",
"let count=0;for(let i=0;i<5;i++){let t=cards['T'+i];assert.deepEqual([t.a,t.d,t.pa,t.pd],[500,500,500,500]);assert(t.desc.includes('+500 ATK / +500 DEF'));",
"for(let c of all.filter(c=>c.type==='monster')){let n=t.good.includes(c.f)?500:t.bad.includes(c.f)?-500:0;game.terrain=t.id;game.terrainOwner='p';assert.deepEqual(terrainStats(c),{atk:n,def:n});game.terrainOwner='e';assert.deepEqual(terrainStats(c),{atk:n,def:n});game.terrain=null;assert.deepEqual(terrainStats(c),{atk:0,def:0});count+=3;}}",
"for(let id of [null,'T0','T1','T2','T3','T4']){game.terrain=id;let html=duelHTML();assert(html.includes('terrain-'+(id||'neutral')));assert(html.includes('Fin du tour'));assert(html.includes('Passer la pose'));assert(html.includes('Sacrifice astral'));}",
"assert.equal(all.length,527);assert.equal(fusionStats7.after,74958);assert.equal(audio11Files.length,23);console.log('RC11.3 : '+count+' contrôles de terrain, six décors, interface et catalogue validés.');"
].join('\n');
new Function('document','window','localStorage','setTimeout','clearTimeout','navigator','module','assert',src+'\n'+tests)(doc,{},{getItem:()=>null,setItem(){}},()=>0,()=>{},{},undefined,assert);
