/* V13.1 real browser: five-slot persistence, import, recovery and failure cases. */
const {chromium}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const out=process.argv[2];fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
 for(const [name,viewport,mobile] of [["desktop",{width:1440,height:900},false],["mobile",{width:390,height:844},true]]){
  const ctx=await browser.newContext({viewport,isMobile:mobile,hasTouch:mobile,acceptDownloads:true});
  const page=await ctx.newPage(),errors=[];page.on("pageerror",e=>errors.push(String(e)));
  await page.addInitScript(()=>{localStorage.setItem("astralys_alpha5_v1","OFFICIAL_SENTINEL");localStorage.setItem("rc12preview_astralys_alpha5_v1","RC12_SENTINEL");});
  const ready=async()=>{await page.goto("http://127.0.0.1:8765/",{waitUntil:"domcontentloaded"});await page.waitForFunction(()=>typeof openV131Decks==="function");};
  await ready();
  const outcome=await page.evaluate(async()=>{
    const check=(ok,message)=>{if(!ok)throw Error(message);};
    const key="v13phase1_astralys_alpha5_v1",raw=()=>localStorage.getItem(key),copy=x=>JSON.parse(JSON.stringify(x));
    const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
    game=null;save=fresh();sync11();save.sound=false;persist();go("collection");
    const initial=copy(save),id=save.deck[0];
    const manager=v131DeckManager;
    for(let i=1;i<5;i++){window.prompt=()=>"Deck "+(i+1);v131DeckAction("duplicate",0);}
    check(save.decksV13.slots.filter(Boolean).length===5,"five slots");
    // Make each deck distinct while leaving ownership untouched.
    for(let i=1;i<5;i++){
      v131DeckAction("activate",i);
      for(let j=0;j<i;j++)check(changeDeck(save.deck[0],-1)===true,"edit");
      check(save.deck.length===50-i,"independent length");
    }
    v131DeckAction("activate",0);
    check(same(save.deck,initial.deck)&&same(save.owned,initial.owned),"primary unchanged");
    const five=copy(save),savedFive=raw();
    check(validSaveB1(five),"five-deck save valid");
    const invalids=[
      b=>{b.decksV13.slots.push(null);},
      b=>{b.decksV13.slots[2].cards.push("UNKNOWN_CARD");},
      b=>{b.decksV13.slots[1].cards=Array(50).fill(id);},
      b=>{b.decksV13.active=1;},
      b=>{b.decksV13.slots[3]={name:"Deck invalide",cards:null};},
      b=>{b.decksV13=null;},
      b=>{b.decksV13.slots[1].name="";},
      b=>{b.decksV13.active=5;}
    ];
    for(const mutate of invalids){
      const bad=copy(five);mutate(bad);
      check(!validSaveB1(copy(bad)),"invalid register accepted");
      await importSave({text:async()=>JSON.stringify(bad)});
      check(raw()===savedFive&&same(save.decksV13,five.decksV13),"invalid import modified data");
    }
    // Full save import, including all five named and independently edited decks.
    const exported=copy(five);exported.decksV13.slots[4].name="Deck restauré";
    await importSave({text:async()=>JSON.stringify(exported)});
    check(save.decksV13.slots[4].name==="Deck restauré","full import");
    check(same(save.deck,five.deck)&&same(save.owned,five.owned),"full import ownership");
    const baseline=raw(),state=copy(save);
    // Simulate storage quota/error at the primary save; no successful UI transaction.
    const realWrite=Storage.prototype.setItem;
    Storage.prototype.setItem=function(k,v){if(k===key)throw Error("simulated quota");return realWrite.call(this,k,v);};
    try{
      check(changeDeck(id,-1)===false,"edit failure returned success");
      check(raw()===baseline&&same(save.deck,state.deck)&&same(save.decksV13,state.decksV13),"edit rollback");
      v131DeckAction("activate",1);
      check(save.decksV13.active===state.decksV13.active&&raw()===baseline,"activation rollback");
      const next=copy(state);next.decksV13.slots[4].name="Refusé";
      await importSave({text:async()=>JSON.stringify(next)});
      check(raw()===baseline&&same(save.decksV13,state.decksV13),"import rollback");
    }finally{Storage.prototype.setItem=realWrite;}
    // No edits or async imports can alter a live duel's deck.
    game={over:false};check(changeDeck(id,-1)===false,"edit during duel");
    check(replaceRC2(id,id)===false,"replacement during duel");game=null;
    const delayed=importSave({text:async()=>{game={over:false};return JSON.stringify(five);}});
    await delayed;game=null;check(raw()===baseline,"import race");
    // Rotate history, keep exactly 3 snapshots, then restore a five-deck state.
    for(let i=0;i<4;i++){window.prompt=()=>"Historique "+i;v131DeckAction("rename",4);}
    const snapshots=astralysV13Backup.list();check(snapshots.length===3,"three backups");
    const chosen=snapshots[1];const target=JSON.parse(chosen.raw);
    check(target.decksV13.slots.filter(Boolean).length===5,"backup deck count");
    const recovery=AstralysRecoveryV13.create(localStorage,key,astralysV13Backup,value=>!!validSaveB1(value));
    const restored=recovery.restore(chosen);check(restored.ok,"restore");
    check(raw()===chosen.raw,"restore exact raw");
    return {expected:target.decksV13,owned:target.owned,deck:target.deck,invalids:invalids.length};
  });
  await page.reload({waitUntil:"domcontentloaded"});await page.waitForFunction(()=>typeof openV131Decks==="function");
  const actual=await page.evaluate(()=>({book:save.decksV13,deck:save.deck,owned:save.owned,valid:validSaveB1(save),official:localStorage.getItem("astralys_alpha5_v1"),rc12:localStorage.getItem("rc12preview_astralys_alpha5_v1")}));
  assert.deepEqual(actual.book,outcome.expected);assert.deepEqual(actual.deck,outcome.deck);assert.deepEqual(actual.owned,outcome.owned);assert.equal(actual.valid,true);
  assert.equal(actual.official,"OFFICIAL_SENTINEL");assert.equal(actual.rc12,"RC12_SENTINEL");
  await page.evaluate(()=>{go("collection");openV131Decks();});
  await page.getByText("Mes decks · 5/5",{exact:true}).waitFor();
  await page.screenshot({path:path.join(out,name+"-five-restored.png"),fullPage:true});
  assert.deepEqual(errors,[]);
  console.log("PASS V13.1 edge cases "+name+": five independent decks, "+outcome.invalids+" invalid imports, full import, quota rollback, duel/race guard, three backups, exact restore and reload.");
  await ctx.close();
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
