const {chromium}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const out=process.argv[2];fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
 for(const [name,viewport,mobile] of [["desktop",{width:1440,height:900},false],["mobile",{width:390,height:844},true]]){
   const ctx=await browser.newContext({viewport,isMobile:mobile,hasTouch:mobile,reducedMotion:"no-preference"});
   const page=await ctx.newPage(),errors=[];page.on("pageerror",e=>errors.push(String(e)));
   await page.goto("http://127.0.0.1:8765/",{waitUntil:"domcontentloaded"});
   await page.waitForFunction(()=>typeof v133HistoryRows==="function");
   await page.evaluate(()=>{
     closeModal();save=fresh();sync11();save.sound=false;fxSpeed=0;
     const c=C11.cards.find(c=>c.type==="monster"&&c.tier===1&&c.stars?.length);
     begin11(A11.duels[0],starter(),starter(),true);
     game.turn=3;game.side="p";game.played=true;busy=false;
     game.p.mon=[{...unit10(c.id,0,"atk"),born:1},null,null,null,null];
     game.e.mon.fill(null);game.e.sup.fill(null);attackFrom=0;render();
     globalThis.v133TestEvent=()=>({kind:"battle",side:"p",a:c.id,b:null,ap:c.atk,dp:0,target:"Adversaire",result:"Test visuel",lost1:0,lost2:0});
     visualSettings();
   });
   await page.getByRole("button",{name:"Dynamique",exact:true}).click();
   await page.evaluate(()=>enqueue(v133TestEvent()));
   await page.waitForFunction(()=>cinemaCurrent&&cinemaPlan133);
   assert.equal(await page.evaluate(()=>cinemaPlan133.prelude),2000);
   await page.screenshot({path:path.join(out,name+"-immersive-first.png"),fullPage:true});
   await page.evaluate(()=>skipCinematics());
   await page.evaluate(()=>enqueue(v133TestEvent()));
   await page.waitForFunction(()=>cinemaCurrent&&cinemaPlan133);
   assert.equal(await page.evaluate(()=>cinemaPlan133.prelude),400);
   await page.evaluate(()=>skipCinematics());
   await page.evaluate(()=>{visualSettings();});
   await page.getByRole("button",{name:"Rapide",exact:true}).click();
   await page.evaluate(()=>enqueue(v133TestEvent()));
   await page.waitForFunction(()=>cinemaCurrent&&cinemaPlan133);
   assert.equal(await page.evaluate(()=>cinemaPlan133.prelude),0);
   assert.equal(await page.evaluate(()=>cinemaPlan133.speed),4);
   await page.screenshot({path:path.join(out,name+"-rapid.png"),fullPage:true});
   await page.evaluate(()=>skipCinematics());
   // Cancel an event before its scheduled callback, then ensure the queue stays idle.
   await page.evaluate(()=>{enqueue(v133TestEvent());skipCinematics();});
   await page.waitForTimeout(100);
   assert.deepEqual(await page.evaluate(()=>({running:cinemaRunning,scheduled:cinemaScheduled,queued:cinemaQueue.length,html:document.getElementById("cinema").innerHTML})),{running:false,scheduled:false,queued:0,html:""});
   await page.reload({waitUntil:"domcontentloaded"});await page.waitForFunction(()=>typeof v133HistoryRows==="function");
   assert.equal(await page.evaluate(()=>fxSpeed),3);
   await page.evaluate(()=>{visualSettings();});
   await page.getByRole("button",{name:"Immersif",exact:true}).click();
   assert.equal(await page.evaluate(()=>fxSpeed),1);
   assert.deepEqual(errors,[]);
   console.log("PASS V13.3 cinema "+name+": real overlays, first/repeat pacing, rapid mode, skip scheduled events, persisted settings.");
   await ctx.close();
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
