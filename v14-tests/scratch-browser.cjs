const {chromium}=require("playwright"),assert=require("node:assert/strict");
(async()=>{const browser=await chromium.launch({headless:true,args:["--autoplay-policy=no-user-gesture-required"]});try{
for(const [name,viewport,mobile] of [["desktop",{width:1440,height:900},false],["mobile",{width:390,height:844},true],["landscape",{width:844,height:390},true]]){
 const ctx=await browser.newContext({viewport,isMobile:mobile,hasTouch:mobile,serviceWorkers:"block"}),p=await ctx.newPage(),errors=[];p.on("pageerror",e=>errors.push(String(e)));
 await p.goto("http://127.0.0.1:8765/astralys-beta/",{waitUntil:"domcontentloaded"});await p.waitForFunction(()=>typeof scratchLoser143==="function");
 const ready=await p.evaluate(async()=>{
  closeModal();game=null;save=fresh();sync11();save.sound=true;fxSpeed=3;
  begin11(A11.duels[0],starter(),starter(),true);game.turn=3;game.side="p";game.played=true;busy=false;
  const m=C11.cards.filter(c=>c.type==="monster"&&c.stars?.length&&Number.isFinite(c.atk)).sort((a,b)=>a.atk-b.atk);
  globalThis.scratchFixture={a:m[0].id,b:m.find(c=>c.atk>m[0].atk+600).id};
  globalThis.scratchEvent=(ap,dp,side="p",extra={})=>({kind:"battle",side,a:scratchFixture.a,b:scratchFixture.b,ap,dp,stance:"ATK",target:"Adversaire",result:"Test",...extra});
  audio11Prefs.music=0;audio11Prefs.effects=75;audio11Unlock();await audio11Ctx.resume();
  globalThis.scratchSounds=[];
  const old=audio11Ctx.createBufferSource.bind(audio11Ctx);
  audio11Ctx.createBufferSource=()=>{const s=old(),start=s.start.bind(s);s.start=(...args)=>{if(s.buffer&&Math.abs(s.buffer.duration-.125)<.001)scratchSounds.push({t:performance.now(),rate:s.playbackRate.value});return start(...args)};return s;};
  return audio11Ctx.state;
 });
 assert.equal(ready,"running");
 for(const [ap,dp,side,extra,expected] of [[2500,1000,"p",{},"right"],[1000,2500,"p",{},"left"],[2500,1000,"e",{},"right"],[1000,2500,"e",{stance:"DEF"},"left"],[1000,1000,"p",{},null],[2500,0,"p",{b:null},null]]){
   await p.evaluate(({ap,dp,side,extra})=>{skipCinematics();scratchSounds.length=0;enqueue(scratchEvent(ap,dp,side,extra));},{ap,dp,side,extra});
   await p.waitForSelector(".cine-screen.choc125",{state:"attached"});
   assert.equal(await p.locator(".scratch-overlay").count(),expected?1:0);
   if(expected){
    assert.equal(await p.locator(".choc125portrait."+expected+".scratched .scratch-mark").count(),3);
    // Inspect the painted effect mid-scene, not just the presence of its DOM node.
    await p.waitForFunction(()=>[...document.querySelectorAll(".scratch-mark")].every(m=>Number(getComputedStyle(m).opacity)>.8));
    const visible=await p.evaluate(()=>{const o=document.querySelector(".scratch-overlay"),v=o.querySelector("svg"),r=v.getBoundingClientRect(),portrait=o.parentElement;return {width:r.width,height:r.height,z:Number(getComputedStyle(portrait).zIndex),marks:[...v.querySelectorAll(".scratch-mark")].map(m=>Number(getComputedStyle(m).opacity))};});
    assert.ok(visible.width>60&&visible.height>60&&visible.z>=4&&visible.marks.every(x=>x>.8),JSON.stringify(visible));
    if(process.env.ASTRALYS_CAPTURES){require("node:fs").mkdirSync(process.env.ASTRALYS_CAPTURES,{recursive:true});await p.screenshot({path:process.env.ASTRALYS_CAPTURES+"/"+name+"-scratch-"+expected+"-"+side+".png"});}

    await p.waitForFunction(()=>scratchSounds.length===3);
    assert.equal(await p.evaluate(()=>scratchSounds.length),3);
   }else{await p.waitForFunction(()=>!cinemaRunning);assert.equal(await p.evaluate(()=>scratchSounds.length),0);}
   await p.evaluate(()=>skipCinematics());
 }
 // Trigger a real legal battle, not merely a preview event.
 const actual=await p.evaluate(()=>{
  fxSpeed=1;skipCinematics();game.turn=3;game.side="p";game.over=false;game.p.hp=8000;game.e.hp=8000;game.p.mon.fill(null);game.e.mon.fill(null);game.p.sup.fill(null);game.e.sup.fill(null);
  const x=scratchFixture;game.p.mon[0]={...unit10(x.b,0,"atk"),born:1};game.e.mon[0]={...unit10(x.a,0,"atk"),born:1};game.played=true;busy=false;
  const ok=battle("p",0,0);const e=cinemaQueue.find(e=>e.kind==="battle");return {ok,loser:scratchLoser143(e),dead:!game.e.mon[0]};
 });
 assert.equal(actual.ok,true);assert.equal(actual.loser,"right");assert.equal(actual.dead,true);
 await p.evaluate(()=>{skipCinematics();fxSpeed=3;scratchSounds.length=0;enqueue(scratchEvent(2500,1000));});
 await p.waitForSelector(".scratch-demo");await p.evaluate(()=>skipCinematics());await p.waitForTimeout(500);assert.equal(await p.evaluate(()=>scratchSounds.length),0);
 await p.evaluate(()=>{save.sound=false;scratchSounds.length=0;enqueue(scratchEvent(2500,1000));});await p.waitForSelector(".scratch-demo");await p.waitForFunction(()=>!cinemaRunning);assert.equal(await p.evaluate(()=>scratchSounds.length),0);
 assert.deepEqual(errors,[]);await ctx.close();console.log("PASS V14.3 "+name+": real battle, both portraits, tie, direct attack, three sounds, skip and mute.");
}
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1;});