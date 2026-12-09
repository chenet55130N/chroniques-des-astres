'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { randomBytes } = require('node:crypto');
const engine = require('../engine.cjs');
const key = (n=32) => randomBytes(n).toString('hex');

function summon(g, seat, slot, indices, hidden=true) {
  const a = { kind:'place', zone:'mon', slot, indices };
  const plan = engine.preview(g,seat,a);
  engine.apply(g,seat,{...a, mode:'atk', star:plan.card.stars[0].index, hidden});
  return plan;
}

test('mêmes coups pour les deux sièges, cartes cachées, piège, fusion et cimetière', () => {
  for (const [first,second] of [['p','e'],['e','p']]) {
    const g = engine.create(null,null,first);
    g[first].hand = ['M0_0','M1_0','E3','X0','P0'];
    g[second].hand = ['M2_0','P1','X1','P0','E3'];
    const a = { kind:'place',zone:'sup',slot:0,indices:[3],mode:'set' };
    assert.throws(() => engine.apply(g,second,a));
    engine.apply(g,first,a);
    const mine=engine.view(g,first).mine, theirs=engine.view(g,second).opponent;
    assert.equal(mine.supports[0].card.id, 'X0');
    assert.equal(Object.keys(theirs.supports[0]).join(), 'hidden');
    assert.equal('hand' in theirs, false);
    assert.equal('deck' in mine, false);
    assert.equal('log' in engine.view(g,second), false);
    assert.throws(() => engine.apply(g,first,{kind:'attack',slot:0,target:null}));
    engine.apply(g,first,{kind:'end'});
    summon(g,second,0,[0]);
    assert.deepEqual(Object.keys(engine.view(g,first).opponent.monsters[0]).sort(), ['hidden','mode']);
    engine.apply(g,second,{kind:'attack',slot:0,target:null});
    assert.equal(g[first].hp,8000); assert.equal(g[second].mon[0],null);
    assert.ok(g[first].grave.includes('X0'));
    engine.apply(g,second,{kind:'end'});
    const plan=summon(g,first,0,[0,1,2]);
    assert.equal(plan.fusion,true);
    assert.equal(g[first].mon[0].id,'F0a'); assert.ok(g[first].grave.includes('E3'));
    assert.equal(engine.view(g,second).opponent.monsters[0].card.id,'F0a');
    const before=g[second].hp;
    engine.apply(g,first,{kind:'attack',slot:0,target:null});
    assert.equal(before-g[second].hp,engine.view(g,first).mine.monsters[0].atk);
    assert.throws(()=>engine.apply(g,first,{kind:'attack',slot:0,target:null}));
  }
});

test('défausse, épuisement, refus des entrées hors format', () => {
  const g=engine.create(null,null,'p');
  assert.throws(()=>engine.deckFor(Array(50).fill('M0_0')));
  const deck=engine.deckFor(null); deck[0]='K01'; assert.throws(()=>engine.deckFor(deck));
  const card=g.p.hand[0];
  engine.apply(g,'p',{kind:'discard',index:0});
  assert.ok(g.p.grave.includes(card));
  g.e.deck=[];g.e.hand.pop();
  engine.apply(g,'p',{kind:'end'});
  assert.equal(g.over,true);assert.equal(g.winner,'p');
  assert.throws(()=>engine.apply(g,'e',{kind:'forfeit'}));
});

test('salle HTTP, rejeu, concurrence, reprise après redémarrage, limites de visibilité', async t => {
  const temp=await fs.mkdtemp(path.join(os.tmpdir(),'astralys-duel-'));
  const opts={env:{...process.env,PORT:'0',HOST:'127.0.0.1',DUEL_DB:path.join(temp,'duels.db'),DUEL_WEB_ORIGIN:'https://test.example'},stdio:['ignore','pipe','inherit']};
  let server,base;
  async function start() {
    server=spawn(process.execPath,[path.join(__dirname,'../server.cjs')],opts);
    const [out]=await once(server.stdout,'data');base=String(out).trim().split(' ').at(-1)+'/api/duels';
  }
  async function stop() {
    if (!server || server.exitCode!==null) return;
    const exited=once(server,'exit');server.kill();await exited;
  }
  t.after(async()=>{await stop();await fs.rm(temp,{recursive:true,force:true})});
  await start();
  const host=key(),guest=key(),stranger=key();
  async function req(route,id,data,origin) {
    const res=await fetch(base+route,{method:data?'POST':'GET',headers:{Authorization:'Bearer '+id,
      ...(data?{'Content-Type':'application/json'}:{}),...(origin?{Origin:origin}:{})},body:data?JSON.stringify(data):undefined});
    return {status:res.status,json:res.status===204?null:await res.json(),headers:res.headers};
  }
  const created=(await req('',host,{})).json;
  assert.equal(created.phase,'waiting');assert.equal((await req('',host,{})).json.code,created.code);
  const route='/'+created.code;
  assert.equal((await req(route,guest)).status,403);
  const joined=await req(route+'/join',guest,{});
  assert.equal(joined.json.phase,'playing');assert.equal(joined.json.board.mine.hand.length,5);
  assert.equal(joined.json.board.opponent.handCount,5);assert.equal('hand' in joined.json.board.opponent,false);
  assert.equal((await req(route+'/join',guest,{})).json.revision,joined.json.revision);
  assert.equal((await req(route+'/join',stranger,{})).status,409);
  assert.equal((await req(route,guest,undefined,'https://unrelated.example')).status,403);
  assert.equal((await req(route,guest,undefined,'https://test.example')).headers.get('Access-Control-Allow-Origin'),'https://test.example');
  const current=(await req(route,host)).json, active=current.board.myTurn?host:guest,other=active===host?guest:host;
  const command={id:key(16),revision:current.revision,action:{kind:'skip'}};
  assert.equal((await req(route+'/actions',other,command)).status,422);
  const concurrent=await Promise.all([req(route+'/actions',active,command),req(route+'/actions',active,{...command,id:key(16)})]);
  assert.deepEqual(concurrent.map(v=>v.status).sort(),[200,409]);
  const head=(await req(route,active)).json;
  assert.equal(head.revision,current.revision+1);
  if(concurrent[0].status===200) assert.equal((await req(route+'/actions',active,command)).json.revision,head.revision);
  assert.equal((await req(route+'?after='+head.revision,other)).status,204);
  await stop();await start();
  assert.deepEqual((await req(route,active)).json,head);
  const end={id:key(16),revision:head.revision,action:{kind:'end'}};
  const moved=await req(route+'/actions',active,end);
  assert.equal(moved.json.board.myTurn,false);assert.equal(moved.json.board.turn,2);
  assert.equal((await req(route+'/actions',active,end)).json.revision,moved.json.revision);
  const lost=await req(route+'/actions',other,{id:key(16),revision:moved.json.revision,action:{kind:'forfeit'}});
  assert.equal(lost.json.phase,'ended');assert.equal(lost.json.board.won,false);assert.equal((await req(route,active)).json.board.won,true);
  assert.equal((await req(route,stranger)).status,403);
  const waiting=(await req('',key(),{})).json; assert.equal(waiting.phase,'waiting');
});
