/* Production conversion: real R4 official storage -> V14 on its habitual path. */
const {chromium}=require("playwright"),assert=require("node:assert/strict");
const origin="http://127.0.0.1:8765",old="astralys_alpha5_v1",next="v14official_astralys_alpha5_v1";
(async()=>{
 const browser=await chromium.launch({headless:true});
 try {
  for(const [name,viewport,mobile] of [["desktop",{width:1440,height:900},false],["mobile",{width:390,height:844},true]]){
   const ctx=await browser.newContext({viewport,isMobile:mobile,hasTouch:mobile,serviceWorkers:"block"});
   const p=await ctx.newPage(),errors=[];p.on("pageerror",e=>errors.push(String(e)));
   await p.goto(origin+"/legacy/",{waitUntil:"domcontentloaded"});
   await p.waitForFunction(()=>typeof celWon==="function");
   const fixtures=await p.evaluate(()=>{
     const result=[];
     for(let i=0;i<36;i++){
       game=null;save=fresh();sync11();save.sound=false;
       const done=celOrder.slice(0,i);
       save.c11.completed=done.filter(id=>id<27);save.c11.fragments=(1<<Math.min(8,Math.floor(save.c11.completed.length/3)))-1;
       save.celestial={completed:done.filter(id=>id>=27),stats:{},final:done.includes(26),seen:false};
       save.prologue12={stage:i?12:0,legacy:!!i,rewarded:false,attempts:0,losses:0,skipped:false};
       save.c11.stars=50+i;save.wins=i+3;save.losses=i%5;
       sync11();persist();
       if(!validSaveB1(save))throw Error("Invalid legacy fixture "+i);
       result.push(localStorage.getItem("astralys_alpha5_v1"));
     }
     return result;
   });
   const settings={astralys_fx_speed:"2",astralys_audio_rc11:JSON.stringify({music:29,effects:72,dynamic:false}),astralys_arena_quality_v1:"balanced",astralys_controls_v122:"hybrid"};
   for(let i=0;i<fixtures.length;i++){
     await p.evaluate(({raw,old,next,settings})=>{
       localStorage.setItem(old,raw);
       for(const k of Object.keys(localStorage))if(k.startsWith("v14official_"))localStorage.removeItem(k);
       localStorage.setItem("rc12preview_astralys_alpha5_v1","PREVIEW_SENTINEL");
       localStorage.setItem("v13phase1_astralys_alpha5_v1","TEST_SENTINEL");
       for(const [k,v] of Object.entries(settings))localStorage.setItem(k,v);
     },{raw:fixtures[i],old,next,settings});
     await p.goto(origin+"/astralys-beta/",{waitUntil:"domcontentloaded"});
     await p.waitForFunction(()=>typeof v14StartTrial==="function");
     const result=await p.evaluate(({raw,old,next,settings})=>{
       const source=JSON.parse(raw);
       const canonical=x=>Array.isArray(x)?x.map(canonical):x&&typeof x==="object"?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;
       const eq=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
       const fields=["deck","owned","stars","wins","losses","unlocked","discovered","sound","celestial","prologue12","c11"];
       for(const k of fields)if(!eq(save[k],source[k]))throw Error("Migration changed "+k);
       for(const [id,date] of Object.entries(source.acquiredRC2||{}))if(save.acquiredRC2?.[id]!==date)throw Error("Acquisition date changed");
       const b=save.decksV13;
       if(!b||b.active!==0||b.slots.filter(Boolean).length!==1||!eq(b.slots[0].cards,source.deck))throw Error("Deck migration");
       if(localStorage.getItem(old)!==raw||localStorage.getItem("rc12preview_astralys_alpha5_v1")!=="PREVIEW_SENTINEL"||localStorage.getItem("v13phase1_astralys_alpha5_v1")!=="TEST_SENTINEL")throw Error("Storage isolation");
       for(const [k,v] of Object.entries(settings))if(localStorage.getItem("v14official_"+k)!==v||localStorage.getItem(k)!==v)throw Error("Setting migration "+k);
       if(!validSaveB1(JSON.parse(localStorage.getItem(next))))throw Error("Invalid stored result");
       return {title:document.title,label:document.querySelector('[aria-label="Version officielle"]').textContent};
     },{raw:fixtures[i],old,next,settings});
     assert.equal(result.label,"V15.3 · OFFICIELLE");assert.ok(!result.title.includes("TEST"));
   }
   const raw=fixtures.at(-1);
   await p.evaluate(()=>{save.stars+=7;save.c11.stars+=7;persist();});
   const upgraded=await p.evaluate(k=>localStorage.getItem(k),next);
   await p.reload({waitUntil:"domcontentloaded"});await p.waitForFunction(()=>typeof v14StartTrial==="function");
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),next),upgraded);
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),old),raw);
   assert.deepEqual(errors,[]);
   console.log("PASS official "+name+": 36 legacy states automatically copied, exact data/settings preserved, subsequent progression never overwritten, preview/test keys unchanged.");
   await ctx.close();
  }
  const offline=await browser.newContext(),p=await offline.newPage(),errors=[];p.on("pageerror",e=>errors.push(String(e)));
  await p.goto(origin+"/astralys-beta/",{waitUntil:"domcontentloaded"});
  await p.evaluate(()=>navigator.serviceWorker.ready);
  await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
  const names=await p.evaluate(()=>caches.keys());
  assert.ok(names.includes("astralys-beta-local-v15-official-2"));
  await offline.setOffline(true);
  await p.reload({waitUntil:"domcontentloaded"});await p.waitForFunction(()=>typeof v14StartTrial==="function");
  assert.equal(await p.locator('[aria-label="Version officielle"]').textContent(),"V15.3 · OFFICIELLE");
  assert.deepEqual(errors,[]);
  console.log("PASS official PWA: correct cache, full offline shell with all modules.");
  await offline.close();
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
