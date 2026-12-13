const {chromium}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const out=process.argv[2];fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{for(const [name,viewport,mobile] of [["desktop",{width:1440,height:900},false],["mobile",{width:390,height:844},true]]){
 const ctx=await browser.newContext({viewport,isMobile:mobile,hasTouch:mobile}),p=await ctx.newPage(),errors=[];
 p.on("pageerror",e=>errors.push(String(e)));
 await p.goto("http://127.0.0.1:8765/",{waitUntil:"domcontentloaded"});
 await p.waitForFunction(()=>typeof v134RouteProjection==="function");
 const check=await p.evaluate(()=>{
   closeModal();game=null;save=fresh();sync11();save.sound=false;fxSpeed=0;screen="campaign";render();
   if(document.querySelector(".v134-route"))throw Error("Prologue bypass");
   const result=[];
   for(let n=0;n<=35;n++){
     const won=celOrder.slice(0,n);
     save.c11.completed=won.filter(id=>id<27);
     save.c11.fragments=(1<<Math.min(8,Math.floor(save.c11.completed.length/3)))-1;
     save.celestial={completed:won.filter(id=>id>=27),stats:{},final:won.includes(26),seen:false};
     save.prologue12={stage:12,legacy:true,rewarded:false,attempts:0,losses:0,skipped:false};
     sync11();screen="campaign";closeModal();v134RouteView("map");
     const model=v134RouteProjection(),remaining=celOrder.slice(n);
     const ids=model.regions.flatMap(r=>r.stages.map(t=>t.id)),available=model.regions.flatMap(r=>r.stages.filter(t=>t.available).map(t=>t.id));
     if(JSON.stringify(ids)!==JSON.stringify(remaining)||model.completed!==n||JSON.stringify(available)!==JSON.stringify(remaining.slice(0,1)))throw Error("Wrong progression "+n);
     for(const region of model.regions){
       const ok=v134RouteRegion(region.key);
       if(ok!==region.stages.some(t=>t.available))throw Error("Wrong region access");
       if(ok){
         const actual=[...document.querySelectorAll("[data-route-stage]")].map(e=>Number(e.dataset.routeStage));
         if(JSON.stringify(actual)!==JSON.stringify(region.stages.filter(t=>t.available).map(t=>t.id)))throw Error("Wrong visible stages");
         const fights=[...document.querySelectorAll("[data-route-fight]")].map(e=>Number(e.dataset.routeFight));
         if(JSON.stringify(fights)!==JSON.stringify(region.stages.filter(t=>t.available).map(t=>t.id)))throw Error("Wrong enabled fight");
         closeModal();
       }
     }
     if(won.length&&v134RouteFight(won[0]))throw Error("Defeated opponent launch");
     if(remaining.length>1&&v134RouteFight(remaining[1]))throw Error("Future opponent launch");
     if(remaining.length&&!v134RouteFight(remaining[0]))throw Error("Current opponent inaccessible");
     closeModal();
     v134RouteView("list");
     const classic=document.querySelectorAll(".celestialChapter .rival").length;
     if(classic!==Math.min(1,remaining.length))throw Error("Classic list regression "+n+" "+classic);
     screen="free";render();
     if(document.querySelector(".v134-route-switch"))throw Error("Map affected free mode");
     const free=document.querySelectorAll(".celestialChapters .rival").length;
     if(free!==n+1)throw Error("Free list regression "+n+" "+free);
     result.push(n);
   }
   // Display a mid-campaign state, with five remaining regions in chapter I.
   save.c11.completed=Array.from({length:10},(_,i)=>i);
   save.c11.fragments=7;save.celestial={completed:[],stats:{},final:false,seen:false};
   sync11();screen="campaign";v134RouteView("map");persist();
   return result.length;
 });
 assert.equal(check,36);
 await p.getByRole("button",{name:"Carte interactive",exact:true}).waitFor();
 await p.screenshot({path:path.join(out,name+"-campaign-map.png"),fullPage:true});
 await p.locator('[data-route-region="region-3"]').click();
 await p.locator(".v134-route-detail").waitFor();
 assert.equal(await p.locator(".v134-route-detail [data-route-stage]").count(),1);
 assert.equal(await p.locator(".v134-route-detail [data-route-fight]").count(),1);
 await p.screenshot({path:path.join(out,name+"-campaign-region.png"),fullPage:true});
 await p.locator(".v134-route-detail").getByRole("button",{name:"Retour à la carte"}).click();
 await p.getByRole("button",{name:"Liste classique",exact:true}).click();
 await p.reload({waitUntil:"domcontentloaded"});await p.waitForFunction(()=>typeof v134RouteProjection==="function");
 await p.evaluate(()=>{closeModal();screen="campaign";render();});
 assert.equal(await p.getByRole("button",{name:"Liste classique",exact:true}).getAttribute("aria-pressed"),"true");
 assert.deepEqual(errors,[]);
 console.log("PASS V13.4 campaign "+name+": 36 progression states, region details, no replay/future launch, classic and free mode, prologue guard and remembered preference.");
 await ctx.close();
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
