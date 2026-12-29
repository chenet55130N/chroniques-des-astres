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
render=()=>{};sound=()=>{};enqueue=()=>{};showModal=()=>{};closeModal=()=>{};
assert.equal(EVENT_CARDS.length,15);
assert.deepEqual([2027,2028,2029,2030,2031].map(y=>eventCalendar(y).length),[7,9,9,7,6]);
assert.equal(eventActive("2027-01-03")[0].id,"EV01");
assert.equal(eventActive("2028-12-31")[0].id,"EV10");
assert.equal(eventActive("2029-04-13")[0].id,"EV11");
assert.equal(eventActive("2030-06-01")[0].id,"EV14");
assert.equal(eventActive("2026-12-29").length,0);
assert.equal(eventToday(new Date("2027-01-02T23:30:00Z")),"2027-01-03");
for (const c of EVENT_CARDS){assert.equal(E11.available({completed:Array.from({length:27},(_,i)=>i)},c),false);assert.match(cardHTML(c),/event-card/);assert.match(cardReaderHTML(c.id),/reader-event/);}
const deck=starter().slice(),d=A11.duels[0];
begin11(d,deck,deck,true);game.turn=2;game.terrain="T0";game.terrainOwner="e";
const standard=cards["M0_0"],normal=terrainStats(standard);
castCore("p","EV14");
assert.deepEqual(terrainStats(standard),{atk:0,def:500});assert.equal(game.terrain,"T0");
assert.equal(eventTerrain().until,7);
for(let i=0;i<4;i++){transition10();assert.deepEqual(terrainStats(standard),{atk:0,def:500});}
transition10();assert.equal(game.turn,7);assert.equal(eventTerrain(),null);assert.deepEqual(terrainStats(standard),normal);
castCore("p","EV14");castCore("e","T1");assert.equal(eventTerrain(),null);assert.equal(game.terrain,"T1");
game.p.hp=5000;game.p.hand=[];let before=game.p.deck.length;castCore("p","EV02");assert.equal(game.p.hp,6500);assert.equal(game.p.hand.length,1);assert.equal(game.p.deck.length,before-1);
game.e.hp=8000;castCore("p","EV03");assert.equal(game.e.hp,7000);
game.p.grave=["M0_0","M1_0"];game.p.hand=[];castCore("p","EV09");assert.deepEqual(game.p.hand,["M0_0","M1_0"]);
game.p.grave=["M0_0"];game.p.mon.fill(null);castCore("p","EV13");assert.equal(game.p.mon[0].id,"M0_0");
game.p.mon[0].mode="atk";game.p.mon[0].used=false;game.e.mon.fill(null);game.e.sup[0]="EV05";game.e.hp=8000;game.p.hp=8000;const at=effective(game.p.mon[0]).atk;assert.ok(battleCore("p",0,null));assert.equal(game.e.hp,8000);assert.equal(game.p.hp,8000-Math.floor(at/2));
const todayOld=eventToday;eventToday=()=>"2027-01-03";game.over=true;game.won=true;game.eventEditions=["EV01-2027"];delete game.eventCredited;const ownedBefore=save.owned.EV01||0;eventGrantVictory(game);assert.equal(save.owned.EV01,ownedBefore+1);assert.equal(eventProgress(eventActive()[0]),1);eventGrantVictory(game);assert.equal(save.owned.EV01,ownedBefore+1);delete game.eventCredited;eventGrantVictory(game);assert.equal(save.owned.EV01,ownedBefore+1);eventToday=()=>"2027-01-05";delete game.eventCredited;eventGrantVictory(game);assert.equal(save.owned.EV01,ownedBefore+1);eventToday=todayOld;
return {cards:15,calendar:5,terrain:"5 turns and replacement",effects:"heal, draw, damage, recover, revive, trap"};
`;
const report=new Function("document","window","localStorage","setTimeout","clearTimeout","navigator","module","assert",engine+"\n"+test)(doc,{},storage,()=>0,()=>{},{},undefined,assert);
fs.writeFileSync(output,JSON.stringify(report,null,2)+"\n");
console.log("PASS event calendar and combat: "+JSON.stringify(report));
