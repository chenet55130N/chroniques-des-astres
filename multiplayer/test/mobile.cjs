'use strict';
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const {spawn} = require('node:child_process');
const {once} = require('node:events');
const path = require('node:path');

(async () => {
  let origin = process.env.ASTRALYS_TEST_URL, server;
  if (!origin) {
    server = spawn(process.execPath,[path.join(__dirname,'../server.cjs')],{
      env:{...process.env,PORT:'0',HOST:'127.0.0.1',DUEL_DB:':memory:'},stdio:['ignore','pipe','inherit']
    });
    const [ready] = await once(server.stdout,'data');
    origin = String(ready).trim().split(' ').at(-1);
  }
  const launch = process.env.CHROME_BIN ? {executablePath:process.env.CHROME_BIN} : {};
  let browser;
  try {
    browser = await chromium.launch({headless:true,...launch});
    const errors = [];
    async function phone(w,h) {
      const ctx = await browser.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true,serviceWorkers:'block'});
      const page = await ctx.newPage();
      page.on('pageerror', e => errors.push(e.message));
      page.setDefaultTimeout(11000);
      return page;
    }
    const a=await phone(390,844), b=await phone(412,915);
    await a.goto(origin+'/');
    await a.getByRole('button',{name:'Duel libre',exact:true}).first().click();
    await a.getByRole('button',{name:'Duel en ligne',exact:true}).click();
    assert.ok(a.url().endsWith('/duel/'));
    assert.equal(await a.locator('#deck option[value=mine]').isEnabled(),true);
    await a.getByRole('button',{name:'Créer un duel'}).click();
    await a.locator('.inviteCode').waitFor();
    const code=await a.locator('.inviteCode').innerText();
    await b.goto(origin+'/duel/#'+code);
    assert.equal(await b.locator('#code').inputValue(),code);
    await b.getByRole('button',{name:'Rejoindre'}).click();
    await Promise.all([a.locator('.hand button').first().waitFor(),b.locator('.hand button').first().waitFor()]);
    let actor=(await a.locator('.phase').innerText()).includes('À toi')?a:b, defender=actor===a?b:a;
    let placed=false;
    for (let attempt=0;attempt<3 && !placed;attempt++) {
      const index=await actor.evaluate(()=>room.board.mine.hand.findIndex(c=>c.type==='monster'));
      if (index!==-1) {
        await actor.locator('[data-hand="'+index+'"]').click();
        await actor.locator('[data-field="mine/mon/0"]').click();
        assert.equal(await actor.locator('#hiddenCard').isChecked(),true);
        await actor.getByRole('button',{name:'Valider la pose'}).click();
        await defender.waitForFunction(()=>room?.board?.opponent.monsters[0]?.hidden===true);
        const hidden=await defender.evaluate(()=>room.board.opponent.monsters[0]);
        assert.deepEqual(Object.keys(hidden).sort(),['hidden','mode']);
        await defender.locator('[data-field="opponent/mon/0"]').click();
        await defender.getByRole('heading',{name:'Carte face cachée'}).waitFor();
        await defender.getByRole('button',{name:'Fermer',exact:true}).click();
        placed=true;
      } else {
        await actor.getByRole('button',{name:'Passer la pose'}).click();
      }
      await actor.getByRole('button',{name:'Fin du tour'}).click();
      await defender.waitForFunction(()=>room?.board?.myTurn);
      if (!placed) [actor,defender]=[defender,actor];
    }
    assert.ok(placed);
    const last=await actor.evaluate(()=>({code:room.code,rev:room.revision,hand:room.board.mine.hand.map(c=>c.id)}));
    await actor.reload();
    await actor.waitForFunction(()=>!!room?.board);
    assert.deepEqual(await actor.evaluate(()=>({code:room.code,rev:room.revision,hand:room.board.mine.hand.map(c=>c.id)})),last);
    await defender.getByText('Partie',{exact:true}).click();
    await defender.getByRole('button',{name:'Abandonner',exact:true}).click();
    await defender.getByRole('button',{name:'Confirmer',exact:true}).click();
    await actor.getByRole('heading',{name:'Victoire !'}).waitFor();
    await defender.getByRole('heading',{name:'Défaite',exact:true}).waitFor();
    for (const page of [a,b]) assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    assert.deepEqual(errors,[]);
    console.log('PASS two independent mobile browsers: game entry, invitation, hidden summon, turn, reload, result.');
  } finally { if(browser) await browser.close(); if(server) server.kill(); }
})().catch(err=>{console.error(err);process.exitCode=1;});
