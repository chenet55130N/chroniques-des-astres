const {chromium}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
(async()=>{
 const browser=await chromium.launch({headless:true});
 try {
 for(const [name,viewport,mobile] of [["desktop",{width:1440,height:900},false],["mobile",{width:390,height:844},true]]){
 const ctx=await browser.newContext({viewport,isMobile:mobile,hasTouch:mobile}),p=await ctx.newPage(),errors=[];
 p.on("pageerror",e=>errors.push(String(e)));
 await p.goto("http://127.0.0.1:8765/",{waitUntil:"domcontentloaded"});
 await p.waitForFunction(()=>typeof playerPlacement141==="function");
 const info=await p.evaluate(()=>{
   closeModal();game=null;save=fresh();sync11();save.sound=false;fxSpeed=0;
   const mons=C11.cards.filter(c=>c.type==="monster"),gear=C11.cards.filter(c=>c.effect==="equip");
   let pair=null;
   for(const a of mons){for(const b of mons){const r=fusePair(a.id,b.id);if(r.kind!=="fusion"||cards[r.id].type!=="monster")continue;
     const yes=gear.find(e=>e.f.includes(cards[r.id].f)),no=gear.find(e=>!e.f.includes(cards[r.id].f));
     if(yes&&no){pair={a:a.id,b:b.id,out:r.id,yes:yes.id,no:no.id};break;}
   }if(pair)break;}
   if(!pair)throw Error("No suitable recipe");
   const lynx=C11.cards.find(c=>c.name==="Lynx statique"),guardian=cards.ORV_GARDIEN,sword=cards.NE3;
   const screenshot=fusePair(lynx.id,guardian.id),final=cards[screenshot.id];
   let cases=0;
   for(const e of gear)for(const [a,b] of [[pair.a,pair.b],[pair.b,pair.a]])for(const ids of [[e.id,a,b],[a,e.id,b],[a,b,e.id]]){
     const result=playerPlacement141(ids),base=fusePair(a,b);
     if(result.result.id!==base.id)throw Error("Equipment changed monster fusion");
     const compatible=e.f.includes(cards[base.id].f);
     if(result.result.equips.includes(e.id)!==compatible||result.discarded.includes(e.id)===compatible||result.used.length!==3)throw Error("Wrong equipment plan");
     cases++;
   }
   // Support-only fusion recipes must be identical.
   for(const a of gear)for(const b of gear){
     const r=playerPlacement141([a.id,b.id]),base=sequence([a.id,b.id]);
     if(JSON.stringify(r.result)!==JSON.stringify(base.result)||JSON.stringify(r.steps)!==JSON.stringify(base.steps))throw Error("Support recipe changed");
     cases++;
   }
   function prepare(ids){closeModal();begin11(A11.duels[0],starter(),starter(),true);game.turn=3;game.side="p";game.played=false;busy=false;game.p.mon.fill(null);game.p.sup.fill(null);game.p.hand=ids.slice();selected=[];fieldTarget=null;attackFrom=null;render();}
   globalThis.fixPrepare=prepare;globalThis.fixPair=pair;
   prepare([pair.a,pair.b,pair.yes,pair.no]);
   return {pair,cases,screenshot:{kind:screenshot.kind,result:final.name,compatible:sword.f.includes(final.f)}};
 });
 // Real UI selection and invocation for all three positions of compatible equipment.
 for(const order of [[0,1,2],[0,2,1],[2,0,1]]){
   await p.evaluate(order=>{const x=fixPair;fixPrepare([x.a,x.b,x.yes]);for(const i of order)selectHand(i);},order);
   if(mobile){
     assert.equal(await p.locator(".ui122bar").count(),1);
     assert.equal(await p.locator(".command3").isVisible(),false);
     assert.equal(await p.locator(".tools3").isVisible(),false);
     assert.ok(await p.locator(".ui122bar button").count()<=5);
   }
   await p.locator('[data-side="p"][data-zone="mon"][data-slot="0"]').click();
   await p.getByRole("button",{name:"Valider la fusion",exact:true}).click();
   const placed=await p.evaluate(()=>({id:game.p.mon[0]?.id,equips:game.p.mon[0]?.equips,hand:game.p.hand,atk:equipmentStats(game.p.mon[0]).atk,def:equipmentStats(game.p.mon[0]).def,expected:[cards[fixPair.yes].a,cards[fixPair.yes].d]}));
   assert.equal(placed.id,info.pair.out);assert.deepEqual(placed.equips,[info.pair.yes]);assert.equal(placed.hand.length,0);assert.deepEqual([placed.atk,placed.def],placed.expected);
 }
 await p.evaluate(()=>{const x=fixPair;fixPrepare([x.a,x.b,x.no]);[0,1,2].forEach(selectHand);});
 await p.locator('[data-side="p"][data-zone="mon"][data-slot="0"]').click();
 await p.getByText("Envoyé au cimetière après validation.",{exact:false}).waitFor();
 const before=await p.evaluate(()=>({hand:game.p.hand.slice(),grave:game.p.grave.slice()}));
 await p.getByRole("button",{name:"Annuler la fusion",exact:true}).click();
 assert.deepEqual(await p.evaluate(()=>({hand:game.p.hand,grave:game.p.grave})),before);
 await p.locator('[data-side="p"][data-zone="mon"][data-slot="0"]').click();
 await p.getByRole("button",{name:"Valider la fusion",exact:true}).click();
 assert.deepEqual(await p.evaluate(()=>game.p.hand),[]);
 assert.equal(await p.evaluate(()=>game.p.mon[0].id),info.pair.out);
 assert.deepEqual(await p.evaluate(()=>game.p.mon[0].equips),[]);
 assert.equal(await p.evaluate(()=>game.p.grave.filter(id=>id===fixPair.no).length),before.grave.filter(id=>id===info.pair.no).length+1);
 // Mixed equipment: a compatible accessory attaches, an incompatible one is discarded, unselected cards remain.
 await p.evaluate(()=>{const x=fixPair;fixPrepare([x.a,x.b,x.yes,x.no,x.no]);[3,0,2,1].forEach(selectHand);});
 await p.locator('[data-side="p"][data-zone="mon"][data-slot="0"]').click();
 await p.getByRole("button",{name:"Valider la fusion",exact:true}).click();
 assert.deepEqual(await p.evaluate(()=>game.p.hand),[info.pair.no]);
 assert.deepEqual(await p.evaluate(()=>game.p.mon[0].equips),[info.pair.yes]);
 assert.equal(await p.evaluate(()=>game.p.grave.filter(id=>id===fixPair.no).length),1);
 if(mobile){
   await p.locator(".ui122bar").getByRole("button",{name:"Menu",exact:true}).click();
   await p.getByRole("button",{name:"Historique",exact:true}).click();
   await p.getByRole("heading",{name:"Historique du duel"}).waitFor();
   await p.evaluate(()=>closeModal());
   await p.locator(".ui122bar").getByRole("button",{name:"Menu",exact:true}).click();
   await p.getByRole("button",{name:/Commandes :/}).click();
   await p.getByRole("button",{name:"Classique",exact:true}).click();
   assert.equal(await p.locator(".ui122bar").count(),1);
   await p.evaluate(()=>{game.trialV14={id:1};render();});
   assert.equal(await p.locator(".ui122bar").count(),1);
   await p.locator(".ui122bar").getByRole("button",{name:"Menu",exact:true}).click();
   assert.equal(await p.getByRole("button",{name:"Objectifs de l’épreuve"}).count(),1);
   await p.evaluate(()=>{closeModal();game.trialV14=null;render();});
 }
 fs.mkdirSync(process.argv[2],{recursive:true});
 await p.screenshot({path:path.join(process.argv[2],name+"-combat-fix.png"),fullPage:true});
 assert.deepEqual(errors,[]);
 console.log("PASS V14.1 "+name+": "+info.cases+" equipment/recipe cases, three selection orders, incompatible equipment discarded exactly once after confirmation, actual invocation and compact controls. Screenshot recipe: "+JSON.stringify(info.screenshot));
 await ctx.close();
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
