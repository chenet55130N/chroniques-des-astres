const {chromium}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const out=process.argv[2];fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
 for(const [name,viewport,mobile] of [["desktop",{width:1440,height:900},false],["mobile",{width:390,height:844},true]]){
   const ctx=await browser.newContext({viewport,isMobile:mobile,hasTouch:mobile});
   const page=await ctx.newPage(),errors=[];page.on("pageerror",e=>errors.push(String(e)));
   await page.goto("http://127.0.0.1:8765/",{waitUntil:"domcontentloaded"});
   await page.waitForFunction(()=>typeof v133HistoryRows==="function");
   const result=await page.evaluate(()=>{
     closeModal();save=fresh();sync11();save.c11.completed=[0];sync11();save.sound=false;fxSpeed=0;
     const c=C11.cards.filter(c=>c.type==="monster"&&c.tier===1&&c.stars?.length)[0];
     begin11(A11.duels[0],starter(),starter(),true);
     game.turn=3;game.side="p";game.played=true;busy=false;
     game.p.mon=[{...unit10(c.id,0,"atk"),born:1},null,null,null,null];
     game.e.mon.fill(null);game.e.sup.fill(null);game.p.sup.fill(null);
     attackFrom=0;render();
     // Synthetic public events must be recorded with cinematics off.
     enqueue({kind:"hidden",side:"e",id:"NEVER_EXPOSE",slot:0,zone:"sup"});
     enqueue({kind:"fusion",side:"e",id:"NEVER_EXPOSE",steps:[{kind:"fusion",a:"NEVER_EXPOSE",b:"NEVER_EXPOSE"}]});
     const before=JSON.stringify(v133HistoryRows());
     direct();cancelV133Attack();
     if(JSON.stringify(v133HistoryRows())!==before)throw Error("cancel added an action");
     direct();confirmV133Attack();
     return {rows:v133HistoryRows(),hp:game.e.hp,valid:!JSON.stringify(v133HistoryRows()).includes("NEVER_EXPOSE")};
   });
   assert.ok(result.valid);assert.equal(result.rows.filter(x=>x.category==="attack").length,1);
   assert.equal(result.rows.find(x=>x.category==="attack").enemyDelta,result.hp-8000);
   assert.ok(result.rows.some(x=>x.category==="fusion"));assert.ok(result.rows.some(x=>x.category==="pose"&&x.text.includes("face cachée")));
   if(mobile)await page.locator(".ui122bar").getByRole("button",{name:"Menu",exact:true}).click();
   await page.getByRole("button",{name:"Historique",exact:true}).click();
   await page.getByRole("heading",{name:"Historique du duel"}).waitFor();
   await page.locator(".v133-history").getByRole("button",{name:"Attaques",exact:true}).click();
   assert.equal(await page.locator(".v133-history-row").count(),1);
   await page.locator(".v133-history").getByRole("button",{name:"Tout",exact:true}).click();
   await page.screenshot({path:path.join(out,name+"-history.png"),fullPage:true});
   await page.locator(".v133-history").getByRole("button",{name:"Fermer",exact:true}).click();
   // Finish by direct attack; final result follows the attack and is not duplicated.
   await page.evaluate(()=>{game.p.mon[0].used=false;game.e.hp=1;attackFrom=0;direct();confirmV133Attack();});
   const end=await page.evaluate(()=>({over:game.over,rows:v133HistoryRows()}));
   assert.equal(end.over,true);assert.equal(end.rows.filter(x=>x.category==="result").length,1);
   assert.equal(end.rows.at(-1).category,"result");assert.equal(end.rows.at(-2).category,"attack");
   await page.locator("#overlay [data-v133-history]").click();
   await page.locator(".v133-history").getByRole("button",{name:"Retour au résultat"}).click();
   assert.equal(await page.locator("#overlay [data-v133-history]").count(),1);
   await page.evaluate(()=>{closeModal();begin11(A11.duels[0],starter(),starter(),true);});
   assert.equal(await page.evaluate(()=>v133HistoryRows("attack").length),0);
   assert.deepEqual(errors,[]);
   console.log("PASS V13.3 history "+name+": no hidden identities, no canceled actions, actual PV, filters, result order, independent next duel.");
   await ctx.close();
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
