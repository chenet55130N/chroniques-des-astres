const {chromium}=require("playwright"),assert=require("node:assert/strict");
const URL="http://127.0.0.1:8765/astralys-beta/";
(async()=>{
 const browser=await chromium.launch({headless:true});const context=await browser.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true,serviceWorkers:"block"}),p=await context.newPage(),errors=[];
 p.on("pageerror",e=>errors.push(String(e)));
 try{
  await p.goto(URL,{waitUntil:"domcontentloaded"});
  const before=await p.evaluate(()=>{pr12State().stage=12;save.sound=false;fxSpeed=0;persist();return {wins:save.wins,losses:save.losses,deck:save.deck.slice()};});
  const newDuel=await p.evaluate(()=>{let seed=521;const rng=Math.random;try{Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};start(0);}finally{Math.random=rng;}const s=game.deckAnalyticsV1;if(!s)throw Error("Analytics not attached");return {id:s.id,draw:Object.values(s.stats).reduce((a,c)=>a+c.draw,0),deck:s.deck};});
  assert.equal(newDuel.draw,5);assert.deepEqual(newDuel.deck,before.deck.slice().sort());
  await p.evaluate(()=>{const i=game.p.hand.findIndex(id=>cards[id].type==="monster");if(i<0)throw Error("Starter deck hand has no monster");selectHand(i);commit("mon",0,cards[game.p.hand[i]].stars[0],"atk",false);});
  const state=await p.evaluate(()=>JSON.parse(JSON.stringify(game.deckAnalyticsV1)));assert.ok(Object.values(state.stats).some(x=>x.use>0));
  await p.reload({waitUntil:"domcontentloaded"});assert.deepEqual(await p.evaluate(()=>game.deckAnalyticsV1),state);
  await p.evaluate(()=>{finish("p","Points de vie épuisés");finish("p","Points de vie épuisés");});
  const key="v14official_astralys_alpha5_v1:deck-performance-v1";
  const r=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);assert.equal(r.length,1);assert.equal(r[0].id,newDuel.id);assert.equal(r[0].won,true);assert.equal(await p.evaluate(()=>save.wins),before.wins+1);
  await p.evaluate(()=>{closeModal();go("collection");openV131Decks();v131Analyze(0);});
  await p.getByRole("heading",{name:"Analyse du deck",exact:true}).waitFor();await p.locator(".dpa-tabs button").nth(1).click();
  assert.ok((await p.locator(".dpa").textContent()).includes("100 %"));
  await p.locator(".dpa-cardrow").first().click();await p.getByRole("heading",{name:"Détail de la carte"}).waitFor();
  await p.getByRole("button",{name:"Retour aux performances"}).click();
  await p.locator("#dpaMode").selectOption("free");assert.ok((await p.locator(".dpa").textContent()).includes("Aucun duel enregistré"));
  await p.locator(".dpa-tabs button").nth(0).click();
  for(const w of [320,393,800]){await p.setViewportSize({width:w,height:852});assert.equal(await p.locator(".dpa").evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);}
  await p.locator(".dpa-tabs button").nth(2).click();await p.getByRole("heading",{name:"Diagnostic stratégique"}).waitFor();
  assert.deepEqual(await p.evaluate(()=>save.deck),before.deck);
  await p.reload({waitUntil:"domcontentloaded"});assert.equal(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).length,key),1);
  assert.deepEqual(errors,[]);
  console.log("PASS deck analytics browser: real deck/start, placement, exact restored stats, duplicate settlement, filtered results, card detail, 320/393/800px layout, no mutation.");
 }finally{await context.close();await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
