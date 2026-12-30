/* V18.3 — production build, real resolved actions and full natural playback. */
const {chromium}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
(async()=>{
 const browser=await chromium.launch({headless:true}),out=process.argv[2];fs.mkdirSync(out,{recursive:true});
 try {
 for(const [name,viewport,mobile] of [["desktop",{width:1440,height:900},false],["mobile",{width:390,height:844},true],["landscape",{width:844,height:390},true]]){
  const ctx=await browser.newContext({viewport,isMobile:mobile,hasTouch:mobile,serviceWorkers:"block",reducedMotion:"no-preference"}),p=await ctx.newPage(),errors=[];
  p.on("pageerror",e=>errors.push(String(e)));
  await p.clock.install();
  await p.goto(process.env.ASTRALYS_TEST_URL||"http://127.0.0.1:8765/",{waitUntil:"domcontentloaded"});
  await p.waitForFunction(()=>typeof AstralysCelestial18!=="undefined");
  const pair=await p.evaluate(()=>{
   closeModal();game=null;save=fresh();sync11();save.sound=false;fxSpeed=0;
   const mons=C11.cards.filter(c=>c.type==="monster"),gear=C11.cards.filter(c=>c.effect==="equip");let pair=null,failed=null;
   for(const a of mons){for(const b of mons){if(a.id===b.id)continue;const r=fusePair(a.id,b.id);if(!failed&&r.kind==="fail")failed=[a.id,b.id];if(r.kind!=="fusion"||cards[r.id].type!=="monster")continue;
    const yes=gear.find(e=>e.f.includes(cards[r.id].f)),no=gear.filter(e=>!e.f.includes(cards[r.id].f));
    if(yes&&no.length>=2&&!pair)pair={a:a.id,b:b.id,out:r.id,yes:yes.id,no:no[0].id,no2:no[1].id};
   }if(pair&&failed)break;}
   if(!pair||!failed)throw Error("No suitable pair");
   globalThis.c18pair={...pair,failed};
   globalThis.c18prepare=(ids,speed=3)=>{
    skipCinematics();fxSpeed=0;closeModal();begin11(A11.duels[0],starter(),starter(),true);game.turn=3;game.side="p";game.played=false;busy=false;
    game.p.mon.fill(null);game.e.mon.fill(null);game.p.sup.fill(null);game.e.sup.fill(null);game.p.grave=[];game.p.hand=ids.slice();selected=[];fieldTarget=null;attackFrom=null;render();
    ids.forEach((_,i)=>selectHand(i));fxSpeed=speed;
   };
   return {...pair,failed,names:Object.fromEntries([pair.a,pair.b,pair.out,pair.no,pair.no2,...failed].map(id=>[id,cards[id].name]))};
  });
  const scene=()=>p.locator("#cinema .celestial18");
  let clockPaused=false;
  const freeze=async()=>{
   if(clockPaused)return;
   await p.clock.pauseAt((await p.evaluate(()=>Date.now()))+200);
   clockPaused=true;
  };
  const resume=async()=>{if(clockPaused){await p.clock.resume();clockPaused=false;}};
  const finishPlayback=async(budget)=>{
   // The renderer, end timer and check share the same simulated clock.
   for(let elapsed=0;elapsed<budget && await p.evaluate(()=>cinemaRunning);elapsed+=250){
    await p.clock.fastForward(250);
   }
   assert.equal(await p.evaluate(()=>cinemaRunning),false,"Cinematic end timer did not finish playback");
   await resume();
  };
  const clockState=()=>p.evaluate(()=>({time:Number(document.querySelector("#cinema .celestial18")?.dataset.c18Time),speed:cinemaPlan133?.speed}));
  const time=async(ms)=>{
   if(!clockPaused)return p.waitForFunction(ms=>Number(document.querySelector("#cinema .celestial18")?.dataset.c18Time)>=ms,ms,{timeout:20000});
   // The genuine renderer and its timers run on a controlled test clock.
   // Screenshot/driver latency cannot advance the paused scene.
   let state=await clockState();
   assert.ok(Number.isFinite(state.time)&&state.speed>0,JSON.stringify(state));
   if(state.time<ms){
    // fastForward fires each pending RAF at most once. Verify subsequent
    // rendered frames instead of assuming the clock's jump was painted.
    await p.clock.fastForward(Math.ceil((ms-state.time)/state.speed));
    state=await clockState();
    for(let i=0;i<32&&Number.isFinite(state.time)&&state.time<ms;i++){
     await p.clock.runFor(16);
     state=await clockState();
    }
   }
   assert.ok(Number.isFinite(state.time)&&state.time>=ms,JSON.stringify({target:ms,state}));
  };
  // Screenshots are diagnostic artifacts, not proof of game correctness.
  // CDP captures the actual compositor frame without Playwright waiting for a future animation frame.
  const capture=async(tag)=>{
   let session,timer;
   try{
    session=await ctx.newCDPSession(p);
    const shot=await Promise.race([
     session.send("Page.captureScreenshot",{format:"png",fromSurface:true,captureBeyondViewport:false}),
     new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error("CDP screenshot timed out")),5000);})
    ]);
    fs.writeFileSync(path.join(out,name+"-"+tag+".png"),Buffer.from(shot.data,"base64"));
   }catch(error){console.warn("Diagnostic screenshot unavailable: "+name+"-"+tag+": "+error.message);}
   finally{clearTimeout(timer);if(session)await session.detach().catch(()=>{});}
  };
  const choose=async()=>{
   await p.locator('[data-side="p"][data-zone="mon"][data-slot="0"]').click();
   // A real fusion is now reviewed before selecting its astral stance.
   const tree=p.locator('#overlay .fusion-review[data-stage="tree"]');
   if(await tree.isVisible())await tree.getByRole("button",{name:"Continuer",exact:true}).click();
   await p.locator("#overlay").getByRole("button",{name:/^Valider (la fusion|l.invocation|la pose)$/}).click();
  };
  // Two real, distinct rejected accessories. They must be absorbed by the same scene, not repeated in a second animation.
  await p.evaluate(()=>{const x=c18pair;c18prepare([x.a,x.b,x.no,x.no2]);});
  await choose();await scene().waitFor();await freeze();
  assert.ok(await scene().evaluate(e=>e.classList.contains("vortex18")));
  // Observe natural playback in the browser, independently of screenshot/driver latency.
  await p.evaluate(expected=>{
   const screen=document.querySelector('#cinema .celestial18'),stage=screen.querySelector('.c18stage');
   const result={firstCentered:false,secondShown:false,secondName:null,maxTime:0};
   window.vortexProbe=result;
   const sample=()=>{
    const t=Number(screen.dataset.c18Time)||0,c=stage.querySelector('.v18reject'),v=stage.querySelector('.v18portal');
    result.maxTime=Math.max(result.maxTime,t);
    if(!c||!v)return;
    const index=Number(stage.dataset.rejectIndex),a=c.getBoundingClientRect(),b=v.getBoundingClientRect(),opacity=Number(getComputedStyle(c).opacity);
    if(index===0&&t>=4300&&a.width>2&&a.width<b.width*.35&&Math.hypot(a.x+a.width/2-b.x-b.width/2,a.y+a.height/2-b.y-b.height/2)<b.width*.15)result.firstCentered=true;
    if(index===1&&t>=7300&&opacity>.5&&a.width>2){
     result.secondName=c.querySelector('strong')?.textContent||null;
     if(result.secondName===expected)result.secondShown=true;
    }
   };
   const observer=new MutationObserver(sample);observer.observe(screen,{attributes:true,attributeFilter:['data-c18-time']});
   window.vortexProbeStop=()=>observer.disconnect();sample();
  },pair.names[pair.no2]);

  assert.deepEqual(await p.evaluate(()=>({id:game.p.mon[0].id,hand:game.p.hand,grave:game.p.grave.filter(x=>[c18pair.no,c18pair.no2].includes(x))})),{id:pair.out,hand:[],grave:[pair.no,pair.no2]});
  await time(2900);assert.ok(await p.evaluate(async()=>{const x=document.querySelector(".c18hero img");if(!x)return false;await x.decode();return x.complete&&x.naturalWidth>0;}));
  assert.equal(await scene().locator(".c18hero strong").textContent(),pair.names[pair.out]);
  const pixels=await p.evaluate(()=>{const root=document.querySelector(".c18stage"),c=root.querySelector(".c18front"),r=root.getBoundingClientRect(),ctx=c.getContext("2d");return {w:r.width,h:r.height,painted:ctx.getImageData(0,0,c.width,c.height).data.some((n,i)=>i%4===3&&n>0),bg:getComputedStyle(root.querySelector(".c18portrait")).backgroundImage.startsWith('url("data:image/webp')};});
  assert.ok(pixels.w>200&&pixels.h>150&&pixels.painted&&pixels.bg,JSON.stringify(pixels));await capture("fusion-celeste");
  await time(4950);assert.equal(await scene().locator(".v18reject strong").textContent(),pair.names[pair.no]);assert.ok(await p.evaluate(async()=>{const x=document.querySelector(".v18spiral");if(!x)return false;await x.decode();return x.complete&&x.naturalWidth>0;}));
  const visible=await scene().locator(".v18portal").evaluate(e=>({w:e.getBoundingClientRect().width,opacity:+getComputedStyle(e).opacity}));assert.ok(visible.w>=90&&visible.opacity>.8,JSON.stringify(visible));
  await capture("vortex-premiere-carte");
  // Advance the actual renderer through the first arrival in frame-sized steps.
  await time(6250);await p.clock.runFor(750);
  await time(7900);
  assert.equal(await scene().locator(".v18reject strong").textContent(),pair.names[pair.no2]);
  assert.ok(await scene().locator(".v18reject").evaluate(c=>Number(getComputedStyle(c).opacity)>.5));
  await capture("vortex-seconde-carte");
  await finishPlayback(15000);
  const proof=await p.evaluate(()=>{window.vortexProbeStop();return window.vortexProbe;});
  assert.ok(proof.firstCentered&&proof.secondShown,JSON.stringify(proof));
  assert.equal(proof.secondName,pair.names[pair.no2]);
  console.log("PASS controlled double vortex "+name+": actual centered absorption, second card identity and visibility, natural completion.");
  assert.equal(await p.evaluate(()=>game.p.grave.filter(id=>[c18pair.no,c18pair.no2].includes(id)).length),2);
  // Failure: real rules resolve first card to grave, last card stays; no invented monster.
  await p.evaluate(()=>{c18prepare(c18pair.failed);});
  await choose();await p.locator(".celestial18.failure18").waitFor();
  await freeze();await time(550);
  assert.equal(await scene().locator(".v18reject strong").textContent(),pair.names[pair.failed[0]]);
  assert.equal(await scene().locator(".c18hero strong").textContent(),pair.names[pair.failed[1]]);
  assert.equal(await p.evaluate(()=>game.p.mon[0].id),pair.failed[1]);assert.deepEqual(await p.evaluate(()=>game.p.grave),[pair.failed[0]]);
  await capture("fusion-incompatible");
  await time(2700);assert.ok(await scene().locator(".v18portal").evaluate(e=>+getComputedStyle(e).opacity>.8));await capture("echec-vortex");
  await time(4950);assert.equal(await scene().locator(".c18hero strong").textContent(),pair.names[pair.failed[1]]);await capture("carte-conservee");
  await finishPlayback(10000);
  console.log("PASS controlled failed fusion "+name+": exact retained-card and portal frames, natural completion.");
  // Normal visible offensive and defensive invocations use original artwork.
  for(const mode of ["atk","def"]){
   await p.evaluate(mode=>{const id=c18pair.out;c18prepare([id]);commit("mon",0,cards[id].stars[0],mode,false);},mode);
   await scene().waitFor();await freeze();await time(2600);assert.ok(await scene().evaluate((el,m)=>el.classList.contains(m==="def"?"defense":"attack"),mode));
   assert.equal(await scene().locator(".c18hero strong").textContent(),pair.names[pair.out]);assert.equal(await scene().locator(".v18portal").count(),0);
   await capture(mode==="def"?"invocation-defense":"invocation-attaque");
   await p.evaluate(()=>skipCinematics());await resume();assert.equal(await scene().count(),0);
  }
  // Existing isolated vortex, compatible equipment, hidden summon, and no animation mode.
  await p.evaluate(()=>{c18prepare([]);game.p.mon[0]=unit10(c18pair.out,undefined,"atk");cast("p",c18pair.no,0);});
  await p.waitForSelector(".celestial18.isolated18 .v18portal");await freeze();await time(1000);assert.equal(await p.evaluate(()=>game.p.grave[0]),pair.no);assert.equal(await scene().locator(".v18reject strong").textContent(),pair.names[pair.no]);assert.ok(await scene().locator(".v18portal").evaluate(e=>+getComputedStyle(e).opacity>.8));await capture("vortex-isole");await p.evaluate(()=>skipCinematics());await resume();
  await p.evaluate(()=>{c18prepare([]);game.p.mon[0]=unit10(c18pair.out,undefined,"atk");cast("p",c18pair.yes,0);});
  await p.waitForSelector(".h18 .h18effect.equip");assert.equal(await p.locator(".v18portal").count(),0);assert.equal(await p.evaluate(()=>game.p.mon[0].equips[0]),pair.yes);await p.evaluate(()=>skipCinematics());
  await p.evaluate(()=>{c18prepare([]);enqueue({kind:"hidden",id:c18pair.out,side:"e",mode:"def"});});
  await p.waitForSelector(".h18 .h18effect.hidden");assert.ok(!(await p.locator("#cinema").innerHTML()).includes(pair.names[pair.out]));await p.evaluate(()=>skipCinematics());
  await p.evaluate(()=>{const x=c18pair;c18prepare([x.a,x.b,x.no],0);commit("mon",0,cards[x.out].stars[0],"atk",false);});
  assert.equal(await p.locator("#cinema .cine-screen").count(),0);assert.equal(await p.evaluate(()=>game.p.mon[0].id),pair.out);assert.ok(await p.evaluate(()=>game.p.grave.includes(c18pair.no)));
  // V18.3 visual contract for additional resolved events.
  const cases=await p.evaluate(()=>{
   const x=c18pair,a=x.out,b=x.a,trap=C11.cards.find(c=>c.type==="trap"),spell=C11.cards.find(c=>c.type==="magic"&&c.effect!=="equip"&&c.effect!=="terrain"),terrain=Object.values(cards).find(c=>c.effect==="terrain");
   const battle=(ap,dp,stance="ATK",target=b)=>({kind:"battle",side:"p",a,b:target,ap,dp,stance,result:"Résultat de test",target:"Adversaire",removedAttacker:target!==null&&ap<dp,removedDefender:target!==null&&ap>dp});
   return [
    {label:"preparation-attaque",e:battle(2500,1000),pre:true},
    {label:"preparation-defense",e:battle(2500,1000,"DEF"),pre:true},
    {label:"preparation-directe",e:battle(2500,0,"ATK",null),pre:true},
    {label:"choc-gagnant",e:battle(2500,1000),marks:3},
    {label:"choc-perdant",e:battle(1000,2500),marks:3},
    {label:"choc-egalite",e:battle(1500,1500),marks:0},
    {label:"choc-defense-brisee",e:battle(2500,1000,"DEF"),marks:3},
    {label:"attaque-directe",e:battle(2500,0,"ATK",null),marks:0},
    {label:"conversion-vitale",e:{kind:"ritual",ids:[],icon:"♥",result:"−2000 PV · +2000 ATK",side:"p"},selector:".h18effect.vital"},
    {label:"offrande",e:{kind:"ritual",ids:[a,b],icon:"✦",result:"Offrande",side:"p"},selector:".h18offerings"},
    {label:"recuperation",e:{kind:"ritual",ids:[b],recovered:a,icon:"✧",result:"Carte récupérée",side:"p"},selector:".h18effect.recovery"},
    {label:"sort",e:{kind:"magic",id:spell.id,side:"p"},selector:".h18effect.spell"},
    {label:"piege",e:{kind:"trap26",id:trap.id,result:"Attaque annulée",side:"p"},selector:".h18effect.trap"},
    {label:"equipement",e:{kind:"equip15",id:x.yes,target:a,atk:500,def:350,side:"p"},selector:".h18effect.equip"},
    {label:"posture-defense",e:{kind:"stance",id:a,mode:"def",side:"p"},selector:".h18effect.stance"},
    {label:"posture-attaque",e:{kind:"stance",id:a,mode:"atk",side:"p"},selector:".h18stance-atk"},
    {label:"terrain",e:{kind:"terrain",id:terrain.id,side:"p"},selector:".h18terraincard"},
    {label:"cachee",e:{kind:"hidden",id:a,mode:"def",side:"e"},selector:".h18effect.hidden"}
   ];
  });
  // Active bonuses are already represented by effective combat statistics; no extra cinematic.
  const compact=await p.evaluate(()=>{c18prepare([],1);enqueue({kind:"effectsB2",id:c18pair.out,result:"+500 ATK",side:"p"});const hidden=cinemaQueue.length===0&&!cinemaRunning&&!cinemaScheduled;const r=AstralysHarmony183.concise({kind:"ritual",ritualKey:"rebirth",side:"e"},"SACRIFICE ASTRAL","");const pose=AstralysHarmony183.concise({kind:"stance",side:"p",mode:"atk"},"POSTURE","longue description");return {hidden,r,pose};});
  assert.ok(compact.hidden,"Active bonuses must not queue a cinematic");
  assert.equal(compact.r.title,"RENAISSANCE COLLECTIVE");assert.match(compact.r.sub,/3 monstres en défense/);assert.doesNotMatch(compact.r.sub,/Recharge|Nécessite/);assert.equal(compact.pose.sub,"");
  for(const item of cases){
   await p.evaluate(({e,pre})=>{c18prepare([],pre?1:3);window.h18Before=JSON.stringify(game);enqueue(e);},item);
   const selector=item.pre?".h18pre":item.selector||".h18combat";
   await p.waitForSelector(selector,{state:"visible"});await freeze();await p.clock.runFor(96);
   const backdrop=p.locator("#cinema .h18backdrop");
   assert.equal(await backdrop.count(),1,item.label);
   const layout=await backdrop.evaluate(root=>{const r=root.getBoundingClientRect();return {w:r.width,h:r.height,hd:getComputedStyle(root.querySelector(".c18portrait")).backgroundImage.startsWith('url("data:image/webp')};});
   assert.ok(layout.w>200&&layout.h>150&&layout.hd,JSON.stringify(layout));
   if(item.marks!==undefined)assert.equal(await p.locator("#cinema .scratch-mark").count(),item.marks);
   if(item.label==="cachee")assert.ok(!(await p.locator("#cinema").innerHTML()).includes(pair.names[pair.out]));
   if(item.label==="piege")assert.equal(await p.locator(".h18effect .cine-card").count(),1);
   assert.ok(await p.evaluate(()=>{const c=document.querySelector(".h18backdrop .c18front");if(!c||!c.width||!c.height)return false;const d=c.getContext("2d").getImageData(0,0,c.width,c.height).data;return d.some((v,i)=>i%4===3&&v>0);}),item.label+" canvas not painted");
   await capture("h183-"+item.label);
   assert.equal(await p.evaluate(()=>JSON.stringify(game)===window.h18Before),true,item.label+" changed game");
   await p.evaluate(()=>skipCinematics());await resume();
  }
  await p.emulateMedia({reducedMotion:"reduce"});
  await p.evaluate(()=>{c18prepare([]);enqueue({kind:"ritual",ids:[],icon:"♥",result:"Conversion",side:"p"});});
  await p.waitForSelector(".h18 .h18effect");assert.equal(await p.locator(".h18backdrop .c18front").evaluate(c=>getComputedStyle(c).display),"none");await p.evaluate(()=>skipCinematics());
  await p.emulateMedia({reducedMotion:"no-preference"});
  assert.deepEqual(errors,[]);await ctx.close();
  console.log("PASS V18.3 "+name+": real fusion, two distinct actual rejects, center absorption, failed fusion preserves card 2, offensive/defensive summons, HD standalone vortex, equipment, hidden and disabled animation.");
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
