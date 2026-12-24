const {chromium}=require("playwright");
const assert=require("node:assert/strict");
(async()=>{
  const browser=await chromium.launch({headless:true});
  const context=await browser.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true,serviceWorkers:"block"});
  const page=await context.newPage(),errors=[];
  page.on("pageerror",e=>errors.push(String(e)));
  const app=process.env.ASTRALYS_TEST_URL||"http://127.0.0.1:8765/astralys-beta/";
  const controls=()=>page.locator(".ff-tools:visible");
  const button=(label)=>controls().getByRole("button",{name:label,exact:true});
  const modal=()=>page.locator("#overlay .modal");
  const hand=i=>page.locator('.hand [onclick="selectHand('+i+')"]');
  const slot=(zone,i)=>page.locator('.slot[data-side="p"][data-zone="'+zone+'"][data-slot="'+i+'"]');
  const stepTurn=()=>page.evaluate(()=>{game.turn+=2;game.played=false;render();});
  const seed=async mode=>page.evaluate(mode=>{
    closeModal();pr12State().stage=12;save.sound=false;fxSpeed=0;
    const ids=['R_AUBE','R_MIRAGES','R_LUNE','R_FORGE','R_MAREES','R_CREPU','R_TEMPETE','R_ETERNITE'];
    begin11(A11.duels.find(d=>d.final),starter(),starter(),mode==='monster');
    const p=game.p;game.turn=9;game.side='p';game.played=false;game.e.hp=1600;
    p.deck=['M2_0'];p.grave=[];p.hand=[];busy=false;
    if(mode==='direct'){
      p.sup[0]=ids[0];p.sup[1]=ids[1];p.hand=ids.slice(3,7).concat(ids[2]);p.deck=[ids[7]];
    }else if(mode==='partial'){
      p.sup[0]=ids[0];AstralysFieldFusion.put(p,1,ids.slice(3,6));p.hand=[ids[1],ids[2],ids[6],ids[7]];
    }else if(mode==='broken'){
      AstralysFieldFusion.put(p,0,ids.slice(0,4));AstralysFieldFusion.put(p,1,ids.slice(4,6));p.sup[4]='EQ20';
      p.hand=[ids[6],'M4_0','E0','M2_0',ids[7]];cast('e',C11.cards.find(c=>c.effect==='wipe').id);
    }else{
      game.terrain='T4';p.mon[0]=unit10('M2_0');p.mon[2]=unit10('M4_0');p.sup[1]='EQ20';p.hand=['E0'];
    }
    persist();render();
  },mode);
  try{
    await page.goto(app,{waitUntil:"domcontentloaded"});
    await seed('direct');
    assert.match(await page.locator('.hud3.foe .hp').innerText(),/∞/);
    assert.doesNotMatch(await page.locator('.hud3.mine .hp').innerText(),/∞/);
    await hand(4).click();
    await modal().getByRole('button',{name:'Poser face cachée',exact:true}).click();
    await slot('sup',2).click();
    assert.equal(await slot('sup',2).locator('.back').count(),1);
    assert.deepEqual(await page.evaluate(()=>[game.p.hand.length,game.p.revealedSup[2],game.p.mon.filter(Boolean).length]),[4,false,0]);
    await page.evaluate(()=>{game.turn+=2;game.played=false;draw('p');render();});
    await button('Fusionner').click();
    for(let i=0;i<3;i++)await slot('sup',i).click();
    for(let i=0;i<4;i++)await hand(i).click();
    assert.equal(await button('Activer la Couronne').isDisabled(),true);
    await hand(4).click();
    assert.match(await controls().textContent(),/8\/8/);
    await button('Activer la Couronne').click();
    await modal().getByRole('button',{name:'Reprendre le combat'}).click();
    assert.deepEqual(await page.evaluate(()=>[game.crown11,game.e.hp,game.over,game.p.sup.filter(Boolean).length,game.p.hand.length]),[true,8000,false,0,0]);
    assert.match(await page.locator('.hud3.foe .hp').innerText(),/8000/);
    assert.doesNotMatch(await page.locator('.hud3.foe .hp').innerText(),/∞/);

    await seed('partial');await slot('sup',0).click();
    await modal().getByRole('button',{name:'Sélectionner pour la fusion'}).click();
    await hand(0).click();await hand(1).click();await button('Pré-fusionner').click();
    assert.match(await slot('sup',0).innerText(),/3 fragments/);
    await page.reload({waitUntil:'domcontentloaded'});
    assert.deepEqual(await page.evaluate(()=>[AstralysFieldFusion.members(game.p,0),game.p.hand]),[['R_AUBE','R_MIRAGES','R_LUNE'],['R_TEMPETE','R_ETERNITE']]);
    // Reload restores the animation preference; explicitly exercise the new cinematic after a grouped-fragment reload.
    await page.evaluate(()=>{fxSpeed=1;});
    await stepTurn();await button('Fusionner').click();
    for(const i of [0,1])await slot('sup',i).click();
    for(const i of [0,1])await hand(i).click();
    await button('Activer la Couronne').click();
    const crownScene=page.locator('#cinema .crown-final');
    await crownScene.waitFor({state:'visible'});
    assert.equal(await crownScene.locator('.crown-piece').count(),8);
    assert.deepEqual(await page.evaluate(()=>[game.crown11,game.e.hp,game.over,game.p.sup.filter(Boolean).length,game.p.hand.length]),[true,8000,false,0,0]);
    await page.locator('#cinema .cine-top button').click();
    await crownScene.waitFor({state:'detached'});

    await seed('broken');await button('Fusionner').click();
    for(const i of [0,1])await slot('sup',i).click();
    for(const i of [0,4])await hand(i).click();
    assert.match(await controls().textContent(),/7\/8/);assert.equal(await button('Activer la Couronne').isDisabled(),true);
    await button('Chercher / récupérer').click();
    assert.equal(await page.evaluate(()=>game.p.hand[1]),'R_MIRAGES');
    assert.equal(await button('Chercher / récupérer').isDisabled(),true);
    await button('Fusionner').click();
    for(const i of [0,1])await slot('sup',i).click();
    for(const i of [0,1,4])await hand(i).click();
    await button('Activer la Couronne').click();await modal().getByRole('button',{name:'Reprendre le combat'}).click();
    assert.deepEqual(await page.evaluate(()=>[game.crown11,game.p.sup[4],game.p.deck[0]]),[true,'EQ20','M4_0']);

    for(const [w,h,shield] of [[393,852,false],[1100,760,true]]){
      await page.setViewportSize({width:w,height:h});await seed('monster');await button('Fusionner').click();
      await slot('mon',0).click();await slot('mon',2).click();await hand(0).click();if(shield)await slot('sup',1).click();
      assert.match(await controls().textContent(),new RegExp('2400 ATQ / '+(shield?2350:1850)+' DÉF'));
      await button('Valider la fusion').click();
      await modal().getByRole('button',{name:'Valider la fusion',exact:true}).click();
      assert.deepEqual(await page.evaluate(()=>[game.p.mon[0].id,game.p.mon[2],effective(game.p.mon[0],'p'),game.p.sup[1]]),['F34a',null,{atk:2400,def:shield?2350:1850},shield?null:'EQ20']);
    }
    const profileContext=await browser.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true,serviceWorkers:"block"});
    try{
      const p=await profileContext.newPage();p.on("pageerror",e=>errors.push(String(e)));
      await p.goto(app,{waitUntil:"domcontentloaded"});
      await p.waitForFunction(()=>typeof openAstralProfile==="function");
      // A fresh device may have an initial welcome dialog instead of the cover.
      const cover=p.locator("#astral-home-cover button");
      if(await cover.isVisible())await cover.click();
      if(await p.locator("#overlay .modal").isVisible())await p.evaluate(()=>{closeModal();render();});
      const entry=p.getByRole("button",{name:"Ouvrir mon profil astral"});
      await entry.click();
      await p.getByRole("button",{name:"Personnaliser",exact:true}).click();
      await p.locator('#asp-edit input[name=alias]').fill('Nico <Étoile>');
      assert.equal(await p.locator('#asp-edit input[name=avatar]').count(),15);
      const sprite=await p.evaluate(async()=>{
        const img=new Image();
        img.src='./assets/profile-portraits.webp';
        await img.decode();
        return [img.naturalWidth,img.naturalHeight];
      });
      assert.deepEqual(sprite,[540,900]);
      await p.locator('#asp-edit input[value=oracle]').check();
      await p.getByRole("button",{name:"Enregistrer le profil",exact:true}).click();
      assert.equal(await p.locator('.asp-top h2').innerText(),'Nico <Étoile>');
      await p.reload({waitUntil:"domcontentloaded"});
      await p.waitForFunction(()=>typeof openAstralProfile==="function");
      // A fresh device may have an initial welcome dialog instead of the cover.
      if(await cover.isVisible())await cover.click();
      if(await p.locator("#overlay .modal").isVisible())await p.evaluate(()=>{closeModal();render();});
      await entry.click();
      assert.equal(await p.locator('.asp-top h2').innerText(),'Nico <Étoile>');
      assert.equal(await p.locator('.asp-top [aria-label="Oracle lunaire"]').count(),1);
      const counts=await p.evaluate(()=>{
        const D=AstralysProfile;let state=D.initial();
        for(const [i,mode] of ["campaign","free","tournament"].entries())state=D.record(state,{mode,won:true,total:i+5});
        return {total:D.battles(state,{wins:6,losses:1}),tracked:D.modes.map(k=>state.modes[k].wins),dedup:D.record(state,{mode:"tournament",won:true,total:7})===state};
      });
      assert.deepEqual(counts,{total:{wins:6,losses:1,olderWins:3,olderLosses:1},tracked:[1,1,1,0],dedup:true});
      console.log("PASS Astralys profile: mobile entry, identity persisted, separated tournament and legacy counts.");
    }finally{await profileContext.close();}
    assert.deepEqual(errors,[]);
    console.log("PASS Crown: real mobile placement, partial group/reload, 7/8 blocked, grave recovery, 8/8 activation and mixed board/hand fusion in portrait and desktop.");
  }finally{await context.close();await browser.close();}
})().catch(err=>{console.error(err);process.exit(1)});
