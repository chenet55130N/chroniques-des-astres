const {chromium}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const out=process.argv[2];fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
 for(const [name,viewport,mobile] of [["desktop",{width:1440,height:900},false],["mobile",{width:390,height:844},true]]){
  const ctx=await browser.newContext({viewport,isMobile:mobile,hasTouch:mobile});
  const page=await ctx.newPage(),errors=[];page.on("pageerror",e=>errors.push(String(e)));
  await page.goto("http://127.0.0.1:8765/",{waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>typeof v133ReadAttack==="function");
  const setup=()=>page.evaluate(()=>{
    closeModal();save=fresh();sync11();save.sound=false;fxSpeed=0;
    const ids=C11.cards.filter(c=>c.type==="monster"&&c.tier===1&&c.stars?.length).map(c=>c.id);
    begin11(A11.duels[0],starter(),starter(),true);
    game.turn=3;game.side="p";game.played=true;busy=false;
    game.p.mon=[{...unit10(ids[0],0,"atk"),born:1},null,null,null,null];
    game.e.mon=[{...unit10(ids[1],0,"atk"),born:1},null,null,null,null];
    game.e.sup=Array(5).fill(null);game.p.sup=Array(5).fill(null);
    attackFrom=0;render();
  });
  const state=()=>page.evaluate(()=>JSON.stringify({game,save,attackFrom}));
  await setup();
  assert.equal(await page.evaluate(()=>v133PreviewEnabled()),true);
  const before=await state();
  await page.evaluate(()=>enemyMon(0));
  await page.getByRole("heading",{name:"Prévisualisation de l’attaque"}).waitFor();
  assert.equal(await state(),before,"preview modified game or save");
  await page.screenshot({path:path.join(out,name+"-preview.png"),fullPage:true});
  await page.locator(".v133-preview").getByRole("button",{name:"Annuler",exact:true}).click();
  assert.equal(await state(),before,"cancel modified state");
  await page.evaluate(()=>enemyMon(0));
  await page.locator(".v133-preview").getByRole("button",{name:"Attaquer",exact:true}).click();
  assert.equal(await page.evaluate(()=>game.attacks),1);
  // Hidden target and hidden support must never influence visible preview.
  await setup();
  const hidden=await page.evaluate(()=>{
    game.e.mon[0].hidden=true;
    const a=JSON.stringify(v133ReadAttack(0));
    game.e.mon[0].id=C11.cards.filter(c=>c.type==="monster"&&c.tier===3)[0].id;
    game.e.mon[0].star=6;game.e.mon[0].mode="def";game.e.sup[0]="X0";
    const b=JSON.stringify(v133ReadAttack(0));
    return {a,b};
  });
  assert.equal(hidden.a,hidden.b);
  await page.evaluate(()=>enemyMon(0));
  await page.getByText("Cible : Carte face cachée",{exact:true}).waitFor();
  await page.screenshot({path:path.join(out,name+"-hidden.png"),fullPage:true});
  await page.locator(".v133-preview").getByRole("button",{name:"Annuler",exact:true}).click();
  // Stale turn cannot confirm.
  await setup();await page.evaluate(()=>{enemyMon(0);game.turn++;confirmV133Attack();});
  assert.equal(await page.evaluate(()=>game.attacks),0);
  // Direct attack preview agrees with base calculation and is confirmable.
  await setup();await page.evaluate(()=>{game.e.mon.fill(null);direct();});
  await page.getByRole("heading",{name:"Prévisualisation de l’attaque"}).waitFor();
  const damage=await page.evaluate(()=>v133ReadAttack(null).defenderDamage);
  await page.locator(".v133-preview").getByRole("button",{name:"Attaquer",exact:true}).click();
  assert.equal(await page.evaluate(()=>game.e.hp),8000-damage);
  // Hidden traps are resolved only when confirmed.
  await setup();await page.evaluate(()=>{game.e.sup[0]="X0";enemyMon(0);});
  assert.equal(await page.evaluate(()=>game.e.sup[0]),"X0");
  await page.locator(".v133-preview").getByRole("button",{name:"Attaquer",exact:true}).click();
  assert.equal(await page.evaluate(()=>game.e.sup[0]),null);
  // Disable and reload. The same normal input attacks without a preview.
  await setup();await page.evaluate(()=>{setV133Preview(false);closeModal();});
  await page.reload({waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>typeof v133ReadAttack==="function");
  assert.equal(await page.evaluate(()=>v133PreviewEnabled()),false);
  await setup();await page.evaluate(()=>enemyMon(0));
  assert.equal(await page.evaluate(()=>game.attacks),1);
  assert.equal(await page.getByRole("heading",{name:"Prévisualisation de l’attaque"}).count(),0);
  assert.deepEqual(errors,[]);
  console.log("PASS V13.3 Chromium "+name+": no mutation, cancellation, hidden invariance, stale rejection, direct attack, trap resolution, persisted disable.");
  await ctx.close();
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
