/* Touch-event integration test on emulated Android-sized Chromium.
   The production workflow runs this on the exact official output before upload. */
const {chromium}=require("playwright"),assert=require("node:assert/strict");
(async()=>{
 const browser=await chromium.launch({headless:true});
 try {
 const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2.625,serviceWorkers:"block"});
 const p=await ctx.newPage(),errors=[];p.on("pageerror",e=>errors.push(String(e)));
 await p.goto(process.env.ASTRALYS_TEST_URL||"http://127.0.0.1:8765/",{waitUntil:"domcontentloaded"});
 await p.waitForFunction(()=>typeof playerPlacement141==="function");
 await p.evaluate(()=>{
   localStorage.setItem("v13phase1_astralys_controls_v122","hybrid");
   localStorage.setItem("v14official_astralys_controls_v122","hybrid");
 });
 await p.reload({waitUntil:"domcontentloaded"});
 await p.waitForFunction(()=>typeof playerPlacement141==="function");
 await p.evaluate(()=>{
   closeModal();game=null;save=fresh();sync11();save.sound=false;fxSpeed=0;
   const c=C11.cards.find(c=>c.type==="monster"&&c.stars?.length);
   begin11(A11.duels[0],starter(),starter(),true);game.turn=3;game.side="p";game.played=true;busy=false;
   game.p.mon.fill(null);game.e.mon.fill(null);game.p.sup.fill(null);game.e.sup.fill(null);
   game.p.mon[0]={...unit10(c.id,undefined,"atk"),born:1};selected=[];fieldTarget=null;attackFrom=null;render();
   globalThis.touchSlot=()=>document.querySelector('.slot[data-side="p"][data-zone="mon"][data-slot="0"]');
   globalThis.touchCenter=el=>{const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};};
   globalThis.touchFire=(type,el,points,changed=points)=>{
     const make=q=>new Touch({identifier:q.id,target:el,clientX:q.x,clientY:q.y,pageX:q.x+scrollX,pageY:q.y+scrollY,screenX:q.x,screenY:q.y});
     el.dispatchEvent(new TouchEvent(type,{bubbles:true,cancelable:true,touches:points.map(make),targetTouches:points.map(make),changedTouches:changed.map(make)}));
   };
   globalThis.touchRotate=(angle,scale=1,simultaneous=false)=>{
     const el=touchSlot(),{x,y}=touchCenter(el),r=20,theta=angle*Math.PI/180;
     const a=[{id:1,x:x-r,y},{id:2,x:x+r,y}];
     const b=[{id:1,x:x-r*scale*Math.cos(theta),y:y-r*scale*Math.sin(theta)},{id:2,x:x+r*scale*Math.cos(theta),y:y+r*scale*Math.sin(theta)}];
     if(!simultaneous)touchFire("touchstart",el,[a[0]]);
     touchFire("touchstart",el,a);touchFire("touchmove",el,b);touchFire("touchend",el,[],b);
     return game.p.mon[0].mode;
   };
 });
 assert.equal(await p.locator(".ui122bar").count(),1);
 assert.equal(await p.evaluate(()=>touchRotate(0,.8)), "atk","Pinch must not change posture");
 assert.equal(await p.evaluate(()=>touchRotate(20)), "atk","Small rotation must not change posture");
 assert.equal(await p.evaluate(()=>touchRotate(90)), "def","90-degree rotation must switch posture");
 assert.equal(await p.evaluate(()=>touchRotate(-90,1,true)), "atk","Simultaneous two-finger contact must work");
 assert.equal(await p.evaluate(()=>{game.p.mon[0].used=true;render();return touchRotate(90);}),"atk","Used monster must not change posture");
 await p.evaluate(()=>{game.p.mon[0].used=false;game.played=false;selected=[];fieldTarget=null;attackFrom=null;game.p.hand=[game.p.mon[0].id];render();});
 // Hold a hand card to inspect without selecting it.
 await p.evaluate(()=>{const el=document.querySelector(".stage3 .hand .card[onclick]"),{x,y}=touchCenter(el);touchFire("touchstart",el,[{id:5,x,y}]);});
 await p.waitForFunction(()=>modalOpen&&!!document.querySelector(".card-reader .reader-art"));
  assert.equal(await p.locator(".card-reader .reader-name").textContent(),await p.evaluate(()=>cards[game.p.hand[0]].name),"Long press opens the selected hand card in the gold reader");
  assert.deepEqual(await p.locator(".card-reader [data-reader-stat]").allTextContents(),await p.evaluate(()=>{const v=handCardPower(cards[game.p.hand[0]]);return [String(v.atk),String(v.def)];}),"Long press displays effective stats");
 assert.equal(await p.evaluate(()=>selected.length),0);
 await p.evaluate(()=>closeModal());
 // Drag a hand card onto an empty monster slot. The real invocation dialog must appear.
 await p.evaluate(()=>{
   const el=document.querySelector(".stage3 .hand .card[onclick]"),target=document.querySelector('.slot[data-side="p"][data-zone="mon"][data-slot="1"]');
   const a={id:6,...touchCenter(el)},b={id:6,...touchCenter(target)};
   touchFire("touchstart",el,[a]);touchFire("touchmove",el,[b]);touchFire("touchend",el,[],[b]);
 });
 await p.waitForFunction(()=>modalOpen&&!!document.querySelector("#invStar91"));
 await p.evaluate(()=>confirmInvocation91());
 assert.equal(await p.evaluate(()=>!!game.p.mon[1]&&game.played&&game.p.hand.length===0),true);
 assert.deepEqual(errors,[]);
 console.log("PASS touch gestures: compact portrait controls, pinch and small-angle rejection, both 90-degree rotations, used-monster guard, long press, drag-to-invoke.");
 await ctx.close();
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
