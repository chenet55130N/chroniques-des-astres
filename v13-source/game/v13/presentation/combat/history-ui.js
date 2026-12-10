/* Record resolved public actions independently of cinema speed.
 * Do not copy the legacy log, raw game state, enemy hand, hidden cards or recipe ingredients.
 */
(function(){
 "use strict";
 const books=new WeakMap(),finished=new WeakSet();
 let battleDepth=0, deferredResult=null;
 const labels={all:"Tout",turn:"Tours",attack:"Attaques",fusion:"Fusions",effect:"Effets",pose:"Poses",result:"Résultat"};
 const get=g=>{if(!books.has(g))books.set(g,AstralysHistory.create());return books.get(g);};
 const actor=s=>s==="p"?"Toi":"Adversaire";
 const safe=(g,category,side,text,delta={})=>{if(g)try{get(g).add({turn:g.turn,category,side,text,...delta});}catch(_){}};
 const hp=g=>({p:g.p.hp,e:g.e.hp});
 const diff=(g,b)=>({playerDelta:g.p.hp-b.p,enemyDelta:g.e.hp-b.e});
 const cardName=id=>cards[id]?.name||"Carte";
 const lastEffect=new WeakMap();
 let ritualKey=null;
 const oldRitual=applyRitual;
 applyRitual=function(side,key,...args){const prior=ritualKey;ritualKey=key;try{return oldRitual.call(this,side,key,...args);}finally{ritualKey=prior;}};
 const clean=v=>typeof v==="string"?v.trim():"";
 const description=id=>clean(cards[id]?.desc).replace(/\s*Réglages expérimentaux RC4\./g,"");
 function effectNotice(g,e){
   const c=cards[e.id],who=e.side==="p"?"Tu":"L’adversaire",verb=e.side==="p"?"actives":"active";
   if(["magic","terrain","equip15","trap26"].includes(e.kind)&&c){
     const result=e.kind==="equip15"?"Équipement appliqué à "+cardName(e.target)+".":clean(e.result);
     return {title:who+" "+verb+" "+c.name+".",description:description(e.id),result};
   }
   if(e.kind==="ritual"){
     const r=RITUALS[ritualKey];
     const result=e.side==="e"&&e.recovered?"Une carte du cimetière est récupérée en main.":clean(e.result);
     return {title:who+(e.side==="p"?" déclenches ":" déclenche ")+(r?.label||"un sacrifice astral")+".",description:clean(r?.desc),result:result===r?.label?"":result};
   }
   if(e.kind==="effectsB2")return {title:"Effets actifs pendant le combat",description:clean(e.result),result:""};
   return null;
 }
 const noticeText=n=>[n.title,n.description,n.result].filter(Boolean).join("\n");
 const oldCinema=nextCinema;
 nextCinema=function(...args){
   const out=oldCinema.apply(this,args),n=cinemaCurrent?.effectNotice;
   const el=n&&document.querySelector("#cinema .cine-sub");
   if(el){
     el.textContent=[n.title,n.description,n.result].filter(Boolean).join(" — ");
     Object.assign(el.style,{position:"relative",zIndex:"20",maxWidth:"min(96%,900px)",maxHeight:"34vh",overflow:"auto",whiteSpace:"normal",overflowWrap:"anywhere",font:"600 clamp(12px,2.7vw,18px)/1.35 system-ui",background:"#101526f2",padding:"8px 12px",border:"1px solid #d5ad70",borderRadius:"8px",color:"#ffe4ae"});
     // Extend the current scene, preserving the existing next-scene callback.
     const delay=Math.min(18000,Math.max(3500,el.textContent.length*36));
     clearTimeout(cinemaTimer);cinemaTimer=setTimeout(()=>{const e=cinemaCurrent;if(e?.slot!==undefined){const tile=document.querySelector('[data-side="'+e.side+'"][data-zone="'+(e.zone||'mon')+'"][data-slot="'+e.slot+'"]');if(tile){tile.classList.add("landed");setTimeout(()=>tile.classList.remove("landed"),850);}}nextCinema();},delay);
   }
   return out;
 };
 const prevLog=log;
 log=function(message){
   const r=prevLog(message),g=game;
   // Whitelist only fixed public system phrases, never arbitrary log messages.
   if(g&&message==="Le duel commence. Tu joues en premier.")safe(g,"turn","p","Début du duel · tu joues en premier");
   return r;
 };
 const prevBattle=battle;
 battle=function(s,i,j=null){
   const g=game;if(!g)return prevBattle(s,i,j);
   const before=hp(g),a=g[s].mon[i],d=j===null?null:g[other(s)].mon[j];
   const attacker=a?.id,wasHidden=!!d?.hidden,defender=d?.id;
   let r;
   battleDepth++;
   try{r=prevBattle(s,i,j);}finally{battleDepth--;}
   if(r&&g===game){
     const visible=d&&!d.hidden;
     const target=j===null?"les points de vie":visible||!wasHidden?cardName(defender):"une carte face cachée";
     // The attacker becomes visible during an actual attack.
     safe(g,"attack",s,actor(s)+" : "+cardName(attacker)+" attaque "+target,diff(g,before));
   }
   if(!battleDepth&&deferredResult){const ended=deferredResult;deferredResult=null;recordResult(ended);}
   return r;
 };
 const prevEnqueue=enqueue;
 enqueue=function(e){
   const g=game;
   if(g&&e){
     const n=effectNotice(g,e);
     if(n){e={...e,effectNotice:n};lastEffect.set(g,n);}
     const s=e.side==="e"?"e":e.side==="p"?"p":"system";
     // Never use e.id for hidden poses; never disclose the ingredients of fusions.
     if(e.kind==="hidden")safe(g,"pose",s,actor(s)+" pose une carte face cachée.");
     else if(e.kind==="summon"&&e.id)safe(g,"pose",s,actor(s)+" invoque "+cardName(e.id)+".");
     else if(e.kind==="fusion"){
       const count=Array.isArray(e.steps)?e.steps.filter(x=>x.kind==="fusion").length:0;
       if(count)safe(g,"fusion",s,actor(s)+" réalise une fusion"+(count>1?" en chaîne ("+count+" étapes)":"")+".");
       else safe(g,"effect",s,actor(s)+" réalise une combinaison de cartes.");
     }else if(n)safe(g,"effect",s,noticeText(n));
     else if(e.kind==="grave15")safe(g,"effect",s,actor(s)+" envoie "+(Array.isArray(e.ids)?e.ids.length:0)+" carte(s) au cimetière.");
   }
   if(g&&e?.c18Rejected?.length)safe(g,"effect",e.side==="e"?"e":"p",actor(e.side)+" envoie "+e.c18Rejected.length+" carte(s) incompatible(s) au cimetière.");
   return prevEnqueue(e);
 };
 const prevTurn=transition10;
 transition10=function(...args){
   const g=game,t=g?.turn;const r=prevTurn.apply(this,args);
   if(g&&g===game&&!g.over&&g.turn!==t)safe(g,"turn",g.side,"Tour "+g.turn+" · "+actor(g.side));
   return r;
 };
 const prevDiscard=discardPose25;
 discardPose25=function(s,i){
   const g=game,id=g?.[s].hand[i],r=prevDiscard(s,i);
   if(r&&g===game)safe(g,"pose",s,actor(s)+" défausse "+(s==="p"?cardName(id):"une carte")+".");
   return r;
 };
 const prevFinish=finish,prevResult=result11;
 function recordResult(g){
   if(g===game&&!finished.has(g)){
     finished.add(g);safe(g,"result","system",g.won?"Victoire":"Défaite");
     // Existing result modal remains intact, including the original Continue action.
     const modal=document.querySelector("#overlay .modal");
     if(modal&&!modal.querySelector("[data-v133-history]")){
       const b=document.createElement("button");b.type="button";b.dataset.v133History="result";b.textContent="Historique du duel";
       b.onclick=()=>open("all",true,modal.innerHTML);modal.append(b);
     }
   }
 }
 function finishWrap(fn,w,why){const g=game,over=g?.over;const r=fn(w,why);if(g&&g===game&&!over&&g.over){if(battleDepth)deferredResult=g;else recordResult(g);}return r;}
 finish=function(w,why){return finishWrap(prevFinish,w,why);};
 result11=function(w,why){return finishWrap(prevResult,w,why);};
 const prevDuel=duelHTML;
 duelHTML=function(...args){
   const h=prevDuel.apply(this,args);
   const n=game&&!fxSpeed?lastEffect.get(game):null;
   const banner=n?'<aside role="status" style="border:1px solid #b49a65;border-radius:8px;padding:8px;margin:4px 0;background:#171c2f;color:#ffe4ae;font-size:13px"><strong>'+esc(n.title)+'</strong>'+[n.description,n.result].filter(Boolean).map(t=>'<div>'+esc(t)+'</div>').join("")+'</aside>':"";
   return game?h.replace('<div class="tools3">',banner+'<div class="tools3"><button type="button" onclick="openV133History()" '+(busy||cinemaRunning||cinemaScheduled?"disabled":"")+'>Historique</button>'):h;
 };
 let resultMarkup=null,resultGame=null;
 function open(category="all",fromResult=false,markup=null){
   if(!game||(!game.over&&(busy||cinemaRunning||cinemaScheduled)))return false;
   if(resultGame!==game){resultMarkup=null;resultGame=null;}
   if(fromResult){resultMarkup=markup;resultGame=game;}
   else if(!modalOpen){resultMarkup=null;resultGame=null;}
   const g=game,b=get(g),rows=b.list(category).reverse(),stats=b.summary();
   const filters=["all",...AstralysHistory.categories].map(k=>'<button class="'+(k===category?"active":"")+'" onclick="filterV133History(\''+k+'\')">'+labels[k]+'</button>').join("");
   const delta=(n,who)=>n?'<small>'+esc(who)+' : '+(n>0?"+":"")+n+' PV</small>':"";
   const body=rows.map(e=>'<article class="v133-history-row"><small>Tour '+e.turn+' · '+labels[e.category]+'</small><strong>'+esc(e.text.split("\n")[0])+'</strong>'+e.text.split("\n").slice(1).map(t=>'<div style="font-size:0.94em;font-weight:400;margin-top:5px;line-height:1.35">'+esc(t)+'</div>').join("")+delta(e.playerDelta,"Toi")+delta(e.enemyDelta,"Adversaire")+'</article>').join("");
   showModal('<section class="v133-history"><h2>Historique du duel</h2><p>'+stats.entries+' actions enregistrées'+(stats.dropped?' · '+stats.dropped+' anciennes actions retirées':'')+'</p>'+
     (g.over?'<div class="v133-history-summary"><p>Attaques : '+stats.attacks.p+' / '+stats.attacks.e+'</p><p>Actions de fusion : '+stats.fusions.p+' / '+stats.fusions.e+'</p><p>PV finaux : '+g.p.hp+' / '+g.e.hp+'</p></div>':'')+
     '<div class="v133-history-filters">'+filters+'</div><div class="v133-history-list">'+(body||'<p>Aucune action dans cette catégorie.</p>')+'</div><button onclick="closeV133History()">'+(resultMarkup?"Retour au résultat":"Fermer")+'</button></section>');
   return true;
 }
 function close(){const m=resultGame===game?resultMarkup:null;resultMarkup=null;resultGame=null;if(m){showModal(m);const b=document.querySelector("#overlay [data-v133-history]");if(b)b.onclick=()=>open("all",true,document.querySelector("#overlay .modal").innerHTML);}else closeModal();}
 Object.assign(globalThis,{openV133History:()=>open(),filterV133History:k=>open(k),closeV133History:close,v133HistoryRows:(k="all")=>game?get(game).list(k):[]});
})();
