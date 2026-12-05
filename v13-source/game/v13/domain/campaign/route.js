/* V13.4: route projection only. The existing campaign remains the authority. */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.AstralysCampaignRoute=api;})(globalThis,function(){
"use strict";
const sequence=Object.freeze([...Array.from({length:24},(_,i)=>i),27,28,29,30,31,32,33,34,24,25,26]);
const regions=Object.freeze([
 ...Array.from({length:8},(_,i)=>Object.freeze({key:"region-"+i,chapter:0,index:i,ids:Object.freeze([i*3,i*3+1,i*3+2])})),
 ...Array.from({length:4},(_,i)=>Object.freeze({key:"realm-"+i,chapter:1,index:i,ids:Object.freeze([27+i*2,28+i*2])})),
 Object.freeze({key:"void",chapter:2,index:0,ids:Object.freeze([24,25,26])})
]);
function project({won,canPlay}){
 if(typeof won!=="function"||typeof canPlay!=="function")throw Error("Invalid progression");
 const completed=sequence.filter(won),done=new Set(completed),next=sequence.find(id=>!done.has(id))??null;
 const route=regions.map(region=>{
   const ids=region.ids.filter(id=>!done.has(id));
   const stages=ids.map(id=>Object.freeze({id,position:sequence.indexOf(id)+1,available:id===next&&canPlay(id)}));
   return Object.freeze({...region,done:region.ids.length-ids.length,total:region.ids.length,stages:Object.freeze(stages),status:!ids.length?"complete":stages.some(x=>x.available)?"current":"locked"});
 });
 return Object.freeze({completed:completed.length,total:sequence.length,next,regions:Object.freeze(route)});
}
return Object.freeze({sequence,regions,project});
});
