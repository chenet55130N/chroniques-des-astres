const {chromium}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const out=process.argv[2];fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
 for(const [name,viewport,mobile] of [["desktop",{width:1440,height:900},false],["mobile",{width:390,height:844},true]]){
  const ctx=await browser.newContext({viewport,isMobile:mobile,hasTouch:mobile,serviceWorkers:"allow",acceptDownloads:true});
  const page=await ctx.newPage(),errors=[];page.on("pageerror",e=>errors.push(String(e)));
  await page.addInitScript(()=>{localStorage.setItem("astralys_alpha5_v1","OFFICIAL_SENTINEL");localStorage.setItem("rc12preview_astralys_alpha5_v1","RC12_SENTINEL");});
  await page.goto("http://127.0.0.1:8765/",{waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>typeof openV131Decks==="function");
  // Exercise an actual phase-1-shaped save: remove only the new register.
  const legacy=await page.evaluate(()=>{
   game=null;save=fresh();sync11();save.sound=false;persist();
   const snapshot=JSON.parse(JSON.stringify(save));delete snapshot.decksV13;
   localStorage.setItem("v13phase1_astralys_alpha5_v1",JSON.stringify(snapshot));
   return snapshot;
  });
  await page.reload({waitUntil:"domcontentloaded"});await page.waitForFunction(()=>typeof openV131Decks==="function");
  let current=await page.evaluate(()=>JSON.parse(JSON.stringify(save)));
  assert.deepEqual(current.deck,legacy.deck);assert.deepEqual(current.owned,legacy.owned);
  assert.equal(current.wins,legacy.wins);assert.equal(current.stars,legacy.stars);
  assert.equal(current.decksV13.slots[0].name,"Deck principal");
  await page.evaluate(()=>{game=null;go("collection");});
  await page.getByRole("button",{name:"Mes decks (5)",exact:true}).click();
  await page.getByText("Mes decks · 1/5",{exact:true}).waitFor();
  page.once("dialog",d=>d.accept("Deck de test"));
  await page.getByRole("button",{name:"Dupliquer",exact:true}).first().click();
  await page.getByText("Mes decks · 2/5",{exact:true}).waitFor();
  await page.getByRole("button",{name:"Activer",exact:true}).first().click();
  assert.equal(await page.evaluate(()=>save.decksV13.active),1);
  await page.getByRole("button",{name:"Analyser",exact:true}).nth(1).click();
  await page.getByText("Analyse · Deck de test",{exact:true}).waitFor();
  for(const heading of ["Régularité des tirages","Composition et polyvalence","Affinités des terrains du deck","Sacrifices","Remplacements possibles"]){
    await page.getByRole("heading",{name:heading,exact:true}).waitFor();
  }
  await page.screenshot({path:path.join(out,name+"-analyzer.png"),fullPage:true});
  await page.getByRole("button",{name:"Retour aux decks",exact:true}).click();
  await page.screenshot({path:path.join(out,name+"-decks.png"),fullPage:true});
  // Real browser download and import: use an empty slot and preserve the original.
  const download=page.waitForEvent("download");
  await page.getByRole("button",{name:"Exporter",exact:true}).first().click();
  const downloaded=await download;
  const exported=path.join(out,name+"-deck.json");await downloaded.saveAs(exported);
  const payload=JSON.parse(fs.readFileSync(exported,"utf8"));
  assert.equal(payload.format,"astralys-deck-v1");assert.deepEqual(payload.cards,legacy.deck);
  payload.name="Deck importé";
  await page.locator("#v131-deck-import").setInputFiles({name:"deck.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(payload))});
  await page.getByText("Mes decks · 3/5",{exact:true}).waitFor();
  assert.deepEqual(await page.evaluate(()=>save.decksV13.slots[2].cards),legacy.deck);
  await page.evaluate(()=>{window.confirm=()=>true;v131DeckAction("delete",2);});
  await page.getByText("Mes decks · 2/5",{exact:true}).waitFor();
  await page.evaluate(()=>{window.prompt=()=>"Vide";v131DeckAction("create");});
  assert.equal(await page.evaluate(()=>save.decksV13.slots[2].cards.length),0);
  await page.evaluate(()=>v131DeckAction("activate",2));
  assert.equal(await page.evaluate(()=>save.deck.length),0);
  const oldDeck=await page.evaluate(()=>{const id=save.decksV13.slots[0].cards[0];changeDeck(id,1);return id;});
  assert.deepEqual(await page.evaluate(()=>save.decksV13.slots[2].cards),[oldDeck]);
  await page.evaluate(()=>v131DeckAction("activate",0));
  assert.deepEqual(await page.evaluate(()=>save.deck),legacy.deck);
  await page.evaluate(()=>{v131DeckAction("create");v131DeckAction("create");});
  assert.equal(await page.evaluate(()=>save.decksV13.slots.filter(Boolean).length),5);
  await page.evaluate(()=>{game={over:false};v131DeckAction("activate",1);game=null;});
  assert.equal(await page.evaluate(()=>save.decksV13.active),0);
  await page.reload({waitUntil:"domcontentloaded"});await page.waitForFunction(()=>typeof openV131Decks==="function");
  const actual=await page.evaluate(()=>({book:save.decksV13,owned:save.owned,deck:save.deck,valid:validSaveB1(save),official:localStorage.getItem("astralys_alpha5_v1"),rc12:localStorage.getItem("rc12preview_astralys_alpha5_v1")}));
  assert.equal(actual.book.slots.filter(Boolean).length,5);assert.equal(actual.valid,true);
  assert.deepEqual(actual.deck,legacy.deck);assert.deepEqual(actual.owned,legacy.owned);
  assert.equal(actual.official,"OFFICIAL_SENTINEL");assert.equal(actual.rc12,"RC12_SENTINEL");
  assert.deepEqual(errors,[],"Browser errors "+errors.join("; "));
  await ctx.close();console.log("PASS V13.1 Chromium "+name+": phase1 save migration, duplication, switching, active editing, five slots, analyzer, duel guard, reload, isolation.");
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
