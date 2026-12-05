/* V13.3: shared base combat arithmetic, without reactions or state changes. */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.AstralysCombatOutcome=api;})(globalThis,function(){
 "use strict";
 function resolve(atk,defender=null){
   if(!Number.isFinite(atk)||atk<0)throw Error("Invalid attack power");
   if(defender===null)return {kind:"direct",destroyAttacker:false,destroyDefender:false,attackerDamage:0,defenderDamage:atk};
   const {power,mode}=defender;
   if(!Number.isFinite(power)||power<0||!["atk","def"].includes(mode))throw Error("Invalid defender power");
   const diff=atk-power;
   return {kind:mode==="atk"?"clash":"defense",
     destroyAttacker:mode==="atk"&&diff<=0,destroyDefender:diff>0||mode==="atk"&&diff===0,
     attackerDamage:Math.max(0,-diff),defenderDamage:mode==="atk"?Math.max(0,diff):0};
 }
 // Hidden targets are represented ONLY by a boolean, never a card object.
 function preview(input){
   const {attack,target}=input;
   if(target?.hidden)return {kind:"hidden",attack,uncertain:true};
   return {attack,target:target??null,...resolve(attack,target===null?null:{power:target.power,mode:target.mode}),uncertain:true};
 }
 return Object.freeze({resolve,preview});
});
