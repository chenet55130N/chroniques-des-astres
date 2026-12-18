/* Astralys: isolated, deterministic single-elimination tournament ledger. */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.AstralysTournament=api;})(globalThis,function(){
"use strict";
const categories=Object.freeze([
 {id:"init",name:"Tournoi des Initiés",short:"Initiés",tier:"Accessible",icon:"🥉",ids:[0,1,2,3,4,5,6]},
 {id:"guard",name:"Tournoi des Gardiens",short:"Gardiens",tier:"Difficile",icon:"🥈",ids:[7,8,9,10,11,12,13]},
 {id:"sovereign",name:"Tournoi des Souverains",short:"Souverains",tier:"Expert",icon:"🏆",ids:[16,17,18,19,20,22,23]}
].map(c=>Object.freeze({...c,ids:Object.freeze(c.ids)})));
const rounds=Object.freeze(["Quart de finale","Demi-finale","Finale"]),P="player";
const category=id=>categories.find(c=>c.id===id),nat=n=>Number.isSafeInteger(n)&&n>=0,seedOK=n=>nat(n)&&n<=4294967295,deckOK=d=>Array.isArray(d)&&d.length===50&&d.every(x=>typeof x==="string"&&x.length>0&&x.length<=100),nameOK=n=>typeof n==="string"&&n.length>0&&n.length<=120;
const clone=x=>JSON.parse(JSON.stringify(x));
const initial=()=>({version:1,nextId:1,active:null,history:[],titles:{init:0,guard:0,sovereign:0}});
function available(id,defeated){const c=category(id);return c?c.ids.filter(x=>defeated.includes(x)).length:0;}
function rng(t){t.random=(Math.imul(t.random,1664525)+1013904223)>>>0;return t.random/4294967296;}
function bracket(t,c){
 const entrants=[...c.ids];
 for(let i=entrants.length-1;i>0;i--){const j=Math.floor(rng(t)*(i+1));[entrants[i],entrants[j]]=[entrants[j],entrants[i]];}
 entrants.unshift(P);
 return [Array.from({length:4},(_,i)=>({a:entrants[2*i],b:entrants[2*i+1],winner:null})),Array.from({length:2},()=>({a:null,b:null,winner:null})),[{a:null,b:null,winner:null}]];
}
function create(id,cat,deck,deckName,seed,started){
 const t={id,category:cat,deck:deck.slice(),deckName,seed,random:seed,started,round:0,wins:0,status:"running",champion:null,rounds:null};
 t.rounds=bracket(t,category(cat));return t;
}
function register(s,cat,deck,deckName,seed,defeated,started=Date.now()){
 if(s.active||!category(cat)||available(cat,defeated)!==7||!deckOK(deck)||!nameOK(deckName)||!seedOK(seed)||!nat(started)||!nat(s.nextId)||s.nextId>=Number.MAX_SAFE_INTEGER)return false;
 s.active=create(s.nextId++,cat,deck,deckName,seed,started);return true;
}
const match=t=>t?.rounds[t.round]?.find(m=>m.a===P||m.b===P);
const opponent=t=>{const m=match(t);return m?(m.a===P?m.b:m.a):null;};
const tag=t=>t?.status==="running"?{id:t.id,round:t.round,opponent:opponent(t)}:null;
const matches=(t,m)=>{const a=tag(t);return !!a&&!!m&&a.id===m.id&&a.round===m.round&&a.opponent===m.opponent;};
function simulate(t,m){const chance=Math.max(.15,Math.min(.85,.5+(m.a-m.b)*.07));return rng(t)<chance?m.a:m.b;}
function advance(t,r){if(r<2)t.rounds[r+1].forEach((m,i)=>{m.a=t.rounds[r][2*i].winner;m.b=t.rounds[r][2*i+1].winner;});}
function end(s,status,ended){
 const t=s.active;t.status=status;t.champion=t.rounds[2][0].winner;
 if(status==="champion")s.titles[t.category]++;
 s.history.unshift({id:t.id,category:t.category,deckName:t.deckName,status,wins:t.wins,champion:t.champion,ended});
 s.history=s.history.slice(0,100);
}
function result(s,m,won,ended=Date.now()){
 const t=s.active;if(!matches(t,m)||typeof won!=="boolean"||!nat(ended))return false;
 const r=t.round;match(t).winner=won?P:opponent(t);
 if(won)t.wins++;
 for(const pair of t.rounds[r])if(pair.winner===null)pair.winner=simulate(t,pair);
 advance(t,r);
 if(!won){for(let i=r+1;i<3;i++){for(const pair of t.rounds[i])pair.winner=simulate(t,pair);advance(t,i);}end(s,"eliminated",ended);}
 else if(r===2)end(s,"champion",ended);
 else t.round++;
 return true;
}
function abandon(s,ended=Date.now()){if(s.active?.status!=="running"||!nat(ended))return false;end(s,"abandoned",ended);return true;}
function dismiss(s){if(!s.active||s.active.status==="running")return false;s.active=null;return true;}
function valid(s){
 try{
 if(!s||s.version!==1||!nat(s.nextId)||s.nextId<1||!Array.isArray(s.history)||s.history.length>100||!s.titles||!categories.every(c=>nat(s.titles[c.id])))return false;
 const history=s.history;
 if(!history.every((h,i)=>h&&nat(h.id)&&h.id>0&&h.id<s.nextId&&(!i||history[i-1].id>h.id)&&category(h.category)&&nameOK(h.deckName)&&nat(h.ended)&&nat(h.wins)&&h.wins<=3&&
 (h.status==="champion"?h.wins===3&&h.champion===P:h.wins<3&&(h.status==="abandoned"?h.champion===null:h.status==="eliminated"&&category(h.category).ids.includes(h.champion)))))return false;
 if(!categories.every(c=>s.titles[c.id]>=history.filter(h=>h.category===c.id&&h.status==="champion").length))return false;
 const t=s.active;if(t===null)return true;
 if(!t||!category(t.category)||!deckOK(t.deck)||!nameOK(t.deckName)||!seedOK(t.seed)||!nat(t.started)||t.id!==s.nextId-1||!nat(t.wins)||t.wins>3)return false;
 const replay=initial();replay.active=create(t.id,t.category,t.deck,t.deckName,t.seed,t.started);
 for(let i=0;i<t.wins;i++)if(!result(replay,tag(replay.active),true,0))return false;
 if(t.status==="eliminated"){if(!result(replay,tag(replay.active),false,0))return false;}
 if(t.status==="abandoned"){if(!abandon(replay,0))return false;}
 const e=replay.active;
 if(JSON.stringify(t)!==JSON.stringify(e))return false;
 return t.status==="running"?history.every(h=>h.id!==t.id):history[0]?.id===t.id&&history[0].status===t.status&&history[0].category===t.category&&history[0].wins===t.wins&&history[0].champion===t.champion&&history[0].deckName===t.deckName;
 }catch{return false;}
}
return Object.freeze({categories,rounds,category,initial,available,register,opponent,tag,matches,result,abandon,dismiss,valid,clone});
});
