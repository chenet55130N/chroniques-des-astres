const {chromium}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const out=process.argv[2];fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{for(const [name,viewport,mobile] of [["desktop",{width:1440,height:900},false],["mobile",{width:390,height:844},true]]){
 const ctx=await browser.newContext({viewport,isMobile:mobile,hasTouch:mobile}),p=await ctx.newPage(),errors=[];
 p.on("pageerror",e=>errors.push(String(e)));
 await p.goto("http://127.0.0.1:8765/",{waitUntil:"domcontentloaded"});
 await p.waitForFunction(()=>typeof v134RecycleInventory==="function");
 const setup=await p.evaluate(()=>{
   closeModal();game=null;save=fresh();sync11();save.sound=false;save.stars=100;save.c11.stars=100;
   const c=C11.cards.find(c=>c.type==="monster"&&c.rarity==="Commune"&&limitRC2(c.id)===3);
   const id=c.id;save.owned[id]=6;save.c11.economy.owned[id]=6;
   save.decksV13=v131DeckManager.initial(save.deck);save.decksV13.slots[1]={name:"Réserve",cards:[id,id,id]};
   persist();render();openMarket11();
   return {id,name:c.name};
 });
 await p.getByRole("button",{name:"Recyclage",exact:true}).click();
 await p.getByRole("heading",{name:"Recyclage des doublons"}).waitFor();
 const id=setup.id;
 const state=()=>p.evaluate(id=>({owned:save.owned[id],eco:save.c11.economy.owned[id],stars:save.stars,deck:JSON.stringify(save.decksV13),raw:localStorage.getItem("v13phase1_astralys_alpha5_v1")}),id);
 const before=await state();
 assert.equal(await p.evaluate(id=>v134RecycleInventory().find(r=>r.id===id).available,id),3);
 await p.evaluate(id=>v134RecycleQty(id,3),id);
 await p.getByRole("button",{name:"Vérifier et recycler"}).click();
 await p.getByRole("heading",{name:"Confirmer le recyclage"}).waitFor();
 await p.locator("#overlay").getByRole("button",{name:"Annuler",exact:true}).click();
 assert.deepEqual(await state(),before);
 await p.evaluate(id=>{v134RecycleLock(id);},id);
 assert.equal(await p.evaluate(id=>v134RecycleInventory().find(r=>r.id===id).available,id),0);
 await p.evaluate(id=>{v134RecycleLock(id);v134RecycleQty(id,3);v134RecycleReview();},id);
 // Fail the primary write; the entire in-memory collection and stars must remain intact.
 const lockedBefore=await state();
 await p.evaluate(()=>{const original=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==="v13phase1_astralys_alpha5_v1")throw Error("quota");return original.call(this,k,v);};try{v134RecycleConfirm();}finally{Storage.prototype.setItem=original;}});
 assert.deepEqual(await state(),lockedBefore);
 await p.evaluate(id=>{v134RecycleQty(id,3);v134RecycleReview();},id);
 await p.getByRole("button",{name:"Confirmer le recyclage",exact:true}).click();
 const after=await state();assert.equal(after.owned,3);assert.equal(after.eco,3);assert.equal(after.stars,103);assert.equal(after.deck,before.deck);
 assert.equal(await p.evaluate(()=>v134RecycleConfirm()),false);
 await p.screenshot({path:path.join(out,name+"-recycling.png"),fullPage:true});
 await p.reload({waitUntil:"domcontentloaded"});await p.waitForFunction(()=>typeof v134RecycleInventory==="function");
 const loaded=await state();assert.equal(loaded.owned,3);assert.equal(loaded.stars,103);assert.equal(loaded.deck,before.deck);
 assert.equal(await p.evaluate(id=>v134RecycleInventory().find(r=>r.id===id).available,id),0);
 assert.deepEqual(errors,[]);
 console.log("PASS V13.4 recycling "+name+": five-deck protection, cancel, locks, quota rollback, exact debit/credit, duplicate confirmation rejection and reload.");
 await ctx.close();
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
