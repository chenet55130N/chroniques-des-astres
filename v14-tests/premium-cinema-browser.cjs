const {chromium}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
(async()=>{
 const browser=await chromium.launch({headless:true});const out=process.argv[2];fs.mkdirSync(out,{recursive:true});
 try {
 for(const [name,viewport,mobile] of [["desktop",{width:1440,height:900},false],["mobile",{width:390,height:844},true],["landscape",{width:844,height:390},true]]){
 const ctx=await browser.newContext({viewport,isMobile:mobile,hasTouch:mobile,serviceWorkers:"block"}),p=await ctx.newPage(),errors=[];
 p.on("pageerror",e=>errors.push(String(e)));
 await p.goto(process.env.ASTRALYS_TEST_URL||"http://127.0.0.1:8765/",{waitUntil:"domcontentloaded"});
 await p.waitForFunction(()=>typeof premiumCinema15==="function");
 const pair=await p.evaluate(()=>{
  closeModal();game=null;save=fresh();sync11();save.sound=false;fxSpeed=0;
  let pair;
  const mons=C11.cards.filter(c=>c.type==="monster"),gear=C11.cards.filter(c=>c.effect==="equip");
  for(const a of mons){for(const b of mons){let r=fusePair(a.id,b.id);if(r.kind!=="fusion"||cards[r.id].type!=="monster")continue;
   const yes=gear.find(e=>e.f.includes(cards[r.id].f)),no=gear.find(e=>!e.f.includes(cards[r.id].f));if(yes&&no){pair={a:a.id,b:b.id,out:r.id,yes:yes.id,no:no.id};break;}}if(pair)break;}
  if(!pair)throw Error("No suitable pair");
  globalThis.p15pair=pair;
  globalThis.p15prepare=(ids)=>{
   skipCinematics();fxSpeed=0;closeModal();begin11(A11.duels[0],starter(),starter(),true);game.turn=3;game.side="p";game.played=false;busy=false;
   game.p.mon.fill(null);game.e.mon.fill(null);game.p.sup.fill(null);game.e.sup.fill(null);game.p.grave=[];game.p.hand=ids.slice();selected=[];fieldTarget=null;attackFrom=null;render();
  };
  p15prepare([pair.a,pair.b,pair.no]);[0,1,2].forEach(selectHand);fxSpeed=1;commit("mon",0,cards[pair.out].stars[0],"atk",false);
  return {...pair,grave:game.p.grave.slice(),hand:game.p.hand.slice(),result:game.p.mon[0].id};
 });
 assert.equal(pair.result,pair.out);assert.deepEqual(pair.hand,[]);assert.ok(pair.grave.includes(pair.no));
 await p.waitForSelector(".premium15 .p15fusion",{state:"attached"});
 // Sample the actual animation timeline rather than a screenshot taken before the first frame.
 const convergence=await p.evaluate(()=>{
   const root=document.querySelector(".premium15");
   for(const a of root.getAnimations({subtree:true})){a.pause();a.currentTime=Number(a.effect.getTiming().duration)*.42;}
   const l=root.querySelector(".p15left").getBoundingClientRect(),r=root.querySelector(".p15right").getBoundingClientRect(),s=root.querySelector(".p15stage").getBoundingClientRect();
   return {distance:Math.abs(l.x+l.width/2-r.x-r.width/2),width:s.width};
 });
 assert.ok(convergence.distance<convergence.width*.18,JSON.stringify(convergence));
 await p.screenshot({path:path.join(out,name+"-fusion-convergence.png")});
 await p.evaluate(()=>document.querySelector(".premium15").getAnimations({subtree:true}).forEach(a=>{a.currentTime=Number(a.effect.getTiming().duration)*.19;}));
 await p.screenshot({path:path.join(out,name+"-fusion-start.png")});
 // Freeze presentation only, sample the actual CSS final reveal without waiting the full queue.
 await p.evaluate(()=>document.querySelector(".premium15").getAnimations({subtree:true}).forEach(a=>{a.currentTime=Number(a.effect.getTiming().duration)*.78;}));
 const result=await p.locator(".p15result").boundingBox();assert.ok(result&&result.width>=Math.min(viewport.width*.45,150));
 await p.screenshot({path:path.join(out,name+"-fusion-reveal.png")});
 // Advance to the actual discarded equipment event.
 await p.evaluate(()=>nextCinema());
 await p.waitForSelector(".premium15 .p15grave");
 assert.equal(await p.locator(".p15portal b").textContent(),"CIMETIÈRE");
 assert.ok((await p.locator(".cine-sub").textContent()).includes(await p.evaluate(()=>cards[p15pair.no].name)));
 await p.evaluate(()=>document.querySelectorAll(".premium15 *").forEach(el=>{el.style.animationDelay="-.3s";el.style.animationPlayState="paused"}));
 // Verify that the rejected card approaches the actual vortex center, not empty space.
 const arrival=await p.evaluate(()=>{
   const root=document.querySelector(".premium15");
   root.querySelectorAll("*").forEach(el=>{el.style.animationDelay="0s";el.style.animationPlayState="paused"});
   for(const a of root.getAnimations({subtree:true})){a.pause();a.currentTime=Number(a.effect.getTiming().duration)*.87;}
   const c=root.querySelector(".p15reject").getBoundingClientRect(),v=root.querySelector(".p15hole").getBoundingClientRect();
   return {distance:Math.hypot(c.x+c.width/2-v.x-v.width/2,c.y+c.height/2-v.y-v.height/2),diameter:v.width};
 });
 assert.ok(arrival.distance<=Math.max(14,arrival.diameter*.55),JSON.stringify(arrival));
 await p.screenshot({path:path.join(out,name+"-vortex-arrival.png")});
 await p.evaluate(()=>document.querySelector(".premium15").getAnimations({subtree:true}).forEach(a=>{a.currentTime=Number(a.effect.getTiming().duration)*.35;}));
 await p.screenshot({path:path.join(out,name+"-equipment-reject.png")});
 await p.evaluate(()=>skipCinematics());
 assert.equal(await p.locator("#cinema .cine-screen").count(),0);
 // Actual user confirmation and automatic queue playback in rapid mode.
 // Do not call nextCinema, set animation times or inject a grave event.
 await p.evaluate(()=>{const x=p15pair;p15prepare([x.a,x.b,x.no,x.no]);[0,1,2,3].forEach(selectHand);fxSpeed=3;});
 await p.locator('[data-side="p"][data-zone="mon"][data-slot="0"]').click();
 await p.getByRole("button",{name:"Valider la fusion",exact:true}).click();
 await p.waitForSelector(".premium15 .p15fusion",{state:"attached"});
 await p.waitForSelector(".premium15 .p15grave",{state:"visible",timeout:10000});
 const first=await p.evaluate(()=>{const card=document.querySelector(".p15reject"),hole=document.querySelector(".p15hole"),r=hole.getBoundingClientRect();return {size:r.width,opacity:Number(getComputedStyle(card).opacity),duration:getComputedStyle(card).animationDuration,same:cinemaCurrent.ids[0]===p15pair.no,grave:game.p.grave.filter(x=>x===p15pair.no).length,event:cinemaCurrent===null?null:cinemaCurrent.ids.length};});
 assert.ok(first.size>=100&&first.opacity>.8&&first.duration==="3s"&&first.same&&first.grave===2&&first.event===1,JSON.stringify(first));
 await p.screenshot({path:path.join(out,name+"-real-vortex-start.png")});
 await p.waitForFunction(()=>{const c=document.querySelector(".p15reject"),v=document.querySelector(".p15hole");if(!c||!v)return false;const a=c.getBoundingClientRect(),b=v.getBoundingClientRect();return a.width>5&&a.width<b.width*.35&&Math.hypot(a.x+a.width/2-b.x-b.width/2,a.y+a.height/2-b.y-b.height/2)<b.width*.15;});
 await p.screenshot({path:path.join(out,name+"-real-vortex-absorption.png")});
 const previous=await p.evaluate(()=>{globalThis.firstVortex=cinemaCurrent;return cinemaCurrent.ids[0];});
 await p.waitForFunction(()=>cinemaCurrent?.kind==="grave15"&&cinemaCurrent!==firstVortex,{},{timeout:10000});
 assert.equal(await p.evaluate(()=>cinemaCurrent.ids[0]),previous);
 await p.waitForFunction(()=>!cinemaRunning,{},{timeout:10000});
 assert.equal(await p.evaluate(()=>game.p.grave.filter(x=>x===p15pair.no).length),2);
 // A rejected equipment attached directly through the actual casting path.
 await p.evaluate(()=>{const x=p15pair;p15prepare([]);game.p.mon[0]=unit10(x.out,undefined,"atk");fxSpeed=3;cast("p",x.no,0);});
 await p.waitForSelector(".premium15 .p15grave",{state:"visible"});
 assert.equal(await p.evaluate(()=>game.p.grave.filter(id=>id===p15pair.no).length),1);
 await p.evaluate(()=>skipCinematics());

 await p.evaluate(()=>{
   const x=p15pair;p15prepare([]);game.p.mon[0]=unit10(x.out,undefined,"atk");fxSpeed=1;cast("p",x.yes,0);
 });
 await p.waitForSelector(".premium15 .p15equip");
 assert.equal(await p.locator(".p15portal").count(),0);
 assert.ok(await p.locator(".p15bonus").textContent());
 assert.equal(await p.evaluate(()=>game.p.mon[0].equips.includes(p15pair.yes)),true);
 await p.evaluate(()=>skipCinematics());
 // Incompatible monster fusion: rejected first card actually goes to the grave.
 const fail=await p.evaluate(()=>{
  const m=C11.cards.filter(c=>c.type==="monster");let pair;
  for(const a of m){for(const b of m)if(fusePair(a.id,b.id).kind==="fail"){pair=[a.id,b.id];break;}if(pair)break;}
  p15prepare(pair);[0,1].forEach(selectHand);fxSpeed=1;commit("mon",0,cards[pair[1]].stars[0],"atk",false);
  return {grave:game.p.grave.slice(),expected:pair[0],result:game.p.mon[0].id,survivor:pair[1]};
 });
 assert.ok(fail.grave.includes(fail.expected));assert.equal(fail.result,fail.survivor);
 await p.waitForSelector(".premium15 .p15grave.p15fail");
 assert.equal(await p.locator(".p15portal").count(),1);
 await p.evaluate(()=>skipCinematics());
 // Face-down summon never exposes the card name or art.
 await p.evaluate(()=>{p15prepare([]);fxSpeed=1;enqueue({kind:"hidden",id:p15pair.out,side:"e",mode:"def"});});
 await p.waitForSelector(".premium15 .p15summon");
 assert.ok(!(await p.locator("#cinema").innerHTML()).includes(await p.evaluate(()=>cards[p15pair.out].name)));
 await p.evaluate(()=>skipCinematics());
 // New premium scenes: resolved events only, with unchanged duel state.
 const before=await p.evaluate(()=>JSON.stringify({p:game.p,e:game.e,turn:game.turn}));
 for(const [kind,selector,title] of [["summon",".p15summon","INVOCATION ASTRALE"],["ritual",".p15ritual","SACRIFICE ASTRAL"],["magic",".p15spell","SORT ACTIVÉ"],["effectsB2",".p15spell","EFFETS ACTIFS"]]){
   await p.evaluate(kind=>{
     fxSpeed=1;const x=p15pair;
     enqueue({kind,side:"p",id:kind==="magic"?"K06":x.out,mode:"atk",ids:[x.a,x.b],recovered:kind==="ritual"?x.out:null,icon:"✦",result:"Résultat de test"});
   },kind);
   await p.waitForSelector(".premium15 "+selector,{state:"attached"});
   assert.equal(await p.locator(".cine-title").textContent(),title);
   assert.equal(await p.locator(".p15portal").count(),0);
   assert.equal(await p.locator(".p15result").count(),1);
   if(kind==="ritual")assert.equal(await p.locator(".p15sources .p15card").count(),2);
   await p.evaluate(()=>document.querySelectorAll(".premium15 *").forEach(el=>{el.style.animationDelay="-1.8s";el.style.animationPlayState="paused"}));
   await p.screenshot({path:path.join(out,name+"-"+kind+"-premium.png")});
   await p.evaluate(()=>skipCinematics());
   assert.equal(await p.evaluate(()=>JSON.stringify({p:game.p,e:game.e,turn:game.turn})),before);
 }
 await p.evaluate(()=>{fxSpeed=0;enqueue({kind:"grave15",ids:[p15pair.no],reason:"equipment",side:"p"});});
 assert.equal(await p.locator("#cinema .cine-screen").count(),0);
 assert.deepEqual(errors,[]);
 console.log("PASS premium cinema "+name+": real fusion, discard destination, compatible equip, failed fusion, hidden summon, skip and disabled mode.");
 await ctx.close();
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
