const {chromium}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const out=process.argv[2];fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{for(const [name,viewport,mobile] of [["desktop",{width:1440,height:900},false],["mobile",{width:390,height:844},true]]){
 const ctx=await browser.newContext({viewport,isMobile:mobile,hasTouch:mobile}),p=await ctx.newPage(),errors=[];
 p.on("pageerror",e=>errors.push(String(e)));
 await p.goto("http://127.0.0.1:8765/",{waitUntil:"domcontentloaded"});
 await p.waitForFunction(()=>typeof v14StartTrial==="function");
 const setup=await p.evaluate(()=>{
   closeModal();game=null;save=fresh();sync11();save.sound=false;fxSpeed=0;
   if(openV14Trials()||v14StartTrial(1))throw Error("Trial unlocked too early");
   save.c11.completed=Array.from({length:27},(_,i)=>i);save.c11.fragments=255;
   save.celestial={completed:[27,28,29,30,31,32,33,34],stats:{},final:true,seen:false};
   save.prologue12={stage:12,legacy:true,rewarded:false,attempts:0,losses:0,skipped:false};
   sync11();save.stars=100;save.c11.stars=100;persist();
   if(!validSaveB1(save))throw Error("Invalid completed fixture");
   if(!openV14Trials())throw Error("Trials inaccessible");
   return true;
 });
 assert.equal(setup,true);assert.equal(await p.locator(".v14-trial-row").count(),30);
 await p.screenshot({path:path.join(out,name+"-trials.png"),fullPage:true});
 await p.locator(".v14-trial-row").first().click();
 await p.getByRole("heading",{name:"La force des faibles",exact:true}).waitFor();
 await p.screenshot({path:path.join(out,name+"-trial-detail.png"),fullPage:true});
 const base=await p.evaluate(()=>JSON.stringify({owned:save.owned,decks:save.decksV13,recipes:save.discovered,completed:save.c11.completed,celestial:save.celestial,stars:save.stars,wins:save.wins,losses:save.losses}));
 await p.getByRole("button",{name:"Commencer l’épreuve"}).click();
 const loan=await p.evaluate(()=>{
   if(!game.trialV14||game.trialV14.id!==1)return false;
   const d=game.p.deck.concat(game.p.hand);
   return d.length===50&&d.every(id=>cards[id].type!=="monster"||cards[id].atk<=1800);
 });
 assert.equal(loan,true);
 await p.evaluate(()=>{openV14Goals();});
 await p.getByRole("heading",{name:"Objectifs de l’épreuve"}).waitFor();
 await p.getByRole("button",{name:"Reprendre le duel"}).click();
 const fusion=await p.evaluate(()=>{
   let pair=null;
   const d=game.p.deck.concat(game.p.hand);
   for(let i=0;i<d.length&&!pair;i++)for(let j=i+1;j<d.length;j++){const f=fusePair(d[i],d[j]);if(f.kind==="fusion"&&cards[f.id].type==="monster"){pair=[d[i],d[j]];break;}}
   if(!pair)return {skipped:true};
   game.p.hand=pair.slice();game.played=false;selected=[0,1];fieldTarget="placing";busy=false;
   sequence(pair,null,false);
   if(AstralysTrialRuntime.stats().fusions!==0)throw Error("Preview counted");
   commitCore("mon",0,cards[fusePair(...pair).id].stars[0],"atk",false);
   return {skipped:false,fusions:AstralysTrialRuntime.stats().fusions,distinct:AstralysTrialRuntime.stats().distinctFusions};
 });
 if(!fusion.skipped){assert.equal(fusion.fusions,1);assert.equal(fusion.distinct,1);}
 await p.evaluate(()=>{finish("e","Défaite de test");});
 const snapshot=()=>p.evaluate(()=>({record:save.astralTrialsV14,stars:save.stars,eco:save.c11.stars,lab:save.fusionTrialsV134??0,owned:JSON.stringify(save.owned),deck:JSON.stringify(save.decksV13),recipes:JSON.stringify(save.discovered),raw:localStorage.getItem("v13phase1_astralys_alpha5_v1")}));
 const first=await snapshot();assert.equal(first.record.records[1].attempts,1);assert.equal(first.record.records[1].wins,0);assert.equal(first.stars,100);
 assert.equal(await p.evaluate(()=>JSON.stringify({owned:save.owned,decks:save.decksV13,recipes:save.discovered,completed:save.c11.completed,celestial:save.celestial,stars:save.stars,wins:save.wins,losses:save.losses})),base);
 // Four real successful attacks, the last decisive, must count in the final mask.
 const win=()=>p.evaluate(()=>{
   closeModal();if(!v14StartTrial(4))throw Error("Cannot start");
   const id=save.deck.find(id=>cards[id].type==="monster"&&cards[id].atk>0);
   game.turn=3;game.side="p";game.played=true;busy=false;game.e.mon.fill(null);game.e.sup.fill(null);
   game.p.mon=Array.from({length:5},(_,i)=>i<4?{...unit10(id,undefined,"atk"),born:1}:null);
   const atk=effective(game.p.mon[0]).atk;game.e.hp=atk*3+1;
   attackFrom=0;direct();cancelV133Attack();
   if(AstralysTrialRuntime.stats().directAttacks)throw Error("Cancelled attack counted");
   for(let i=0;i<4;i++){attackFrom=i;direct();confirmV133Attack();}
   return {over:game.over,won:game.won,stats:AstralysTrialRuntime.stats(),saved:game.trialV14.settlement?.saved};
 });
 let w=await win();assert.equal(w.over,true);assert.equal(w.won,true);assert.equal(w.stats.directAttacks,4);assert.equal(w.saved,true);
 let after=await snapshot();assert.equal(after.record.records[4].mask,7);assert.equal(after.stars,130);assert.equal(after.eco,130);assert.equal(after.lab,10);
 await p.screenshot({path:path.join(out,name+"-trial-result.png"),fullPage:true});
 w=await win();assert.equal(w.saved,true);after=await snapshot();assert.equal(after.stars,130);assert.equal(after.lab,20);assert.equal(after.record.records[4].wins,2);
 // Save failure on a distinct trial; retry exactly once, no duplicate reward.
 const before=await snapshot();
 const failed=await p.evaluate(()=>{
   closeModal();v14StartTrial(2);
   const set=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==="v13phase1_astralys_alpha5_v1")throw Error("quota");return set.call(this,k,v);};
   try{finish("p","Victoire de test");return {saved:game.trialV14.settlement.saved,blocked:!v14StartTrial(3)};}finally{Storage.prototype.setItem=set;}
 });
 assert.equal(failed.saved,false);assert.equal(failed.blocked,true);assert.deepEqual(await snapshot(),before);
 await p.getByRole("button",{name:"Réessayer l’enregistrement"}).click();
 after=await snapshot();assert.equal(after.record.records[2].wins,1);assert.equal(after.stars,160);assert.equal(after.lab,30);
 assert.equal(await p.evaluate(()=>v14TrialRetry()),false);
 await p.reload({waitUntil:"domcontentloaded"});await p.waitForFunction(()=>typeof v14StartTrial==="function");
 assert.equal((await snapshot()).stars,160);assert.equal((await snapshot()).record.records[4].mask,7);
 // Every mission starts with 50 legal cards and the expected initial HP/terrain.
 const launch=await p.evaluate(()=>{
   const results=[];
   for(const m of AstralysTrials.missions){
     closeModal();if(!v14StartTrial(m.id))throw Error("Launch "+m.id);
     const playerDeck=game.p.hand.concat(game.p.deck),enemyDeck=game.e.hand.concat(game.e.deck);
     if(playerDeck.length!==50||enemyDeck.length!==50||!deckValid10(playerDeck)||!deckValid10(enemyDeck))throw Error("Deck "+m.id);
     if(game.p.hp!==m.playerHP||game.e.hp!==m.enemyHP||game.terrain!==m.terrain)throw Error("Setup "+m.id);
     finish("e","Fin de test");results.push(m.id);
   }
   return results.length;
 });
 assert.equal(launch,30);assert.deepEqual(errors,[]);
 console.log("PASS V14 trials "+name+": post-campaign gate, 30 real launches, loan restriction, objective UI, decisive direct attack count, unique rewards, lab credit, quota retry and reload.");
 await ctx.close();
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
