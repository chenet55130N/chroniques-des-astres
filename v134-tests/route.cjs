const assert=require("node:assert/strict"),path=require("node:path");
const api=require(path.resolve(process.argv[2],"v13/domain/campaign/route.js"));
const expected=[...Array.from({length:24},(_,i)=>i),27,28,29,30,31,32,33,34,24,25,26];
assert.deepEqual(api.sequence,expected);
assert.equal(api.regions.length,13);
assert.deepEqual(api.regions.flatMap(r=>r.ids),expected);
for(let n=0;n<=35;n++){
 const defeated=new Set(expected.slice(0,n)),remaining=expected.slice(n);
 const model=api.project({won:id=>defeated.has(id),canPlay:id=>id===expected[n]});
 assert.equal(model.completed,n);assert.equal(model.total,35);
 assert.equal(model.next,expected[n]??null);
 assert.deepEqual(model.regions.flatMap(r=>r.stages.map(s=>s.id)),remaining);
 assert.deepEqual(model.regions.flatMap(r=>r.stages.filter(s=>s.available).map(s=>s.id)),remaining.slice(0,1));
 for(const r of model.regions){
  assert.equal(r.stages.length+r.done,r.total);
  assert.equal(r.status,!r.stages.length?"complete":r.stages.some(s=>s.available)?"current":"locked");
  assert.ok(r.stages.every(s=>s.position===expected.indexOf(s.id)+1));
 }
 // Authority may refuse even the next stage (migration / narrative constraints).
 const gated=api.project({won:id=>defeated.has(id),canPlay:()=>false});
 assert.ok(gated.regions.every(r=>r.stages.every(s=>!s.available)));
}
console.log("PASS route domain: 36 progression states, 13 regions, 35 ordered stages, completed opponents absent, only authorized next stage available.");
