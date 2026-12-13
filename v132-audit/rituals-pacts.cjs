/* V13.2: 3000 isolated, deterministic scenario tests on the real effects. */
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const [root,output]=process.argv.slice(2);
const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
const modules=[...html.matchAll(/<script\b[^>]*\bsrc="\.\/v13\/([^"]+)"[^>]*><\/script>/g)].map(m=>m[1]);
const engine=modules.slice(0,modules.indexOf("core.js")+1).map(n=>fs.readFileSync(path.join(root,"v13",n),"utf8")).join("\n");
const nodes={},stub=()=>({innerHTML:"",value:"",classList:{add(){},remove(){},toggle(){}},style:{},querySelector(){return null}});
const doc={body:stub(),getElementById(id){return nodes[id]??=stub()},querySelector(){return null},querySelectorAll(){return []},addEventListener(){}};
const mem=new Map(),storage={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)};
let seed=20261205;const math=Object.create(Math);
math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const test=String.raw`
render=()=>{};sound=()=>{};enqueue=()=>{};showModal=()=>{};closeModal=()=>{};persist=()=>{};
save=fresh();sync11();save.sound=false;fxSpeed=0;
const original=JSON.stringify(save);
const monsters=C11.cards.filter(c=>c.type==="monster"&&c.tier===0&&c.stars?.length&&fusionCards.some(f=>f.f===c.f&&f.atk>c.atk));
assert.ok(monsters.length>=5);
const rituals=Object.keys(RITUALS),pacts=C11.cards.filter(c=>isPact10(c.id)).map(c=>c.id);
assert.equal(rituals.length,13);assert.equal(pacts.length,11);
const counts={ritual:{},pact:{}};
const sideState=s=>JSON.stringify([game[s].hp,game[s].hand,game[s].grave,game[s].deck,game[s].mon,game[s].sup]);
function scenario(s,t){
  begin11(A11.duels[0],starter(),starter(),true);
  game.turn=5;game.side=s;game.played=true;busy=false;
  for(const z of ["p","e"]){
    const p=game[z];p.hp=1000+(t*73)%5900;
    p.hand=[monsters[t%monsters.length].id];
    p.grave=[monsters[(t+1)%monsters.length].id,monsters[(t+2)%monsters.length].id,monsters[(t+3)%monsters.length].id,pacts[0]];
    p.mon=Array.from({length:5},(_,i)=>i<3?{...unit10(monsters[(t+i)%monsters.length].id,undefined,"atk"),born:1}:null);
    p.flags10={clock:2};p.deck=starter().slice(0,30);
    p.sup=Array(5).fill(null);p.revealedSup=Array(5).fill(false);
  }
  game.terrain="T0";
  return game[s];
}
for(let t=0;t<1500;t++){
 const s=t%2?"p":"e",k=rituals[t%rituals.length],p=scenario(s,t);
 if(k==="rebirth"){p.mon=[p.mon[0],null,null,null,null];p.grave.push(pacts[1]);}
 let src=ritualSources(s).slice(0,RITUALS[k].cost),target=null,amount=0,stat=t%3?"atk":"def";
 if(k==="vital"){target=0;amount=Math.min(100+(t%1900),p.hp-1);}
 if(k==="revive")target=0;
 if(k==="knowledge")target=0;
 if(k==="domain")target=game.terrain;
 if(k==="awakening"){target=2;src=[0,1];}
 assert.ok(ritualPossible(s,k),"ritual not available: "+k);
 assert.ok(graveTargets(s).every(i=>!isPact10(p.grave[i])));
 const snapshot=sideState(s);
 assert.equal(applyRitual(s,k,[99],target,amount,stat),false,"invalid source accepted "+k);
 assert.equal(sideState(s),snapshot);
 game.lastAttackTurn=game.turn;
 assert.equal(applyRitual(s,k,src,target,amount,stat),false,"ritual after attack accepted "+k);
 delete game.lastAttackTurn;
 const hp=p.hp,hand=p.hand.length,deck=p.deck.length,grave=p.grave.length;
 assert.equal(applyRitual(s,k,src,target,amount,stat),true,"valid ritual rejected "+k);
 if(k==="vital")assert.equal(p.hp,hp-amount);
 if(k==="heal")assert.equal(p.hp,Math.min(8000,hp+1000));
 if(k==="knowledge"){assert.equal(p.hand.length,hand+1);assert.equal(p.deck.length,deck-11);assert.equal(p.grave.length,grave+10);}
 if(k==="echo"||k==="revive")assert.equal(p.hand.length,hand+1);
 if(k==="rebirth")assert.equal(p.mon.filter(Boolean).length,4);
 if(k==="adapt"||k==="time")assert.equal(p.hand.length,0);
 assert.ok(p.hp>0&&p.hp<=8000);
 const after=sideState(s);
 assert.equal(applyRitual(s,k,src,target,amount,stat),false,"second ritual accepted "+k);
 assert.equal(sideState(s),after);
 counts.ritual[k]=(counts.ritual[k]||0)+1;
}
for(let t=0;t<1500;t++){
 const s=t%2?"p":"e",id=pacts[t%pacts.length],p=scenario(s,t),o=game[other(s)];
 const another=pacts[(t+1)%pacts.length];p.hand=[id,another,monsters[t%monsters.length].id];
 p.hp=id==="K10"?1500:Math.min(p.hp,7000);
 const a=["K01","K02","K03","K04","K20"].includes(id)?0:null,b=id==="K04"?1:null;
 assert.ok(pactPossible10(s,id),"pact not possible "+id);
 game.lastAttackTurn=game.turn;const before=sideState(s);
 assert.equal(applyPact10(s,id,a,b,"atk"),false,"pact after attack "+id);assert.equal(sideState(s),before);
 delete game.lastAttackTurn;
 if(a!==null){assert.equal(applyPact10(s,id,99,b,"atk"),false,"invalid target "+id);assert.equal(sideState(s),before);}
 const hp=p.hp;
 assert.equal(applyPact10(s,id,a,b,"atk"),true,"pact rejected "+id);
 assert.ok(!p.hand.includes(id)&&p.grave.includes(id));
 assert.ok(!graveTargets(s).some(i=>p.grave[i]===id));
 if(id==="K06")assert.equal(p.hp,Math.min(8000,hp+3000));
 if(id==="K10"){assert.equal(p.hp,100);assert.equal(p.hand.length,0);assert.ok(o.mon.every(m=>!m));}
 const after=sideState(s);
 assert.equal(applyPact10(s,another),false,"second pact accepted");assert.equal(sideState(s),after);
 assert.ok(deckValid10(pacts.slice(0,5)));assert.ok(deckValid10(pacts.slice(0,6)));assert.ok(deckValid10([id,id]));assert.ok(deckValid10(Array(50).fill(id)));assert.ok(!deckValid10(Array(51).fill(id)));
 counts.pact[id]=(counts.pact[id]||0)+1;
}
// Renaissance collective: boundary cases, both sides, no mutation on refusal.
let rebirthCases=0;
for(const side of ["p","e"])for(let total=0;total<=8;total++)for(let eligible=0;eligible<=total;eligible++)for(let free=0;free<=5;free++)for(const cooldown of [false,true]){
 const p=scenario(side,0);
 p.grave=Array.from({length:total},(_,i)=>i<eligible?monsters[i%monsters.length].id:pacts[0]);
 p.mon=Array.from({length:5},(_,i)=>i<5-free?{...unit10(monsters[i].id),born:1}:null);
 p.flags10.rebirthNext=cooldown?3:2;
 const before=sideState(side),expected=total>=5&&eligible>=3&&free>=3&&!cooldown;
 assert.equal(ritualPossible(side,"rebirth"),expected);
 assert.equal(applyRitual(side,"rebirth",[]),expected);
 if(!expected)assert.equal(sideState(side),before);
 else{
   assert.equal(p.grave.length,total-3);
   assert.equal(p.grave.filter(id=>cards[id].type==="monster").length,eligible-3);
   assert.equal(p.mon.filter(m=>m?.half10===1&&m.used&&m.mode==="def"&&!m.hidden).length,3);
   assert.equal(p.flags10.rebirthNext,5);
 }
 rebirthCases++;
}
console.log("PASS Renaissance collective: "+rebirthCases+" combinations across player and opponent, minimum 5 cards, 3 eligible monsters, 3 free slots and cooldown.");
// Different categories may both be played once on one turn.
const p=scenario("p",0);p.hand=[pacts.find(id=>id==="K06")];p.hp=3000;
assert.equal(applyRitual("p","heal",[0]),true);assert.equal(applyPact10("p","K06"),true);
assert.equal(JSON.stringify(save),original,"permanent save changed during effect tests");
return {total:3000,ritualTypes:Object.keys(counts.ritual).length,pactTypes:Object.keys(counts.pact).length,counts,scope:"isolated effects, selected validity, costs and per-turn limits; not exhaustive combinations"};
`;
const report=new Function("document","window","localStorage","setTimeout","clearTimeout","navigator","module","assert","Math",engine+"\n"+test)(doc,{},storage,()=>0,()=>{},{},undefined,assert,math);
fs.writeFileSync(output,JSON.stringify(report,null,2)+"\n");
console.log("PASS effects: "+report.total+" scenarios, "+report.ritualTypes+" sacrifices and "+report.pactTypes+" pacts.");
