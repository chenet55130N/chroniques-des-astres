function enemyCinemaFactor124(e){return e?.side==='e'&&(e.kind==='fusion'||e.kind==='battle')?0.6:1;}

/* Presentation-only timing: first appearance per category and duel. */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.AstralysCinemaTiming=api;})(globalThis,function(){
 "use strict";
 const modes=Object.freeze({0:"Sans animation",1:"Immersif",2:"Dynamique",3:"Rapide"});
 const valid=v=>Number.isInteger(v)&&Object.hasOwn(modes,v);
 const key=e=>e.kind==="battle"?(e.trapped?"battle:trap":e.b?"battle:clash":"battle:direct"):e.kind==="fusion"?"fusion:"+String(e.steps?.[0]?.kind||"fusion"):e.kind;
 function plan(mode,e,seen,reduced=false){
   const selected=valid(mode)?mode:1,category=key(e);
   if(selected===0)return Object.freeze({speed:0,prelude:0,category,first:!seen.has(category)});
   const first=!seen.has(category);
   seen.add(category);
   const compact=reduced||selected===3;
   const speed=compact?4:selected===2&&!first?2.5:1;
   const factor=e.side==="e"&&(e.kind==="battle"||e.kind==="fusion")?.6:1;
   const prelude=e.kind==="battle"&&!e.trapped?(compact?0:selected===2&&!first?400:2000):0;
   return Object.freeze({speed:speed*factor,prelude,category,first});
 }
 function create(){
   const duels=new WeakMap();
   return Object.freeze({plan(g,mode,event,reduced=false){
     if(!duels.has(g))duels.set(g,new Set());
     return plan(mode,event,duels.get(g),reduced);
   }});
 }
 return Object.freeze({modes,valid,plan,create});
});
