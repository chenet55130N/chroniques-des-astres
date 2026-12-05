const assert=require("node:assert/strict"),path=require("node:path");
const api=require(path.resolve(process.argv[2],"v13/domain/combat/fusion-lab.js"));
assert.equal(api.balance(undefined),0);
for(let n=0;n<=30;n++){assert.equal(api.credit(n),Math.min(30,n+10));assert.ok(api.valid(n));}
for(const n of [-1,31,1.5,null,"10",NaN,Infinity]){assert.equal(api.valid(n),false);assert.throws(()=>api.balance(n));}
let count=0,calls=0;
for(let n=0;n<=30;n++)for(const known of [false,true])for(const copies of [1,2,3])for(const pair of [["a","b"],["a","a"]]){
 const input={balance:n,owned:{a:copies,b:1},allowed:id=>["a","b"].includes(id),known:known?{[pair.slice().sort().join("|")]:"x"}:{},resolve:()=>{calls++;return {id:"x",kind:"fusion"};},publicResult:id=>id==="x"};
 const before=calls;
 if(pair[0]===pair[1]&&copies<2||!known&&!n){assert.throws(()=>api.trial(input,...pair));assert.equal(calls,before);}
 else{const r=api.trial(input,...pair);assert.equal(r.balance,n-(known?0:1));assert.equal(r.result,"x");assert.equal(r.cost,known?0:1);assert.equal(input.owned.a,copies);}
 count++;
}
const base={balance:2,owned:{a:2,b:1},allowed:id=>["a","b"].includes(id),known:{},publicResult:()=>false};
for(const kind of ["fusion","fail","equip","equipReverse"]){const r=api.trial({...base,resolve:()=>({id:"UNPUBLISHED",kind})},"a","b");assert.equal(r.result,null);assert.equal(r.balance,1);assert.equal(r.kind,kind.startsWith("equip")?"equipment":"incompatible");}
assert.throws(()=>api.trial({...base,resolve:()=>{throw Error("must not resolve");}},"a","unowned"));
assert.equal(api.credit(api.credit(api.credit(api.credit(undefined)))),30);
console.log("PASS fusion lab: "+count+" ownership/known/balance cases, cap, free known trials, no hidden result or unauthorized resolution.");
