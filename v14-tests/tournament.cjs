const assert=require("node:assert/strict"),path=require("node:path");
const D=require(process.argv[2]?path.resolve(process.argv[2],"v13/domain/campaign/tournament.js"):"./tournament.js");
const deck=Array.from({length:50},(_,i)=>"m"+i),beaten=D.categories.flatMap(c=>c.ids);
assert.equal(new Set(beaten).size,21);assert.ok(!beaten.includes(26));
const init=D.initial();assert.ok(D.valid(init));assert.equal(D.register(init,"init",deck,"A",1,[]),false);assert.equal(D.register(init,"init",deck.slice(1),"A",1,beaten),false);
for(const c of D.categories)for(let seed=0;seed<60;seed++){
 const s=D.initial();assert.ok(D.register(s,c.id,deck,"A",seed,beaten,1));assert.ok(D.valid(s));assert.equal(D.register(s,c.id,deck,"A",seed,beaten),false);
 assert.equal(new Set(s.active.rounds[0].flatMap(m=>[m.a,m.b])).size,8);
 for(let r=0;r<3;r++){
  const t=D.tag(s.active);assert.ok(c.ids.includes(t.opponent));const copy=D.clone(s);assert.ok(D.result(s,t,true,2));assert.ok(D.result(copy,t,true,2));assert.deepEqual(s,copy);assert.equal(D.result(s,t,true,2),false);assert.ok(D.valid(s));assert.deepEqual(s.active.deck,deck);
 }
 assert.equal(s.active.status,"champion");assert.equal(s.titles[c.id],1);assert.equal(s.history.length,1);assert.ok(D.dismiss(s));assert.ok(D.valid(s));assert.equal(s.titles[c.id],1);
 for(let r=0;r<3;r++){
  const s=D.initial();D.register(s,c.id,deck,"A",seed,beaten,1);
  for(let i=0;i<r;i++)D.result(s,D.tag(s.active),true,2);
  assert.ok(D.result(s,D.tag(s.active),false,2));assert.equal(s.active.status,"eliminated");assert.equal(s.active.wins,r);assert.ok(c.ids.includes(s.active.champion));assert.ok(D.valid(s));assert.equal(s.titles[c.id],0);
 }
}
const s=D.initial();D.register(s,"init",deck,"A",2,beaten,1);D.result(s,D.tag(s.active),true,2);D.abandon(s,3);assert.ok(D.valid(s));assert.equal(s.history[0].wins,1);assert.equal(s.active.champion,null);assert.equal(D.abandon(s),false);
const corrupt=D.clone(s);corrupt.active.rounds[0][0].winner=99;assert.equal(D.valid(corrupt),false);
const bad=D.clone(s);bad.active.deck.pop();assert.equal(D.valid(bad),false);
console.log("PASS Tournament: 180 seeded brackets, 540 elimination paths, eligibility, immutable snapshot, deterministic AI results, persistence, duplicate settlements, titles and abandon.");
