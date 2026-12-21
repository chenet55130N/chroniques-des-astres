/* V13.3: ephemeral public combat journal. No saves, hidden cards or raw state. */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.AstralysHistory=api;})(globalThis,function(){
 "use strict";
 const categories=Object.freeze(["turn","attack","fusion","effect","pose","result"]);
 function create(limit=2000){
   if(!Number.isInteger(limit)||limit<1||limit>10000)throw Error("Invalid journal limit");
   let entries=[],serial=0,dropped=0;
   function add(event){
     const {turn,side,category,text,playerDelta=0,enemyDelta=0}=event;
     if(!Number.isInteger(turn)||turn<1||!["p","e","system"].includes(side)||!categories.includes(category)||typeof text!=="string"||!text.trim()||!Number.isFinite(playerDelta)||!Number.isFinite(enemyDelta))throw Error("Invalid journal event");
     const row=Object.freeze({index:++serial,turn,side,category,text:text.slice(0,2000),playerDelta,enemyDelta,...(event.optionalClash===true?{optionalClash:true}:{})});
     entries.push(row);if(entries.length>limit){entries.shift();dropped++;}
     return row;
   }
   function list(category="all"){return entries.filter(e=>category==="all"||e.category===category).slice();}
   function summary(){
     const attacks={p:0,e:0},fusions={p:0,e:0};
     for(const r of entries){if(r.category==="attack"&&r.side!=="system")attacks[r.side]++;if(r.category==="fusion"&&r.side!=="system")fusions[r.side]++;}
     return {attacks,fusions,entries:entries.length,dropped};
   }
   return Object.freeze({add,list,summary});
 }
 return Object.freeze({create,categories});
});
