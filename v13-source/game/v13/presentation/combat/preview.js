/* V13.3: read-only attack preview at the player input boundary. */
(function(){
 "use strict";
 const key="v13phase1_astralys_attack_preview_v1";
 let enabled=true,pending=null;
 try{enabled=localStorage.getItem(key)!=="off";}catch(_){}
 const originalEnemy=enemyMon,originalDirect=direct,originalClose=closeModal,originalShow=showModal;
 closeModal=function(...args){pending=null;return originalClose.apply(this,args);};
 showModal=function(...args){pending=null;return originalShow.apply(this,args);};
 const format=n=>n>=100000000?"∞":String(n);
 const nameOf=m=>esc(cards[m.id].name);
 function read(target){
   if(!game||game.over||!canAttack92()||!Number.isInteger(attackFrom))return null;
   if(target!==null&&(!Number.isInteger(target)||target<0||target>=5||!game.e.mon[target]))return null;
   if(target===null&&!directReady92())return null;
   const a=game.p.mon[attackFrom],d=target===null?null:game.e.mon[target];
   const attack=effective(a).atk;
   // Do not call effective(), card lookup or astral calculation on hidden targets.
   if(d?.hidden)return AstralysCombatOutcome.preview({attack,target:{hidden:true}});
   if(!d)return AstralysCombatOutcome.preview({attack,target:null});
   const stars=combatStars94("p",a,d),power=effective(d);
   return AstralysCombatOutcome.preview({attack:attack+stars.bonusA,target:{name:nameOf(d),power:(d.mode==="atk"?power.atk:power.def)+stars.bonusD,mode:d.mode,bonusA:stars.bonusA,bonusD:stars.bonusD}});
 }
 function open(target){
   if(modalOpen)return false;
   const r=read(target);if(!r)return false;
   const a=game.p.mon[attackFrom],d=target===null?null:game.e.mon[target];
   const token={g:game,turn:game.turn,slot:attackFrom,target,a,d,report:JSON.stringify(r)};
   const outcome=r.kind==="hidden"?'<p>La carte est face cachée. Son identité, sa puissance, son astre et les conséquences de l’attaque restent inconnus.</p>':
     '<div class="v133-preview-stats"><div><small>PV adverses · perte théorique</small><strong>'+format(Math.min(game.e.hp,r.defenderDamage))+'</strong></div><div><small>Tes PV · perte théorique</small><strong>'+format(Math.min(game.p.hp,r.attackerDamage))+'</strong></div></div>'+
     (r.destroyAttacker?'<p>Ton monstre risque d’être détruit.</p>':'')+(r.destroyDefender?'<p>Le monstre adverse risque d’être détruit.</p>':'')+
     (game.final11&&!game.crown11?'<p>Néantor reste immortel tant que la Couronne n’est pas activée.</p>':'');
   showModal('<section class="v133-preview"><h2>Prévisualisation de l’attaque</h2><p><strong>'+nameOf(a)+'</strong> · '+format(r.attack)+' ATK'+(r.kind==="hidden"?' avant avantage astral':'')+'</p>'+
      '<p>Cible : '+(r.kind==="hidden"?'Carte face cachée':r.kind==="direct"?'Points de vie adverses':r.target.name+' · '+format(r.target.power)+' '+r.target.mode.toUpperCase())+'</p>'+
      (r.target?.bonusA||r.target?.bonusD?'<small>Avantage astral inclus dans le calcul.</small>':'')+outcome+
      '<small>Estimation avant réactions : pièges, protections et effets spéciaux peuvent modifier le résultat.</small>'+
      '<div class="choices"><button onclick="cancelV133Attack()">Annuler</button><button class="primary" onclick="confirmV133Attack()">Attaquer</button></div></section>');
   pending=token;
   return true;
 }
 function confirm(){
   const p=pending;
   if(!p||!modalOpen)return false;
   const current=read(p.target);
   if(p.g!==game||p.turn!==game.turn||p.slot!==attackFrom||p.a!==game.p.mon[p.slot]||
       (p.target!==null&&p.d!==game.e.mon[p.target])||!current||p.report!==JSON.stringify(current)){
     closeModal();render();return false;
   }
   closeModal();
   return p.target===null?originalDirect():originalEnemy(p.target);
 }
 function cancel(){if(!pending)return false;closeModal();render();return true;}
 enemyMon=function(i){
   if(enabled&&!game?.pr12&&canAttack92()&&game.e.mon[i])return open(i);
   return originalEnemy(i);
 };
 direct=function(){
   if(enabled&&!game?.pr12&&directReady92())return open(null);
   return originalDirect();
 };
 function settings(){
   showModal('<h2>Prévisualisation des attaques</h2><p>Afficher une estimation avant chaque attaque du joueur, avec possibilité d’annuler.</p><div class="choices"><button class="'+(enabled?"active":"")+'" onclick="setV133Preview(true)">Activée</button><button class="'+(!enabled?"active":"")+'" onclick="setV133Preview(false)">Désactivée</button><button onclick="closeModal()">Fermer</button></div><small>Les cartes cachées ne sont jamais révélées. Le tutoriel conserve son fonctionnement.</small>');
 }
 function set(v){enabled=v===true;try{localStorage.setItem(key,enabled?"on":"off");}catch(_){}settings();}
 Object.assign(globalThis,{confirmV133Attack:confirm,cancelV133Attack:cancel,openV133PreviewSettings:settings,setV133Preview:set,v133PreviewEnabled:()=>enabled,v133ReadAttack:read});
})();
