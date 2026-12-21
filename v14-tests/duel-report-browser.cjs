const {chromium}=require("playwright"),assert=require("node:assert/strict");
(async()=>{
 const browser=await chromium.launch({headless:true}),context=await browser.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true,serviceWorkers:"block"}),p=await context.newPage(),errors=[];
 p.on("pageerror",e=>errors.push(String(e)));
 try{
  await p.goto("http://127.0.0.1:8765/astralys-beta/",{waitUntil:"domcontentloaded"});
  const before=await p.evaluate(()=>{pr12State().stage=12;save.sound=false;fxSpeed=0;persist();start(0);damage("p",1200);damage("e",2000);render();return {wins:save.wins,losses:save.losses,report:JSON.parse(JSON.stringify(game.duelReportV1)),deck:save.deck.slice()};});
  assert.equal(before.report.lostP,1200);assert.equal(before.report.lostE,2000);
  await p.reload({waitUntil:"domcontentloaded"});assert.deepEqual(await p.evaluate(()=>game.duelReportV1),before.report);
  await p.evaluate(()=>{damage("e",6000);finish("p","Points de vie épuisés");});
  await p.locator(".dpr").waitFor();assert.equal(await p.evaluate(()=>save.wins),before.wins+1);
  assert.match(await p.locator(".dpr").textContent(),/6[\s\u202f]800/);
  await p.locator(".dpr summary").click();assert.equal(await p.locator(".dpr-chart svg").count(),1);
  assert.doesNotMatch(await p.locator(".dpr").textContent(),/Conseil pour le prochain duel|Autre choix possible/);
  for(const w of [320,393,800]){await p.setViewportSize({width:w,height:852});assert.equal(await p.locator(".dpr").evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);}
  await p.getByRole("button",{name:"Historique du duel",exact:true}).click();
  await p.getByRole("button",{name:"Retour au résultat",exact:true}).click();assert.equal(await p.locator(".dpr").count(),1);
  await p.getByRole("button",{name:"Continuer",exact:true}).click();
  await p.evaluate(()=>{start(0,true);restoreV133History([{turn:6,side:"p",category:"attack",text:"Combat test",playerDelta:-900,enemyDelta:0,optionalClash:true}]);damage("p",8000);});
  await p.locator(".dpr").waitFor();assert.equal(await p.evaluate(()=>save.losses),before.losses+1);
  await p.locator(".dpr summary").click();assert.match(await p.locator(".dpr").textContent(),/900 PV/);
  await p.getByRole("button",{name:"Voir le tour 6",exact:true}).click();
  await p.getByRole("heading",{name:"Historique · Tour 6"}).waitFor();
  assert.equal(await p.locator(".v133-history-row").count(),1);
  await p.getByRole("button",{name:"Retour au résultat"}).click();
  assert.deepEqual(await p.evaluate(()=>save.deck),before.deck);
  await p.getByRole("button",{name:"Continuer et analyser mon deck",exact:true}).click();
  await p.getByRole("heading",{name:"Analyse du deck",exact:true}).waitFor();assert.deepEqual(errors,[]);
  console.log("PASS duel report browser: actual HP changes, resume, victory, defeat, single reward, history return, deck access, mobile layouts.");
 }finally{await context.close();await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
