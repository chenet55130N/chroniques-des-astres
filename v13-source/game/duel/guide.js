/* Independent quick-start guide; never writes game saves or sends duel actions. */
(() => {
  'use strict';
  const pages = [
    {icon:'✦', title:'Ta mission', text:'<p>Astralys est un jeu de duels et de fusions. Deux joueurs s’affrontent avec <b>8 000 PV</b>, un deck de 50 cartes et cinq cartes en main.</p><p>Réduis les PV adverses à zéro pour gagner. Si tu n’as pas encore de deck, le jeu t’en fournit un automatiquement.</p>'},
    {icon:'◇', title:'Tes cartes', text:'<p><b>Monstres :</b> attaque et défense. <b>Magies :</b> effets spéciaux. <b>Équipements :</b> renforcent les monstres compatibles. <b>Pièges :</b> se déclenchent sur une attaque adverse. <b>Terrains :</b> modifient la puissance des familles de monstres.</p><p>Les pactes, reliques et sacrifices offrent des possibilités avancées.</p>'},
    {icon:'↻', title:'Ton tour', text:'<p>Ta main est complétée jusqu’à cinq cartes. Sélectionne une carte ou plusieurs dans l’ordre souhaité, puis touche une case lumineuse. Choisis l’astre, la posture et la visibilité lorsque le jeu le propose.</p><p>Une pose ou une fusion est obligatoire, sauf exception indiquée par le jeu. Dès le deuxième tour du duel, tu peux attaquer. Termine avec <b>Fin du tour</b>.</p>'},
    {icon:'⚔', title:'Les combats', text:'<p><b>ATQ</b> = attaque ; <b>DEF</b> = défense. Les valeurs affichées intègrent les bonus actifs. Un avantage astral ajoute 500 ATQ et DEF pendant le combat.</p><p>ATQ contre ATQ : le plus faible est détruit, son propriétaire perd la différence. Contre DEF : dépasser la défense détruit le défenseur sans dégâts directs ; une attaque plus faible peut te coûter des PV.</p><p>Sans monstre adverse, touche <b>Attaquer les PV</b> : l’ATQ entière est infligée. Chaque monstre attaque une fois par tour.</p>'},
    {icon:'✧', title:'Les fusions', text:'<p>Sélectionne plusieurs cartes pour tenter de les combiner, ou joue sur un monstre déjà posé. Les cases compatibles s’illuminent : doré pour poser, violet pour fusionner, bleu pour équiper, cuivre pour remplacer.</p><p>Une combinaison réussie peut créer une carte plus puissante. Attention : une fusion incompatible peut envoyer des cartes au cimetière.</p>'},
    {icon:'♜', title:'À toi de jouer !', text:'<p>Alterne attaque et défense, exploite les terrains et les équipements, et méfie-toi des cartes face cachée. Touche une carte pour consulter ses informations lorsque le jeu le permet.</p><p>Retrouve ce guide à tout moment dans le salon ou le menu de la partie. Les duels amicaux n’octroient pas de récompenses de campagne.</p><p><b>La stratégie fait la différence.</b></p>'}
  ];
  const byId = id => document.getElementById(id);
  const dlg = byId('duelGuide'), never = byId('duelGuideNever');
  const key = 'astralys.duel.quick-guide.v1.dismissed';
  let page = 0, automatic = false;
  const read = () => { try { return localStorage.getItem(key) === '1'; } catch { return false; } };
  const write = () => { try { if (never.checked) localStorage.setItem(key,'1'); else localStorage.removeItem(key); } catch {} };
  function render() {
    const current = pages[page];
    byId('duelGuideTitle').textContent = current.icon+' '+current.title;
    byId('duelGuideText').innerHTML = current.text;
    byId('duelGuideCount').textContent = (page+1)+' / '+pages.length;
    dlg.querySelector('.guide-progress').innerHTML = pages.map((_,i)=>'<span'+(i<=page?' class="active"':'')+'></span>').join('');
    byId('duelGuidePrev').disabled = page===0;
    byId('duelGuideNext').textContent = page===pages.length-1 ? (automatic?'C’est parti !':'Fermer') : 'Suivant';
  }
  function open(auto=false) {
    if (dlg.open || byId('choice').open || !byId('cinema').hidden) return;
    automatic=auto; page=0; never.checked=read(); render(); dlg.showModal();
  }
  byId('duelGuidePrev').addEventListener('click',()=>{if(page>0){page--;render();}});
  // Persist synchronously before closing: the native close event is queued and
  // a navigation immediately after dismissal may otherwise lose the preference.
  function dismiss() { write(); dlg.close(); }
  byId('duelGuideNext').addEventListener('click',()=>{if(page<pages.length-1){page++;render();}else{if(automatic)never.checked=true;dismiss();}});
  byId('duelGuideSkip').addEventListener('click',dismiss);
  dlg.addEventListener('cancel',event=>{event.preventDefault();dismiss();});
  document.addEventListener('click',event=>{
    if(event.target.closest('[data-duel-guide]')) open();
  });
  // An invitation only prefills the room code; show the tutorial before joining.
  // Never interrupt a session already being recovered or a running match.
  const invite=/^[A-HJ-NP-Z2-9]{7}$/i.test(location.hash.slice(1));
  const newcomer=byId('deckStatus').textContent.includes('Deck de base');
  if(!read()&&!byId('lobby').hidden&&!byId('create').disabled&&(invite||newcomer)) open(true);
})();
