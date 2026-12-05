/* V13.2: campaign-only enemy composition; no catalogue mutation. */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.AstralysEnemyBalance=api;})(globalThis,function(){
 "use strict";
 // Calibrated against the reward-aware policy; preserve all boss powers.
 const settings=Object.freeze({21:6,25:3,26:-4,28:20,30:20,32:20,34:20});
 const masterIds=new Set([28,30,32,34]);
 function adjust(id,deck,catalog,lookup,protectedIds,limit,validate,options={}){
   const signedCount=options.count??settings[id]??0, strengthen=signedCount<0;
   const count=Math.abs(signedCount),tier=options.tier??(strengthen?4:masterIds.has(id)?2:3);
   const next=deck.slice();
   if(!count)return next;
   const protectedSet=new Set(protectedIds);
   const candidates=next.map((id,i)=>({id,i,c:lookup(id)}))
     .filter(x=>x.c?.type==="monster"&&!protectedSet.has(x.id)&&(strengthen?x.c.tier<4:x.c.tier>=4))
     .sort((a,b)=>(strengthen?1:-1)*((a.c.atk+a.c.def)-(b.c.atk+b.c.def))||a.i-b.i);
   let changed=0;
   for(const x of candidates){
     if(changed>=count)break;
     const pool=catalog.filter(c=>c.type==="monster"&&!protectedSet.has(c.id)&&c.f===x.c.f&&c.tier===tier&&
       next.filter(id=>id===c.id).length<limit(c.id)&&(strengthen?c.atk+c.def>x.c.atk+x.c.def:c.atk+c.def<x.c.atk+x.c.def))
       .sort((a,b)=>(b.atk+b.def)-(a.atk+a.def)||a.id.localeCompare(b.id));
     if(pool.length){next[x.i]=pool[0].id;changed++;}
   }
   if(next.length!==50||!validate(next)||!next.every(id=>lookup(id)&&next.filter(x=>x===id).length<=limit(id)))throw Error("Invalid enemy balance");
   if(deck.filter(id=>lookup(id).type!=="monster").join("|")!==next.filter(id=>lookup(id).type!=="monster").join("|"))throw Error("Support deck altered");
   for(const id of protectedSet)if(deck.filter(x=>x===id).length!==next.filter(x=>x===id).length)throw Error("Protected card altered");
   return next;
 }
 return Object.freeze({settings,adjust});
});
