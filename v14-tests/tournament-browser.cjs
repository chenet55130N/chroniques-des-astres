const {chromium}=require("playwright"),assert=require("node:assert/strict");
(async()=>{
 const browser=await chromium.launch({headless:true}),context=await browser.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true,serviceWorkers:"block"}),p=await context.newPage(),errors=[];
 p.on("pageerror",e=>errors.push(String(e)));
 const click=name=>p.getByRole("button",{name,exact:true}).click();
 const state=()=>p.evaluate(()=>JSON.parse(JSON.stringify(save.tournamentV1)));
 const entry=async()=>{await p.evaluate(()=>{closeModal();go("free");});await click("Accéder aux tournois");};
 const register=async()=>{await click("S’inscrire au tournoi");await click("S’inscrire");};
 const start=async()=>{await click("Entrer dans l’arène");assert.equal(await p.evaluate(()=>game.free&&game.p.hp===8000&&game.e.hp===8000&&game.p.deck.length+game.p.hand.length===50&&game.e.deck.length+game.e.hand.length===50),true);assert.equal(await p.evaluate(()=>game.d11.id===game.tournamentV1.opponent&&AstralysTournament.matches(save.tournamentV1.active,game.tournamentV1)),true);};
 const result=async(won)=>{const before=await p.evaluate(()=>({wins:save.wins,losses:save.losses,total:Object.values(save.owned).reduce((a,b)=>a+b,0)}));await p.evaluate(w=>{damage(w?"e":"p",8000);},won);await p.locator(".ast-tour-result").waitFor();await p.evaluate(w=>finish(w?"p":"e","Résultat déjà réglé"),won);const after=await p.evaluate(()=>({wins:save.wins,losses:save.losses,total:Object.values(save.owned).reduce((a,b)=>a+b,0)}));assert.deepEqual(after,{wins:before.wins+(won?1:0),losses:before.losses+(won?0:1),total:before.total+(won?1:0)});await click("Continuer");};
 try{
  await p.goto("http://127.0.0.1:8765/astralys-beta/",{waitUntil:"domcontentloaded"});
  await p.evaluate(()=>{pr12State().stage=12;save.sound=false;fxSpeed=0;persist();});
  await entry();assert.equal(await p.getByRole("button",{name:"S’inscrire au tournoi",exact:true}).isDisabled(),true);
  const initial=await p.evaluate(()=>{closeModal();const s=state11();s.completed=Array.from({length:7},(_,i)=>i);s.fragments=3;sync11();persist();return {deck:save.deck.slice(),completed:s.completed.slice(),fragments:s.fragments};});
  await entry();await register();assert.equal((await state()).active.wins,0);
  assert.deepEqual((await state()).active.deck,initial.deck);
  for(const w of [320,393,800]){await p.setViewportSize({width:w,height:852});assert.equal(await p.locator(".ast-tour-bracket").evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);}
  await p.setViewportSize({width:393,height:852});
  await start();
  await p.evaluate(()=>{damage("p",1200);render();});
  const checkpoint=await p.evaluate(()=>({tag:game.tournamentV1,p:game.p.hp,deck:game.p.deck.slice(),hand:game.p.hand.slice()}));
  await p.reload({waitUntil:"domcontentloaded"});
  assert.deepEqual(await p.evaluate(()=>({tag:game.tournamentV1,p:game.p.hp,deck:game.p.deck.slice(),hand:game.p.hand.slice()})),checkpoint);
  await result(true);assert.equal((await state()).active.round,1);
  // Pause between rounds; reload the app and reopen the same saved bracket.
  const paused=await state();await p.reload({waitUntil:"domcontentloaded"});await p.evaluate(()=>go("free"));await click("Reprendre le tournoi");assert.deepEqual(await state(),paused);
  await start();await result(true);await start();await result(true);
  assert.equal((await state()).active.status,"champion");assert.equal((await state()).titles.init,1);
  await click("Palmarès");assert.match(await p.locator(".ast-tour").textContent(),/Champion/);
  await click("Tournois");await click("Nouveau tournoi");await register();await start();await result(false);
  assert.equal((await state()).active.status,"eliminated");assert.equal((await state()).titles.init,1);
  await click("Nouveau tournoi");await register();await click("Abandonner le tournoi");await click("Abandonner");assert.equal((await state()).active.status,"abandoned");
  const final=await p.evaluate(()=>({deck:save.deck,completed:state11().completed,fragments:state11().fragments,valid:AstralysTournament.valid(save.tournamentV1),saveValid:validSaveB1(save)}));
  assert.deepEqual(final,{...initial,valid:true,saveValid:true});
  assert.deepEqual(errors,[]);
  console.log("PASS Tournament browser: real free-duels, locked deck, exact reward, no duplicate, checkpoint reload, pause, title, elimination, abandonment, old save, unchanged campaign, mobile bracket.");
 }finally{await context.close();await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
