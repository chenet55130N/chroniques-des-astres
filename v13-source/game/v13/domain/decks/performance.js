/* Read-only player-deck analytics. No dependency on gameplay or random generation. */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.AstralysDeckPerformance=api;})(globalThis,function(){
 "use strict";
 const MAX=250,VERSION=1,keys=["draw","use","damage","eliminated","fusion","heal"],nat=n=>Number.isSafeInteger(n)&&n>=0;
 const fingerprint=d=>JSON.stringify(d.slice().sort());
 const validId=id=>typeof id==="string"&&id.length>0&&id.length<=100&&!["__proto__","constructor","prototype"].includes(id);
 const validDeck=d=>Array.isArray(d)&&d.length===50&&d.every(validId);
 function tally(xs){const m=new Map();for(const id of xs)m.set(id,(m.get(id)||0)+1);return m;}
 function removed(before,after){const remaining=tally(after),out=[];for(const id of before){const n=remaining.get(id)||0;if(n)remaining.set(id,n-1);else out.push(id);}return out;}
 function create(id,deck,mode,opponent,time,slot=0,label=""){
   if(typeof id!=="string"||!id||id.length>100||!validDeck(deck)||!["campaign","free"].includes(mode)||!nat(time)||!(typeof opponent==="string"||Number.isInteger(opponent)))return null;
   return {version:VERSION,id,deck:deck.slice().sort(),mode,opponent:String(opponent).slice(0,100),time,slot,label:String(label).slice(0,40),stats:{}};
 }
 function validStats(stats,deck){
   return !!stats&&typeof stats==="object"&&!Array.isArray(stats)&&Object.keys(stats).length<=50&&Object.entries(stats).every(([id,s])=>deck.includes(id)&&s&&typeof s==="object"&&keys.every(k=>nat(s[k])&&s[k]<=100000000));
 }
 function validSession(s){return !!s&&s.version===VERSION&&typeof s.id==="string"&&s.id.length>0&&s.id.length<=100&&validDeck(s.deck)&&["campaign","free"].includes(s.mode)&&typeof s.opponent==="string"&&s.opponent.length<=100&&nat(s.time)&&Number.isInteger(s.slot)&&s.slot>=0&&s.slot<5&&typeof s.label==="string"&&s.label.length<=40&&validStats(s.stats,s.deck);}
 function bump(s,id,key,n=1){
   if(!s||!keys.includes(key)||!validId(id)||!s.deck.includes(id)||!nat(n)||n===0)return;
   const row=Object.hasOwn(s.stats,id)?s.stats[id]:(s.stats[id]=Object.fromEntries(keys.map(k=>[k,0])));
   row[key]=Math.min(100000000,row[key]+n);
 }
 function result(s,won,turn,reason,time){
   if(!validSession(s)||typeof won!=="boolean"||!nat(turn)||turn<1||!nat(time))return null;
   return {...JSON.parse(JSON.stringify(s)),won,turn,reason:["pv","deck","abandon","other"].includes(reason)?reason:"other",ended:time};
 }
 const validResult=r=>validSession(r)&&typeof r.won==="boolean"&&nat(r.turn)&&r.turn>=1&&nat(r.ended)&&["pv","deck","abandon","other"].includes(r.reason);
 function normalize(value){return Array.isArray(value)?value.filter(validResult).filter((r,i,a)=>a.findIndex(x=>x.id===r.id)===i).slice(-MAX):[];}
 function append(rows,row){const list=normalize(rows);return validResult(row)&&!list.some(x=>x.id===row.id)?list.concat(row).slice(-MAX):list;}
 function filter(rows,deck,{mode="all",recent=0,opponent="all"}={}){
   const f=fingerprint(deck),r=normalize(rows).filter(x=>fingerprint(x.deck)===f&&(mode==="all"||x.mode===mode)&&(opponent==="all"||x.opponent===opponent));
   return recent?r.slice(-recent):r;
 }
 function summary(rows,deck){
   const result={total:rows.length,wins:0,losses:0,turns:0,reasons:{pv:0,deck:0,abandon:0,other:0},cards:{}};
   for(const id of new Set(deck))if(validId(id))result.cards[id]={...Object.fromEntries(keys.map(k=>[k,0])),winUses:0};
   for(const x of rows){result.wins+=+x.won;result.losses+=+!x.won;result.turns+=x.turn;if(!x.won)result.reasons[x.reason]++;
     for(const [id,s] of Object.entries(x.stats)){if(!Object.hasOwn(result.cards,id))continue;for(const k of keys)result.cards[id][k]+=s[k];if(x.won&&s.use>0)result.cards[id].winUses++;}
   }
   result.rate=result.total?Math.round(result.wins/result.total*1000)/10:null;
   result.avgTurns=result.total?Math.round(result.turns/result.total*10)/10:null;
   return result;
 }
 function revisions(rows){const grouped=new Map();for(const r of normalize(rows)){const f=fingerprint(r.deck);if(!grouped.has(f))grouped.set(f,{deck:r.deck,first:r.time,rows:[]});grouped.get(f).rows.push(r);}return [...grouped.values()].map(g=>({...g,...summary(g.rows,g.deck)}));}
 return Object.freeze({MAX,keys,create,validSession,bump,result,append,normalize,filter,summary,revisions,fingerprint,removed,validDeck});
});
