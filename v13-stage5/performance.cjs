/* Phase 1 - comparative startup and offline measurements, not a gameplay rewrite. */
const {chromium}=require("playwright");
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const target=process.argv[2],base="http://127.0.0.1:8765/";
const median=a=>{const x=[...a].sort((a,b)=>a-b);return x[Math.floor(x.length/2)]};
(async()=>{
 const browser=await chromium.launch({headless:true});
 const report={method:"Three fresh Chromium contexts per version and viewport, localhost, no network throttling. Includes app initialization; excludes background cache requests from resource timing.",versions:{}};
 try{
  for(const name of ["r4","v13"]){
   report.versions[name]={};
   for(const [label,viewport,mobile] of [["desktop",{width:1440,height:900},false],["mobile",{width:390,height:844},true]]){
    const runs=[];
    for(let i=0;i<3;i++){
     const ctx=await browser.newContext({viewport,isMobile:mobile,hasTouch:mobile,serviceWorkers:"allow"});
     const page=await ctx.newPage(),errors=[];
     page.on("pageerror",e=>errors.push(String(e)));
     await page.goto(base+name+"/",{waitUntil:"load",timeout:60000});
     await page.waitForFunction(()=>typeof save!=="undefined"&&typeof validSaveB1==="function"&&!!save);
     const metrics=await page.evaluate(()=>{
       const nav=performance.getEntriesByType("navigation")[0],resources=performance.getEntriesByType("resource");
       return {readyMs:performance.now(),loadMs:nav.loadEventEnd||performance.now(),resourceCount:resources.length,
         transferredBytes:nav.transferSize+resources.reduce((n,r)=>n+r.transferSize,0),
         mediaRequests:resources.filter(r=>/\.(mp4|webm)(?:$|\?)/i.test(r.name)).length};
     });
     // The first iteration also verifies whether the existing app shell remains available offline.
     if(i===0){
      const worker=await page.evaluate(()=>Promise.race([
        navigator.serviceWorker.ready.then(()=>true),
        new Promise(resolve=>setTimeout(()=>resolve(false),45000))]));
      metrics.workerReady=worker;
      if(worker){
       await page.reload({waitUntil:"load"});
       const cache=await page.evaluate(async()=>{
        const keys=await caches.keys(),sizes=[];
        for(const k of keys){const c=await caches.open(k);const reqs=await c.keys();sizes.push({name:k,files:reqs.length});}
        return {controlled:!!navigator.serviceWorker.controller,caches:sizes};
       });
       metrics.controlled=cache.controlled;metrics.cachedFiles=cache.caches.reduce((n,c)=>n+c.files,0);
       await ctx.setOffline(true);
       try{
        await page.reload({waitUntil:"domcontentloaded",timeout:30000});
        await page.waitForFunction(()=>typeof save!=="undefined"&&typeof validSaveB1==="function"&&!!save,{},{timeout:10000});
        metrics.offlineShell=true;
       }catch(e){metrics.offlineShell=false;metrics.offlineError=String(e).slice(0,250);}
       await ctx.setOffline(false);
      }else metrics.offlineShell=false;
      assert.deepEqual(errors,[],"Browser exceptions in "+name+"/"+label);
     }
     runs.push(metrics);await ctx.close();
    }
    const summary={readyMedianMs:median(runs.map(r=>r.readyMs)),loadMedianMs:median(runs.map(r=>r.loadMs)),
      transferMedianBytes:median(runs.map(r=>r.transferredBytes)),resourceMedian:median(runs.map(r=>r.resourceCount)),
      initialMediaRequests:runs.map(r=>r.mediaRequests),offlineShell:runs[0].offlineShell,workerReady:runs[0].workerReady,controlled:runs[0].controlled,cachedFiles:runs[0].cachedFiles};
    report.versions[name][label]={summary,runs};
    console.log("PERF "+name+" "+label+" "+JSON.stringify(summary));
   }
  }
  for(const label of ["desktop","mobile"]){
   const b=report.versions.r4[label].summary,c=report.versions.v13[label].summary;
   if(b.offlineShell)assert.equal(c.offlineShell,true,"Offline regression: "+label);
   assert.ok(c.initialMediaRequests.every(n=>n<=Math.max(...b.initialMediaRequests)),"Unexpected initial video requests");
  }
  report.offlineRegression=false;
 }finally{await browser.close();fs.writeFileSync(target,JSON.stringify(report,null,2)+"\n");}
})().catch(e=>{console.error(e);process.exitCode=1;});
