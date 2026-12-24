const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch({headless:true});
 const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,serviceWorkers:'block'});
 const p=await ctx.newPage(),out=process.env.CAPTURE_DIR||'victory-captures';fs.mkdirSync(out,{recursive:true});
 try {
  const base='https://chenet55130n.github.io/chroniques-des-astres/astralys-beta/';
  let good=false;
  for(let i=0;i<100;i++){
   try{
    await p.goto(base+'?capture='+Date.now(),{waitUntil:'domcontentloaded',timeout:25000});
    good=await p.evaluate(()=>typeof grantNeantorGift11==='function'&&!!document.querySelector('#crown-victory-style')&&typeof AstralysHarmony183.crownMaterial==='function');
    if(good)break;
   }catch(e){console.log('Attente de la version publique : '+e.message)}
   await new Promise(r=>setTimeout(r,12000));
  }
  assert.ok(good,'Published version not yet available');
  const errors=[];p.on('pageerror',e=>errors.push(String(e)));
  await p.evaluate(()=>{
   closeModal();game=null;busy=false;fxSpeed=0;save=fresh();sync11();save.sound=false;pr12State().stage=12;
   save.c11.completed=Array.from({length:26},(_,j)=>j);save.c11.fragments=255;celState().completed=[27,28,29,30,31,32,33,34];celState().final=false;sync11();
   begin11(A11.duels.find(d=>d.final),starter(),starter(),false);
   game.crown11=true;game.turn=46;game.e.hp=0;game.p.hp=1200;finish('p','Points de vie épuisés');
  });
  const modal=p.locator('#overlay .modal'),ending=modal.locator('.crown-victory');
  await ending.waitFor({state:'visible'});
  assert.match(await modal.locator('.neantor-gift').innerText(),/\+1 500 étoiles/);
  assert.equal(await ending.locator('.crown-chunk').count(),8);assert.equal(await ending.locator('.crown-seals image').count(),4);
  await modal.evaluate(async el=>{await Promise.all([...el.querySelectorAll('img')].map(i=>i.decode()));await Promise.all([...new Set([...el.querySelectorAll('svg image')].map(i=>i.getAttribute('href')))].map(src=>{let i=new Image();i.src=src;return i.decode()}));await document.fonts.ready;el.scrollTop=0;});
  assert.ok(await modal.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Modal must fit viewport');
  await p.waitForTimeout(750);
  await p.screenshot({path:path.join(out,'Astralys_Victoire_1500_etoiles.png')});
  await modal.evaluate(el=>el.scrollTop=el.scrollHeight);
  await p.waitForTimeout(300);
  await p.screenshot({path:path.join(out,'Astralys_Couronne_et_recompenses.png')});
  await ending.screenshot({path:path.join(out,'Astralys_Couronne_restauree.png')});
  assert.deepEqual(errors,[]);
  console.log('PASS captures actual published victory screen in isolated synthetic campaign, no player data');
 } finally {await ctx.close();await browser.close();}
})().catch(err=>{console.error(err);process.exit(1)});
