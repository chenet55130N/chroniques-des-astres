/* Descriptive observations only. No engine calls, random values or card secrets. */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.AstralysDuelReport=api;})(globalThis,function(){
 "use strict";
 const MAX=240,integer=n=>Number.isSafeInteger(n)&&n>=0,point=(turn,p,e)=>integer(turn)&&integer(p)&&integer(e);
 function create(turn,p,e){return point(turn,p,e)?{version:1,points:[[turn,p,e]],lostP:0,lostE:0,removed:0,compressed:false}:null;}
 function valid(s){return !!s&&s.version===1&&Array.isArray(s.points)&&s.points.length>0&&s.points.length<=MAX&&s.points.every(a=>Array.isArray(a)&&a.length===3&&point(...a))&&integer(s.lostP)&&integer(s.lostE)&&integer(s.removed);}
 function observe(s,turn,p,e){
   if(!valid(s)||!point(turn,p,e))return;
   const last=s.points.at(-1);if(last[0]===turn&&last[1]===p&&last[2]===e)return;
   s.lostP+=Math.max(0,last[1]-p);s.lostE+=Math.max(0,last[2]-e);
   // One initial sample and one final observed sample per turn, with the initial sample retained.
   if(s.points.length>1&&last[0]===turn)s.points[s.points.length-1]=[turn,p,e];
   else s.points.push([turn,p,e]);
   if(s.points.length>MAX){s.points.splice(1,1);s.compressed=true;}
 }
 function impact(rows,won){
   const key=won?"enemyDelta":"playerDelta";
   const best=rows.filter(r=>r.category==="attack"&&integer(r.turn)&&Number.isFinite(r[key])&&r[key]<0)
     .reduce((a,r)=>!a||r[key]<a[key]?r:a,null);
   return best?{turn:best.turn,loss:-best[key],side:won?"e":"p"}:null;
 }
 function standout(stats){
   const rows=Object.entries(stats||{}).filter(([id,x])=>typeof id==="string"&&x&&typeof x==="object");
   for(const metric of ["damage","eliminated","fusion","heal","use"]){
     const best=rows.filter(([,x])=>integer(x[metric])&&x[metric]>0).sort((a,b)=>b[1][metric]-a[1][metric]||a[0].localeCompare(b[0]))[0];
     if(best)return {id:best[0],metric,count:best[1][metric]};
   }return null;
 }
 function advice(won,why,state,fusions,decisive){
   if(/abandon/i.test(why))return "Duel interrompu : reprends l’analyse sur une partie menée à son terme.";
   if(/deck|pioche/i.test(why))return won?"La réserve adverse s’est épuisée. Surveille aussi tes propres cartes restantes lors des duels longs.":"Ta réserve s’est épuisée. Surveille le nombre de cartes restantes et évite les défausses sans bénéfice.";
   if(!won&&decisive)return "Revois le tour "+decisive.turn+" dans l’historique : compare les valeurs effectives d’ATQ et de DEF avant d’engager un combat.";
   if(won&&state&&state.lostP===0)return "Aucun PV perdu pendant les relevés. Conserve les séquences qui ont protégé tes points de vie.";
   if(fusions===0)return "Aucune fusion enregistrée : vérifie les recettes déjà découvertes qui sont réalisables avec ton deck.";
   if(won)return "Repère les cartes qui ont contribué à cette victoire avant de modifier ton deck.";
   return "Analyse les effets et les attaques dans l’historique avant de modifier ton deck.";
 }
 function summarize(s,rows,won,why,stats,final){
   const state=valid(s)?s:null,events=Array.isArray(rows)?rows:[],fusions=events.filter(r=>r.category==="fusion"&&r.side==="p").length,decisive=impact(events,won);
   return {won,final,points:state?state.points:[],compressed:!!state?.compressed,lostP:state?.lostP??null,lostE:state?.lostE??null,removed:state?.removed??null,fusions,attacks:events.filter(r=>r.category==="attack"&&r.side==="p").length,decisive,card:standout(stats),advice:advice(won,String(why),state,fusions,decisive)};
 }
 return Object.freeze({create,valid,observe,summarize,standout});
});
