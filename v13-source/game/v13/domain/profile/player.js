/* Profil astral : identité locale et statistiques mesurées, sans effet sur le duel. */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.AstralysProfile=api;})(globalThis,function(){
"use strict";
const modes=["campaign","free","tournament","other"];
const avatars={mage:"Mage astrale",warrior:"Guerrier de braise",oracle:"Oracle lunaire",summoner:"Invocateur",ranger:"Rôdeuse sylvestre",frost:"Gardien du givre",artificer:"Artificière",knight:"Chevalier solaire",weaver:"Tisseuse d’ombres",druid:"Druide ancien",corsair:"Corsaire des brumes",dragon:"Sentinelle draconique",fox:"Renard céleste",smith:"Forgeronne runique",specter:"Spectre astral"};
const frames={bronze:"Bronze",silver:"Argent",gold:"Or",astral:"Astral"};
const titles=[["initie","Initié astral","Remporter une victoire",x=>x.wins>=1],["centurion","Centurion","Remporter 100 victoires",x=>x.wins>=100],["fusion","Maître des fusions","Réaliser 100 fusions",x=>x.fusions>=100],["collection","Collectionneur","Posséder 50 % du catalogue",x=>x.collection>=50],["invaincu","Invaincu","Remporter 10 victoires consécutives",x=>x.best>=10],["stratege","Stratège","Gagner sans perdre de PV",x=>x.perfect>0],["champion","Champion astral","Remporter un tournoi",x=>x.trophies>0],["souverain","Souverain astral","Terminer la campagne",x=>x.final],["legende","Légende astrale","Remporter 500 victoires",x=>x.wins>=500]];
const ranks=[["Apprenti",0],["Initié",1],["Gardien céleste",25],["Souverain céleste",100],["Légende astrale",500]];
const onlineKey="astralys.profile.online-results-v1";
const n=x=>Number.isSafeInteger(x)&&x>=0?x:0;
const has=(o,k)=>Object.hasOwn(o,k);
function initial(){return {version:1,alias:"",avatar:"mage",frame:"bronze",title:"",modes:Object.fromEntries(modes.map(k=>[k,{wins:0,losses:0}])),current:0,best:0,damage:0,perfection:0,trackedDamage:0,lastTotal:null};}
function normalize(x){
 const r=initial();if(x?.version!==1)return r;
 r.alias=alias(x.alias);for(const [k,allowed] of [["avatar",avatars],["frame",frames]])if(has(allowed,x[k]))r[k]=x[k];
 if(titles.some(t=>t[0]===x.title))r.title=x.title;
 for(const k of modes)for(const f of ["wins","losses"])r.modes[k][f]=n(x.modes?.[k]?.[f]);
 for(const k of ["current","best","damage","perfection","trackedDamage"])r[k]=n(x[k]);
 if(Number.isSafeInteger(x.lastTotal)&&x.lastTotal>=0)r.lastTotal=x.lastTotal;
 return r;
}
function alias(x){return typeof x==="string"?Array.from(x.trim().replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g,"")).slice(0,24).join(""):"";}
function unlockedFrames(x){return ["bronze",...(x.wins>=10?["silver"]:[]),...(x.wins>=100?["gold"]:[]),...(x.final?["astral"]:[])];}
function rank(wins){let i=ranks.findIndex(([,v])=>v>wins);if(i<0)i=ranks.length;return {label:ranks[i-1][0],min:ranks[i-1][1],next:ranks[i]??null};}
function record(s,{mode,won,total,damage,perfect}){
 if(!modes.includes(mode)||typeof won!=="boolean"||!Number.isSafeInteger(total)||total<=0)return s;
 if(s.lastTotal===total)return s;
 const r=normalize(s);if(r.lastTotal!==total-1)r.current=0;
 r.modes[mode][won?"wins":"losses"]++;
 r.current=won?r.current+1:0;r.best=Math.max(r.best,r.current);r.lastTotal=total;
 if(Number.isSafeInteger(damage)&&damage>=0){r.damage+=damage;r.trackedDamage++;}
 if(won&&perfect===true)r.perfection++;
 return r;
}
function battles(s,progress){const merge=(k)=>Object.values(s.modes).reduce((a,r)=>a+r[k],0);return {wins:n(progress.wins),losses:n(progress.losses),olderWins:Math.max(0,n(progress.wins)-merge("wins")),olderLosses:Math.max(0,n(progress.losses)-merge("losses"))};}
function online(rows){
 const valid=x=>x&&typeof x.won==="boolean";
 const data=rows&&typeof rows==="object"&&!Array.isArray(rows)?Object.values(rows).filter(valid):[];
 return {wins:data.filter(x=>x.won).length,losses:data.filter(x=>!x.won).length};
}
return Object.freeze({modes,avatars,frames,titles,onlineKey,initial,normalize,alias,unlockedFrames,rank,record,battles,online});
});