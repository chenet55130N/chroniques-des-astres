const {chromium}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const out=process.argv[2];fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{for(const [name,viewport,mobile] of [["desktop",{width:1440,height:900},false],["mobile",{width:390,height:844},true]]){
 const ctx=await browser.newContext({viewport,isMobile:mobile,hasTouch:mobile}),p=await ctx.newPage(),errors=[];
 p.on("pageerror",e=>errors.push(String(e)));
 await p.goto("http://127.0.0.1:8765/",{waitUntil:"domcontentloaded"});
 await p.waitForFunction(()=>typeof v134LabTry==="function");
 const pair=await p.evaluate(()=>{
   closeModal();game=null;save=fresh();sync11();save.sound=false;fxSpeed=0;save.c11.completed=[0];sync11();persist();
   const pool=C11.cards.filter(c=>c.type!=="relic");
   let pair=null;
   for(const a of pool){for(const b of pool){if(a.id===b.id)continue;const r=fusePair(a.id,b.id);if(r.kind==="fusion"&&pool.some(c=>c.id===r.id)){pair=[a.id,b.id,r.id];break;}}if(pair)break;}
   if(!pair)throw Error("No ordinary recipe");
   for(const id of pair.slice(0,2)){save.owned[id]=Math.max(1,save.owned[id]||0);save.c11.economy.owned[id]=save.owned[id];}
   persist();openV134Lab();return pair;
 });
 const [a,b,result]=pair;
 const state=()=>p.evaluate(()=>({owned:JSON.stringify(save.owned),deck:JSON.stringify(save.decksV13),stars:save.stars,recipes:JSON.stringify(save.discovered),n:save.fusionTrialsV134??0,wins:save.wins,raw:localStorage.getItem("v13phase1_astralys_alpha5_v1")}));
 await p.evaluate(([a,b])=>{v134LabSelect(0,a);v134LabSelect(1,b);},pair);
 assert.equal(await p.getByRole("button",{name:"Tester la combinaison"}).isDisabled(),true);
 assert.equal(await p.evaluate(()=>v134LabTry()),false);
 // Real victory accounting, including cap, repeated result protection and loss.
 const reward=await p.evaluate(()=>{
   closeModal();const values=[];
   for(let i=0;i<4;i++){begin11(A11.duels[0],starter(),starter(),true);finish("p","Test victoire");values.push(save.fusionTrialsV134);finish("p","Double appel");values.push(save.fusionTrialsV134);closeModal();}
   begin11(A11.duels[0],starter(),starter(),true);finish("e","Test défaite");values.push(save.fusionTrialsV134);closeModal();
   return values;
 });
 assert.deepEqual(reward,[10,10,20,20,30,30,30,30,30]);
 await p.evaluate(([a,b])=>{openV134Lab();v134LabSelect(0,a);v134LabSelect(1,b);},pair);
 const before=await state();
 // Failed storage write cannot consume a trial or expose a result.
 assert.equal(await p.evaluate(()=>{const original=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==="v13phase1_astralys_alpha5_v1")throw Error("quota");return original.call(this,k,v);};try{return v134LabTry();}finally{Storage.prototype.setItem=original;}}),false);
 assert.deepEqual(await state(),before);
 await p.getByRole("button",{name:"Tester la combinaison"}).click();
 const after=await state();assert.equal(after.n,29);
 for(const k of ["owned","deck","stars","recipes","wins"])assert.equal(after[k],before[k]);
 assert.equal(await p.locator(".v134-lab-result").count(),1);
 await p.screenshot({path:path.join(out,name+"-fusion-lab.png"),fullPage:true});
 // Mark this ordinary recipe as known, then confirm a free experiment at zero.
 await p.evaluate(([a,b,r])=>{save.discovered[key(a,b)]=r;save.fusionTrialsV134=0;persist();openV134Lab();v134LabSelect(0,a);v134LabSelect(1,b);},pair);
 const known=await state();await p.getByRole("button",{name:"Tester la combinaison"}).click();assert.deepEqual(await state(),known);
 assert.equal(await p.locator(".v134-lab-result").getByText("Recette déjà découverte").count(),1);
 await p.reload({waitUntil:"domcontentloaded"});await p.waitForFunction(()=>typeof v134LabTry==="function");
 assert.equal((await state()).n,0);
 assert.equal(await p.evaluate(()=>{const s=JSON.parse(JSON.stringify(save));s.fusionTrialsV134=31;return validSaveB1(s);}),false);
 await p.evaluate(()=>{begin11(A11.duels[0],starter(),starter(),true);openV134Lab();});
 assert.equal(await p.getByRole("heading",{name:"Laboratoire indisponible"}).count(),1);
 assert.deepEqual(errors,[]);
 console.log("PASS V13.4 fusion lab "+name+": real win credit and cap, no duplicate reward, loss, free known recipe, debit rollback, no collection or grimoire changes, reload and duel guard.");
 await ctx.close();
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
