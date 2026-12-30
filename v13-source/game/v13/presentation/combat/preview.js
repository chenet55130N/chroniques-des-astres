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
   // Do not call effective(), card lookup or astral calculation on hidden targets.
   if(d?.hidden){
     const attacker=effective(a,"p");
     return {...AstralysCombatOutcome.preview({attack:attacker.atk,target:{hidden:true}}),attacker};
   }
   const {attacker,defender,mode,bonusA,bonusD}=combatPower("p",a,d);
   const matchup=d?{name:nameOf(d),power:defender[mode],stats:defender,mode,bonusA,bonusD}:null;
   return {...AstralysCombatOutcome.preview({attack:attacker.atk,target:matchup}),attacker};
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
   showModal('<section class="v133-preview"><h2>Prévisualisation de l’attaque</h2><p><strong>'+nameOf(a)+'</strong> · '+combatPreviewStats(r.attacker,'atk')+(r.kind==="hidden"?' (avant avantage astral)':'')+'</p>'+
      '<p>Cible : '+(r.kind==="hidden"?'Carte face cachée':r.kind==="direct"?'Points de vie adverses':r.target.name+' · '+combatPreviewStats(r.target.stats,r.target.mode))+'</p>'+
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


/* Fusion review: a read-only, two-stage presentation of the actual placement plan.
   No card ownership, random draw, discovery or combat state changes until confirm. */
const AstralysFusionReview = (() => {
  'use strict';
  let pending = null;
  const previousClose = closeModal;
  closeModal = function(...args) { pending = null; return previousClose.apply(this,args); };
  const button = (label, action, primary=false) =>
    '<button type="button" class="'+(primary?'primary':'fusion-cancel123')+'" onclick="AstralysFusionReview.'+action+'">'+label+'</button>';
  const safePower = (id, opt) => cardHTML(cards[id],opt || {});
  function title(steps) {
    const successes=steps.filter(s=>s.kind==='fusion').length, fails=steps.some(s=>s.kind==='fail');
    return fails ? (successes?'Fusion partiellement réussie':'Fusion échouée') : successes?'Fusion réussie':'Assemblage des cartes';
  }
  function stageLabel(step) {
    if(step.kind==='fusion') return ['success','✓ Fusion réussie'];
    if(step.kind==='equip') return ['equip','+ Équipement associé'];
    return ['fail','✕ Échec · carte de droite conservée'];
  }
  function card(id, power, final=false, intermediate=false) {
    return '<div class="fusion-review-node'+(final?' is-final':intermediate?' is-intermediate':'')+'"'+
      (final?' aria-label="Résultat final"':'')+'>'+safePower(id,power)+'</div>';
  }
  function tree(r) {
    const steps=r.calc.steps, last=steps.length-1, rows=[];
    for(let i=0;i<steps.length;i++){
      const s=steps[i], [kind,label]=stageLabel(s);
      // The left card after the first level is the actual previous result, not a
      // second copy of an ingredient. Intermediate cards carry their printed stats.
      const left=i===0?r.ingredientPower(s.a,0,true):{};
      const right=r.ingredientPower(s.b,i,false);
      rows.push('<div class="fusion-review-row" data-fusion-step="'+(i+1)+'">'+card(s.a,left,false,i>0)+card(s.b,right)+'</div>'+
        '<div class="fusion-review-link '+kind+(i===last?' last':'')+'"><span>'+label+'</span></div>');
    }
    const result=r.calc.result.id;
    rows.push('<div class="fusion-review-result"><small>Carte finale</small>'+card(result,r.power,true)+'</div>');
    return '<div class="fusion-review-tree" aria-label="Arbre de fusion">'+rows.join('')+'</div>';
  }
  function warnings(r) { return r.notices ? '<div class="fusion-review-warnings">'+r.notices+'</div>' : ''; }
  function isPage(stage) {
    return !!pending && modalOpen && !!document.querySelector('#overlay .fusion-review[data-stage="'+stage+'"]');
  }
  function validate(r) {
    if(!r || r.game!==game || r.turn!==game.turn || !r.valid()) { closeModal(); render(); return false; }
    return true;
  }
  function review(r) {
    invocation91=null;
    showModal('<section class="fusion-review" data-stage="tree"><h2>'+esc(title(r.calc.steps))+'</h2>'+
      '<div class="fusion-review-scroll">'+tree(r)+warnings(r)+'</div>'+
      '<div class="fusion-review-actions">'+button('Annuler la fusion','cancel()')+button('Continuer','next()',true)+'</div></section>');
  }
  function setup(r) {
    const c=cards[r.calc.result.id], mode=r.mode;
    let controls='', actions='';
    if(mode==='monster'){
      const u=r.choice || {star:c.stars[0],mode:'atk',hidden:!r.forced};
      invocation91={stars:c.stars.slice(),star:u.star,mode:u.mode,hidden:r.forced?false:u.hidden,forced:r.forced,zone:r.zone,i:r.i};
      const choice=(label,id,action)=>'<div class="fusion-review-choice"><label for="'+id+'">'+label+'</label><button type="button" id="'+id+'" onclick="toggleInvocation91(\''+action+'\')"></button></div>';
      controls='<details class="astral-inline"><summary>☉ Mémo astral</summary>'+astralMemoHTML(c.stars)+'</details>'+
        '<div class="fusion-review-options">'+choice('Astre','invStar91','star')+choice('Position','invMode91','mode')+
        '<div class="hint91" id="invHint91"></div>'+
        (r.forced?'<div class="fusion-review-visible"><span aria-hidden="true">🔒</span> <span id="invHidden91"></span></div>':choice('Visibilité','invHidden91','hidden'))+'</div>';
      actions=button('Retour','back()')+button(r.forced?'Valider la fusion':'Valider la pose','confirm()',true);
    }else if(mode==='targets'){
      controls='<h3>Choisis le monstre à équiper</h3><div class="fusion-review-targets">'+r.targets.map(i=>
        '<button type="button" onclick="AstralysFusionReview.confirm('+i+')">'+cardHTML(cards[game.p.mon[i].id],effective(game.p.mon[i],'p'))+'</button>').join('')+'</div>';
      actions=button('Retour','back()');
    }else{
      actions=button('Retour','back()')+button(mode==='reuse'?'Confirmer l’équipement':'Valider la fusion','confirm()',true);
    }
    showModal('<section class="fusion-review" data-stage="setup"><h2>'+esc(mode==='monster'?'Invocation du monstre':mode==='targets'||mode==='reuse'?'Équipement':'Confirmation de la fusion')+'</h2>'+
      '<div class="fusion-review-scroll"><div class="fusion-review-setup-card">'+card(c.id,r.power,true)+'</div>'+
      '<div class="details">'+describe(c.id,r.power)+'</div>'+warnings(r)+controls+'</div>'+
      '<div class="fusion-review-actions">'+actions+'</div></section>');
    if(mode==='monster')refreshInvocation91();
  }
  function open(r) {
    if(!r.calc?.steps?.length) return false;
    pending={...r,game,turn:game.turn,ingredientPower:r.ingredientPower||(()=>({}))};
    review(pending);
    return true;
  }
  function next() { if(isPage('tree') && validate(pending)) setup(pending); }
  function back() {
    if(!isPage('setup') || !validate(pending))return;
    if(invocation91) pending.choice={star:invocation91.star,mode:invocation91.mode,hidden:invocation91.hidden};
    review(pending);
  }
  function cancel() { if(isPage('tree'))closeModal(); }
  function confirm(target) {
    if(!isPage('setup') || !validate(pending))return;
    const r=pending,u=invocation91;
    if(r.mode==='monster' && (!u || !cards[r.calc.result.id].stars.includes(u.star)))return;
    if(r.mode==='targets' && !r.targets.includes(target))return;
    const options=r.mode==='monster'?{star:u.star,mode:u.mode,hidden:r.forced?false:u.hidden}:{target};
    r.commit(options);
  }
  // Existing solo hand/slot flow: hold the exact selected slots and identities.
  function placement(zone,i,calc,power,initial,directEquip=false) {
    const p=game.p, indexes=selected.slice(), ids=indexes.map(j=>p.hand[j]), field=p[zone][i];
    const c=cards[calc.result.id], forced=fused8(calc);
    let notices='';
    if(initial && calc.steps.some(s=>s.kind==='fail')){
      notices+='<p class="replace-note93">'+esc(cards[initial.id].name)+' rejoint le cimetière (avec ses éventuels équipements). '+esc(c.name)+' prend sa place.</p>';
    }
    if(zone==='sup' && AstralysFieldFusion.members(p,i).length>1)notices+='<p class="replace-note93">Tous les fragments de cette case rejoindront le cimetière.</p>';
    if(calc.discarded?.length)notices+='<p class="replace-note93">Équipement incompatible : '+esc(calc.discarded.map(id=>cards[id].name).join(', '))+'. Au cimetière après validation.</p>';
    return open({calc,power,notices,zone,i,forced,mode:c.type==='monster'&&!directEquip?'monster':'support',
      ingredientPower:(id,step,left)=>fusionIngredientPower(id,zone,left&&step===0?initial:null),
      valid:()=>canPlay()&&fieldTarget==='placing'&&game.p===p&&p[zone][i]===field&&
        indexes.length===selected.length&&indexes.every((j,k)=>selected[k]===j&&p.hand[j]===ids[k])&&!!slotKind8(zone,i),
      commit:o=>directEquip?commitEquip8(i):commit(zone,i,o.star??0,o.mode||(c.type==='trap'?'set':'cast'),o.hidden??false)});
  }
  return {open,placement,next,back,cancel,confirm};
})();
