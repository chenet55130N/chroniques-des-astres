/* V13.2: isolated economy transactions using actual game functions. */
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const [root,output]=process.argv.slice(2);
const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
const modules=[...html.matchAll(/<script\b[^>]*\bsrc="\.\/v13\/([^"]+)"[^>]*><\/script>/g)].map(m=>m[1]);
const engine=modules.slice(0,modules.indexOf("core.js")+1).map(n=>fs.readFileSync(path.join(root,"v13",n),"utf8")).join("\n");
const nodes={},stub=()=>({innerHTML:"",value:"",classList:{add(){},remove(){},toggle(){}},style:{},querySelector(){return null}});
const doc={body:stub(),getElementById(id){return nodes[id]??=stub()},querySelector(){return null},querySelectorAll(){return []},addEventListener(){}};
const mem=new Map(),storage={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)};
const test=String.raw`render=()=>{};sound=()=>{};enqueue=()=>{};showModal=()=>{};closeModal=()=>{};persist=()=>{};
const api=AstralysTrials,deckApi=AstralysTrialDecks;
assert.equal(api.missions.length,30);
assert.equal(api.categories.length,6);
assert.equal(new Set(api.missions.map(m=>m.id)).size,30);
assert.equal(new Set(api.missions.map(m=>m.name)).size,30);
assert.ok(api.categories.every(c=>api.missions.filter(m=>m.category===c).length===5));
assert.deepEqual(api.summary(undefined),{completed:0,mastery:0,total:90});
let s=api.state(),count=0,decks=0;
for(const m of api.missions){
 const metrics={};
 for(const goal of m.goals.slice(1)){if(metrics[goal.metric]===undefined)metrics[goal.metric]=goal.value;else metrics[goal.metric]=goal.op==="<="?Math.min(metrics[goal.metric],goal.value):Math.max(metrics[goal.metric],goal.value);}
 assert.equal(api.evaluate(m.id,true,metrics),7,m.name);
 const previous=JSON.stringify(s);
 let r=api.record(s,m.id,false,metrics);
 assert.equal(r.stars,0);assert.equal(r.mask,0);assert.equal(JSON.stringify(s),previous);
 r=api.record(r.state,m.id,true,{});assert.equal(r.mask,1);assert.equal(r.stars,5);
 r=api.record(r.state,m.id,true,metrics);assert.equal(r.mask,7);assert.equal(r.newMask,6);assert.equal(r.stars,25);
 const replay=api.record(r.state,m.id,true,metrics);assert.equal(replay.stars,0);assert.equal(replay.newMask,0);assert.equal(replay.state.records[m.id].attempts,4);
 s=replay.state;count+=4;
 for(const enemy of [true,false]){
   if(!enemy&&m.deck!=="loan")continue;
   for(let seed=1;seed<=10;seed++){
     const config={mission:m,catalog:C11.cards,limit:limitRC2,validate:deckValid10,seed,enemy};
     const d=deckApi.build(config);assert.equal(d.length,50);assert.ok(deckValid10(d));
     assert.deepEqual(d,deckApi.build(config));
     for(const id of d){
       assert.ok(cards[id]&&!cards[id].exclusive&&cards[id].type!=="relic");
       assert.ok(d.filter(x=>x===id).length<=limitRC2(id));
       if(!enemy&&cards[id].type==="monster"){
         if(m.loan.maxAtk)assert.ok(cards[id].atk<=m.loan.maxAtk);
         if(m.loan.minDef)assert.ok(cards[id].def>=m.loan.minDef);
       }
     }
     if(!enemy&&m.loan.terrain)assert.ok(d.includes(m.loan.terrain));
     if(!enemy&&m.loan.pacts){assert.equal(pactCount10(d),5);assert.equal(new Set(d.filter(isPact10)).size,5);}
     if(!enemy&&m.loan.healing)assert.ok(d.filter(id=>["heal","heal2"].includes(cards[id].effect)).length>=3);
     decks++;
   }
 }
}
assert.deepEqual(api.summary(s),{completed:30,mastery:90,total:90});
assert.equal(api.valid(s),true);
assert.equal(api.valid({version:1,records:{31:{attempts:1,wins:1,mask:1}}}),false);
assert.equal(api.valid({version:1,records:{1:{attempts:1,wins:0,mask:7}}}),false);
assert.equal(api.valid({version:1,records:{1:{attempts:0,wins:1,mask:1}}}),false);
assert.equal(api.valid({version:1,records:{1:{attempts:1,wins:1,mask:2}}}),false);
assert.throws(()=>api.record(s,31,true,{}));
save=fresh();sync11();
const old=JSON.parse(JSON.stringify(save));assert.ok(validSaveB1(old));
const upgraded={...old,astralTrialsV14:s};assert.ok(validSaveB1(upgraded));
assert.ok(!validSaveB1({...old,astralTrialsV14:{version:1,records:{1:{attempts:0,wins:1,mask:7}}}}));
assert.deepEqual(save,old);
// Real post-game start path: all specialists, expert guardians and 45 tower floors.
let previous=null,postDecks=0,postStarts=0;
for(const m of api.missions){
 if(previous){assert.ok(m.balance.power>previous.balance.power);assert.ok(m.aiLevel>=previous.aiLevel);assert.ok(m.enemyHP>=previous.enemyHP);}
 previous=m;
}
for(const [mode,ids] of [["primordial",Array.from({length:12},(_,i)=>i)],["expert",Array.from({length:8},(_,i)=>i)],["tower",Array.from({length:45},(_,i)=>i+1)]]){
 let prior=null;
 for(const id of ids){
  const balance=api.postProfile(mode,id);
  if(prior){assert.ok(balance.power>=prior.power);assert.ok(balance.aiLevel>=prior.aiLevel);assert.ok(balance.enemyHP>=prior.enemyHP);}
  prior=balance;
  for(let seed=1;seed<=5;seed++){
   const d=E11.postDeck(C11,mode,id,seed);
   assert.equal(d.length,50);assert.ok(deckValid10(d));assert.ok(d.every(id=>cards[id]&&!cards[id].exclusive&&cards[id].type!=="relic"));
   assert.deepEqual(d,E11.postDeck(C11,mode,id,seed));
   assert.equal(d.filter(isPact10).length,balance.pacts);
   const monsters=d.filter(id=>cards[id].type==="monster");
   assert.equal(monsters.length,34);
   const average=monsters.reduce((n,id)=>n+cards[id].tier,0)/34;
   assert.ok(Math.abs(average-balance.power)<=1/34);
   postDecks++;
  }
  game=null;save=fresh();sync11();save.sound=false;fxSpeed=0;
  pr12State().stage=12;save.c11.completed=Array.from({length:27},(_,i)=>i);save.c11.fragments=255;
  celState().completed=[27,28,29,30,31,32,33,34];celState().final=true;
  if(mode==="tower"){save.c11.economy.tower=id-1;save.c11.economy.towerRecord=id-1;}
  sync11();assert.ok(legalDeck11(save.deck));
  const savedDeck=JSON.stringify(save.deck);
  startPost11(mode,id);
  assert.ok(game&&!game.over,mode+id);
  assert.equal(game.e.hp,balance.enemyHP);assert.equal(game.p.hp,8000);assert.equal(game.i,balance.aiLevel);
  assert.deepEqual(game.post11,{mode,id});
  assert.equal(game.e.hand.length+game.e.deck.length,50);assert.equal(JSON.stringify(save.deck),savedDeck);
  postStarts++;
 }
}
assert.equal(postStarts,65);

// The tower keeps tactical growth separate from card quality, including late floors.
const checkpoints=[1,4,5,10,11,20,21,35,36,50,51,75,76,100,101,250,1000,1000000];
let lastTower=null,lateDecks=0,towerTurns=0;
for(const floor of checkpoints){
 const b=api.towerProfile(floor);
 assert.deepEqual(b,api.postProfile("tower",floor));
 if(lastTower){
  for(const key of ["power","aiLevel","enemyHP","towerSkill","rankBias"])assert.ok(b[key]>=lastTower[key],key+floor);
  assert.ok(b.mistake<=lastTower.mistake);
 }
 lastTower=b;
 for(let seed=1;seed<=12;seed++){
  const d=E11.postDeck(C11,"tower",floor,seed);
  assert.equal(d.length,50);assert.ok(deckValid10(d));
  assert.equal(d.filter(isPact10).length,b.pacts);assert.equal(new Set(d.filter(isPact10)).size,b.pacts);
  assert.equal(d.filter(id=>cards[id].type==="monster").length,34);
  assert.ok(d.every(id=>!cards[id].exclusive&&cards[id].type!=="relic"&&d.filter(x=>x===id).length<=3));
  lateDecks++;
 }
 // Real start + AI turn on a fresh game (not a human win probability).
 game=null;save=fresh();sync11();save.sound=false;fxSpeed=0;
 pr12State().stage=12;save.c11.completed=Array.from({length:27},(_,i)=>i);save.c11.fragments=255;
 celState().completed=[27,28,29,30,31,32,33,34];celState().final=true;
 save.c11.economy.tower=floor-1;save.c11.economy.towerRecord=floor-1;sync11();
 startPost11("tower",floor);assert.equal(game.i,b.aiLevel);
 game.side="e";game.turn=2;busy=true;game.played=false;
 aiTurn();assert.ok(game.e.hand.length<=5);assert.equal(game.i,b.aiLevel);towerTurns++;
}
assert.equal(api.towerProfile(1).aiLevel,0);
assert.equal(api.towerProfile(100).power,4);
assert.equal(api.towerProfile(250).aiLevel,7);
assert.equal(api.towerProfile(250).towerSkill,1);
const planner=AstralysPersonalities.towerAttack;
const attackers=[{slot:0,atk:3500,edge:{0:2000}},{slot:1,atk:1800,edge:{0:300}}];
const targets=[{slot:0,hidden:false,mode:"def",power:1500}];
assert.equal(planner(attackers,targets,8000,.2),null,"early AI does not plan attack order");
assert.equal(planner(attackers,targets,8000,1).attacker,1,"advanced AI clears with smaller attacker and reserves strongest for direct attack");
assert.equal(planner(attackers,[{slot:0,hidden:true}],8000,1),null,"no hidden target analysis");
assert.equal(planner(attackers,[{slot:0,hidden:false,mode:"atk",power:1500}],1800,1).attacker,0,"directly lethal battle takes priority");

// Existing saves and genuine fusion discoveries drive the two new secret challenges.
game=null;busy=false;save=fresh();sync11();save.sound=false;fxSpeed=0;
pr12State().stage=12;save.c11.completed=Array.from({length:27},(_,i)=>i);save.c11.fragments=255;
celState().completed=[27,28,29,30,31,32,33,34];celState().final=true;sync11();
const secretIds=[50,51];
const secretModel=()=>qd19Model(push11()).challenge.filter(q=>secretIds.includes(q.id));
assert.deepEqual(secretModel().map(q=>[q.id,q.status,q.stars]),[[50,"active",50],[51,"active",100]]);
const secretHTML=()=>secretModel().map(q=>qd19RenderRow(q,q.status,true)).join("");
assert.match(secretHTML(),/Le Protecteur des royaumes/);
assert.match(secretHTML(),/Au-delà de toute puissance/);
assert.doesNotMatch(secretHTML(),/Gardien de la Confluence|Entité d’Union Astrale|maîtres célestes|deux Gardiens/i);

assert.throws(()=>E11.claim(push11(),C11,50));
assert.throws(()=>E11.claim(push11(),C11,51));
startPost11("tower",1);game.p.hand=celIngredients.slice();game.p.mon=Array(5).fill(null);
const ff=AstralysFieldFusion,pose=(refs)=>ff.commit(refs,{mode:"atk"});
assert.equal(ff.plan([ff.ref("hand",0),ff.ref("hand",1)]).calc.result.id,"CEL_X02");
assert.equal(secretModel()[0].status,"active","preview does not reveal recipe");
assert.ok(pose([ff.ref("hand",0),ff.ref("hand",1)]));
assert.deepEqual(secretModel().map(q=>q.status),["ready","active"]);
assert.match(secretHTML(),/Gardien de la Confluence/);
assert.doesNotMatch(secretHTML(),/Entité d’Union Astrale/);

game.played=false;game.turn+=2;
assert.ok(pose([ff.ref("hand",0),ff.ref("hand",1)]));
game.played=false;game.turn+=2;
assert.ok(pose([ff.ref("mon",0),ff.ref("mon",1)]));
assert.equal(game.p.mon[0].id,"CEL_X01");
assert.deepEqual(secretModel().map(q=>q.status),["ready","ready"]);
assert.match(secretHTML(),/Entité d’Union Astrale/);
const beforeSecretStars=push11().stars;
save.c11=E11.claim(push11(),C11,50);sync11();
save.c11=E11.claim(push11(),C11,51);sync11();
assert.equal(save.stars,beforeSecretStars+150);
assert.deepEqual(secretModel().map(q=>q.status),["archive","archive"]);
assert.throws(()=>E11.claim(push11(),C11,50));
assert.throws(()=>E11.claim(push11(),C11,51));
assert.ok(validSaveB1(JSON.parse(JSON.stringify(save))),"new reward IDs survive save validation");
const invalidSecret=JSON.parse(JSON.stringify(save));invalidSecret.c11.economy.claims.push(52);assert.ok(!validSaveB1(invalidSecret));



// Exclusive sovereigns: every condition, claim once, no other obtainment routes.
game=null;busy=false;save=fresh();sync11();
const pre=push11();
assert.equal(SOVEREIGNS.length,5);
for(const q of SOVEREIGNS){
 const c=cards[q.id];assert.ok(c.exclusive&&c.sovereign&&C11.cards.includes(c));
 assert.equal(limitRC2(c.id),1);assert.ok(!deckValid10([c.id,c.id]));
 assert.equal(sovereignClaim(q.id,pre,s),null);
 assert.ok(!E11.available(pre,c));assert.throws(()=>E11.buy(pre,C11,c.id));
 assert.match(cardReaderHTML(q.id),/reader-sovereign/);
 assert.match(cardHTML(c),/sovereign/);
}
save.c11.completed=Array.from({length:27},(_,i)=>i);save.c11.fragments=255;
save.c11.economy.primordials=Array.from({length:12},(_,i)=>i);
save.c11.economy.experts=Array.from({length:8},(_,i)=>i);
save.c11.economy.tower=75;save.c11.economy.towerRecord=75;
save.astralTrialsV14=s;sync11();
const full=push11();
for(const q of SOVEREIGNS){
 assert.equal(sovereignReady(q,full,s),true);
 assert.equal(sovereignClaim(q.id,full,undefined),null);
 for(const [kind,a,b] of q.goals){
  const less=JSON.parse(JSON.stringify(full)),t=JSON.parse(JSON.stringify(s));
  if(kind==="trial")t.records[a].mask=3;
  if(kind==="primordial")less.economy.primordials=less.economy.primordials.slice(0,a-1);
  if(kind==="expert")less.economy.experts=less.economy.experts.slice(0,a-1);
  if(kind==="tower"){less.economy.tower=70;less.economy.towerRecord=74;}
  if(kind==="wins")delete t.records[30];
  if(kind==="mastery")for(let i=1;i<=9;i++)t.records[i].mask=1;
  assert.equal(sovereignClaim(q.id,less,t),null,q.id+" "+kind);
 }
 assert.equal(E11.available(full,cards[q.id]),false);
 assert.throws(()=>E11.buy(full,C11,q.id));
}
let awarded=full;
for(let i=0;i<80;i++){const r=E11.award(awarded,C11,{cards:1},{chapter:8},"S");awarded=r.state;assert.ok(r.cards.every(id=>!cards[id].sovereign));}
assert.ok(pack124Pools().flat().every(c=>!c.sovereign));
for(const q of SOVEREIGNS){
 const n=sovereignClaim(q.id,push11(),s);assert.ok(n);save.c11=n;sync11();
 assert.equal(save.owned[q.id],1);assert.equal(sovereignClaim(q.id,push11(),s),null);
 const d=save.deck.slice();d[0]=q.id;assert.ok(legalDeck11(d));
}
assert.ok(validSaveB1(JSON.parse(JSON.stringify(save))));
const duplicate=JSON.parse(JSON.stringify(save));duplicate.owned.SOV_01=2;duplicate.c11.economy.owned.SOV_01=2;assert.ok(!validSaveB1(duplicate));
const noProgress=JSON.parse(JSON.stringify(save));delete noProgress.astralTrialsV14;assert.ok(!validSaveB1(noProgress));
let sovereignModal="";showModal=h=>{sovereignModal=h;};openSovereigns();assert.match(sovereignModal,/5\/5/);assert.doesNotMatch(sovereignModal,/Récupérer la carte/);
openQuests11();assert.match(sovereignModal,/Défis légendaires/);


// Frames are an acquisition rule, not a recipe or a rarity rule.
const frameOnly=Object.values(cards).filter(fusionOnlyFrame);
assert.deepEqual(frameOnly.map(c=>c.id).sort(),["CEL_X01","CEL_X02"]);
const previouslyViolet=C11.cards.filter(c=>c.id.startsWith("F"));
assert.equal(previouslyViolet.length,144);
for(const c of previouslyViolet){
 assert.ok(E11.available(full,c),"classic fusion output still purchasable: "+c.id);
 assert.doesNotMatch(cardHTML(c),/\bfused\b/);
 assert.doesNotMatch(cardReaderHTML(c.id),/reader-fusion-only/);
}
for(const c of frameOnly){
 assert.ok(!C11.cards.some(x=>x.id===c.id),"exclusive fusion not in market/reward catalogue");
 assert.match(cardHTML(c),/\bfused\b/);
 assert.match(cardReaderHTML(c.id),/reader-fusion-only/);
}
for(const c of C11.cards){assert.ok(!fusionOnlyFrame(c));}
for(const q of SOVEREIGNS){assert.match(cardHTML(cards[q.id]),/\bsovereign\b/);assert.doesNotMatch(cardHTML(cards[q.id]),/\bfused\b/);}
assert.equal(fusePair(celIngredients[0],celIngredients[1]).id,"CEL_X02");

return {missions:30,objectives:90,recordTransactions:count,decks,postDecks,postStarts,lateDecks,towerTurns,scope:"mission declarations, legal deck generation, mastery accounting, real post-game launches; human win rates not measured"};
`;
const report=new Function("document","window","localStorage","setTimeout","clearTimeout","navigator","module","assert",engine+"\n"+test)(doc,{},storage,()=>0,()=>{},{},undefined,assert);
fs.writeFileSync(output,JSON.stringify(report,null,2)+"\n");
console.log("PASS V14 trial foundations: "+JSON.stringify(report));
