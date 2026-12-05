const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const out=process.argv[2];fs.mkdirSync(out,{recursive:true});
const url="http://127.0.0.1:8765/";
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
 for(const [label,viewport,mobile] of [["desktop",{width:1440,height:900},false],["mobile",{width:390,height:844},true]]){
  const ctx=await browser.newContext({viewport,isMobile:mobile,hasTouch:mobile,serviceWorkers:"allow"});
  const errors=[];const page=await ctx.newPage();
  page.on("pageerror",e=>errors.push(String(e)));
  await page.addInitScript(()=>{
    localStorage.setItem("astralys_alpha5_v1","OFFICIAL_SENTINEL");
    localStorage.setItem("rc12preview_astralys_alpha5_v1","RC12_SENTINEL");
  });
  await page.goto(url,{waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>typeof openV13Backups==="function"&&!!globalThis.astralysV13Backup);
  const target=await page.evaluate(()=>{
    game=null;save=fresh();sync11();save.sound=false;persist();
    for(let n=0;n<5;n++){save.wins++;persist();}
    const list=astralysV13Backup.list();
    if(list.length!==3)throw Error("Expected three backups");
    const html=ui12Nav();
    if(!html.includes("openV13Backups()"))throw Error("Missing recovery menu");
    openV13Backups();
    return {selected:list[0].raw,before:localStorage.getItem("v13phase1_astralys_alpha5_v1")};
  });
  await page.getByText("Sauvegardes automatiques (V13 TEST)",{exact:true}).waitFor({state:"visible"});
  await page.screenshot({path:path.join(out,label+"-recovery.png"),fullPage:true});
  page.once("dialog",d=>d.dismiss());
  await page.getByRole("button",{name:"Restaurer",exact:true}).first().click();
  assert.equal(await page.evaluate(()=>localStorage.getItem("v13phase1_astralys_alpha5_v1")),target.before);
  page.once("dialog",d=>d.accept());
  await Promise.all([page.waitForNavigation({waitUntil:"domcontentloaded"}),page.getByRole("button",{name:"Restaurer",exact:true}).first().click()]);
  await page.waitForFunction(()=>typeof openV13Backups==="function"&&!!globalThis.astralysV13Backup);
  const actual=await page.evaluate(()=>{
    const key="v13phase1_astralys_alpha5_v1";
    return {primary:localStorage.getItem(key),official:localStorage.getItem("astralys_alpha5_v1"),
      rc12:localStorage.getItem("rc12preview_astralys_alpha5_v1"),history:astralysV13Backup.list().map(x=>x.raw),wins:save.wins};
  });
  assert.equal(JSON.parse(actual.primary).wins,JSON.parse(target.selected).wins);
  assert.equal(actual.wins,JSON.parse(target.selected).wins);
  assert.equal(actual.official,"OFFICIAL_SENTINEL");assert.equal(actual.rc12,"RC12_SENTINEL");
  assert.ok(actual.history.includes(target.before));
  assert.deepEqual(errors,[],"Uncaught browser errors: "+errors.join("; "));
  await page.screenshot({path:path.join(out,label+"-restored.png"),fullPage:true});
  await ctx.close();
  console.log("PASS Chromium "+label+": external modules, actual rendering, cancellation, restore/reload, isolated storage.");
 }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
