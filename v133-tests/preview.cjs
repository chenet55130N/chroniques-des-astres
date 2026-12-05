/* V13.3: exhaustive base arithmetic and hidden-target output invariance. */
const assert=require("node:assert/strict"),path=require("node:path");
const api=require(path.resolve(process.argv[2],"v13/domain/combat/outcome.js"));
let count=0;
for(let a=0;a<=5000;a+=100){
 assert.deepEqual(api.resolve(a),{kind:"direct",destroyAttacker:false,destroyDefender:false,attackerDamage:0,defenderDamage:a});
 for(let d=0;d<=5000;d+=100)for(const mode of ["atk","def"]){
   const old={kind:mode==="atk"?"clash":"defense",destroyAttacker:false,destroyDefender:false,attackerDamage:0,defenderDamage:0};
   if(mode==="atk"){
     if(a>d){old.destroyDefender=true;old.defenderDamage=a-d;}
     else if(a<d){old.destroyAttacker=true;old.attackerDamage=d-a;}
     else{old.destroyAttacker=true;old.destroyDefender=true;}
   }else if(a>d)old.destroyDefender=true;else if(a<d)old.attackerDamage=d-a;
   assert.deepEqual(api.resolve(a,{power:d,mode}),old);count++;
 }
 const x=api.preview({attack:a,target:{hidden:true,id:"SECRET_A",power:0,mode:"def"}});
 const y=api.preview({attack:a,target:{hidden:true,id:"SECRET_B",power:999999999,mode:"atk"}});
 assert.deepEqual(x,y);assert.deepEqual(Object.keys(x).sort(),["attack","kind","uncertain"]);
}
assert.equal(api.resolve(1000000000,{power:1000000000,mode:"atk"}).destroyAttacker,true);
assert.throws(()=>api.resolve(-1));assert.throws(()=>api.resolve(100,{power:100,mode:"?"}));
console.log("PASS V13.3: "+count+" base comparisons, 51 direct attacks, hidden outputs invariant.");
