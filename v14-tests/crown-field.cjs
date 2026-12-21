const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = process.argv[2] || "v13-source/game";
const html = fs.readFileSync(path.join(root,"index.html"),"utf8");
const modules = [...html.matchAll(/<script\b[^>]*\bsrc="\.\/v13\/([^"?]+)(?:\?[^"]*)?"/g)].map(m=>m[1]);
const engine = modules.slice(0,modules.indexOf("core.js")+1).map(m=>fs.readFileSync(path.join(root,"v13",m),"utf8")).join("\n");
const nodes = new Map(), storage = new Map();
const stub = ()=>({innerHTML:"",value:"",classList:{add(){},remove(){},toggle(){}},style:{},querySelector(){return null}});
const document = {body:stub(),getElementById(id){if(!nodes.has(id))nodes.set(id,stub());return nodes.get(id)},querySelector(){return null},querySelectorAll(){return []},addEventListener(){}};
const localStorage = {getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,String(v)),removeItem:k=>storage.delete(k)};
function scenarios(assert) {
  render=()=>{};sound=()=>{};enqueue=()=>{};showModal=()=>{};closeModal=()=>{};persist=()=>{};
  save=fresh();sync11();save.sound=false;fxSpeed=0;
  const F=AstralysFieldFusion, ids=['R_AUBE','R_MIRAGES','R_LUNE','R_FORGE','R_MAREES','R_CREPU','R_TEMPETE','R_ETERNITE'];
  function begin(final=true) {
    begin11(A11.duels.find(x=>x.final)||A11.duels[0],starter(),starter(),!final);
    assert.equal(game.final11,final);
    game.turn=9;game.p.hand=[];game.p.grave=[];game.p.deck=[];game.e.hp=1600;busy=false;
    return game.p;
  }
  function next(){game.turn+=2;game.played=false;}
  const refs=(zone,indices)=>indices.map(i=>F.ref(zone,i));
  const all=()=>[...game.p.sup.flatMap((id,i)=>F.fragment(id)?[F.ref('sup',i)]:[]),...game.p.hand.flatMap((id,i)=>F.fragment(id)?[F.ref('hand',i)]:[])];
  let p=begin();
  F.put(p,0,[ids[0]]);F.put(p,1,[ids[1]]);p.hand=ids.slice(3,7).concat(ids[2]);p.deck=[ids[7]];
  assert.equal(F.place(F.ref('hand',4),1),false);
  assert.ok(F.place(F.ref('hand',4),2));assert.equal(p.hand.length,4);assert.equal(p.revealedSup[2],false);assert.equal(p.mon.filter(Boolean).length,0);
  next();draw('p');assert.equal(p.hand.length,5);damage('e',9000);assert.equal(game.e.hp,1);
  assert.ok(F.commit(all()));assert.equal(game.crown11,true);assert.equal(game.e.hp,8000);assert.equal(game.over,false);assert.equal(p.hand.length,0);assert.ok(p.sup.every(x=>x===null));
  damage('e',2400);assert.equal(game.e.hp,5600);assert.equal(F.commit(all()),false);

  // Every legal partition of the eight identities (including singletons and two quartets).
  let partitions=0;
  function partition(left,parts) {
    if(left){for(let n=1;n<=Math.min(4,left);n++)partition(left-n,[...parts,n]);return;}
    const grouped=parts.filter(n=>n>1),single=parts.filter(n=>n===1).length,onHand=Math.min(single,5);
    if(grouped.length+single-onHand>5)return;
    const player=begin();let index=0,slot=0;
    for(const n of grouped){player.hand=ids.slice(index,index+n);index+=n;const r=F.commit(refs('hand',Array.from({length:n},(_,i)=>i)));assert.equal(r.kind,'partial');assert.equal(F.members(player,slot++).length,n);next();}
    for(let i=0;i<single-onHand;i++)F.put(player,slot++,[ids[index++]]);
    player.hand=ids.slice(index);
    const chosen=all();assert.equal(F.plan(chosen).count,8);assert.ok(F.commit(chosen));assert.ok(game.crown11);partitions++;
  }
  partition(8,[]);assert.ok(partitions>30);

  p=begin();F.put(p,0,ids.slice(0,2));p.hand=[ids[2],ids[3]];
  assert.equal(F.commit([F.ref('sup',0),...refs('hand',[0,1])]).kind,'partial');next();
  F.put(p,1,ids.slice(4,6));p.sup[4]='EQ20';p.hand=[ids[6],'M4_0','E0','M2_0',ids[7]];
  p.mon[1]=unit10('M2_0');const wipe=C11.cards.find(c=>c.effect==='wipe');
  cast('e',wipe.id);assert.equal(p.mon[1],null);assert.deepEqual(F.members(p,0),[ids[0],ids[2],ids[3]]);assert.ok(p.grave.includes(ids[1]));
  assert.equal(breakRelic11(),false);assert.equal(F.plan(all()).count,7);assert.equal(F.commit(all()),false);assert.equal(game.crown11,false);
  const old=F.ref('hand',1);p.deck=['M0_0'];relicSearch11();assert.equal(p.hand.length,5);assert.equal(p.hand[1],ids[1]);assert.equal(p.deck[0],'M4_0');
  assert.equal(F.valid([old]),false);const snapshot=JSON.stringify(p);relicSearch11();assert.equal(JSON.stringify(p),snapshot);
  assert.ok(F.commit(all()));assert.deepEqual(p.sup,[null,null,null,null,'EQ20']);

  p=begin();p.hand=ids.slice(0,5);p.deck=[ids[5]];relicSearch11();assert.deepEqual(p.hand,ids.slice(0,5));assert.equal(game.searchTurn11,0);
  assert.equal(F.commit(refs('hand',[0,1,2,3,4])),false);
  assert.equal(F.commit([F.ref('hand',0),F.ref('hand',0)]),false);p.hand=[ids[0],ids[0]];assert.equal(F.commit(refs('hand',[0,1])),false);
  p.hand=ids.slice(0,2);p.sup.fill('EQ20');assert.equal(F.commit(refs('hand',[0,1])),false);
  p.sup[3]=ids[0];p.hand=[ids[1]];assert.equal(F.commit([F.ref('sup',3),F.ref('hand',0)]).slot,3);
  assert.deepEqual(F.members(p,3),ids.slice(0,2));removeSup('p',3);assert.deepEqual(p.grave,ids.slice(0,2));
  p=begin();p.hand=[ids[2]];assert.ok(applyHandPower4(ids[2],-1,-1));next();relicSearch11();assert.equal(powerReady4('p',ids[2]),false);assert.ok(F.place(F.ref('hand',0),2));
  p=begin(false);p.hand=ids.slice(0,2);assert.equal(F.commit(all()),false);assert.ok(F.place(F.ref('hand',0),0));next();assert.equal(F.commit(all()),false);
  p=begin();p.hand=[ids[7]];p.sup[0]='EQ20';game.altar11=15;F.migrate(game);assert.deepEqual(F.members(p,1),ids.slice(0,4));assert.equal(p.sup[0],'EQ20');assert.equal(game.altar11,undefined);
  F.migrate(game);assert.equal(F.members(p,1).length,4);
  p=begin();p.sup.fill('EQ20');p.hand=Array(5).fill('M2_0');game.altar11=7;F.migrate(game);assert.deepEqual(p.deck.slice().reverse(),ids.slice(0,3));

  for(const withShield of [false,true]) {
    p=begin(false);game.terrain='T4';p.mon[0]=unit10('M2_0');p.mon[2]=unit10('M4_0');p.hand=['E0'];p.sup[1]='EQ20';
    const chosen=[...refs('mon',[0,2]),F.ref('hand',0)];if(withShield)chosen.push(F.ref('sup',1));
    const r=F.plan(chosen);assert.equal(r.kind,'monster');assert.equal(r.calc.result.id,'F34a');assert.deepEqual(r.power,{atk:2400,def:withShield?2350:1850});
    assert.ok(F.commit(chosen,{star:cards.F34a.stars[1],mode:'atk'}));assert.equal(p.mon[0].id,'F34a');assert.equal(p.mon[2],null);
    assert.deepEqual(effective(p.mon[0],'p'),r.power);assert.equal(p.sup[1],withShield?null:'EQ20');assert.equal(game.fusions,1);
    assert.deepEqual(p.grave,[]);
    destroy('p',0);
    assert.deepEqual(p.grave.sort(),['M2_0','M4_0','E0',...(withShield?['EQ20']:[])].sort());
  }
  p=begin(false);p.mon[3]=unit10('M2_0');p.mon[0]=unit10('M4_0');p.mon[0].equips=['EQ20'];p.hand=['E0'];
  const combo=[...refs('mon',[3,0]),F.ref('hand',0)];assert.equal(F.commit(combo).slot,3);assert.deepEqual(p.mon[3].equips.sort(),['E0','EQ20'].sort());
  next();p.hand=['EQ20'];p.mon[3].used=true;const original=p.mon[3];game.invert10={units:[original]};
  const equip=[F.ref('hand',0),F.ref('mon',3)],preview=F.plan(equip).power;assert.ok(F.commit(equip));assert.equal(p.mon[3],original);assert.equal(p.mon[3].used,true);assert.deepEqual(effective(original,'p'),preview);
  next();p.mon[3].lock10=clock10('p')+1;assert.equal(F.ref('mon',3),null);
  console.log('PASS Crown and field fusion: direct assembly, '+partitions+' partitions, recovery, interruption, power limits, migration and real monster/equipment values.');
}
new Function("document","window","localStorage","setTimeout","clearTimeout","navigator","module","assert",
  engine+"\n("+scenarios.toString()+")(assert)")(document,{},localStorage,()=>0,()=>{},{},undefined,assert);
