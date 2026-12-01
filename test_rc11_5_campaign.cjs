const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const html=fs.readFileSync(process.argv[2],'utf8'), old=fs.readFileSync(process.argv[3],'utf8'), root=path.dirname(process.argv[2]);
const src=h=>[...h.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]).sort((a,b)=>b.length-a.length)[0];
assert(html.includes('V11.0 RC11.5'));
const sw=fs.readFileSync(path.join(root,'sw.js'),'utf8');
assert(sw.includes('v11-rc11-5-celestial-icon2-audio3'));
const resources=sw.match(/const FILES=(\[[\s\S]*?\]);/);
assert(resources);for(const file of JSON.parse(resources[1])) assert(fs.existsSync(path.resolve(root,file)),file);
function execute(code,store,tests){const nodes={},stub=()=>({innerHTML:'',value:'',classList:{add(){},remove(){},toggle(){}},style:{},querySelector(){return null}}),doc={body:stub(),getElementById(id){return nodes[id]??=stub()},querySelector(){return null},querySelectorAll(){return []}};return new Function('document','window','localStorage','setTimeout','clearTimeout','navigator','module','assert',code+'\n'+tests)(doc,{},{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)},()=>0,()=>{},{},undefined,assert);}
for(const progress of [0,5,12,23,24,26,27]){
const store=new Map();
const snapshot=execute(src(old),store,'save=fresh();sync11();save.sound=false;save.wins='+progress+'+17;save.losses=11;save.c11.completed=Array.from({length:'+progress+'},(_,i)=>i);save.c11.fragments=(1<<Math.min(8,Math.floor('+progress+'/3)))-1;save.c11.stars=333;save.c11.economy.owned.T0=2;sync11();persist();assert(validSaveB1(save));return JSON.stringify(save)');
execute(src(html),store,'let orig=JSON.parse('+JSON.stringify(snapshot)+');assert.deepEqual(save.deck,orig.deck);assert.deepEqual(save.owned,orig.owned);assert.deepEqual(save.c11.completed,orig.c11.completed);assert.deepEqual(save.c11.economy,orig.c11.economy);assert.equal(save.wins,orig.wins);assert.equal(save.losses,orig.losses);assert.equal(save.stars,333);assert.equal(celNext().id,'+(progress<24?progress:27)+');assert(validSaveB1(save));assert(!home().includes("Tester les adversaires"));');
}
const store=new Map();
execute(src(html),store,[
"render=()=>{};sound=()=>{};enqueue=()=>{};showModal=()=>{};closeModal=()=>{};",
"save=fresh();sync11();save.sound=false;fxSpeed=0;assert.equal(all.length,535);assert.equal(celBosses.length,8);assert.equal(celNext().id,0);",
"save.c11.completed=Array.from({length:24},(_,i)=>i);save.c11.fragments=255;sync11();",
"for(let b of celBosses){assert.equal(celNext().id,b.id);assert(A11.canPlay(state11(),b.id));assert.equal(b.deck.length,50);assert(deckValid10(b.deck));start(b.id,false);assert.equal(game.terrain,b.terrain);assert.equal(game.e.hp,8000);game.turn=8;finish('p','test');assert.equal(save.owned[b.signature],1);assert(validSaveB1(save));start(b.id,true);finish('p','test');assert.equal(save.owned[b.signature],1);}",
"assert.equal(celSeals().length,4);assert(celUnion());assert.equal(celNext().id,24);persist();"
].join('\n'));
execute(src(html),store,"assert.equal(celSeals().length,4);assert.equal(celNext().id,24);assert(validSaveB1(save));");
console.log('PASS RC11.5: campaign progression, 8 decks, unique rewards, legacy saves and offline resources.');
