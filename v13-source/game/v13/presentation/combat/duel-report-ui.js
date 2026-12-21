/* Adds a read-only strategic report to a confirmed solo result. */
(function(){
 "use strict";
 const R=AstralysDuelReport,field="duelReportV1";
 let depth=0,pending=null;
 const eligible=g=>g?.p&&g?.e&&!g.pr12&&!g.trialV14&&g.d11?.id!=="orevan12";
 const state=g=>eligible(g)&&R.valid(g[field])?g[field]:null;
 const safe=fn=>{try{return fn();}catch(e){console.warn("Astralys : bilan stratégique indisponible",e);}};
 const observe=g=>{const s=state(g);if(s)R.observe(s,g.turn,g.p.hp,g.e.hp);};
 const begin=begin11;
 begin11=function(...args){const previous=game,r=begin.apply(this,args);safe(()=>{if(game!==previous&&eligible(game)&&!game.over){const s=R.create(game.turn,game.p.hp,game.e.hp);if(s)game[field]=s;}});return r;};
 function flush(){if(depth||!pending)return;const {g,why}=pending;pending=null;safe(()=>{if(g===game&&g.over){observe(g);attach(g,why);}});}
 function wrap(fn,before,after){return function(...args){
   const g=game,s=state(g);let b,r;depth++;
   try{if(s&&before)b=safe(()=>before(g,args));r=fn.apply(this,args);if(s&&g===game){safe(()=>{if(after)after(g,s,args,b,r);observe(g);});}return r;}
   finally{depth--;flush();}
 };}
 render=wrap(render);damage=wrap(damage);
 // Count removals only within resolved combat; not sacrifices or transformations.
 battle=wrap(battle,g=>g.e.mon.slice(),(g,s,args,b,ok)=>{if(ok&&b)s.removed+=b.filter((m,i)=>m&&!g.e.mon[i]).length;});
 cast=wrap(cast);applyPact10=wrap(applyPact10);applyRitual=wrap(applyRitual);
 resolvePower4=wrap(resolvePower4);transition10=wrap(transition10);commitCore=wrap(commitCore);commitEquip8=wrap(commitEquip8);
 function finishing(fn){return function(w,why){const g=game,over=g?.over;depth++;try{const r=fn.apply(this,arguments);if(eligible(g)&&g===game&&!over&&g.over&&!pending)pending={g,why};return r;}finally{depth--;flush();}};}
 finish=finishing(finish);result11=finishing(result11);
 const escHtml=x=>String(x).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const fmt=n=>n===null?"—":Number(n).toLocaleString("fr-FR");
 const stat=(l,n)=>'<div><small>'+escHtml(l)+'</small><b>'+fmt(n)+'</b></div>';
 function graph(r){
   if(r.points.length<2)return '<p class="dpr-note">Courbe indisponible : pas assez de relevés de PV.</p>';
   const max=Math.max(8000,...r.points.flatMap(a=>a.slice(1))),start=r.points[0][0],span=Math.max(1,r.points.at(-1)[0]-start);
   const line=k=>r.points.map((a,i)=>(i?"L":"M")+(36+(r.points.at(-1)[0]===start?i/(r.points.length-1):(a[0]-start)/span)*264).toFixed(2)+" "+(108-a[k]*91/max).toFixed(2)).join(" ");
   return '<div class="dpr-chart"><svg viewBox="0 0 310 132" width="100%" role="img" aria-label="Évolution des points de vie observés. Toi : '+fmt(r.final.p)+' PV, adversaire : '+fmt(r.final.e)+' PV."><g stroke="#61566f" stroke-width=".6"><path d="M36 17H300M36 62.5H300M36 108H300"/></g><g fill="#e1d6c6" font-size="9"><text x="1" y="20">'+max+'</text><text x="1" y="66">'+Math.round(max/2)+'</text><text x="20" y="111">0</text><text x="36" y="127">Début</text><text x="300" y="127" text-anchor="end">Tour '+r.points.at(-1)[0]+'</text></g><path d="'+line(1)+'" fill="none" stroke="#f1ca7d" stroke-width="2.5"/><path d="'+line(2)+'" fill="none" stroke="#9abfff" stroke-dasharray="4 2" stroke-width="2.2"/></svg><div class="dpr-legend"><span>● Toi</span><span>◆ Adversaire</span></div><small>Relevés de PV par tour'+(r.compressed?' · anciens relevés condensés':'')+'.</small></div>';
 }
 function attach(g,why){
   const modal=document.querySelector("#overlay .modal"),next=[...(modal?.querySelectorAll("button.primary")||[])].find(b=>b.textContent.trim()==="Continuer");
   if(!modal||!next||modal.querySelector(".dpr"))return;
   const a=g.deckAnalyticsV1,s=state(g),r=R.summarize(s,globalThis.v133HistoryRows?.()||[],!!g.won,why,a?.stats,{p:g.p.hp,e:g.e.hp});
   const card=r.card&&cards[r.card.id],metric={damage:"PV retirés attribués",eliminated:"éliminations attribuées",fusion:"participations à une fusion",heal:"PV soignés attribués",use:"exemplaires engagés"};
   const el=document.createElement("section");el.className="dpr";
   el.innerHTML='<h3>Bilan stratégique</h3><div class="dpr-grid">'+stat("Tes PV restants",r.final.p)+stat("PV adverses restants",r.final.e)+'</div><details><summary>Voir le détail du bilan</summary><div class="dpr-grid">'+stat("PV perdus par toi",r.lostP)+stat("PV perdus par l’adversaire",r.lostE)+stat("Attaques enregistrées",r.attacks)+stat("Actions de fusion",r.fusions)+stat("Monstres adverses éliminés en combat",r.removed)+'</div>'+(!s?'<p class="dpr-note">Duel commencé avant la mise à jour : bilan partiel.</p>':'<p class="dpr-note">PV perdus : variations observées, soins et effets compris ; ce ne sont pas uniquement des dégâts infligés.</p>')+graph(r)+'<h4>Moment marquant</h4><p>'+(r.decisive?'Tour '+r.decisive.turn+' : '+fmt(r.decisive.loss)+' PV perdus '+(r.decisive.side==="p"?"par toi":"par l’adversaire")+' lors d’une attaque.':'Aucune perte de PV pendant une attaque enregistrée.')+'</p>'+(r.decisive?'<button type="button" onclick="openV133ReportTurn('+r.decisive.turn+')">Voir le tour '+r.decisive.turn+'</button>':'')+'<h4>Carte marquante</h4><p>'+(card?'<b>'+escHtml(card.name)+'</b> · '+fmt(r.card.count)+' '+metric[r.card.metric]:'Aucune contribution individuelle mesurable.')+'</p>'+(r.advice?'<h4>Autre choix possible</h4><p>'+escHtml(r.advice)+'</p>':'')+(a&&Number.isInteger(a.slot)&&a.slot>=0&&a.slot<5?'<button type="button" class="dpr-deck" onclick="astralysReportDeck('+a.slot+')">Continuer et analyser mon deck</button>':'')+'</details>';
   next.before(el);
 }
 // Use canonical Continue (never re-settle the duel) before navigating to the deck analyzer.
 globalThis.astralysReportDeck=function(slot){if(!game?.over||!Number.isInteger(slot)||slot<0||slot>=5)return;const b=[...document.querySelectorAll("#overlay .modal button.primary")].find(x=>x.textContent.trim()==="Continuer");if(b){b.click();globalThis.v131Analyze(slot);}};
})();
