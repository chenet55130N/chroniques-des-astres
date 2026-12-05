const assert=require("node:assert/strict"),path=require("node:path");
const api=require(path.resolve(process.argv[2],"v13/presentation/cinema/timing.js"));
const battle={kind:"battle",side:"p",b:"VISIBLE"},enemy={...battle,side:"e"},direct={...battle,b:null};
let n=0;
for(const mode of [0,1,2,3])for(const reduced of [false,true])for(const e of [battle,enemy,direct,{kind:"fusion",side:"e",steps:[{kind:"fusion"}]},{kind:"hidden",side:"e"},{kind:"terrain",side:"p"},{kind:"trap26",side:"e"}]){
 const seen=new Set(),a=api.plan(mode,e,seen,reduced),b=api.plan(mode,e,seen,reduced);
 assert.equal(a.first,true);assert.equal(b.first,mode===0);
 if(mode===0)assert.equal(a.speed,0);
 else if(mode===1&&!reduced){assert.equal(a.speed,b.speed);if(e.kind==="battle")assert.equal(a.prelude,2000);}
 else if(mode===2&&!reduced){assert.ok(b.speed>a.speed);if(e.kind==="battle"){assert.equal(a.prelude,2000);assert.equal(b.prelude,400);}}
 else {assert.equal(a.prelude,0);assert.equal(b.prelude,0);assert.ok(a.speed>=2.4);}
 n++;
}
const scheduler=api.create(),g={},h={};
assert.equal(scheduler.plan(g,2,battle).first,true);assert.equal(scheduler.plan(g,2,battle).first,false);
assert.equal(scheduler.plan(g,2,direct).first,true);assert.equal(scheduler.plan(h,2,battle).first,true);
assert.equal(api.valid(9),false);assert.equal(api.valid("3"),false);
console.log("PASS cinema timing: "+n+" mode/category cases, per-duel reset, reduced motion and first/repeated sequences.");
