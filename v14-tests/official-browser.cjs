/* Production conversion: real R4 official storage -> V14 on its habitual path. */
const {chromium}=require("playwright"),assert=require("node:assert/strict");
const http=require("node:http");
const origin="http://127.0.0.1:8765",old="astralys_alpha5_v1",next="v14official_astralys_alpha5_v1";

function duelState(){return {duel:JSON.parse(JSON.stringify(game)),history:v133HistoryRows(),wins:save.wins,losses:save.losses};}

async function checkAstralShare(browser){
 const url="https://chenet55130n.github.io/chroniques-des-astres/astralys-beta/";
 for(const [viewport,mobile] of [[{width:390,height:844},true],[{width:320,height:640},true],[{width:1440,height:900},false]]){
  const ctx=await browser.newContext({viewport,isMobile:mobile,hasTouch:mobile,serviceWorkers:'block'});
  const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(String(e)));
  const action=locator=>mobile?locator.tap():locator.click();
  try{
   await p.addInitScript(()=>{
    Object.defineProperty(navigator,'share',{configurable:true,value:async data=>{window.sharePayload=data;if(window.cancelShare)throw new DOMException('cancel','AbortError');}});
    Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{window.copiedInvitation=text;}}});
   });
   await p.goto(origin+'/astralys-beta/',{waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>typeof openAstralShare==='function');
   await p.evaluate(()=>{closeModal();game=null;busy=false;save=fresh();sync11();save.sound=false;pr12State().stage=12;celState().seen=true;screen='home';render();});
   const cover=p.locator('#astral-home-cover button');if(await cover.isVisible())await action(cover.first());
   const before=await p.evaluate(()=>JSON.stringify(save));
   await action(p.locator('#ui12menu summary'));
   await action(p.getByRole('button',{name:'Partager Astralys',exact:true}));
   const modal=p.locator('.astral-share');await modal.waitFor({state:'visible'});
   const qr=modal.getByRole('img',{name:'QR code ouvrant directement Astralys'});
   assert.equal(await qr.evaluate(async i=>{await i.decode();return i.naturalWidth;}),540);
   assert.equal(await modal.getByRole('link',{name:'Télécharger le QR code'}).getAttribute('download'),'Astralys-QR-code.png');
   assert.ok(!(await modal.innerText()).includes(url),'No raw address displayed in the game');
   const sms=await modal.getByRole('link',{name:'Envoyer par SMS'}).getAttribute('href');
   assert.ok(sms.startsWith('sms:')&&decodeURIComponent(sms).includes(url));
   assert.ok(await modal.evaluate(e=>e.scrollWidth<=e.clientWidth+1),'No horizontal overflow');
   await action(modal.getByRole('button',{name:'Partager…',exact:true}));
   assert.equal(await p.evaluate(()=>window.sharePayload.url),url);
   assert.equal(await p.evaluate(()=>window.sharePayload.title),'Astralys — La Couronne brisée');
   await p.evaluate(()=>window.cancelShare=true);
   await action(modal.getByRole('button',{name:'Partager…',exact:true}));
   assert.equal(await p.locator('#astralShareStatus').innerText(),'');
   await p.evaluate(()=>Object.defineProperty(navigator,'share',{configurable:true,value:undefined}));
   await action(modal.getByRole('button',{name:'Partager…',exact:true}));
   assert.match(await p.locator('#astralShareStatus').innerText(),/Partage natif indisponible/);
   await action(modal.getByRole('button',{name:'Copier l’invitation'}));
   await p.waitForFunction(()=>!!window.copiedInvitation);
   assert.ok((await p.evaluate(()=>window.copiedInvitation)).endsWith(url));
   assert.equal(await p.locator('meta[property="og:url"]').getAttribute('content'),url);
   assert.ok((await p.locator('meta[property="og:image"]').getAttribute('content')).endsWith('astralys-icon-v2-512.png'));
   assert.equal(await p.evaluate(()=>JSON.stringify(save)),before,'Share never changes progress or deck');
   await action(modal.getByRole('button',{name:'Fermer',exact:true}));
   assert.equal(await modal.isVisible(),false);assert.deepEqual(errors,[]);
  }finally{await ctx.close();}
 }
 console.log("PASS Astralys menu share, QR image, SMS payload, native share/cancel/fallback, clipboard and unchanged progress on mobile and desktop.");
}

async function checkMarketReader(browser,base=origin+'/astralys-beta/'){
 for(const [name,viewport,mobile] of [['mobile',{width:390,height:844},true],['small',{width:320,height:640},true],['landscape',{width:844,height:390},true],['desktop',{width:1440,height:900},false]]){
  const ctx=await browser.newContext({viewport,isMobile:mobile,hasTouch:mobile,serviceWorkers:'block'});
  const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(String(e)));
  const action=async locator=>mobile?locator.tap():locator.click();
  try{
   await p.goto(base,{waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>typeof openMarket11==='function');
   await p.evaluate(()=>{closeModal();game=null;busy=false;save=fresh();sync11();save.sound=false;pr12State().stage=12;celState().seen=true;save.c11.completed=Array.from({length:26},(_,i)=>i);save.c11.fragments=255;save.c11.stars=500;sync11();screen='home';render();});
   const cover=p.locator('#astral-home-cover button');
   if(await cover.isVisible())await action(cover.first());
   await action(p.locator('#astral-header-stars'));
   const market=p.locator('.market126:not(.marketCart126)');
   await market.waitFor({state:'visible'});
   const details=market.locator('.marketFilters126');
   if(!(await details.evaluate(el=>el.open)))await action(details.locator('summary'));
   await details.locator('select').first().selectOption('Pacte');
   const thumbs=p.locator('button[data-market-inspect]');
   assert.equal(await thumbs.count(),11);
   const report=await p.evaluate(()=>{
    const lum=rgb=>{const [r,g,b]=rgb.match(/[\d.]+/g).slice(0,3).map(n=>Number(n)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b;};
    return Array.from(document.querySelectorAll('.marketInspect126')).map(btn=>{
     const title=btn.querySelector('.cardname'),card=btn.querySelector('.card'),kind=btn.querySelector('.kind'),numbers=btn.querySelector('.numbers'),color=getComputedStyle(title).color,range=document.createRange();range.selectNodeContents(title);
     const t=range.getBoundingClientRect(),b=title.getBoundingClientRect(),c=card.getBoundingClientRect();
     return {id:btn.dataset.marketInspect,name:title.textContent,ratio:(lum(color)+.05)/(lum('rgb(57,32,77)')+.05),kindRatio:(lum(getComputedStyle(kind).color)+.05)/(lum('rgb(57,32,77)')+.05),numbersRatio:(lum(getComputedStyle(numbers).color)+.05)/(lum('rgb(57,32,77)')+.05),fits:t.left>=c.left-1&&t.right<=c.right+1&&t.bottom<=b.bottom+1,noClip:title.scrollHeight<=title.clientHeight+1,hint:btn.textContent.includes('Lire la carte')};
    });
   });
   for(const a of report){assert.ok(a.ratio>=4.5&&a.kindRatio>=4.5&&a.numbersRatio>=4.5&&a.fits&&a.noClip&&a.hint,JSON.stringify({name,...a}));}
   // Open a late result via the actual native card button, not purchase.
   const trigger=market.locator('button[data-market-inspect="K04"]');
   await trigger.scrollIntoViewIfNeeded();
   const snapshot=()=>p.evaluate(()=>({stars:state11().stars,owned:JSON.stringify(state11().economy.owned),cart:JSON.stringify(marketCartRead126()),filter:market126.type,sort:market126.sort,page:market126.page,search:marketFilter11,open:document.querySelector('.marketFilters126')?.open,scroll:document.querySelector('#overlay .modal')?.scrollTop}));
   const before=await snapshot();
   if(mobile)await trigger.tap();else{await trigger.focus();await trigger.press('Enter');}
   const card=p.locator('.card-reader');
   await card.waitFor({state:'visible'});
   assert.equal(await card.locator('.reader-name').innerText(),'Transfert de puissance');
   assert.match(await card.locator('.reader-effect').innerText(),/Transfère toute l’ATK ou DEF/);
   assert.equal(await p.locator('.marketConfirm126').count(),0);
   assert.ok(await p.evaluate(()=>{const el=document.querySelector('#overlay .modal');return el.scrollWidth<=el.clientWidth+1;}));
   // Header back and original bottom return both route to the filtered market.
   await action(p.getByRole('button',{name:'Retour en haut'}));
   await market.waitFor({state:'visible'});
   const after=await snapshot();assert.deepEqual({...after,scroll:before.scroll},before);
   assert.ok(Math.abs(after.scroll-before.scroll)<=3,JSON.stringify({name,before:before.scroll,after:after.scroll}));
   await action(trigger);
   await action(p.getByRole('button',{name:'Retour au marché',exact:true}));
   assert.equal(await thumbs.count(),11);
   // Inspect any other available category, and keep search text exactly.
   await details.locator('select').first().selectOption('');
   await market.locator('#marketSearch11').fill('Jardin suspendu');
   const terrain=market.locator('button[data-market-inspect="T0"]');
   await action(terrain);
   assert.equal(await card.locator('.reader-name').innerText(),'Jardin suspendu');
   assert.match(await card.locator('.reader-effect').innerText(),/Favorise/);
   await action(p.getByRole('button',{name:'Retour en haut'}));
   assert.equal(await market.locator('#marketSearch11').inputValue(),'Jardin suspendu');
   // Market buy remains a separate confirmation, no purchase during inspection.
   await action(market.locator('.marketItem126 .marketBuy126').first());
   await p.locator('.marketConfirm126').waitFor({state:'visible'});
   assert.equal(await p.evaluate(()=>state11().stars),before.stars);
   assert.deepEqual(errors,[]);
   console.log('PASS market reader '+name+': 11 pact names, contrast, keyboard/touch, full effect, filter/search/scroll, no purchase, buy confirmation');
  }finally{await ctx.close();}
 }
}

async function checkCardReader(browser){
 for(const [name,viewport,mobile] of [['desktop',{width:1440,height:900},false],['mobile',{width:390,height:844},true],['small',{width:320,height:640},true],['landscape',{width:844,height:390},true]]){
  const ctx=await browser.newContext({viewport,isMobile:mobile,hasTouch:mobile,serviceWorkers:'block'});
  const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(String(e)));
  try{
   await p.goto(origin+'/astralys-beta/',{waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>typeof cardReaderHTML==='function');
   await p.evaluate(()=>{closeModal();pr12State().stage=12;celState().seen=true;});
   const result=await p.evaluate(()=>{
    const ids=Object.keys(cardLore);
    for(const id of ids){
     const c=cards[id];if(!c)throw Error('Missing card '+id);
     const doc=new DOMParser().parseFromString(cardReaderHTML(id),'text/html'),el=doc.querySelector('.card-reader');
     if(!el||el.querySelector('h2').textContent!==c.name||el.querySelectorAll('[aria-label="Univers de la carte"]').length!==1||el.querySelector('[aria-label="Univers de la carte"] p').textContent!==cardLore[id])throw Error('Incorrect lore '+id);
     if(c.type==='monster'){
      if(el.querySelectorAll('.reader-star').length!==c.tier+2||el.querySelector('[data-reader-stat="atk"]').textContent!==(id==='CEL_X01'?'∞':String(c.atk))||el.querySelector('[data-reader-stat="def"]').textContent!==(id==='CEL_X01'?'∞':String(c.def)))throw Error('Incorrect stats '+id);
     }else if(el.querySelectorAll('.reader-star,[data-reader-stat]').length||el.querySelector('.reader-effect').textContent!==(c.desc||''))throw Error('Incorrect effect '+id);
    }
    return {legacy:ids.filter(id=>!cards[id].eventCard).length,events:ids.filter(id=>cards[id].eventCard).length};
   });
   assert.deepEqual(result,{legacy:554,events:15});
   for(const id of ['M9_0','M4_3','F0a','E0','T0','P0','X0','K01','R_COURONNE','CEL_X01','CEL_X02']){
    await p.evaluate(id=>{screen='collection';inspect(id);},id);
    const card=p.locator('.card-reader');await card.waitFor({state:'visible'});
    assert.equal(await card.evaluate(el=>el.classList.contains('reader-fusion-only')),['CEL_X01','CEL_X02'].includes(id));
    if(id==='F0a'||id.startsWith('CEL_X'))assert.equal(await p.evaluate(id=>new DOMParser().parseFromString(cardHTML(cards[id]),'text/html').querySelector('.card').classList.contains('fused'),id),id.startsWith('CEL_X'));

    await p.waitForFunction(()=>document.querySelector('.reader-art')?.complete&&document.querySelector('.reader-art').naturalWidth>0);
    const info=await p.evaluate(async()=>{
     const el=document.querySelector('.card-reader'),modal=document.querySelector('#overlay .modal');
     const bg=getComputedStyle(el).backgroundImage.match(/url\("(.*)"\)/)?.[1];
     const img=new Image();img.src=bg;await img.decode();
     const footer=el.querySelector('.reader-power'),cardBox=el.getBoundingClientRect();let centered=true;
     if(footer){
      const row=footer.getBoundingClientRect(),labels=Array.from(footer.children,span=>{const r=document.createRange();r.selectNodeContents(span);return r.getBoundingClientRect();});
      centered=Math.abs((row.left+row.right-cardBox.left-cardBox.right)/2)<1.5
       &&labels.length===2&&labels.every(b=>b.left-cardBox.left>=cardBox.width*.10&&cardBox.right-b.right>=cardBox.width*.10&&cardBox.bottom-b.bottom>=22)
       &&Math.abs((labels[0].left+labels[1].right-cardBox.left-cardBox.right)/2)<12;
     }
     return {texture:img.naturalWidth>0,overflow:el.scrollWidth>el.clientWidth+1,modalOverflow:modal.scrollWidth>modal.clientWidth+1,art:el.querySelector('.reader-art').getBoundingClientRect().width,viewport:innerWidth,centered};
    });
    assert.ok(info.texture&&!info.overflow&&!info.modalOverflow&&info.art<=info.viewport&&info.centered,name+' '+id+' layout and centered ATQ/DEF clear of frame');
    await p.getByRole('button',{name:'Retour en haut'}).click();assert.equal(await card.count(),0);
   }
   for(const id of ['SOV_01','SOV_02','SOV_03','SOV_04','SOV_05']){
    await p.evaluate(id=>{screen='collection';inspect(id);},id);
    const card=p.locator('.reader-sovereign');await card.waitFor({state:'visible'});
    await p.waitForFunction(()=>document.querySelector('.reader-sovereign .reader-art')?.complete&&document.querySelector('.reader-sovereign .reader-art').naturalWidth>0);
    assert.ok(await card.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.querySelector('.reader-power').getBoundingClientRect().right<=el.getBoundingClientRect().right&&el.querySelector('.reader-power').getBoundingClientRect().bottom<=el.getBoundingClientRect().bottom));
    assert.match(await card.locator('.reader-family').innerText(),/Souverain astral/i);
    await p.getByRole('button',{name:'Retour en haut'}).click();assert.equal(await card.count(),0);
   }
   await p.evaluate(()=>{screen='duel';inspect('M4_3',{atk:2575,def:1200});});
   assert.equal(await p.locator('[data-reader-stat="atk"]').textContent(),'2575');assert.equal(await p.locator('[data-reader-stat="def"]').textContent(),'1200');
   assert.deepEqual(errors,[]);
   console.log('PASS '+name+' card reader: 554 legacy + 15 event lore entries, stars, all types, effective stats, gold texture and return.');
  }finally{await ctx.close();}
 }
}

async function checkCrownVictory(browser){
 for(const [name,viewport,mobile] of [['mobile',{width:390,height:844},true],['small',{width:320,height:640},true],['desktop',{width:1440,height:900},false]]){
  const ctx=await browser.newContext({viewport,isMobile:mobile,hasTouch:mobile,serviceWorkers:'block'});
  const p=await ctx.newPage(),errors=[];p.on('pageerror',err=>errors.push(String(err)));
  try{
   await p.goto(origin+'/astralys-beta/',{waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>typeof AstralysHarmony183.crownMaterial==='function');
   await p.evaluate(()=>{
    closeModal();game=null;busy=false;fxSpeed=0;save=fresh();sync11();save.sound=false;pr12State().stage=12;
    save.c11.completed=Array.from({length:26},(_,j)=>j);save.c11.fragments=255;celState().completed=[27,28,29,30,31,32,33,34];celState().final=false;sync11();
    begin11(A11.duels.find(d=>d.final),starter(),starter(),false);
    if(!game.final11)throw Error('Missing final fixture');
    game.crown11=true;game.turn=46;game.e.hp=0;game.p.hp=1200;finish('p','Points de vie épuisés');
   });
   const modal=p.locator('#overlay .modal'),ending=modal.locator('.crown-victory');
   await ending.waitFor({state:'visible'});
   assert.equal(await modal.getByRole('heading',{name:'Victoire !',exact:true}).count(),1);
   assert.match(await modal.locator('.neantor-gift').innerText(),/\+1 500 étoiles/);
   assert.deepEqual(await p.evaluate(()=>[save.neantorGiftV1,save.stars,state11().stars]),[true,1515,1515]);
   assert.deepEqual(await p.evaluate(()=>{sync11();sync11();return [save.stars,state11().stars,grantNeantorGift11(state11())]}),[1515,1515,0]);
   assert.equal(await ending.locator('.crown-chunk').count(),8);assert.equal(await ending.locator('.crown-binding .crown-link').count(),4);assert.equal(await ending.locator('.crown-seals image').count(),4);
   assert.equal(await ending.locator('img[src*="R_COURONNE.svg"]').count(),0);
   for(const name of ['Couronne de la Lumière','Couronne du Firmament','Couronne astrale'])assert.equal(await modal.locator('.fusionanim .card[aria-label="'+name+'"]').count(),1);
   // Wait for the result/duel report transition and font layout before measuring horizontal fit.
   await modal.evaluate(async el=>{
    const images=[...el.querySelectorAll('img')];await Promise.all(images.map(img=>img.decode()));
    await document.fonts.ready;
    await Promise.all(el.getAnimations({subtree:true}).filter(a=>Number.isFinite(a.effect?.getTiming().iterations)&&Number.isFinite(a.effect?.getTiming().duration)).map(a=>a.finished.catch(()=>{})));
   });
   await p.waitForTimeout(300);
   const report=await modal.evaluate(async el=>{
    const b=el.getBoundingClientRect();
    const inside=a=>a.left>=b.left-1&&a.right<=b.right+1&&a.width>0;
    const art=await Promise.all(['R_LUMIERE.svg','R_FIRMAMENT.svg'].map(async file=>{
     const image=new Image();image.src='./assets/'+file;await image.decode();
     const canvas=document.createElement('canvas');canvas.width=192;canvas.height=150;const g=canvas.getContext('2d');g.drawImage(image,0,0,192,150);
     const px=g.getImageData(0,0,192,150).data;let left=0,right=0;for(let y=0;y<150;y++)for(let x=0;x<192;x++){const k=(y*192+x)*4,v=(px[k]+px[k+1]+px[k+2])/3;if(x<96)left+=v;else right+=v;}
     return (left-right)/(96*150);
    }));
    const items=[...el.querySelectorAll('.fusionanim .card,.crown-victory,p,h2,.portrait11')].map(x=>({cls:x.className,text:x.textContent.slice(0,50),rect:x.getBoundingClientRect().toJSON()}));
    // Collapsed duel-report details intentionally have no rendered box. Check every rendered element,
    // and separately require all victory cards, heading, crown and gift to have visible geometry.
    const bad=items.filter(x=>x.rect.width>0&&x.rect.height>0&&!inside(x.rect));
    const required=[...el.querySelectorAll('.fusionanim .card,.crown-victory,.neantor-gift,h2,.portrait11')];
    const missing=required.filter(x=>!inside(x.getBoundingClientRect())).map(x=>x.className||x.tagName);
    const r=el.getBoundingClientRect();
    return {fits:el.scrollLeft===0&&el.scrollWidth<=el.clientWidth+1&&bad.length===0&&missing.length===0&&r.left>=-1&&r.right<=innerWidth+1,art,scrollLeft:el.scrollLeft,scrollWidth:el.scrollWidth,clientWidth:el.clientWidth,modal:r.toJSON(),bad,missing};
   });
   assert.ok(report.fits,name+' ending has no horizontal clipping: '+JSON.stringify(report));
   assert.ok(report.art[0]>3&&report.art[1]<-3,'Real complementary partial Crown illustrations: '+JSON.stringify(report.art));
   assert.deepEqual(await p.evaluate(()=>[game.over,game.won,celState().final,state11().completed.includes(26),...crownIds7.map(id=>save.owned[id])]),[true,true,true,true,1,1,1]);
   const next=modal.getByRole('button',{name:'Continuer',exact:true});await next.scrollIntoViewIfNeeded();assert.ok(await next.isVisible());if(mobile)await next.tap();else await next.click();
   assert.equal(await ending.count(),0);assert.deepEqual(errors,[]);
   await p.reload({waitUntil:'domcontentloaded'});
   assert.deepEqual(await p.evaluate(()=>[save.neantorGiftV1,save.stars,state11().stars]),[true,1515,1515]);
   console.log('PASS '+name+' final victory: physically assembled Crown with seals, complementary reward cards, no horizontal clipping, reward progression preserved.');
  }finally{await ctx.close();}
 }
}

async function checkCrownCinemas(browser){
 for(const [name,viewport,mobile] of [['desktop',{width:1440,height:900},false],['mobile',{width:390,height:844},true],['small-landscape',{width:640,height:360},true]]){
  const ctx=await browser.newContext({viewport,isMobile:mobile,hasTouch:mobile,serviceWorkers:'block'});
  const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(String(e)));
  const action=async locator=>mobile?locator.tap():locator.click();
  const setup=async(n,mode=1)=>p.evaluate(({n,mode})=>{
   skipCinematics();closeModal();game=null;busy=false;fxSpeed=0;save=fresh();sync11();save.sound=false;pr12State().stage=12;
   begin11(A11.duels[26],starter(),starter(),false);
   if(!game.final11)throw Error('Missing final fixture');
   game.turn=3;game.side='p';busy=false;game.played=false;
   game.p.mon.fill(null);game.e.mon.fill(null);game.p.sup.fill(null);game.e.sup.fill(null);
   game.p.grave=[];game.p.deck=starter().slice(0,42);
   game.p.hand=relicIds11.slice(n===8?3:0,n);
   if(n===8)AstralysFieldFusion.put(game.p,0,relicIds11.slice(0,3));
   game.e.hp=1;fxSpeed=mode;render();
  },{n,mode});
  const select=async n=>{
   await action(p.locator('.ff-tools').getByRole('button',{name:'Fusionner',exact:true}));
   if(n===8)await action(p.locator('[data-side="p"][data-zone="sup"][data-slot="0"]'));
   for(let i=0;i<Math.min(n,5);i++)await action(p.locator('.hand [onclick="selectHand('+i+')"]'));
  };
  const button=n=>p.getByRole('button',{name:n===8?'Activer la Couronne':'Pré-fusionner',exact:true});
  const scene=p.locator('#cinema .crown-scene');
  const stop=async()=>{await action(p.locator('#cinema .cine-top button'));await scene.waitFor({state:'detached'});};
  try{
   await p.goto(origin+'/astralys-beta/',{waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>typeof FieldFusionUI==='object');
   // Compare the actual rendered decor of the ordinary spell cinema with both Crown scenes.
   await setup(2);
   await p.evaluate(()=>enqueue({kind:'magic',id:'P0',side:'p'}));
   await p.locator('#cinema .h18backdrop .c18portrait').waitFor({state:'visible'});
   await p.evaluate(()=>{
    window.readCrownDecor=()=>{
     const screen=document.querySelector('#cinema .cine-screen'),root=screen.querySelector('.h18backdrop.c18stage');
     const props=selector=>{const el=root.querySelector(selector),c=getComputedStyle(el);return [c.backgroundImage,c.backgroundPosition,c.backgroundSize,c.display];};
     return {shared:screen.classList.contains('h18'),portrait:props('.c18portrait'),background:props('.c18background'),oldDecor:getComputedStyle(screen,'::before').display};
    };
    window.referenceCrownDecor=window.readCrownDecor();
   });
   await p.locator('#cinema .cine-top button').click();
   await p.locator('#cinema .cine-screen').waitFor({state:'detached'});
   const sameDecor=()=>p.evaluate(()=>{
    const actual=window.readCrownDecor(),first=window.referenceCrownDecor;
    return actual.shared&&actual.oldDecor==='none'&&actual.portrait[0].startsWith('url("data:image/webp')&&JSON.stringify(actual)===JSON.stringify(first);
   });
   // Exercise actual selected-card controls, including every legal pre-fusion size.
   for(const n of [2,3,4]){
    await setup(n);await select(n);assert.ok(await button(n).isEnabled());await action(button(n));
    await scene.waitFor({state:'visible'});
    assert.equal(await scene.locator('.crown-piece').count(),n);
    assert.ok(await sameDecor(),name+' pre-fusion uses the same HD sanctuary as magic');
    assert.equal(await p.locator('#cinema .cine-title').innerText(),'PRÉ-FUSION ASTRALE');
    assert.match(await p.locator('#cinema .cine-sub').innerText(),new RegExp(n+' fragments'));
    const snapshot=await p.evaluate(()=>({ids:game.p.crownGroups[0],played:game.played,hand:game.p.hand.length,grave:game.p.grave.length,hidden:!game.p.revealedSup[0],hp:game.e.hp,crown:game.crown11,kind:cinemaCurrent.kind,dur:document.querySelector('#cinema .cine-screen').style.getPropertyValue('--duration')}));
    assert.deepEqual(snapshot.ids,await p.evaluate(n=>relicIds11.slice(0,n),n));
    assert.deepEqual({...snapshot,ids:undefined},{ids:undefined,played:true,hand:0,grave:0,hidden:true,hp:1,crown:false,kind:'crownPartial',dur:'2700ms'});
    const back=await scene.locator('.crown-merged .cine-back').evaluate(el=>getComputedStyle(el).backgroundImage);
    assert.match(back,/card-back-astral\.webp/);
    if(n===4&&name==='mobile'){
     await scene.waitFor({state:'detached',timeout:6000}); // natural completion returns to the board
    }else await stop();
    assert.equal(await p.evaluate(()=>cinemaRunning||cinemaScheduled),false);
    assert.ok(await p.locator('.hud3.foe .hp').innerText().then(s=>s.includes('∞')));
   }
   await setup(8);await select(8);assert.ok(await button(8).isEnabled());
   await action(button(8));await scene.waitFor({state:'visible'});
   assert.equal(await scene.locator('.crown-piece').count(),8);assert.equal(await scene.locator('.crown-seals image').count(),4);
   assert.equal(await scene.locator('.crown-chunk').count(),8,'Eight separate material sections');
   assert.equal(await scene.locator('.crown-binding .crown-link').count(),4,'Four seals hold the crown together');
   assert.equal(await scene.locator('.crown-relic').count(),0,'No rectangular crown illustration');
   assert.equal(await scene.locator('.crown-metal[clip-path="url(#crownShapeM)"]').count(),8,'The actual artwork is shown through its physical silhouette');
   assert.ok(await sameDecor(),name+' activation uses the same HD sanctuary as magic');
   assert.equal(await p.locator('#cinema .cine-title').innerText(),'LA COURONNE ASTRALE EST RESTAURÉE');
   const report=await scene.evaluate(async el=>{
    const images=[...el.querySelectorAll('img')];await Promise.all(images.map(i=>i.decode()));
    const svgUrls=[...new Set([...el.querySelectorAll('svg image')].map(i=>i.getAttribute('href')))];
    if(svgUrls.length!==5)throw Error('Missing crown or seals artwork');
    await Promise.all(svgUrls.map(src=>{const img=new Image();img.src=src;return img.decode();}));
    const inside=selector=>{const b=el.querySelector(selector).getBoundingClientRect();return b.width>0&&b.height>0&&b.left>=-1&&b.right<=innerWidth+1&&b.top>=-1&&b.bottom<=innerHeight+1};
    return {decoded:images.every(i=>i.naturalWidth>0),fits:inside('.crown-seals')&&inside('.crown-union-artifact')&&inside('.crown-enemy')&&inside('.crown-orbit'),dur:el.closest('.cine-screen').style.getPropertyValue('--duration'),hp:el.querySelector('.crown-mortal').textContent};
   });
   assert.ok(report.decoded&&report.fits,JSON.stringify(report));assert.equal(report.dur,'5600ms');assert.match(report.hp,/8\s*000 PV/);
   assert.deepEqual(await p.evaluate(()=>({activated:game.crown11,hp:game.e.hp,count:game.metrics11.crownActivations,remaining:game.p.hand.length+game.p.sup.filter(Boolean).length,grave:game.p.grave.length,played:game.played,kind:cinemaCurrent.kind})),{activated:true,hp:8000,count:1,remaining:0,grave:0,played:true,kind:'crownActivate'});
   if(name==='mobile'){
    await p.waitForFunction(()=>{const n=document.querySelector('.crown-mortal');return n&&Number(getComputedStyle(n).opacity)>.8;},{},{timeout:6500});
    await scene.waitFor({state:'detached',timeout:6500});
   }else await stop();
   assert.match(await p.locator('.hud3.foe .hp').innerText(),/8000 PV/);
   assert.equal(await p.locator('#overlay .modal').count(),0);
   // No animation setting must retain the old confirmation and correct rule state.
   await setup(8,0);await select(8);await action(button(8));
   assert.equal(await scene.count(),0);assert.equal(await p.evaluate(()=>game.e.hp),8000);
   await p.getByRole('heading',{name:'La Couronne astrale est restaurée',exact:true}).waitFor();
   await action(p.getByRole('button',{name:'Reprendre le combat'}));
   assert.deepEqual(errors,[]);
   console.log('PASS '+name+' Crown animations: genuine UI pre-fusions 2/3/4, full eight from hand/support, four seals, artwork, 8000 PV, skip/natural completion and no-animation setting.');
  }finally{await ctx.close();}
 }
}

async function checkCommonBack(browser){
 for(const [name,viewport,mobile] of [['desktop',{width:1440,height:900},false],['mobile',{width:390,height:844},true]]){
  const ctx=await browser.newContext({viewport,isMobile:mobile,hasTouch:mobile,serviceWorkers:'block'});
  const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(String(e)));
  const back=async(selector,file='card-back-astral.webp')=>{
   const info=await p.locator(selector).first().evaluate(async(el,file)=>{
    const css=getComputedStyle(el),bg=css.backgroundImage.match(/url\("(.*)"\)/)?.[1];
    if(!bg||!bg.endsWith('/'+file))return {bg,ok:false};
    const img=new Image();img.src=bg;await img.decode();
    return {bg,ok:img.naturalWidth>0&&el.getBoundingClientRect().width>0};
   },file);
   assert.ok(info.ok,name+' '+selector+' must use common art: '+JSON.stringify(info));
  };
  try{
   await p.goto(origin+'/astralys-beta/',{waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>typeof cardReaderHTML==='function');
   await p.evaluate(()=>{closeModal();game=null;save=fresh();sync11();save.sound=false;pr12State().stage=12;screen='catalogue';setViewRC2('all');});
   await back('.rc2locked');assert.ok(await p.locator('.rc2locked').count()>0);
   assert.equal(await p.locator('.rc2locked').first().getAttribute('aria-label'),'Carte non découverte');
   await p.evaluate(()=>{pack124Receipt={key:Object.keys(pack124Grades)[0],ids:['M9_0','M4_3','E0'],revealed:[false,false,false]};showPack124();});
   assert.equal(await p.locator('.pack124back').count(),3);await back('.pack124back');
   await p.getByRole('button',{name:'Révéler la carte 1',exact:true}).click();
   assert.equal(await p.locator('.pack124back').count(),2);assert.equal(await p.locator('.pack124revealed .cardname').textContent(),'Apprenti des signes');
   await p.evaluate(()=>{
    closeModal();game=null;fxSpeed=0;begin11(A11.duels[0],starter(),starter(),true);game.turn=3;game.side='p';busy=false;
    game.p.mon.fill(null);game.e.mon.fill(null);game.p.sup.fill(null);game.e.sup.fill(null);
    game.p.mon[0]={...unit10('M9_0',0,'atk'),hidden:true};
    game.e.mon[0]={...unit10('M4_3',0,'def'),hidden:true};
    game.e.sup[0]='X0';game.e.revealedSup[0]=false;render();
   });
   await back('[data-side="p"][data-zone="mon"][data-slot="0"] .back');
   await back('[data-side="e"][data-zone="mon"][data-slot="0"] .back');
   await back('[data-side="e"][data-zone="sup"][data-slot="0"] .back');
   await back('.deckpile3');
   assert.equal(await p.locator('[data-side="e"][data-zone="mon"][data-slot="0"] .back small').textContent(),'DEF');
   assert.ok(!(await p.locator('[data-side="e"][data-zone="mon"][data-slot="0"]').textContent()).includes('Arbre aux mille yeux'));
   await p.evaluate(()=>{fxSpeed=1;enqueue({kind:'hidden',side:'p',id:null,zone:'mon',slot:0,mode:'atk'});});
   await p.locator('#cinema .cine-back.back').first().waitFor({state:'visible'});
   await back('#cinema .cine-back.back');
   assert.equal(await p.locator('#cinema .cine-card .cine-art').count(),0);
   await p.evaluate(()=>{skipCinematics();fxSpeed=0;});
   assert.deepEqual(errors,[]);
   console.log('PASS '+name+' common card back: catalogue, hidden monsters/supports, piles, pack reveal and hidden cinematic.');
  }finally{await ctx.close();}
 }
}

async function checkRitualBalance(browser){
 const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
 const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(String(e)));
 try{
  await p.goto(origin+'/astralys-beta/',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>typeof openRitual==='function');
  const setup=async()=>p.evaluate(()=>{
   closeModal();game=null;busy=false;save=fresh();sync11();save.sound=false;fxSpeed=0;pr12State().stage=12;
   begin11(A11.duels[0],starter(),starter(),true);game.turn=3;game.side='p';busy=false;
   game.p.mon=[{...unit10('M9_0',0,'atk'),born:1},null,null,null,null];
   game.e.mon=[{...unit10('M4_3',0,'def'),born:1,equips:['NE4']},null,null,null,null];
   game.p.hand=['M0_0'];game.p.grave=[];game.p.deck=['M0_1','M0_2','M0_3','M1_0','M1_1','M1_2','M1_3'];game.terrain='T0';
   render();openRitual();
  });
  const choice=label=>p.locator('.ritual-choice').filter({hasText:label});
  const confirm=()=>p.getByRole('button',{name:'Confirmer le sacrifice',exact:true}).click();
  await setup();
  assert.equal(await p.locator('.ritual-choice').count(),11);
  assert.equal(await choice('Adaptation astrale').count(),0);
  assert.equal(await choice('Résurrection astrale').count(),0);
  assert.equal(await choice('Renaissance collective').count(),1);
  await choice('Domination territoriale').click();
  assert.ok((await p.locator('#overlay').textContent()).includes('Offrandes (0/1)'));
  await p.locator('#overlay .ritual-unit').first().click();await p.locator('#overlay select').selectOption('T0');await confirm();
  assert.deepEqual(await p.evaluate(()=>[game.p.mon.filter(Boolean).length,game.p.grave.length,game.domain10.remaining,game.domain10.terrain]),[0,1,3,'T0']);
  await setup();await choice('Offrande du savoir').click();
  assert.ok((await p.locator('#overlay').textContent()).includes('5 autres cartes du deck'));
  await p.locator('#overlay select').selectOption('0');await confirm();
  assert.deepEqual(await p.evaluate(()=>[game.p.hand.at(-1),game.p.deck.length,game.p.grave.length]),['M0_1',1,5]);
  await setup();await choice('Éclipse totale').click();
  assert.ok((await p.locator('#overlay').textContent()).includes('Offrandes (0/1)'));
  await p.locator('#overlay .ritual-unit').first().click();await confirm();
  assert.deepEqual(await p.evaluate(()=>[game.p.mon.filter(Boolean).length,game.p.grave.length,game.eclipse10.remaining,equipmentStats(game.e.mon[0]),terrainStats(cards.M4_3)]),[0,1,2,{atk:0,def:0},{atk:0,def:0}]);
  const summaries=await p.evaluate(()=>['domain','eclipse','knowledge'].map(k=>AstralysHarmony183.concise({kind:'ritual',side:'p',ritualKey:k,result:RITUALS[k].label,ritualCost:RITUALS[k].cost,deckDiscarded:k==='knowledge'?5:undefined},'', '').sub));
  assert.ok(summaries[0].includes('1 monstre sacrifié')&&summaries[1].includes('1 monstre sacrifié')&&summaries[2].includes('5 cartes au cimetière'));
  const old=await p.evaluate(()=>AstralysHarmony183.concise({kind:'ritual',side:'p',ritualKey:'knowledge',result:'Offrande du savoir'},'','').sub);
  assert.ok(old.includes('10 cartes au cimetière'),'Existing online referee cues retain their actual costs');
  assert.deepEqual(errors,[]);
  console.log('PASS mobile ritual balance: real menu, three reduced costs, removed actions, unchanged Renaissance, exact cinema descriptions and legacy cues.');
 }finally{await ctx.close();}
}

async function checkOnlinePower(browser){
  const context=await browser.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  const page=await context.newPage();
  try{
    await page.goto(origin+'/astralys-beta/duel/',{waitUntil:'domcontentloaded'});
    const report=await page.evaluate(async()=>{
      const card={id:'M8_1',name:'Ombre',type:'monster',atk:1000,def:750,stars:[{index:4,name:'Mars'}]};
      const gear={id:'E0',name:'Lame des anciens',type:'magic',effect:'equip',description:'Bête / Guerrier : +650 ATK / +200 DEF. Reste lié au monstre jusqu’à sa disparition.'};
      const fusion={id:'F34a',name:'Cerf de la sylve',type:'monster',atk:1900,def:1850,stars:[{index:4,name:'Mars'}]};
      const blank=()=>({hp:8000,deckCount:45,graveCount:0,handCount:5,monsters:Array(5).fill(null),supports:Array(5).fill(null)});
      const fixture={code:'ABC2345',revision:10,round:1,phase:'playing',board:{
        myTurn:true,turn:5,played:false,terrainId:'T0',terrain:'Jardin suspendu',options:{rituals:[]},cueTrail:[],mine:{...blank(),hand:[card,gear]},opponent:blank()
      }};
      const plan={card:fusion,fusion:true,steps:[{kind:'fusion',a:card,b:card,out:fusion},{kind:'equip',a:fusion,b:gear,out:fusion}]};
      storeSession({code:fixture.code,token:'browser-test'});
      const neutral={...fixture,revision:1,board:{...fixture.board,turn:1,terrainId:'',terrain:''}};
      accept(neutral);
      const neutralHand=document.querySelector('[data-hand="0"] .duel-card-stats').textContent;
      selected=[0,1];
      request=async()=>plan;
      await placement('mon',0);
      const neutralPreview=document.querySelector('#choiceBody .metrics').textContent;
      closeDialog();
      accept(fixture);
      const hand=document.querySelector('[data-hand="0"] .duel-card-stats').textContent;
      selected=[0,1];
      request=async()=>plan;
      await placement('mon',0);
      const preview=document.querySelector('#choiceBody .metrics').textContent;
      closeDialog();
      const update=(turn,myTurn,cueTrail)=>({...fixture,board:{...fixture.board,turn,myTurn,cueTrail}});
      const power=(r,context)=>AstralysDuelPower.inHand(card,r.board,context);
      const domainFrames=[{n:1,cues:[{kind:'ritual',result:'Domination territoriale',side:'p'}]}];
      const eclipseFrames=[...domainFrames,{n:2,cues:[{kind:'ritual',result:'Éclipse totale',side:'e'}]}];
      const domain=update(5,true,domainFrames);
      let state=AstralysDuelPower.observe(domain,session.powerState);
      const doubled=power(domain,state);
      const eclipse=update(6,false,eclipseFrames);
      state=AstralysDuelPower.observe(eclipse,state);
      const eclipsed=power(eclipse,state);
      const eclipsedGear=AstralysDuelPower.placement(plan,eclipse.board,state,null);
      for(let turn=7;turn<=10;turn++)state=AstralysDuelPower.observe(update(turn,turn%2===1,eclipseFrames),state);
      const eclipseEnded=power(update(10,false,eclipseFrames),state);
      const expired=update(11,true,eclipseFrames);
      state=AstralysDuelPower.observe(expired,state);
      const bothEnded=power(expired,state);
      const resumed=update(11,true,[{n:40,cues:[]}]);
      const resumedState=AstralysDuelPower.observe(resumed,null);
      const unknown=power(resumed,resumedState);
      const fromReferee=AstralysDuelPower.inHand({...card,power:{atk:500,def:250}},resumed.board,resumedState);
      const replay={...update(1,true,[{n:41,cues:[]}]),round:2};
      const afterRematch=power(replay,AstralysDuelPower.observe(replay,resumedState));
      const hiddenFixture=JSON.parse(JSON.stringify(fixture));hiddenFixture.revision=11;
      hiddenFixture.board.opponent.monsters[0]={hidden:true,mode:'def',card,atk:1000,def:750};
      hiddenFixture.board.opponent.supports[0]={hidden:true,card:gear};accept(hiddenFixture);
      const cardBack=(sel,file)=>{const el=document.querySelector(sel);if(!el||!getComputedStyle(el).backgroundImage.includes('/'+file))throw Error('Missing online back '+sel);return el};
      const hidden=cardBack('[data-field="opponent/mon/0"] .duel-card-back','card-back-astral-horizontal.webp');
      cardBack('[data-field="opponent/sup/0"] .duel-card-back','card-back-astral.webp');
      cardBack('.duel-deck-pile','card-back-astral.webp');
      if(hidden.closest('button').ariaLabel.includes(card.name)||hidden.closest('button').textContent.includes(card.name)||hidden.querySelector('img'))throw Error('Hidden opponent identity leaked');
      resetSession();
      return {neutralHand,neutralPreview,hand,preview,doubled,eclipsed,eclipsedGear,eclipseEnded,bothEnded,unknown,fromReferee,afterRematch};
    });
    assert.deepEqual(report,{
      neutralHand:'A 1000D 750',neutralPreview:'ATK 2550 · DEF 2050',
      hand:'A 500D 250',preview:'ATK 3050 · DEF 2550',doubled:{atk:0,def:0},eclipsed:{atk:1000,def:750},
      eclipsedGear:{atk:1900,def:1850},eclipseEnded:{atk:0,def:0},bothEnded:{atk:500,def:250},unknown:null,
      fromReferee:{atk:500,def:250},afterRematch:{atk:500,def:250}
    });
    console.log('PASS online powers: current terrain on hand and fusion cards, live equipment values, ritual counters and incomplete history.');
  }finally{await context.close();}
}

function checkOpponentResults(){
  const equal=(actual,expected,label)=>{
    if(JSON.stringify(actual)!==JSON.stringify(expected))throw Error(label+' '+JSON.stringify(actual));
  };
  const totals=(state,id,mode)=>{
    const t=A11.opponentRecords(state,id)[mode];
    return [t.wins,t.losses,t.best];
  };
  const reset=()=>{
    game=null;busy=false;closeModal();save=fresh();sync11();save.sound=false;fxSpeed=0;pr12State().stage=12;
  };
  function challenge(id,free,seed=521){
    closeModal();
    const previous=Math.random;
    try{
      Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
      start(id,free);
    }finally{Math.random=previous;}
    equal([game?.d11.id,game?.free,game?.over],[id,free,false],'Start');
    return [...game.e.hand,...game.e.deck].sort();
  }
  reset();
  const first=challenge(0,false);
  equal(first.length,50,'Lior deck size');
  equal(first.filter(id=>cards[id].type==='monster').every(id=>cards[id].tier===0&&cards[id].atk<=1000),true,'Beginner cards');
  finish('e','Défaite de campagne');
  challenge(0,false);finish('p','Victoire de campagne');finish('p','Résultat déjà enregistré');
  equal(totals(state11(),0,'campaign'),[1,1,'S'],'Campaign result');
  equal(totals(state11(),0,'free'),[0,0,null],'Campaign win must not appear in free play');
  screen='free';
  equal(celTile(A11.duels[0],true).includes('0 V · 0 D'),true,'Free opponent tile');
  dialogue11(0,true);
  equal(document.getElementById('overlay').innerHTML.includes('0 V · 0 D'),true,'Free opponent dialog');
  challenge(0,true);game.turn=30;finish('p','Victoire libre');
  challenge(0,true);abandon('free');
  equal(totals(state11(),0,'free'),[1,1,'B'],'Free win, rank and abandonment');
  equal(totals(state11(),0,'campaign'),[1,1,'S'],'Campaign independent of free play');
  equal([save.wins,save.losses,state11().metrics.freeWins],[2,2,1],'Overall counters');
  challenge('mirror',true);finish('e','Défaite contre le Miroir');
  equal(totals(state11(),'mirror','free'),[0,1,null],'Mirror result');
  equal(mirrorProfile124().recent,[false],'Mirror adapts to its own duel');

  const legacy={stats:{0:{wins:2,losses:0,best:'S'},1:{wins:1,losses:3,best:'A'},mirror:{wins:3,losses:1,best:'A'}},completed:[0,1],migration:'restart'};
  equal(totals(legacy,0,'free'),[1,0,null],'One historical free win; ambiguous rank');
  equal(totals(legacy,1,'free'),[0,0,null],'Old campaign win and undated defeats');
  equal(totals(legacy,'mirror','free'),[3,1,'A'],'Recover all Mirror results');
  equal(totals({...legacy,migration:'continue'},1,'free'),[0,0,null],'Imported unlock with uncertain first win');
  const inheritedLoss={migration:'continue',completed:[0],stats:{0:{wins:0,losses:2,best:null}}};
  equal(totals(inheritedLoss,0,'free'),[0,2,null],'Recover losses after an inherited unlock with no recorded win');
  equal(opponentStatsB2(A11.duels[1],true,legacy).includes('3 anciens résultats'),true,'Unassigned past losses');
  const updated=A11.record({...A11.initial(),...legacy},{id:0,won:true,rank:'A',free:true}).state;
  equal(totals(updated,0,'free'),[2,0,'A'],'Record first new free win on an old save');
  equal(totals(JSON.parse(JSON.stringify(updated)),0,'free'),[2,0,'A'],'Round trip legacy migration');
  equal(A11.validOpponentRecord(updated.stats[0]),true,'Valid migrated counters');
  equal(A11.validOpponentRecord({...updated.stats[0],wins:0}),false,'Reject inconsistent subtotals');

  const s=state11();
  s.completed=Array.from({length:24},(_,i)=>i);s.fragments=255;
  // Give the player a late-game deck and set the Mirror to its strongest level.
  save.deck=celById.get(28).deck.filter(id=>!celestialIds.has(id));
  while(save.deck.length<50)save.deck.push('M0_0');
  for(const id of save.deck)s.economy.owned[id]=Math.max(s.economy.owned[id]||0,save.deck.filter(x=>x===id).length);
  save.mirror124={level:5,since:0,recent:[]};sync11();
  equal(challenge(0,true),first,'Same Lior draw for a veteran in free play');
  equal(game.i,0,'Lior AI stays at beginner level');finish('p','Revanche');
  challenge(27,false);finish('p','Victoire face au premier adversaire céleste');
  equal(totals(celState(),27,'free'),[0,0,null],'Celestial campaign win');
  challenge(27,true);abandon('free');
  equal(totals(celState(),27,'free'),[0,1,null],'Celestial free loss');
  equal(totals(celState(),27,'campaign'),[1,0,'S'],'Celestial campaign rank');
  equal(validSaveB1(save),true,'Save with both encounter paths');
}

async function checkCombatPower(browser){
  const context=await browser.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',error=>errors.push(String(error)));
  try{
    await page.goto(origin+'/astralys-beta/',{waitUntil:'domcontentloaded'});
    await page.evaluate(()=>{
      const cases=[
        [28,'F5a','F7a','E3',5], [30,'M4_2','N7_8','NE4',7],
        [32,'M5_3','FN0_3a','E3',2], [34,'M4_3','F14a','NE4',5]
      ];
      const equal=(actual,expected,label)=>{
        if(JSON.stringify(actual)!==JSON.stringify(expected))throw Error(`${label}: ${JSON.stringify(actual)} / ${JSON.stringify(expected)}`);
      };
      const stats=power=>[power.atk,power.def];
      const label=([atk,def])=>`ATK ${atk} · DEF ${def}`;
      const numbers=selector=>Array.from(document.querySelectorAll(selector+' .numbers span'),node=>Number(node.textContent.trim().slice(2)));
      const previewText=()=>document.querySelector('.v133-preview')?.textContent;
      const openAttack=()=>{ownMon(0);enemyMon(0);};
      save.sound=false;
      for(const [id,attacker,defender,gear,star] of cases){
        closeModal();fxSpeed=0;
        const master=celById.get(id),a=cards[attacker],d=cards[defender],equip=cards[gear];
        begin11(master,starter(),starter(),true);
        game.turn=3;game.p.hand=[attacker];
        const hand=[a.atk-500,a.def-500];
        equal(game.terrain,master.terrain,master.name+' initial terrain');
        selectHand(0);
        equal(numbers('.hand3 .card'),hand,'Hand card');
        inspect(attacker);
        equal(Array.from(document.querySelectorAll('#overlay [data-reader-stat]'),node=>Number(node.textContent)),hand,'Hand inspection');
        closeModal();
        const av=[hand[0]+equip.a,hand[1]+equip.d],dv=[d.atk+500,d.def+500];
        equal(av[0]-dv[0],-100,'Close match reverses the neutral outcome');
        game.p.mon[0]=unit10(attacker,star,'atk');game.p.mon[0].equips=[gear];
        game.e.mon[0]=unit10(defender,star,'atk');
        game.played=true;selected=[];fieldTarget=null;
        openAttack();
        equal(stats(v133ReadAttack(0).attacker),av,'Preview attacker');
        equal(stats(v133ReadAttack(0).target.stats),dv,'Preview defender');
        equal(previewText().includes(label(av))&&previewText().includes(label(dv)),true,'Both displayed matchup stats');
        equal(document.querySelector('.slots.p.mon .mini4').ariaLabel.includes(label(av)),true,'Board attacker');
        equal(document.querySelector('.slots.e.mon .mini4').ariaLabel.includes(label(dv)),true,'Board defender');
        game.terrain=null;
        equal(confirmV133Attack(),false,'Refuse confirmation after a power-changing terrain change');
        equal(game.p.mon[0]?.used,false,'Stale preview did not use the attacker');
        game.terrain=master.terrain;
        openAttack();fxSpeed=1;confirmV133Attack();
        const event=cinemaQueue.find(item=>item.kind==='battle');
        equal([event.ap,event.dp], [av[0],dv[0]],'Resolved comparison');
        const scene=document.createElement('div');
        scene.innerHTML=AstralysHarmony183.preview(event,1000);
        equal(Array.from(scene.querySelectorAll('.h18power'),node=>node.textContent),[label(av),label(dv)],'Cinematic matchup stats');
        equal([game.p.mon[0],game.e.mon[0]?.id,game.p.hp,game.e.hp],[null,defender,7900,8000],'Actual combat and PV');
        skipCinematics();
      }

      const a=cards.F5a,d=cards.F7a;
      begin11(celById.get(28),starter(),starter(),true);fxSpeed=0;
      game.turn=3;game.played=true;
      game.p.mon[0]=unit10(a.id,1,'atk');
      game.e.mon[0]=unit10(d.id,0,'def');
      game.domain10={owner:'e',terrain:game.terrain};
      ownMon(0);
      equal(v133ReadAttack(0).target.power,d.def+1000+500,'Defence uses the doubled terrain and astral bonuses');
      game.eclipse10={};
      equal(v133ReadAttack(0).target.power,d.def,'Eclipse removes terrain and astral bonuses');
      delete game.eclipse10;
      game.e.mon[0].hidden=true;
      equal(v133ReadAttack(0).kind,'hidden','Concealed target');
      equal(v133ReadAttack(0).target,undefined,'Concealed target statistics');
      game.e.mon[0]=null;
      direct();
      equal(v133ReadAttack(null).attack,a.atk-1000,'Direct attack uses current terrain');
      confirmV133Attack();
      equal(game.e.hp,8000-(a.atk-1000),'Direct attack PV');

      game.final11=true;game.crown11=true;game.pulseRC10=true;game.resistanceRC10=true;
      game.p.mon[0].used=false;game.e.mon[0]=unit10(d.id,1,'atk');
      ownMon(0);
      equal(v133ReadAttack(0).attack,Math.floor((a.atk-1000)*.8),'Néantor pulse with terrain');
      equal(v133ReadAttack(0).target.power,d.atk+1000+500,'Néantor resistance with terrain');
    });
    assert.deepEqual(errors,[]);
    console.log('PASS combat power: four terrain masters, 100-point losses, hand and inspection, board, preview, cinematic, defence, hidden and direct attacks.');
  }finally{await context.close();}
}

async function checkDuelResume(browser){
  const context=await browser.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true,serviceWorkers:"block"});
  const first=await context.newPage(),errors=[];
  first.on("pageerror",error=>errors.push(String(error)));
  const url=origin+"/astralys-beta/";
  const key=next+":duel";
  const overscroll=page=>page.evaluate(()=>getComputedStyle(document.documentElement).overscrollBehaviorY);
  try{
    await first.goto(url,{waitUntil:"domcontentloaded"});
    assert.equal(await overscroll(first),"auto");
    await first.evaluate(()=>{
      save.sound=false;
      localStorage.setItem("v14official_astralys_fx_speed","0");
      fxSpeed=0;
      pr12State().stage=3;
      persist();
      if(!pr12StartLesson(0))throw Error("Prologue lesson unavailable");
      selectHand(0);
    });
    const lesson=await first.evaluate(duelState);
    assert.deepEqual(lesson.duel.pr12.done,[0]);
    await first.reload({waitUntil:"domcontentloaded"});
    assert.deepEqual(await first.evaluate(duelState),lesson);
    await first.evaluate(()=>pr12Leave());
    assert.equal(await first.evaluate(k=>localStorage.getItem(k),key),null);
    await first.evaluate(()=>{
      pr12State().stage=12;
      persist();
      start(0);
      const index=game.p.hand.findIndex(id=>cards[id].type==="monster");
      selectHand(index);
      commit("mon",0,cards[game.p.hand[index]].stars[0],"atk",false);
      if(!game.p.mon[0]||!game.played)throw Error("Legal placement failed");
    });
    const saved=await first.evaluate(duelState);
    assert.equal(await overscroll(first),"contain");
    assert.ok(await first.evaluate(k=>localStorage.getItem(k),key));
    await first.reload({waitUntil:"domcontentloaded"});
    await first.locator(".stage3").waitFor();
    assert.ok(!(await first.locator("#astral-home-cover").isVisible()),"A resumed duel is never covered");
    assert.deepEqual(await first.evaluate(duelState),saved);
    assert.equal(await overscroll(first),"contain");

    // A second tab takes over the same match without adding another result.
    const resumed=await context.newPage();
    resumed.on("pageerror",error=>errors.push(String(error)));
    await resumed.goto(url,{waitUntil:"domcontentloaded"});
    await first.getByRole("heading",{name:"Duel repris dans un autre onglet"}).waitFor();
    assert.deepEqual(await resumed.evaluate(duelState),saved);
    await first.close();
    await resumed.clock.install({time:new Date("2026-01-01T00:00:00Z")});
    await resumed.clock.pauseAt(new Date("2026-01-01T00:00:02Z"));
    await resumed.evaluate(()=>endTurn());
    const waiting=await resumed.evaluate(duelState);
    assert.equal(waiting.duel.side,"e");
    await resumed.reload({waitUntil:"domcontentloaded"});
    assert.deepEqual(await resumed.evaluate(duelState),waiting);
    await resumed.clock.runFor(350);
    const returned=await resumed.evaluate(duelState);
    assert.equal(returned.duel.side,"p");
    assert.equal(returned.duel.turn,waiting.duel.turn+1);
    assert.equal(returned.wins,saved.wins);
    assert.equal(returned.losses,saved.losses);
    await resumed.clock.runFor(350);
    assert.equal(await resumed.evaluate(()=>game.turn),returned.duel.turn);

    await resumed.evaluate(()=>finish("p","Fin du duel de contrôle"));
    const complete=await resumed.evaluate(duelState);
    assert.equal(complete.wins,saved.wins+1);
    assert.equal(await resumed.evaluate(k=>localStorage.getItem(k),key),null);
    await resumed.reload({waitUntil:"domcontentloaded"});
    assert.deepEqual(await resumed.evaluate(()=>({game,wins:save.wins,losses:save.losses})),{
      game:null,wins:saved.wins+1,losses:saved.losses,
    });
    assert.equal(await overscroll(resumed),"auto");
    await resumed.evaluate(()=>start(0,true));
    assert.ok(await resumed.evaluate(k=>localStorage.getItem(k),key));
    await resumed.evaluate(()=>abandon("home"));
    assert.equal(await resumed.evaluate(k=>localStorage.getItem(k),key),null);
    await resumed.evaluate(k=>localStorage.setItem(k,"{"),key);
    await resumed.reload({waitUntil:"domcontentloaded"});
    assert.equal(await resumed.evaluate(()=>game),null);
    assert.equal(await resumed.evaluate(k=>localStorage.getItem(k),key),null);
    assert.equal(await resumed.evaluate(()=>save.losses),saved.losses+1);
    assert.deepEqual(errors,[]);
    console.log("PASS mobile duel reload: prologue, exact state and journal, a single resumed AI turn, tab transfer, victory, abandonment and invalid checkpoint.");
  }finally{await context.close();}
}

async function checkInversionResume(browser){
  const context=await browser.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  const page=await context.newPage();
  const key=next+':duel';
  const powers=()=>{
    ownMon(1);
    return {own:game.p.mon.slice(0,2).map(m=>effective(m)),enemy:effective(game.e.mon[0]),preview:v133ReadAttack(0)};
  };
  try{
    await page.goto(origin+'/astralys-beta/',{waitUntil:'domcontentloaded'});
    await page.evaluate(()=>{
      save.sound=false;persist();fxSpeed=0;
      begin11(A11.duels[0],starter(),starter(),true);
      game.turn=3;game.terrain='T0';game.p.hand=['K17'];
      game.p.mon[1]={...unit10('M2_1',0,'atk'),born:1};
      game.e.mon[0]={...unit10('M8_1',0,'def'),born:2};
      if(!applyPact10('p','K17'))throw Error('Pacte d’inversion indisponible');
      game.p.mon[0]=unit10('M2_1',0,'atk');
      game.played=true;render();
    });
    const before=await page.evaluate(powers);
    assert.notDeepEqual(before.own[0],before.own[1],'The later copy keeps its normal stats');
    assert.ok(before.preview);
    await page.reload({waitUntil:'domcontentloaded'});
    assert.deepEqual(await page.evaluate(powers),before);

    // Simulate a checkpoint written before inversion slots were stored.
    await page.evaluate(storageKey=>{
      const saved=JSON.parse(localStorage.getItem(storageKey));
      delete saved.inversionSlots;
      localStorage.setItem(storageKey,JSON.stringify(saved));
    },key);
    await page.reload({waitUntil:'domcontentloaded'});
    assert.deepEqual(await page.evaluate(powers),before);
    console.log('PASS pact inversion survives reload in new and previous checkpoints, with the same clash powers.');
  }finally{await context.close();}
}

async function checkFinalDeckPreparation(page){
  const active=await page.evaluate(()=>{
    screen="campaign";render();
    const alreadyPrepared=save.deck.slice(0,42).concat(relicIds11);
    if(!finalBattleDeck11(finalDeckPool11(alreadyPrepared),[]))throw Error("Fragments already in the active deck");
    if(finalBattleDeck11(save.deck,[0,0,1,2,3,4,5,6]))throw Error("Duplicate exclusion accepted");
    return save.deck.slice();
  });
  await page.locator('[data-route-next="26"]').click();
  const prepare=page.getByRole("button",{name:"Préparer mon deck",exact:true});
  await prepare.click();
  const form=page.locator("#finalDeckForm11");
  const boxes=form.getByRole("checkbox");
  const fight=form.getByRole("button",{name:"Affronter Néantor",exact:true});
  assert.equal(await boxes.count(),50);
  assert.ok(await form.locator("img.art").first().isVisible());
  assert.ok(await fight.isDisabled());
  await boxes.first().check();
  await page.getByRole("button",{name:"Retour en haut",exact:true}).click();
  await prepare.click();
  assert.equal(await form.locator('input:checked').count(),0);
  assert.ok(await form.evaluate(el=>el.scrollWidth<=el.clientWidth+2));

  const excluded=[0,5,11,17,23,29,35,41];
  for(const index of excluded)await boxes.nth(index).check();
  assert.ok(await fight.isEnabled());
  assert.ok(await boxes.nth(1).isDisabled());
  assert.match(await form.locator("output").innerText(),/8 \/ 8/);
  await boxes.nth(41).uncheck();
  assert.ok(await fight.isDisabled());
  await boxes.nth(43).check();
  excluded[7]=43;
  await fight.click();
  const battle=await page.evaluate(()=>({
    id:game?.d11.id,terrain:game?.terrain,active:save.deck,fragments:relicIds11,
    cards:game?.p.deck.concat(game.p.hand),
    enemy:game?.e.deck.concat(game.e.hand),
  }));
  assert.equal(battle.id,26);
  assert.equal(battle.terrain,"T4");
  assert.equal(battle.enemy.length,50);
  assert.equal(battle.enemy.filter(id=>id==='P2').length,0,'Néantor has no Éclat purificateur');
  assert.equal(battle.enemy.filter(id=>id==='X1').length,3,'Néantor keeps 50 cards with Murs de lumière');
  assert.equal(battle.enemy.filter(id=>id==='P3').length,1,'Orage primordial remains available');

  assert.deepEqual(battle.active,active);
  assert.deepEqual(battle.cards.sort(),active.filter((_,i)=>!excluded.includes(i)).concat(battle.fragments).sort());
  const checkpoint=await page.evaluate(duelState);
  await page.reload({waitUntil:"domcontentloaded"});
  assert.deepEqual(await page.evaluate(duelState),checkpoint);
  await page.evaluate(()=>{game=null;busy=false;screen="home";closeModal();render();});
}

(async()=>{
 const browser=await chromium.launch({headless:true});
 try {
  await checkCombatPower(browser);
  await checkOnlinePower(browser);
  const recordsContext=await browser.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true,serviceWorkers:"block"});
  try{
    const page=await recordsContext.newPage();
    await page.goto(origin+"/astralys-beta/",{waitUntil:"domcontentloaded"});
    await page.evaluate(checkOpponentResults);
    await page.reload({waitUntil:"domcontentloaded"});
    const free=await page.evaluate(()=>A11.opponentRecords(state11(),0).free);
    assert.deepEqual(free,{wins:2,losses:1,best:"S"},"Free counters survive reload");
    console.log("PASS free/campaign counters, historical saves, Mirror, celestial opponents and beginner Lior.");
  }finally{await recordsContext.close();}
  for(const [name,viewport,mobile] of [["desktop",{width:1440,height:900},false],["mobile",{width:390,height:844},true]]){
   const ctx=await browser.newContext({viewport,isMobile:mobile,hasTouch:mobile,serviceWorkers:"block"});
   const p=await ctx.newPage(),errors=[];p.on("pageerror",e=>errors.push(String(e)));
   await p.goto(origin+"/legacy/",{waitUntil:"domcontentloaded"});
   await p.waitForFunction(()=>typeof celWon==="function");
   const fixtures=await p.evaluate(()=>{
     const result=[];
     for(let i=0;i<36;i++){
       game=null;save=fresh();sync11();save.sound=false;
       const done=celOrder.slice(0,i);
       save.c11.completed=done.filter(id=>id<27);save.c11.fragments=(1<<Math.min(8,Math.floor(save.c11.completed.length/3)))-1;
       save.celestial={completed:done.filter(id=>id>=27),stats:{},final:done.includes(26),seen:false};
       save.prologue12={stage:i?12:0,legacy:!!i,rewarded:false,attempts:0,losses:0,skipped:false};
       save.c11.stars=50+i;save.wins=i+3;save.losses=i%5;
       sync11();persist();
       if(!validSaveB1(save))throw Error("Invalid legacy fixture "+i);
       result.push(localStorage.getItem("astralys_alpha5_v1"));
     }
     return result;
   });
   const settings={astralys_fx_speed:"2",astralys_audio_rc11:JSON.stringify({music:29,effects:72,dynamic:false}),astralys_arena_quality_v1:"balanced",astralys_controls_v122:"hybrid"};
   for(let i=0;i<fixtures.length;i++){
     await p.evaluate(({raw,old,next,settings})=>{
       localStorage.setItem(old,raw);
       for(const k of Object.keys(localStorage))if(k.startsWith("v14official_"))localStorage.removeItem(k);
       localStorage.setItem("rc12preview_astralys_alpha5_v1","PREVIEW_SENTINEL");
       localStorage.setItem("v13phase1_astralys_alpha5_v1","TEST_SENTINEL");
       for(const [k,v] of Object.entries(settings))localStorage.setItem(k,v);
     },{raw:fixtures[i],old,next,settings});
     await p.goto(origin+"/astralys-beta/",{waitUntil:"domcontentloaded"});
     await p.waitForFunction(()=>typeof v14StartTrial==="function");
     const cover=p.locator("#astral-home-cover");
     assert.ok(await cover.isVisible(),"La couverture apparaît à chaque ouverture sans duel");
     if(i===0||i===35){
       const coverStyle=await p.evaluate(()=>({art:getComputedStyle(document.querySelector(".astral-cover-art")).backgroundImage,rounded:parseFloat(getComputedStyle(document.querySelector(".astral-cover .astral-royal")).borderRadius),overflow:document.documentElement.scrollWidth>innerWidth+2}));
       assert.ok(coverStyle.art.includes("astralis-9.webp")&&coverStyle.rounded>100&&!coverStyle.overflow);
     }
     await cover.getByRole("button",{name:"Entrer dans l’aventure"}).click();
     assert.ok(!(await cover.isVisible()));
     const dashboard=p.locator(".astral-dashboard");assert.ok(await dashboard.isVisible());
     if(i===0)assert.ok(await dashboard.locator(".pr12hero").isVisible());
     else if(i<35){
       const id=await p.evaluate(()=>celNext(state11()).id);
       assert.equal(await dashboard.locator("[data-home-next]").getAttribute("data-home-next"),String(id));
       assert.equal(await dashboard.locator("[data-home-next]").count(),1);
       if(i<24)assert.equal(await dashboard.locator(".celestialSeals").count(),0);
     }else assert.ok(await dashboard.getByRole("heading",{name:"Couronne réunie"}).isVisible());
     const result=await p.evaluate(({raw,old,next,settings})=>{
       const source=JSON.parse(raw);
       const canonical=x=>Array.isArray(x)?x.map(canonical):x&&typeof x==="object"?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;
       const eq=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
       const fields=["deck","owned","stars","wins","losses","unlocked","discovered","sound","celestial","prologue12","c11"];
       if(source.c11?.completed.includes(26)&&source.neantorGiftV1!==true){source.stars+=1500;source.c11.stars+=1500;assertGift();}
       function assertGift(){if(save.neantorGiftV1!==true)throw Error("Missing retroactive final victory gift");}
       for(const k of fields)if(!eq(save[k],source[k]))throw Error("Migration changed "+k);
       for(const [id,date] of Object.entries(source.acquiredRC2||{}))if(save.acquiredRC2?.[id]!==date)throw Error("Acquisition date changed");
       const b=save.decksV13;
       if(!b||b.active!==0||b.slots.filter(Boolean).length!==1||!eq(b.slots[0].cards,source.deck))throw Error("Deck migration");
       if(localStorage.getItem(old)!==raw||localStorage.getItem("rc12preview_astralys_alpha5_v1")!=="PREVIEW_SENTINEL"||localStorage.getItem("v13phase1_astralys_alpha5_v1")!=="TEST_SENTINEL")throw Error("Storage isolation");
       for(const [k,v] of Object.entries(settings))if(localStorage.getItem("v14official_"+k)!==v||localStorage.getItem(k)!==v)throw Error("Setting migration "+k);
       if(!validSaveB1(JSON.parse(localStorage.getItem(next))))throw Error("Invalid stored result");
       return {title:document.title,label:document.querySelector('[aria-label="Version officielle"]').textContent};
     },{raw:fixtures[i],old,next,settings});
     assert.equal(result.label,"V18.3 · OFFICIELLE");assert.ok(!result.title.includes("TEST"));
     // Verify the actual campaign UI at every progression state, without changing the saved game.
     await p.evaluate(()=>{
       const previous=screen,stage=pr12State().stage;
       try {
         pr12State().stage=12;screen="campaign";closeModal();
         const model=v134RouteProjection(),n=model.next,chapter=n===null?2:celChapter(n),seals=chapter>=1&&state11().fragments===255;
         for(const mode of ["map","list"]){
           if(!v134RouteView(mode))throw Error("Campaign view inaccessible");
           const tpl=document.createElement("template");tpl.innerHTML=campaign();const dom=tpl.content;
           if(dom.querySelectorAll("[data-campaign-fragment]").length!==8)throw Error("Eight fragments must stay visible");
           if(Boolean(dom.querySelector(".celestialSeals"))!==seals)throw Error("Seal disclosure "+model.completed);
           if(dom.textContent.includes("Les Souverains célestes")&&chapter<1||dom.textContent.includes("Le Règne du Néant")&&chapter<2)throw Error("Future chapter disclosed");
           if(!seals&&/sceaux|union astrale/i.test(dom.textContent))throw Error("Premature seal reference");
           if(mode==="list"&&dom.querySelectorAll(".celestialChapter .rival").length!==(n===null?0:1))throw Error("Future opponent in classic list");
           if(mode==="map"){
             if(dom.querySelectorAll("[data-campaign-next]").length!==(n===null?0:1))throw Error("Incorrect next opponent");
             for(const r of model.regions){const active=r.stages.some(t=>t.id===n&&t.available);if(v134RouteRegion(r.key)!==active)throw Error("Future region detail accessible");if(active){const ids=[...document.querySelectorAll("[data-route-stage]")].map(e=>Number(e.dataset.routeStage));if(ids.length!==1||ids[0]!==n)throw Error("Future opponent in map");closeModal();}}
           }
         }
         v134RouteView("map");
         screen="free";const free=document.createElement("template");free.innerHTML=campaign();if(free.content.querySelectorAll(".celestialChapters .rival").length!==model.completed+1)throw Error("Free mode changed");
       } finally {pr12State().stage=stage;screen=previous;closeModal();render();}
     });
     if(i===34)await checkFinalDeckPreparation(p);
   }
   // Approved V4 dashboard, live data and original celestial backdrop.
   await p.getByRole("button",{name:"Accueil",exact:true}).click();
   await p.locator(".astral-dashboard").waitFor({state:"visible"});
   assert.ok(!(await p.locator("#astral-home-cover").isVisible()),"Returning home does not reopen cover");
   const home=await p.evaluate(()=>{
     const hero=document.querySelector(".astral-challenge"),cta=hero.querySelector("button.primary");
     return {art:getComputedStyle(document.body).backgroundImage,rounded:parseFloat(getComputedStyle(cta).borderRadius)>100,overflow:document.documentElement.scrollWidth>innerWidth+2,stats:document.querySelector(".ui12stats").textContent,expected:save.wins+" victoires · "+save.losses+" défaites · "+save.stars+" étoiles",nav:getComputedStyle(document.querySelector("#nav")).position,icons:document.querySelectorAll("#nav>button .nav-icon").length,collection:document.querySelector(".astral-count").textContent,owned:totalsRC2().owned};
   });
   assert.ok(home.art.includes("astralis-9.webp")&&home.rounded&&!home.overflow);assert.equal(home.stats,home.expected);assert.equal(home.nav,"fixed");assert.equal(home.icons,4);assert.ok(home.collection.startsWith(String(home.owned)));
   await p.locator(".ui12progress>summary").click();assert.ok(await p.locator(".ui12progress").evaluate(el=>el.open));
   await p.locator(".ui12progress>summary").click();assert.ok(!(await p.locator(".ui12progress").evaluate(el=>el.open)));
   await p.locator("#ui12menu>summary").click();
   await p.locator(".astral-menu-sheet").waitFor({state:"visible"});
   assert.equal(await p.locator(".astral-menu-grid .nav-icon").count(),await p.locator(".astral-menu-tile").count());
   await p.getByRole("button",{name:"Fermer le menu",exact:true}).click();
   assert.ok(!(await p.locator("#ui12menu").evaluate(el=>el.open)));
   await p.getByRole("button",{name:"Campagne",exact:true}).click();await p.getByRole("heading",{name:"Parcours de campagne"}).waitFor({state:"visible"});
   await p.getByRole("button",{name:"Accueil",exact:true}).click();
   assert.ok(!(await p.locator("#astral-home-cover").isVisible()));
   await p.getByRole("button",{name:"Calendrier et récompenses",exact:true}).click();
   await p.getByRole("heading",{name:"Événements astraux",exact:true}).last().waitFor({state:"visible"});
   assert.ok(await p.locator(".event-row").count()>0);
   await p.locator(".event-row button").first().click();
   await p.locator(".reader-event").waitFor({state:"visible"});
   await p.getByRole("button",{name:"Retour aux événements",exact:true}).click();
   await p.getByRole("button",{name:"Fermer",exact:true}).last().click();
   const lab=await p.evaluate(()=>{
     window.labBackup=JSON.stringify(save);
     save.fusionCreditsV2={...AstralysFusionLab.project(save,fusionOnlineWins()),balance:2};
     const owned=Object.keys(save.owned).filter(id=>save.owned[id]>0&&cards[id]?.type==="monster"&&id!=="CEL_X01");
     if(owned.length<5)throw Error("Not enough starter cards");
     const pair=owned.flatMap(a=>owned.filter(b=>a!==b&&fusePair(a,b).kind==="fusion").map(b=>[a,b]))[0];
     if(!pair)throw Error("No owned fusion pair");
     openV134Lab();
     return {ids:owned.slice(0,5),pair};
   });
   await p.getByRole("button",{name:"5 cartes",exact:true}).click();
   assert.equal(await p.locator(".v134-lab-slot").count(),5);
   const chooseLabCard=async(slot,id)=>{
     await p.locator('[data-lab-pick="'+slot+'"]').click();
     await p.locator(".v134-lab-picker").waitFor({state:"visible"});
     await p.locator('[data-lab-id="'+id+'"]').click();
     assert.equal(await p.locator(".v134-lab-slot").nth(slot).getAttribute("data-lab-selected"),id);
   };
   await p.locator('[data-lab-pick="0"]').click();
   await p.locator(".v134-lab-picker").waitFor({state:"visible"});
   assert.ok(await p.locator(".lab-gallery-card .card img.art").count()>0,"Visual card gallery");
   const gallery=await p.evaluate(()=>[...document.querySelectorAll(".lab-gallery-card")].map(b=>({id:b.dataset.labId,owned:save.owned[b.dataset.labId]>0,art:!!b.querySelector("img.art")?.getAttribute("src")})));
   assert.ok(gallery.length>=5&&gallery.every(x=>x.owned&&x.art),"Only owned cards shown with artwork");
   await p.getByRole("textbox",{name:"Rechercher une carte",exact:true}).fill("aucune carte 123 xyz");
   assert.equal(await p.locator(".lab-gallery-card").count(),0);
   await p.getByRole("textbox",{name:"Rechercher une carte",exact:true}).fill("");
   await p.getByRole("combobox",{name:"Filtrer les cartes par type"}).selectOption("monster");
   assert.ok(await p.locator(".lab-gallery-card").count()>0);
   await p.locator('[data-lab-id="'+lab.ids[0]+'"]').click();
   for(let j=1;j<5;j++)await chooseLabCard(j,lab.ids[j]);
   await p.getByRole("button",{name:"Descendre carte 1",exact:true}).click();
   assert.equal(await p.locator(".v134-lab-slot").nth(0).getAttribute("data-lab-selected"),lab.ids[1]);
   await p.getByRole("button",{name:"Tester la combinaison",exact:true}).click();
   await p.locator(".v134-lab-result").waitFor({state:"visible"});
   assert.equal(await p.locator(".lab-step").count(),4);
   await p.getByRole("button",{name:"2 cartes",exact:true}).click();
   // Clear both slots before selecting an owned pair, avoiding duplicate constraints.
   await p.getByRole("button",{name:"Retirer carte 1",exact:true}).click();
   await p.getByRole("button",{name:"Retirer carte 2",exact:true}).click();
   for(let j=0;j<2;j++)await chooseLabCard(j,lab.pair[j]);
   const single=await p.evaluate(()=>Object.keys(save.owned).find(id=>save.owned[id]===1&&cards[id]?.type==="monster"&&id!=="CEL_X01")||null);
   if(single){
     await p.getByRole("button",{name:"Retirer carte 2",exact:true}).click();
     await chooseLabCard(0,single);
     await p.locator('[data-lab-pick="1"]').click();
     assert.ok(await p.locator('[data-lab-id="'+single+'"]').isDisabled(),"Cannot use a second copy of a singly owned card");
     await p.getByRole("button",{name:"Retour au laboratoire",exact:true}).click();
     await p.getByRole("button",{name:"Retirer carte 1",exact:true}).click();
     for(let j=0;j<2;j++)await chooseLabCard(j,lab.pair[j]);
   }
   await p.getByRole("button",{name:"Tester la combinaison",exact:true}).click();
   await p.locator(".v134-lab-result").waitFor({state:"visible"});
   assert.ok(await p.locator(".v134-lab").getByText("sans plafond",{exact:false}).isVisible());
   assert.ok(await p.locator(".lab-credit-count").isVisible());
   assert.ok(!(await p.locator(".v134-lab-meter").count()));
   const labCheck=await p.evaluate(pair=>{
     const prior=JSON.parse(window.labBackup);
     const ok=save.discovered[key(...pair)]===fusePair(...pair).id&&JSON.stringify(save.owned)===JSON.stringify(prior.owned)&&save.stars===prior.stars&&AstralysFusionLab.validCredit(save.fusionCreditsV2)&&save.fusionCreditsV2.balance<=2;
     save.fusionCreditsV2.balance=0;persist();
     closeModal();go("codex");
     return {ok,result:fusePair(...pair).id,name:cards[fusePair(...pair).id].name};
   },lab.pair);
   assert.ok(labCheck.ok,"Lab discovers a genuine recipe with earned credits while preserving cards and stars");
   await p.getByRole("heading",{name:/Atlas des fusions astrales/}).waitFor({state:"visible"});
   await p.getByRole("textbox",{name:"Rechercher une fusion ou un ingrédient"}).fill(labCheck.name);
   await p.getByRole("combobox",{name:"Nombre d’ingrédients"}).selectOption("2");
   await p.getByText("Réalisables avec ma collection",{exact:true}).click();
   const group=p.locator(".atlas-result").filter({has:p.getByRole("heading",{name:labCheck.name,exact:true})});
   assert.equal(await group.count(),1,"One card per result");
   await group.getByRole("button",{name:"Voir les recettes"}).click();
   await group.getByRole("button",{name:"Reproduire au laboratoire"}).first().click();
   assert.equal(await p.locator(".v134-lab-slot").count(),2);
   await p.getByRole("button",{name:"Tester la combinaison",exact:true}).click();
   await p.locator(".v134-lab-result").waitFor({state:"visible"});
   assert.ok(await p.locator(".v134-lab-result").getByText("aucun crédit utilisé",{exact:false}).isVisible());
   const exhausted=await p.evaluate(()=>{
     const owned=Object.keys(save.owned).filter(id=>save.owned[id]>0&&cards[id]?.type==="monster"&&id!=="CEL_X01");
     const pair=owned.flatMap(a=>owned.filter(b=>a!==b&&fusePair(a,b).kind!=="fusion").map(b=>[a,b]))[0];
     if(!pair)throw Error("No nonfusion pair");
     v134LabSelect(0,"");v134LabSelect(1,"");v134LabSelect(0,pair[0]);v134LabSelect(1,pair[1]);
     return save.fusionCreditsV2.balance===0&&!v134LabTry();
   });
   assert.ok(exhausted);
   assert.ok(await p.getByRole("button",{name:"Tester la combinaison",exact:true}).isDisabled());
   await p.evaluate(()=>{save=JSON.parse(window.labBackup);persist();closeModal();go("home");delete window.labBackup;atlasFilter("query","");atlasFilter("size","all");atlasFilter("owned",false);});
   console.log("PASS "+name+" uncapped credits and atlas: exhaustion, free known replay, grouped discoveries, search, ownership.");
   console.log("PASS "+name+" fusion gallery: images, owned-only cards, filters, exact copies, five slots and reordering.");
   console.log("PASS V4 celestial home "+name+": cover, real crown artwork, dynamic stats, icons, responsive menu and canonical controls.");
   const gen=await p.evaluate(()=>{
     const before=JSON.stringify(save.deck),api=AstralysDeckAnalyzer;
     const cat=Object.fromEntries(Object.entries(cards).map(([id,c])=>[id,{...c,familyId:c.f}]));
     const result=[];
     for(const profile of Object.keys(api.profiles)){
       const deck=api.generate({catalog:cat,owned:save.owned,limit:limitRC2,validate:d=>v131DeckManager.validCards(d,save.owned),recipes:activeRecipes123(),profile,terrainId:"T0"});
       result.push(deck.length===50&&v131DeckManager.validCards(deck,save.owned));
     }
     const pair=celBosses.filter(x=>x.terrain==="T0"),stats={[pair[0].id]:{losses:7},[pair[1].id]:{losses:3}};
     return result.every(Boolean)&&api.unlock(pair,stats,[],"T0").unlocked&&!api.unlock(pair,{[pair[0].id]:{losses:9}},[],"T0").unlocked&&api.unlock(pair,{},[pair[1].id],"T0").unlocked&&before===JSON.stringify(save.deck);
   });
   assert.ok(gen,"Deck generator, unlock thresholds and active-deck preservation");
   const armory=await p.evaluate(async()=>{
     const eq=C11.cards.filter(c=>c.effect==='equip'&&!c.eventCard);
     const eventEq=C11.cards.filter(c=>c.effect==='equip'&&c.eventCard);
     const exclusiveEquipment=eventEq.length===4&&eventEq.every(c=>c.exclusive&&!E11.available({completed:Array.from({length:27},(_,i)=>i)},c));
     const profiles=FAMILIES.map((_,i)=>eq.filter(c=>c.f.includes(i)));
     const balance=profiles.every(a=>a.length===8&&a.reduce((n,c)=>n+c.a,0)===3500&&a.reduce((n,c)=>n+c.d,0)===3500);
     const recipes=equipment30Defs.every(([id,n,f,a,d,rarity,shape,ingredients])=>{const actual=new URL(art(cards[id]),location.href),expected=new URL(`./art/equipment-${id.toLowerCase()}.webp`,location.href);return fusePair(...ingredients).id===id&&actual.origin===expected.origin&&actual.pathname===expected.pathname&&/^[a-f0-9]{12}$/.test(actual.searchParams.get("v")||"");});
     const owned={...save.owned,E0:100,K01:100,EQ29:100};
     const decks=['E0','K01','EQ29'].every(id=>v131DeckManager.validCards(Array(50).fill(id),owned));
     const terrain=C11.cards.filter(c=>c.effect==='terrain').every(c=>c.rarity==='Commune'&&E11.price(c)===5&&E11.available({completed:[]},c));
     const images=await Promise.all(equipment30Defs.map(([id])=>new Promise(resolve=>{const img=new Image();img.onload=()=>{const expected=1024;resolve(img.naturalWidth===expected&&img.naturalHeight===expected);};img.onerror=()=>resolve(false);img.src=art(cards[id]);})));
     return eq.length===30&&exclusiveEquipment&&balance&&recipes&&decks&&terrain&&images.every(Boolean)&&!v131DeckManager.validCards(Array(51).fill('E0'),owned);
   });
   assert.ok(armory,"Balanced armory, free deck composition, recipes and terrain access");
   // Real fusion modal: compare effective power before and after the equipment,
   // including the same terrain modifier on both cards.
   await p.evaluate(()=>{
     const previous={game,screen,selected,fieldTarget,busy};
     try{
       const c=Object.values(cards).find(c=>c.name==='Chevalier d’acier'&&c.type==='monster');
       const gear=cards.E3;
       if(!c||!gear?.f.includes(c.f))throw Error("Equipment preview fixture");
       for(const terrain of [null,'T0','T1']){
         game={p:player([]),e:player([]),turn:1,side:'p',played:false,over:false,terrain};
         game.p.hand=[c.id,gear.id];busy=false;selected=[0,1];fieldTarget='placing';
         const t=terrainStats(c),before=[Math.max(0,c.atk+t.atk),Math.max(0,c.def+t.def)];
         const after=[Math.max(0,c.atk+t.atk+gear.a),Math.max(0,c.def+t.def+gear.d)];
         pickSlot('mon',0);
         const row=document.querySelectorAll('#overlay .fusionanim .card');
         const values=el=>Array.from(el.querySelectorAll('.numbers span'),s=>Number(s.textContent.trim().slice(2)));
         if(row.length!==3||values(row[0]).join()!==before.join()||values(row[2]).join()!==after.join())throw Error("Wrong fusion thumbnail powers on "+terrain);
         if(!document.querySelector('#overlay .details').textContent.includes('ATK '+after[0]+' / DEF '+after[1]))throw Error("Wrong fusion description");
         if(game.p.mon[0]!==null||game.p.hand.length!==2)throw Error("Preview changed duel state");
         closeModal();
       }
     }finally{game=previous.game;screen=previous.screen;selected=previous.selected;fieldTarget=previous.fieldTarget;busy=previous.busy;closeModal();}
   });
   console.log("PASS effective equipment fusion thumbnails on neutral, adverse and favorable terrain.");
   // Shared modal navigation: sticky at top, calls the real return action.
   await p.evaluate(()=>{window.modalBackTest=0;showModal('<h2>Test retour</h2><div style="height:1500px"></div><button onclick="window.modalBackTest++;closeModal()">Retour</button>');});
   const topBack=p.getByRole("button",{name:"Retour en haut",exact:true});
   await topBack.waitFor({state:"visible"});
   await p.evaluate(()=>{document.querySelector("#overlay .modal").scrollTop=900;});
   const sticky=await p.evaluate(()=>{const modal=document.querySelector("#overlay .modal"),bar=modal.querySelector(".modalBackBarV4");return modal.scrollTop>0&&getComputedStyle(bar).position==="sticky"&&bar.getBoundingClientRect().top>=modal.getBoundingClientRect().top-1&&bar.getBoundingClientRect().top<modal.getBoundingClientRect().top+30;});
   assert.ok(sticky,"Return remains at the top after scrolling");
   await topBack.click();assert.equal(await p.evaluate(()=>window.modalBackTest),1);
   await p.evaluate(()=>showModal('<h2>Confirmation</h2><button class="primary" onclick="window.modalBackTest++">Continuer</button>'));
   assert.equal(await topBack.count(),0,"No invented exit for mandatory steps");
   await p.evaluate(()=>closeModal());
   await p.evaluate(()=>openV131Decks());
   await topBack.waitFor({state:"visible"});
   await topBack.click();
   assert.equal(await topBack.count(),0);
   await p.evaluate(()=>openV131Decks());
   await p.getByRole("button",{name:"Création automatique",exact:true}).click();
   await p.locator("#forgeDecks").waitFor({state:"visible"});
   assert.equal(await p.locator("#forgeDecks input[type=range]").count(),3);
   await p.evaluate(()=>{const el=document.getElementById("forgeSlider0");el.value="40";el.dispatchEvent(new Event("input",{bubbles:true}));});
   assert.equal(await p.locator("#forgeValue0").textContent(),"80 %");
   assert.equal(await p.locator("#forgeCount0").textContent(),"40 cartes");
   assert.equal(await p.locator("#forgeValue1").textContent(),"0 %");
   assert.equal(await p.locator("#forgeValue2").textContent(),"20 %");
   assert.equal(await p.locator("#autoProfile").inputValue(),"custom");
   // Use a quota already feasible with the real saved deck.
   await p.evaluate(()=>{const n=save.deck.filter(id=>cards[id].type==="monster").length;const el=document.getElementById("forgeSlider2");el.value=String(50-n);el.dispatchEvent(new Event("input",{bubbles:true}));});
   await p.getByRole("button",{name:"Générer mon deck",exact:true}).click();
   await p.getByRole("heading",{name:"Composition du deck"}).waitFor({state:"visible"});
   const tiles=p.locator(".forgeCardGrid [data-forge-card]");
   assert.ok(await tiles.count()>0);
   assert.ok(await tiles.first().locator("img.art").isVisible());
   await tiles.first().getByRole("button",{name:/^Agrandir /}).click();
   await p.getByRole("button",{name:"Retour au deck",exact:true}).click();
   await p.locator(".forgeCardGrid [data-forge-card]").first().getByRole("button",{name:/^Remplacer /}).click();
   await p.getByRole("heading",{name:"Cartes compatibles"}).waitFor({state:"visible"});
   await p.getByRole("button",{name:"Retour au deck",exact:true}).click();
   await p.getByRole("button",{name:"Annuler",exact:true}).click();
   await p.evaluate(()=>closeModal());
   const raw=fixtures.at(-1);
   await p.evaluate(()=>{save.stars+=7;save.c11.stars+=7;persist();});
   const upgraded=await p.evaluate(k=>localStorage.getItem(k),next);
   await p.reload({waitUntil:"domcontentloaded"});await p.waitForFunction(()=>typeof v14StartTrial==="function");
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),next),upgraded);
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),old),raw);
   assert.deepEqual(errors,[]);
   console.log("PASS official "+name+": 36 legacy states automatically copied, exact data/settings preserved, subsequent progression never overwritten, preview/test keys unchanged.");
   await ctx.close();
  }
  // New invited player: guide before joining, navigation, persistence and manual replay.
  const guest=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:"block"});
  const guidePage=await guest.newPage(),guideErrors=[];
  guidePage.on("pageerror",e=>guideErrors.push(String(e)));
  await guidePage.goto(origin+"/astralys-beta/duel/#ABCDEFG",{waitUntil:"domcontentloaded"});
  const guide=guidePage.locator("#duelGuide");
  await guide.waitFor({state:"visible"});
  assert.equal(await guidePage.locator("#code").inputValue(),"ABCDEFG");
  assert.match(await guide.innerText(),/8 000 PV/);
  await guidePage.locator("#duelGuideNext").click();
  assert.match(await guide.innerText(),/Tes cartes/);
  await guidePage.locator("#duelGuidePrev").click();
  assert.match(await guide.innerText(),/Ta mission/);
  for(let i=0;i<5;i++)await guidePage.locator("#duelGuideNext").click();
  assert.match(await guide.innerText(),/À toi de jouer/);
  await guidePage.locator("#duelGuideNext").click();
  await guide.waitFor({state:"hidden"});
  assert.equal(await guidePage.evaluate(()=>localStorage.getItem('astralys.duel.quick-guide.v1.dismissed')),"1");
  await guidePage.reload({waitUntil:"domcontentloaded"});
  assert.equal(await guide.isVisible(),false);
  await guidePage.getByRole("button",{name:"Comment jouer ? · 2 min"}).click();
  await guide.waitFor({state:"visible"});
  await guidePage.setViewportSize({width:844,height:390});
  assert.ok(await guide.evaluate(el=>el.getBoundingClientRect().height<=innerHeight));
  await guidePage.locator("#duelGuideSkip").click();
  await guide.waitFor({state:"hidden"});
  const pullRefresh=await guidePage.evaluate(()=>{
   const style=()=>getComputedStyle(document.documentElement).overscrollBehaviorY;
   const lobby=style();
   document.body.classList.add("duel-live");
   const arena=style();
   document.body.classList.remove("duel-live");
   return {lobby,arena};
  });
  assert.deepEqual(pullRefresh,{lobby:"auto",arena:"contain"});
  assert.deepEqual(guideErrors,[]);
  await guest.close();
  console.log("PASS invited-player quick guide, navigation, opt-out, manual replay and landscape.");
  const offline=await browser.newContext(),p=await offline.newPage(),errors=[];p.on("pageerror",e=>errors.push(String(e)));
  await p.goto(origin+"/astralys-beta/",{waitUntil:"domcontentloaded"});
  await p.evaluate(()=>navigator.serviceWorker.ready);
  await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
  const names=await p.evaluate(()=>caches.keys());
  const releaseCache="astralys-beta-local-v18-official-classic-art-hd-55-final";
  assert.ok(!names.includes("astralys-beta-local-v18-official-classic-art-hd-55"),"Clean up interim final artwork cache");
  assert.ok(!names.includes("astralys-beta-local-v18-official-classic-art-hd-22"));
  assert.ok(!names.includes("astralys-beta-local-v18-official-classic-art-hd-12"));
  assert.ok(!names.includes("astralys-beta-local-v18-official-classic-art-hd-11"));
  assert.ok(!names.includes("astralys-beta-local-v18-official-classic-art-hd-10"));
  assert.ok(!names.includes("astralys-beta-local-v18-official-classic-art-hd-9"));
  assert.ok(!names.includes("astralys-beta-local-v18-official-classic-art-hd-8"));
  assert.ok(!names.includes("astralys-beta-local-v18-official-classic-art-hd-7"));
  assert.ok(!names.includes("astralys-beta-local-v18-official-classic-art-hd-6"));
  assert.ok(!names.includes("astralys-beta-local-v18-official-classic-art-hd-5"));
  assert.ok(!names.includes("astralys-beta-local-v18-official-classic-art-hd-4"));
  assert.ok(!names.includes("astralys-beta-local-v18-official-classic-art-hd-3"));
  assert.ok(!names.includes("astralys-beta-local-v18-official-classic-art-hd-2"));
  assert.ok(!names.includes("astralys-beta-local-v18-official-classic-art-hd-1"));
  assert.ok(!names.includes("astralys-beta-local-v18-official-celestial-art-hd-1"));
  assert.ok(!names.includes("astralys-beta-local-v18-official-fusion-gallery-1"));
  assert.ok(!names.includes("astralys-beta-local-v18-official-fusion-credits-1"));
  assert.ok(!names.includes("astralys-beta-local-v18-official-fusion-atlas-1"));
  assert.ok(!names.includes("astralys-beta-local-v18-official-fusion-lab-five-1"));
  assert.ok(!names.includes("astralys-beta-local-v18-official-astral-events-1"));
  assert.ok(!names.includes("astralys-beta-local-v18-official-fusion-frames-1"));
  const eventAssets=await p.evaluate(async(name)=>{const cache=await caches.open(name);return Promise.all(Array.from({length:15},(_,i)=>cache.match(new URL("./art/EV"+String(i+1).padStart(2,"0")+".webp",location.href)))).then(files=>files.every(Boolean));},releaseCache);
  assert.ok(eventAssets,"All 15 event illustrations are cached");
  const celestialHD=await p.evaluate(async(name)=>{
   const cache=await caches.open(name),paths=Array.from({length:8},(_,i)=>"CEL_M"+String(i+1).padStart(2,"0")+".webp").concat("z83.webp","CEL_X02.webp");
   return Promise.all(paths.map(async path=>{
    const response=await cache.match(new URL("./celestial/cards/"+path,location.href));
    if(!response)return {path,ok:false};
    const image=await createImageBitmap(await response.blob()),w=image.width,h=image.height;image.close();
    return {path,w,h,ok:Math.min(w,h)>=768};
   }));
  },releaseCache);
  assert.ok(celestialHD.every(x=>x.ok),JSON.stringify(celestialHD));
  console.log("PASS celestial HD artworks: "+JSON.stringify(celestialHD));
  const classicHD=await p.evaluate(async({name,paths})=>{
   const cache=await caches.open(name);
   return Promise.all(paths.map(async path=>{
    const response=await cache.match(new URL("./"+path,location.href));
    if(!response)return {path,ok:false};
    const image=await createImageBitmap(await response.blob()),w=image.width,h=image.height;image.close();
    return {path,w,h,ok:Math.min(w,h)>=768};
   }));
  },{name:releaseCache,paths:["art/75be996856ed8f23345128c0.webp", "art/b842079abf7f6a6c7789e1ee.webp", "art/c3e2a9f2aa9487f5b3c8d08b.webp", "art/94da98766e807a2ed8fd5b90.webp", "art/8d568ca0bc3932ae1f51eaa8.webp", "art/5d5ab6f32d1f8cf6c3817414.webp", "art/a1c102dd17041e8b30909a89.webp", "art/7e1ded987e25579f4f047c09.webp", "art/27e9b6b106e23fac9f5b0156.webp", "art/bda99bb62331ac2a2ccccd71.webp", "art/4326deb2ec4d8b171f32a036.webp", "art/d22ed603384a94d64b2d6694.webp", "art/c9ebda0d6fc475c34f721a36.webp", "art/dcddabdad959f042c3518352.webp", "art/34f6224d380ecf97c2ea9f8c.webp", "art/4818cff79fa4070d0580fe69.webp", "art/79259ef753df6bd13de61886.webp", "art/d7c3d7653a154f7eb5748fba.webp", "art/13b5ef313edf1e3e933ced2f.webp", "art/c0c4aa17137e0e187bd38946.webp", "art/8b30be2cabb0537de800fd06.webp", "art/721d8a35e16f17e1568f8c62.webp", "art/09c87a4df850c6295abd98a0.webp", "art/0ad9272d93806c242f1280ba.webp", "art/e8abf4e6f710e10611f13067.webp", "art/49af249f17a74dd674f4d43a.webp", "art/4b4d1b126c32e1e7c6b95c80.webp", "art/560cd8f477edf1c133209740.webp", "art/61de0d16436c1af2a3442b27.webp", "art/835a1febfcff4d9324a26f35.webp", "art/d8856de9c8c3530ed32e0d31.webp", "art/28551839a673f106729117fd.webp", "art/6bf486cdf7d8ed1c4ec827e0.webp", "art/69b762892d423f3fb1105dab.webp", "art/df71057aef28d50cd64ce947.webp", "art/f0f0e5374e1c5da2132d5262.webp", "art/1372d9ed88d7781a7156f4bd.webp", "art/35ec027d233ff7d4a23e8024.webp", "art/9305ff86ed177503d7990db3.webp", "art/f3d41fc0426c6903ca08c35c.webp", "art/c2bc92b1a37f213901564928.webp", "art/a328b0a88887c57953026dd5.webp", "art/2c12b6a576ed3326da963203.webp", "art/34a4cc88247c057685d6fd9e.webp", "art/39fc47f1fa7b59a961b07cb7.webp", "art/d80a07589576ef4f14932616.webp", "art/c85b8f37465c1b5fd933a3db.webp", "art/1f339ccf7a28a94f660f692a.webp", "art/247bf5f9122cf48191a11498.webp", "art/556c546de55b02f9fc6392d0.webp", "art/fa1682cbd942b7196476d763.webp", "art/5c16b1645ebd6e33363f1124.webp", "art/1ad841405609609e5c15b490.webp", "art/92ffd702ed3decc0fe07684d.webp", "art/0e9c0da0a1f1e2cfa0ed064b.webp", "art/ed28e81b7897bbe478df1b11.webp", "art/6368d92861b4941faef35357.webp", "art/5750145a9566fb9a66f9ca4d.webp", "art/7a107f902334a087ed518a8a.webp", "art/a446467968238e6808137a55.webp", "art/287df8e990baa2a07fc2f69b.webp", "art/5c24846d27f91119d66da5ca.webp", "art/51635556b267aa9b2780eda9.webp", "art/0720b879972eae288a3f260f.webp", "art/a5c67e9881f64003cf8e7541.webp", "art/db79deb3a18fa1c8e71bd025.webp", "art/9f1619165b26be6f59e0505e.webp", "art/b449190b3dcb413621061995.webp", "art/95163a45b12a73ff01b05fcc.webp", "art/09c0cb931f18ddf98908d79d.webp", "art/5e65ea709a361fdfe4f4a441.webp", "art/94c7de22699e7a690f3f9832.webp", "art/3505dc0c0429d4333a810f89.webp", "art/74ae7e64867224a41ca35dff.webp", "art/45fe0c0d7f3154c73e15d72d.webp", "art/6c2d8334e6d86fa9f45c9618.webp", "art/2c5df00e416eb9dd8fce4771.webp", "art/c581dcb291f7aabd1f423122.webp", "art/505eaee24b0407add1a5ca7e.webp", "art/e842b6ad244301fafeb6289b.webp", "art/be5fc969415d00153e43ac38.webp", "art/39f4b7eb7a44c77566bc0200.webp", "art/4b0533a89788d69803d6e383.webp", "art/836e30a4eabf7d2d509cdbca.webp", "art/072c686197ab5b6e76ca7c6e.webp", "art/b0df2a553ebd093ca3134f34.webp", "art/304743eeff64bde5cd1388cb.webp", "art/2938dbe03943e1042d286b40.webp", "art/554e0314cbacd7f862ed011c.webp", "art/aae00b9adfc13490d777061d.webp", "art/95ef642858a4fc150828c34f.webp", "art/896d745daa977188b38b375e.webp", "art/c474474bf20aceb482bfbb7c.webp", "art/8e2e718683cc628815e027c6.webp", "art/0bcb22d6e6dba6406b12801d.webp", "art/7372fdfcb2fd7a4de887060a.webp", "art/087d3abf758e4fcbf339592f.webp", "art/242236f510351ef77772241e.webp", "art/fe778b3a517af95275af1639.webp", "art/0662b78068233b6f6e761be1.webp", "art/34500d6100bcfb529acbe71c.webp", "art/ccd43c4aa1c70da401950fbd.webp", "art/7c4363a4b2666ef1f7c0848d.webp", "art/9330002a3d170ee8bf5a6c0b.webp", "art/13517d1295c612b95b696eff.webp", "art/e651d6d95f3c3b1addcbc0f5.webp", "art/590017ff341c0d7934df6028.webp", "art/8effe5eb877ea46bf4ef97d3.webp", "art/641f2ec90c4e6f07f83ff3c9.webp", "art/877d27920e1bddf3bd4a036e.webp", "art/c691fe943cb37ec4ea12454b.webp", "art/3e57775991c79c10ce10d23c.webp", "art/4f5b67f28cb9ca6684af0f38.webp", "art/038c17de70a59aa3576cecfc.webp", "art/35c4aea7da272bdae0919ac6.webp", "art/4486fe0da9a853262e270327.webp", "art/77b42bbf6f96ced25aa93fa1.webp", "art/4f7bdd6eac109f011137eb55.webp", "art/ddf240c9b46195eb1b3d282f.webp", "art/43a39f49de4c1182df1da2db.webp", "art/c7a9cca669589cef40be36e8.webp", "art/ab5656727d45b237ed5d498e.webp", "art/82e961c8949c14e3eb1edc5c.webp", "art/2221758f4b4be298a28a40c8.webp", "art/d11b8f64923eca7b2c75a4e2.webp", "art/cafc607342b22c22d151dcc8.webp", "art/0c093427ffa1a56aef859c6c.webp", "art/3d97fdc403d09b0333c4027a.webp", "art/ad4e7413e2bb2bc43a7118a9.webp", "art/cb9ef2e782ad43b66a865e21.webp", "art/a5381b823d9b97172328fafd.webp", "art/f0ed83871b0c30afc24d747c.webp", "art/4dbe28501d086d7ef106933a.webp", "art/9f796e1c4f2b6fe7b27bc591.webp", "art/56b39334528aaea65f929938.webp", "art/345dd609c58c953424c6eb7b.webp", "art/ba5f232219351da35d004620.webp", "art/bf1c5211d4eb631405f07057.webp", "art/83b3cdeeb25bd6b7636ebbff.webp", "art/97912830c0e2a8e65434921a.webp", "art/544757abafb93380eaf1eb73.webp", "art/37d0e2b7f2e2ba14d5bbb1d0.webp", "art/eda3cff300ee07730086b241.webp", "art/aa5905b9c7d877e31fa8e76d.webp", "art/a5653551dbd967498ba95df4.webp", "art/6374d6af9cd6a6f7f4f5f016.webp", "art/abe41bd77db0186acebc9fdc.webp", "art/048ff792d65f976aa83e952e.webp", "art/92c615f1bfa715fc6d736889.webp", "art/706848106ded8603e7180cb0.webp", "art/5f50cb0e1ddcdd807d015853.webp", "art/f0d3516dc371679a709087a1.webp", "art/a58257c17c3646e3c1beed40.webp", "art/5adba77a487f6d57cb67986b.webp", "art/70c59f6f569ec1d554b8f0af.webp", "art/7a011968f8009cd6421153ed.webp", "art/3a7c62471060492a74ef1590.webp", "art/f6e865430bfa766504471269.webp", "art/553bda4a0f6428f681b5cee6.webp", "art/1373172bff2ea155ebd43f13.webp", "art/5995c872e525461eedbe64cc.webp", "art/59b25329cbc06d977ae19e63.webp", "art/9b8108ee27556cf2f5bedf09.webp", "art/d7bf11cf231d632924d593da.webp", "art/809fa6dfcbb26d17e30eeb36.webp", "art/e415371c6ce941de413effa7.webp", "art/675af81bed4df475a93d30c8.webp", "art/f5aad4f36ed53cc8e5925d8f.webp", "art/b3e7309401c109f74b495a7a.webp", "art/f84b6a6374922f08c45ff882.webp", "art/791741c9dda4b741028f78b0.webp", "art/8843c34c77ed1b114853d6c4.webp", "art/3951f7ecaa5bb3cdf5568186.webp", "art/f10e5008ec1c1beb5087a2dd.webp", "art/b9ead9c502d8a3eee7b100a4.webp", "art/26d95c81d507c5b6cf7fd32e.webp", "art/a3f4f7bc85f3c5a3da18e6ea.webp", "art/ea8885f73b7da326d444a4b0.webp", "art/afe3a8d751b71665357cce08.webp", "art/1a72b912536e85eb0af34d88.webp", "art/6b81b8c7e3cd7eeb2ed7e481.webp", "art/90fcce68f67e7ca960482fcf.webp", "art/43b60a3f49abc80fb9d86091.webp", "art/eb5da9abb8c2889328f858b1.webp", "art/d6d99b008229a68e47d18fdd.webp", "art/7b5fab2cfbc5eddcf16e1666.webp", "art/3f3077f7efab7dd73fd95765.webp", "art/a819b5a114a135d75e7a50ba.webp", "art/7c2971a4b530ff04219485d9.webp", "art/4f4773ed6b9536aa16e341cc.webp", "art/012b4be8762b2cfec7a69c52.webp", "art/c798025f5c4a7fcc027926d5.webp", "art/ac1ffa38dc036e626e301a76.webp", "art/2d089e2ad9f516b3144b3ad4.webp", "art/bf1e72df2343bb8deec549a0.webp", "art/ba13c43bbdab7f5758adacc3.webp", "art/edafa5dd24a392a939ecc95d.webp", "art/51a2e15ef76b750b86d0a876.webp", "art/b48ef84ff9ba2d0039f69af7.webp", "art/008290cbe239a3db634adfdd.webp", "art/42ba5714852a05b71bba909f.webp", "art/719d588713b4edb3eb20a1c1.webp", "art/8abd6bf10704f09334e89bb1.webp", "art/b2410c7f04d0bfbb030f7df5.webp", "art/fb8634186c8ad00089f7fc90.webp", "art/a4a5d46b005fce325ccfd1c9.webp", "art/3ed7d0d519f4f23ac3860fd6.webp", "art/6791cc843eb6ed641cf8d118.webp", "art/a546c674121a5928ed813853.webp", "art/8812533f49f7798d44e1629e.webp", "art/97a17a6641da14951222069d.webp", "art/51536312919b604ccd7aa826.webp", "art/bd5fb6575e61366c2c512905.webp", "art/9cd5220170d42710a76db1e3.webp", "art/fa544587d1089f7ce5417764.webp", "art/5565e8055b5ffafe9a4c0441.webp", "art/2567f74161a78da69cf030b5.webp", "art/2ee310ff870f76f091e0da9d.webp", "art/6d909609c8be1ba4f138ed70.webp", "art/5fe6c730d6e674917dfa949d.webp", "art/ab4639fa7f350e845e537bf8.webp", "art/1d0cb428c612e55b241b97ae.webp", "art/8234e80aeb28661c46bb3ae8.webp", "art/5fe8152601cb1ef770f9d6bd.webp", "art/7b7f29491db31dca4433443c.webp", "art/86807603fef3bb0f8690c94d.webp", "art/79080c9ec482aac75d32d2ab.webp", "art/0f8e7183b8867af79a750a02.webp", "art/28fd91262598f2b8e9c5d047.webp", "art/c09813dba7e00061514cd036.webp", "art/ccb2037b1efdd1bd9e4a7652.webp", "art/cf60017b3f40b28efa6aeeb2.webp", "art/0d30231f91ca8d4dd1193de1.webp", "art/7e7ff17a6225075d6f6836ff.webp", "art/94c84355eb2ab3bf40b9b992.webp", "art/a7a5545b4233aea11e997561.webp", "art/1e44159ac8e88d26de091c2b.webp", "art/ff0fe6fb7a291ec74e92238d.webp", "art/bb252d1aa559d5f1d33a300e.webp", "art/fc91fb8468c979f325cf5072.webp", "art/47f38657fbf226df0a23c772.webp", "art/f47a61e78313cb28eac04944.webp", "art/91deb0bbee3a39042a4a11b5.webp", "art/19bae43840e158b20b7cf506.webp", "art/86ee5fdf3a688ead1da3a416.webp", "art/a02bb60c3f552f96698ab1d9.webp", "art/9fea98d37cc45b6f012b9940.webp", "art/07cd2faa4e7448a18a608a0b.webp", "art/773c80ae73e2f1f0739d8ea4.webp", "art/a67ff5763e3cedcc8129d565.webp", "art/16ae47eb8b6f280879e30512.webp", "art/db0980a6697107b866016a79.webp", "art/4c80abb353beacb477ba0949.webp", "art/067ae3870f1d7a98aa6e98ef.webp", "art/c7d77e4091153a224412c7d0.webp", "art/065ea616be0e5eabd3f02bb8.webp", "art/cbf1cb66986e9ea1b020751a.webp", "art/77a5b581ee9c8bc7cdbb802b.webp", "art/54bc565ab4e396aeca48f941.webp", "art/551e443211cd1160b64ab207.webp", "art/d7e38509f481f48da4aa03b9.webp", "art/24cc5eb8fab069c56b0de59f.webp", "art/62131c4a61cd3208db71a9a8.webp", "art/44012577f49477265ba13a13.webp", "art/59008b9805e670ed0e5c9c9d.webp", "art/1ab3e635c3af473df101ef77.webp", "art/24075a1d41dcc0c246b1c335.webp", "art/0028ffc04d8a9b5678bf82f2.webp", "art/6285c45b8036ec4c1541dd99.webp", "art/cd6c8a3eea2a88a13b0e5800.webp", "art/c48a453c413516ab24ab2150.webp", "art/cafbdbf5954a3386ca2ebda6.webp", "art/d68f210459a80969c0b4bb27.webp", "art/bca343684111589f9649574b.webp", "art/4bc5accadb6c9b0be38c3956.webp", "art/f46485c67834388f8cc01580.webp", "art/dc4aed12b9abea5c39b281e4.webp", "art/e5dccfffd3042dc3ff3884db.webp", "art/f1af63ba36b72a22dc13279c.webp", "art/453eb83e191ea0b0a5facf51.webp", "art/28a4dfa2d09e4f0fd9c9f8d2.webp", "art/c66f31a7dcf0a1d59ede4848.webp", "art/142994165e7ed9bcf10fc526.webp", "art/ae60a6ef305e35e81c11893a.webp", "art/38c12b6acc1bb891947c1762.webp", "art/27792bc509d807747b298642.webp", "art/ed92ff2be93a3fd2551bbd6f.webp", "art/a337f93fd10a9d603bf331d4.webp", "art/418c535f460ff4ac289217ee.webp", "art/bb30f33cbd6bbdcfaf4adc87.webp", "art/57532553b5c8f2dbe99449e4.webp", "art/e67ee0a336bdba50f041292d.webp", "art/f327b6e11838cbf6ff0e4546.webp", "art/34e1b271e7861acecbb1580d.webp", "art/5dc2059336701c2f8221886b.webp", "art/ef119e59be5db7770d354941.webp", "art/b8ce315caab2a51f564d6968.webp", "art/ae626383864b0f5552bed7db.webp", "art/19f70ee5fd7951b0a317355a.webp", "art/36645b9db8fdd56314153e6e.webp", "art/b70e42a40e652110cb94f105.webp", "art/8952defbeba82cd5ee0ea0eb.webp", "art/e50360852f67b588c023d8d3.webp", "art/0b6e9a1a778532cd959bcd84.webp", "art/e67acd240ea9277a9a37dd8a.webp", "art/cfa1cf1d6a3fa9a765af03a7.webp", "art/7f52a2ac3c60689db99026cb.webp", "art/01f742bb8885ecab9b0125b2.webp", "art/db7ddc3bc580dab5c227a967.webp", "art/412eaa46c9729c375038fcf8.webp", "art/04173cf1f3acbddd9a878e3b.webp", "art/874d0b3f6d8db61315134b7e.webp", "art/c7040e4de92cec328a635392.webp", "art/2343981dc73c66e46361077b.webp", "art/5af620d7ed430d0295e268b6.webp", "art/59f54c14c656ed2b1d693692.webp", "art/f468d5e65798c9118e4771f0.webp", "art/5b3fac79f49c42c05a6bfbf7.webp", "art/66610de31257af1ff775204b.webp", "art/c533fee275a0ca8ad58f746f.webp", "art/50157337dbd1382fb60c5079.webp", "art/b6b985870da84b5398564275.webp", "art/7527bf5c8156c8a17c08bb4c.webp", "art/0645e1d192b4cfd52cf02fcc.webp", "art/ef338e0b4cb6aae28357b476.webp", "art/17bd7616c4168c8884b5e6bb.webp", "art/b34138b384fe598e23f86ce4.webp", "art/fb49bdfdf0fe3380881f083f.webp", "art/acd126397d6060dd2d65f4b1.webp", "art/c2ad8c1247716ba982f806e7.webp", "art/16028e7c8cd4b1ad42e20794.webp", "art/9c7e186677fc7a73c614fce9.webp", "art/e798a0a60951bee422870cc2.webp", "art/f2bb94aec007de04c711ccd4.webp", "art/1c681123e4efad1373f4a539.webp", "art/b4302a026b688e12f1602b40.webp", "art/969ffddafffe07e723588a1d.webp", "art/d0327e917f21b77410333df6.webp", "art/1af50c8e915ae1adb1988910.webp", "art/c12a8ab5145cdd54c560ea27.webp", "art/5967f3e31d1504ec6d0e3ccd.webp", "art/6e4ac0da3a8986b4ed946652.webp", "art/dc20b2d27566b8fdc2c68ed5.webp", "art/efd454af7ba4188b42f9e534.webp", "art/1d362b415e19de772335b154.webp", "art/0ccb8c6d0fccca3eb158520e.webp", "art/5ff12f2d53e1c18a30552cb4.webp", "art/902e1bf16cab145495eefed2.webp", "art/319aa01253907c929db7054b.webp", "art/2ad7cee8199ef8031b4144fc.webp", "art/cb060a15303231065b39b37c.webp", "art/112333e38ac63e71ad2352c6.webp", "art/ec25945dbbdfdbcef8c275df.webp", "art/2b67a79926546c9793a392dc.webp", "art/e19098f13a0bd4488e2dcdf5.webp", "art/3507c2050537acadcffda5a9.webp", "art/bef7ee05c030e0e60dbb38e1.webp", "art/a378781a077cdfbbafce3a78.webp", "art/0606819f10d823e1049cd993.webp", "art/a124eabe491d4563d3f7a92e.webp", "art/31d4dd0e889e45b156c35ee6.webp", "art/21d4e83bec99ec98373744e1.webp", "art/31d8b5adb3effaa8d393db41.webp", "art/c36ca26a538c508cd24768c5.webp", "art/e6b4c56d4ea54a5250b138c7.webp", "art/5cb14818d948f968eb806b20.webp", "art/68b84768c5113425c86d9d9d.webp", "art/7741220a3e9608acd5743394.webp", "art/5a59256fd978031f378372e5.webp", "art/22b6fe013173a828e08f6234.webp", "art/583829bc00c59995091788ee.webp", "art/3b8a78d3eb36e43cc73ff46b.webp", "art/1cc4116a91c18c28a7e461f2.webp", "art/18f538bb1c29bf7f06c5320c.webp", "art/e01a4bc9a9254dfb71a0111d.webp", "art/77c3afde3136b7f657113b08.webp", "art/6746a9719e9abf2fc04a909c.webp", "art/a026487d7944af967e60e349.webp", "art/0ef6c678e17fde54930e1c25.webp", "art/3add30164441574496d59ce6.webp", "art/00c4a1ef00aef0884686b912.webp", "art/915a9388c64c604b154b0a4a.webp", "art/2a850ab8ce8a5a8eece37a7a.webp", "art/2de67df7a97ea4f76ff9fd41.webp", "art/e2efb7409d63f6efd7e6e2df.webp", "art/b2236fc5fd29d0a2da541e9d.webp", "art/aad048a707df99a64e88f917.webp", "art/90212610cf343a414ee310a3.webp", "art/23533e994a7325f1cf05b1ba.webp", "art/551c2912c110ccd5083ee041.webp", "art/f75e2a9b6cee2ef8eafe2d0c.webp", "art/6ff3457d7a2b238a4f109dfa.webp", "art/cbdfc96536c4a32acba43f24.webp", "art/22ea2dae6178c9c8c6fa19d2.webp", "art/aa3a5491be533f3964394cd5.webp", "art/730cbf380971fd97a8447dde.webp", "art/1651f90749f83284639654e1.webp", "art/868d023b612dbb08a1bd275d.webp", "art/01052a45256228a77376807c.webp", "art/ee045356675c3e51706e917f.webp", "art/d5ba0225fb020d2431ca9486.webp", "art/1c9df657570a6776150a1f67.webp", "art/e76079a6d56c4b585a56be54.webp", "art/be4a5fba439e40a8ffc56c4d.webp", "art/00382cf0425d0f22092ae7d6.webp", "art/9b9bb57e4f5aae3965fec647.webp", "art/dd0025a7c98ad2a2468f0a4a.webp", "art/0f417f6f7bc3a349fa535b14.webp", "art/502c06683b733122ba89654b.webp", "art/8fd04d5ae25c776659890b76.webp", "art/c1584420297dd47beb950179.webp", "art/e7cd638a7f542f5c1b730a02.webp", "art/eea88ed9655ee5c07583d6ba.webp", "art/8caa5e02d2b32f98ccec0028.webp", "art/bc9ddec55d7b37a8ac8de082.webp", "art/1eba944c7c773dc979264557.webp", "art/671e820cbf4cbe46707f6bed.webp", "art/f80a49afe378613fce72d4f5.webp", "art/3711c19534cb1b439b31817b.webp", "art/15bcb23f2e5d162f910db6ff.webp", "art/4a092658612215e49e4dbf6a.webp", "art/75ec4311ea5db57ba3b02955.webp", "art/db51f411bc67340a637d3d83.webp", "art/abf8f4ae966227c3f7a6650e.webp", "art/45c598256aec349f6392e62d.webp", "art/5b19d0fb533f6d05a6fe090d.webp", "art/651b4c98145f414977688e0b.webp", "art/33e4383e59db3a8a6723a4a9.webp", "art/c9794869500afc6f484df64d.webp", "art/cf8fcb6d39dbe0e41eef0fbf.webp", "art/9d20bff117e98d59889e7fc4.webp", "art/9853ef83405f42449b9e6083.webp", "art/1c2ad7818640c04af90de555.webp", "art/2f280c34dcfa04f4e531ab37.webp", "art/4a0a9ab17a5a71361a9b530a.webp", "art/e1f23ed62c582b0f0fc14320.webp", "art/b4bc25fc865bb7ffd12899e5.webp", "art/597cbb1ab628fdee2b11488c.webp", "art/10792bc10fb1e93323066632.webp", "art/bcda8130e7450a0c1a8c0ea7.webp", "art/b836b252855ef1a37f47ace1.webp", "art/b0ad58dda3f41e4c77935b15.webp", "art/1cf7e6fa53a1787a34f5443f.webp", "art/da35594d582439ab093e3127.webp", "art/228f106cb883d170d7c673b6.webp", "art/379fab7ec83d2c061106bba6.webp", "art/8f3c429f746fb8f973d2a429.webp", "art/84e50970593e6a1261197100.webp", "art/bc7b04ccfca55013548de63a.webp", "art/4da0697f66f24b9c74a9e4ac.webp", "art/4e5986dbd11cbbb5d6baf57a.webp", "art/7469563ac73b1a80c51594af.webp", "art/4d5f439fd6b045ce4a027a44.webp", "art/08dd3eb38329e7bbc27618e8.webp", "art/2f383d17822389979c0ac93b.webp", "art/7568591be2ffe392642ded5e.webp", "art/efa9474ade1e298a9abc94aa.webp", "art/430c91606f701f8380c65780.webp", "art/0a02e915f528df848816ba36.webp", "art/be74d8489dcd59db2c47cecd.webp", "art/61ada8bb1c87ca8cd3137d86.webp", "art/b0502dad4034b1287d2dfc19.webp", "art/91375cd8480b61eac951d97d.webp", "art/6e2e646459708ef995356deb.webp", "art/ac337ebd93b82ced3fcc5fc8.webp", "art/b70bdceea33535b15e4290c8.webp", "art/dcff610e853dac5c2e24b412.webp", "art/0c0f6ddb89ae586667cf58a8.webp", "art/453c6fa29ce905c208e1c9bb.webp", "art/44fcd74bee709ccb3d8b0576.webp", "art/8d970e632434ad1956fdaf32.webp", "art/5e520f4a912eae964da899a5.webp", "art/9c9196a67e0cd54b5b771c99.webp", "art/59bc536dad7f49bdcd29c159.webp", "art/equipment-eq20.webp", "art/equipment-eq21.webp", "art/equipment-eq22.webp", "art/equipment-eq23.webp", "art/equipment-eq24.webp", "art/equipment-eq25.webp", "art/equipment-eq26.webp", "art/equipment-eq27.webp", "art/equipment-eq28.webp", "art/equipment-eq29.webp", "art/equipment-eq30.webp", "art/ec55cb503a8b15356dbadebd.webp", "art/cae02c8da9560255f18014b4.webp", "art/56823bbb63b2dc2f24ba38b4.webp", "art/fb6763274a2884ae818fc026.webp", "art/108cb924bf15854bcacd8897.webp", "art/4bd35e9d628c809be585d6db.webp", "art/a5d5145f9eecd4c478d54988.webp", "art/b271b65fd16e6bdd38a96551.webp", "art/f1733115055bedd33f0914b2.webp", "art/964f3008ea22b02d3cd92dc9.webp", "art/8a326933f12121e3af961607.webp", "art/f6df468d860ffaf0626625d5.webp", "art/b493e5dea697438bf81c7227.webp", "art/6e2ba7c98cdf6d7ec583da64.webp", "art/885ad3a229ae71b34dd16658.webp", "art/cda62bb6713e924c946aa0f8.webp", "art/56bd8f820b5c750439327eeb.webp", "art/84278aceda3bd301883bc19d.webp", "art/42457050d05cf3f8ebbbaa91.webp", "art/057ca66f6a67d0efc36c8e6b.webp", "art/c3fed4e507f41e66ca924fbd.webp", "art/0a51352121125388285ec402.webp", "art/b4d359ad8ec4ee08507197c5.webp", "art/a24d9e64a7a3b24c476f7d87.webp", "art/67fbe4a13d4b90bb2ae5c91d.webp", "art/7d6955b553b95ffa27605771.webp", "art/6c37071ac2a3cbcb50ef0c30.webp", "art/a6ae4a6b4aafaf0627908cc8.webp", "art/acc034b5ef620b43f0bb7046.webp", "art/028b428b83a1612f7e33ed96.webp", "art/4e1cf9ecacfeb4ae7229d05d.webp", "art/9c8b26c554a1013158fb355d.webp", "art/8eacd1ec201a0c737112bb57.webp", "art/26f2870d8e12735fc62cb91e.webp", "art/01daa80aff8c92c6d80f690e.webp", "art/8d2f176436876f3cdf14656a.webp", "art/9b00c5c205ea6026e7ff279f.webp", "art/SOV_01.webp", "art/SOV_02.webp", "art/SOV_03.webp", "art/SOV_04.webp", "art/SOV_05.webp", "art/EV01.webp", "art/EV02.webp", "art/EV03.webp", "art/EV04.webp", "art/EV05.webp", "art/EV06.webp", "art/EV07.webp", "art/EV08.webp", "art/EV09.webp", "art/EV10.webp", "art/EV11.webp", "art/EV12.webp", "art/EV13.webp", "art/EV14.webp", "art/EV15.webp", "assets/V11X0.webp", "assets/V11E0.webp", "assets/V11H0.webp", "assets/V11X1.webp", "assets/V11E1.webp"]});
  assert.ok(classicHD.every(x=>x.ok),JSON.stringify(classicHD));
  console.log("PASS classic HD artworks: "+JSON.stringify(classicHD));
  // Actual rendered artwork URLs must use the exact bytes cached for this release,
  // and the resolved image must remain available offline under its revision URL.
  await p.context().setOffline(true);
  try{
   const versionedArt=await p.evaluate(async(name)=>{
    const cache=await caches.open(name),ids=["M0_1","N4_2","M4_0","N5_0","N5_4","CEL_M01","CEL_X02","V11X0","V11E0","V11H0","V11X1","V11E1"];
    return Promise.all(ids.map(async id=>{
     const url=new URL(art(cards[id]),location.href),rev=url.searchParams.get("v");
     const canonical=new URL(url);canonical.search="";
     const cached=await cache.match(canonical.href);
     if(!cached||!rev)return {id,ok:false};
     const signature=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",await cached.arrayBuffer())),b=>b.toString(16).padStart(2,"0")).join("").slice(0,12);
     const resp=await fetch(url.href),img=await createImageBitmap(await resp.blob()),w=img.width,h=img.height;img.close();
     return {id,rev,signature,w,h,ok:rev===signature&&Math.min(w,h)>=768};
    }));
   },releaseCache);
   assert.ok(versionedArt.every(x=>x.ok),"Offline versioned HD art: "+JSON.stringify(versionedArt));
   console.log("PASS content-addressed artworks offline: "+JSON.stringify(versionedArt));
  }finally{await p.context().setOffline(false);}
  assert.ok(!names.includes("astralys-beta-local-v18-official-sovereigns-1"),"Clean up previous sovereign cache");
  assert.ok(!names.includes("astralys-beta-local-v18-official-secret-enigmas-1"),"Clean up previous secret enigma cache");
  assert.ok(!names.includes("astralys-beta-local-v18-official-secret-challenges-1"),"Clean up previous secret challenge cache");
  assert.ok(!names.includes("astralys-beta-local-v18-official-tower-ai-1"),"Clean up previous tower AI cache");
  assert.ok(!names.includes("astralys-beta-local-v18-official-postmap-1"),"Clean up previous postgame map cache");
  assert.ok(!names.includes("astralys-beta-local-v18-official-endgame-ramp-1"),"Clean up previous endgame balance cache");
  assert.ok(await p.evaluate(async(name)=>{
   const src=Array.from(document.scripts).find(s=>s.src.includes("/v13/presentation/campaign/trial-ui.js?v="))?.src;
   return !!src && !!(await (await caches.open(name)).match(src));
  },releaseCache),"Versioned postgame interface available offline");
  assert.ok(!names.includes("astralys-beta-local-v18-official-neantor-gift-1"),"Clean up previous victory cache");
  assert.ok(await p.evaluate(async(name)=>!!(await (await caches.open(name)).match(new URL("./assets/share-astralys-qr.png",location.href))),releaseCache),"QR available offline");
  assert.ok(!names.includes("astralys-beta-local-v18-official-neantor-deck-1"),"Clean up previous Néantor release cache");
  assert.ok(names.includes(releaseCache),"The current official cache is installed");
  assert.ok(!names.includes("astralys-beta-local-v18-official-ritual-balance-1"),"Clean up previous ritual balance cache");
  assert.ok(!names.includes("astralys-beta-local-v18-official-card-back-1"),"Clean up previous common back cache");
  assert.ok(!names.includes("astralys-beta-local-v18-official-card-reader-2"),"Clean up previous reader cache");
  assert.ok(await p.evaluate(async cacheName=>{const cache=await caches.open(cacheName);return !!await cache.match(new URL("./assets/card-back-astral.webp",location.href))&&!!await cache.match(new URL("./assets/card-back-astral-horizontal.webp",location.href));},releaseCache),"Both orientations available offline");
  assert.ok(!names.includes("astralys-beta-local-v18-official-card-reader-1"),"Clean up first gold reader cache");
  assert.ok(!names.includes("astralys-beta-local-v18-official-guardian-1"),"Clean up previous card release cache");
  assert.ok(await p.evaluate(async cacheName=>!!(await (await caches.open(cacheName)).match(new URL("./assets/card-reader-gold.webp",location.href))),releaseCache));
  assert.ok(!names.includes("astralys-beta-local-v18-official-3-player-profile-2"));
  assert.ok(await p.evaluate(async cacheName=>!!(await (await caches.open(cacheName)).match(new URL("./celestial/cards/CEL_X02.webp",location.href))),releaseCache));
  assert.ok(!names.includes("astralys-beta-local-v18-official-3-tournament-1"));
  assert.ok(!names.includes("astralys-beta-local-v18-official-3-duel-records-1"));
  assert.ok(!names.includes("astralys-beta-local-v18-official-3-online-power-2"), "Clean up the previous release cache");
  assert.ok(!names.includes("astralys-beta-local-v18-official-3-online-power-1"), "Clean up the previous online power cache");
  assert.ok(!names.includes("astralys-beta-local-v18-official-3-combat-resume-1"), "Clean up the previous duel cache");
  assert.ok(!names.includes("astralys-beta-local-v18-official-3-combat-power-1"), "Clean up the previous combat power cache");
  assert.ok(!names.includes("astralys-beta-local-v18-official-3-market-cart-1"), "Clean up the previous release cache");
  assert.ok(!names.includes("astralys-beta-local-v18-official-3-duel-reprise-1"), "Clean up previous duel recovery cache");
  assert.ok(!names.includes("astralys-beta-local-v18-official-3-campagne-courbe-1"), "Clean up previous campaign balance cache");
  assert.ok(!names.includes("astralys-beta-local-v18-official-3-armurerie-art-1"), "Clean up previous armory illustration cache");
  assert.ok(!names.includes("astralys-beta-local-v18-official-3-fusion-power-31"), "Clean up previous fusion release cache");
  assert.ok(!names.includes("astralys-beta-local-v18-official-3-armurerie-30"), "Clean up previous armory release cache");
  assert.ok(!names.includes("astralys-beta-local-v18-official-3-campaign-reveal"));
  assert.ok(!names.includes("astralys-beta-local-v18-official-3-random-starter"), "Clean up the previous release cache");
  assert.ok(!names.includes("astralys-beta-local-v18-official-3-compact-cinema"));
  assert.ok(!names.includes("astralys-beta-local-v18-official-3-sticky-back"), "Clean up previous release cache");
  assert.ok(!names.includes("astralys-beta-local-v18-official-3-deck-performance-1"));
  assert.ok(!names.includes("astralys-beta-local-v18-official-3-duel-report-1"));
  assert.ok(names.includes(releaseCache), "The current Astralys cache must be active");
  assert.ok(!names.includes("astralys-beta-local-v18-official-3-home-v4-1"), "Clean up previous home release cache");
  assert.ok(!names.includes("astralys-beta-local-v18-official-3-duel-online-3"), "Clean up the superseded release cache");
  assert.ok(!names.includes("astralys-beta-local-v18-official-3-duel-online-guide-2"), "Clean up the previous guide release cache");
  assert.ok(!names.includes("astralys-beta-local-v18-official-3-crown-fragments-effects"), "Clean up the previous crown release cache");
  const duelAssets=await p.evaluate(async(name)=>{
   const cache=await caches.open(name),base=new URL("./duel/",location.href);
   return Promise.all(["index.html","client.js?v=profile1","deck-source.js?v=online2","../v13/domain/ai/deck-balance.js?v=starter1","touch.js?v=online1","guide.js?v=2","power-view.js?v=2","arena-view.js?v=power1","arena.css?v=3","cinematics.js?v=3"]
    .map(async(file)=>[file,Boolean(await cache.match(new URL(file,base)))]));
  },releaseCache);
  for(const [file,hasFile] of duelAssets) assert.ok(hasFile, "Current lobby asset missing from precache: "+file);
  const gearAssets=await p.evaluate(async(name)=>{const cache=await caches.open(name);return Promise.all(Array.from({length:11},(_,i)=>`./art/equipment-eq${20+i}.webp`).map(async(file)=>[file,Boolean(await cache.match(new URL(file,location.href)))]));},releaseCache);
  for(const [file,present] of gearAssets) assert.ok(present,"Equipment illustration missing from precache: "+file);
  const starterReport=await p.evaluate(()=>{const seen=new Set(),power=deck=>deck.filter(id=>cards[id].type==="monster").reduce((v,id)=>[v[0]+cards[id].atk,v[1]+cards[id].def],[0,0]);const base=power(starter());let max=0;for(let i=0;i<300;i++){const s=fresh(),d=s.deck;seen.add(d.slice().sort().join("|"));if(d.length!==50||!d.every(id=>cards[id]&&s.owned[id]===d.filter(x=>x===id).length&&s.owned[id]<=3)||d.filter(id=>cards[id].type==="monster"&&cards[id].tier===0).length!==27||d.filter(id=>cards[id].type==="monster"&&cards[id].tier===1).length!==13)return false;const v=power(d);max=Math.max(max,Math.abs(v[0]/base[0]-1),Math.abs(v[1]/base[1]-1));}return seen.size===300&&max<.04;});
  assert.ok(starterReport,"Random starter deck diversity, quotas, ownership and comparable ATK/DEF");
  await p.locator("#astral-home-cover button").click();
  assert.ok(!(await p.locator("#astral-home-cover").isVisible()));
  const tile = p.getByRole('button',{name:'Duel libre',exact:true}).first();
  await tile.click();
  const link=p.getByRole('button',{name:'Multijoueur en ligne',exact:true});
  await link.waitFor({state:'visible'});
  await p.waitForFunction(()=>document.querySelector('.duel-online-tile img')?.naturalWidth===1000);
  assert.match(await link.innerText(),/Joueur contre joueur/);
  // Regression: verify the actual official prelude renderer, in all orientations.
  for(const viewport of [{width:1440,height:900},{width:390,height:844},{width:844,height:390}]){
   await p.setViewportSize(viewport);
   const report=await p.evaluate(()=>{
    const root=document.getElementById('cinema'),id=Object.keys(cards).find(k=>cards[k]?.name);
    const cases=[{a:id,b:id,side:'p',ap:1800,dp:1500,stance:'ATK'},{a:id,b:id,side:'e',ap:1800,dp:1500,stance:'DEF'},{a:id,b:null,side:'p',ap:1800,dp:0,stance:'ATK'}];
    const previousGame=game;game={i:0};
    try{return cases.map(e=>{
     root.innerHTML=AstralysHarmony183.preview(e,2000);
     const stage=root.querySelector('.h18backdrop'),portrait=stage.querySelector('.c18portrait'),front=stage.querySelector('.c18front'),back=stage.querySelector('.c18back');
     Celestial18.draw(stage,.49);
     const cs=getComputedStyle(portrait),canvas=front.getContext('2d'),pixels=canvas.getImageData(0,0,front.width,front.height).data;
     let lit=false;for(let i=3;i<pixels.length;i+=4){if(pixels[i]>80){lit=true;break;}}
     const out={animation:cs.animationName,hd:cs.backgroundImage.startsWith('url("data:image/'),front:getComputedStyle(front).opacity,back:getComputedStyle(back).opacity,lit,full:stage.clientWidth>0&&stage.clientHeight>0};
     root.innerHTML='';return out;
    });}finally{game=previousGame;root.innerHTML='';}
   });
   for(const scene of report){assert.equal(scene.animation,'h18preCelestialCamera');assert.ok(scene.hd&&scene.lit&&scene.full);assert.equal(scene.front,'1');assert.equal(scene.back,'1');}
  }
  console.log("PASS pre-combat celestial HD: attack, defence and direct, desktop/portrait/landscape, full light and canvas output.");
  // Regression: recycling uses the same modal card markup as the market.
  for(const viewport of [{width:320,height:640},{width:360,height:800},{width:390,height:844},{width:480,height:800},{width:844,height:390},{width:1440,height:900}]){
   await p.setViewportSize(viewport);
   const report=await p.evaluate(()=>{
    const id=Object.keys(cards).find(k=>cards[k]?.type==='monster');
    showModal('<section class="v134-recycle"><h2>Recyclage des doublons</h2><div class="v134-recycle-list"><article class="v134-recycle-row">'+cardHTML(cards[id])+'<div><strong>Chimère draconique &amp; des racines</strong><small>Possédées : 2 · À conserver : 1</small><small>1 recyclable(s) · 4 étoile(s) par carte</small><button>Verrouiller</button><label>Quantité <input type="number" min="0" max="1" value="0"></label></div></article></div></section>');
    const row=document.querySelector('.v134-recycle-row'),card=row.querySelector('.card'),info=row.lastElementChild,list=row.parentElement;
    const a=card.getBoundingClientRect(),b=info.getBoundingClientRect(),r=row.getBoundingClientRect();
    const result={cardVisible:a.width>0&&a.height>0,separated:a.right<=b.left+1,inside:a.left>=r.left-1&&b.right<=r.right+1,overflow:list.scrollWidth<=list.clientWidth+1&&row.scrollWidth<=row.clientWidth+1};
    closeModal();return result;
   });
   assert.ok(report.cardVisible&&report.separated&&report.inside&&report.overflow,JSON.stringify({viewport,report}));
  }
  console.log("PASS recycling modal: card and controls separated at six viewport sizes.");
  await p.evaluate(()=>{pr12State().stage=12;persist();start(0);});
  const offlineDuel=await p.evaluate(duelState);
  assert.equal(offlineDuel.duel.d11.id,0);
  await offline.setOffline(true);
  await p.reload({waitUntil:"domcontentloaded"});await p.waitForFunction(()=>typeof v14StartTrial==="function");
  assert.equal(await p.locator('[aria-label="Version officielle"]').textContent(),"V18.3 · OFFICIELLE");
  assert.deepEqual(await p.evaluate(duelState),offlineDuel);
  assert.equal(await p.evaluate(()=>typeof AstralysDeckPerformance?.summary==="function"&&typeof dpaOpen==="function"),true,"Analytics modules are available offline");
  assert.deepEqual(errors,[]);
  console.log("PASS official PWA: correct cache and exact solo duel recovery offline.");
  await offline.close();
  await checkAstralShare(browser);
  await checkCardReader(browser);
  await checkMarketReader(browser);
  await checkRitualBalance(browser);
  await checkCommonBack(browser);
  await checkCrownCinemas(browser);
  await checkCrownVictory(browser);
  await checkDuelResume(browser);
  await checkInversionResume(browser);
  // The Android home screen may reopen before the previous worker finishes updating.
  // Keep the old worker active while the current combat scripts load.
  const cachedScripts=["domain/combat/field-fusion.js","presentation/combat/field-fusion-ui.js","core.js","domain/combat/rules.js","presentation/combat/preview.js","domain/ai/personalities.js","presentation/home/dashboard.js"];
  const worker='self.addEventListener("install",()=>self.skipWaiting());self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));self.addEventListener("fetch",e=>{const u=new URL(e.request.url);if(!u.search&&'+JSON.stringify(cachedScripts)+'.some(path=>u.pathname.endsWith("/v13/"+path)))e.respondWith(new Response("stale-script",{headers:{"X-Old-Cache":"1"}}));});';
  const proxy=http.createServer((req,res)=>{
   if(req.url==='/astralys-beta/seed-old'){res.setHeader("Content-Type","text/html");return res.end("<!doctype html><title>Seed state</title>");}
   if(req.url==='/astralys-beta/sw.js'){res.setHeader("Content-Type","application/javascript");return res.end(worker);}
   http.get(origin+req.url,up=>{res.writeHead(up.statusCode,up.headers);up.pipe(res);}).on("error",()=>{res.writeHead(502);res.end();});
  });
  await new Promise(resolve=>proxy.listen(0,"127.0.0.1",resolve));
  const upgrade=await browser.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true}),freshPage=await upgrade.newPage();
  const upgradeBase="http://127.0.0.1:"+proxy.address().port+"/astralys-beta/";
  try {
   await freshPage.goto(upgradeBase+"seed-old");
   await freshPage.evaluate(async()=>{localStorage.setItem("upgrade-regression","preserve");await navigator.serviceWorker.register("./sw.js");});
   await freshPage.waitForFunction(()=>!!navigator.serviceWorker.controller);
   const stale=()=>freshPage.evaluate(paths=>Promise.all(paths.map(async path=>(await fetch("./v13/"+path)).headers.get("X-Old-Cache"))),cachedScripts);
   assert.deepEqual(await stale(),cachedScripts.map(()=>"1"));
   await freshPage.goto(upgradeBase,{waitUntil:"domcontentloaded"});
   await freshPage.locator("#astral-home-cover button").click();
   assert.equal(await freshPage.evaluate(()=>typeof AstralysPersonalities.plan==="function"&&typeof AstralysPersonalities.equipment==="function"),true);
   await freshPage.getByRole("button",{name:"Duel libre",exact:true}).first().click();
   await freshPage.getByRole("button",{name:"Multijoueur en ligne",exact:true}).locator("img").waitFor();
   await freshPage.waitForFunction(()=>document.querySelector(".duel-online-tile img")?.naturalWidth===1000);
   assert.deepEqual(await stale(),cachedScripts.map(()=>"1"),"Old worker remains active while the new UI boots");
   assert.equal(await freshPage.evaluate(()=>typeof combatPower==='function'&&typeof v133ReadAttack==='function'),true);
   assert.equal(await freshPage.evaluate(()=>localStorage.getItem("upgrade-regression")),"preserve");
   console.log("PASS installed-app update: current vignette and unchanged storage despite stale active worker.");
  } finally {await upgrade.close();proxy.close();}

 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});


