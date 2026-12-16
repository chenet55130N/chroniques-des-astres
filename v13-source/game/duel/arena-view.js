/* Arena presentation only. The referee still supplies all hidden/public information and combat results. */
const AstralysDuelView = (() => {
  const landscapes = new Set(['T0','T1','T2','T3','T4']);
  const icons = {
    atk:'<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3 13 10-10 1-2-3 1-9 10m-1-3 5 5m-4-1-2 2"/></svg>',
    def:'<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.5 14 4v4c0 3-3 5.5-6 7-3-1.5-6-4-6-7V4Z"/><path d="M8 4v8"/></svg>'
  };
  const labels={magic:'Magie',trap:'Piège',pact:'Pacte',relic:'Relique'};
  function cardFace(card,imageTag,esc,order=-1,power=card) {
    const kind = card.type==='monster'?'monster':card.type==='trap'?'trap':card.type==='pact'||card.type==='relic'?'pact':'magic';
    const stats = kind!=='monster'?esc(labels[kind]):power?'<b>A '+esc(power.atk)+'</b><b>D '+esc(power.def)+'</b>':'À la pose';
    return '<span class="duel-card-face card-'+kind+'">'+
      '<span class="duel-card-name">'+esc(card.name)+'</span>'+
      '<span class="duel-card-art">'+imageTag(card)+'</span>'+
      '<span class="duel-card-stats">'+stats+'</span>'+
      (order>=0?'<span class="duel-card-order">'+(order+1)+'</span>':'')+'</span>';
  }
  function hud(label, s, side, delta) {
    const hp=Math.max(0,Number(s.hp)||0), ratio=Math.min(100,hp/80);
    return '<div class="duel-hud duel-hud-'+side+(delta?' has-hit':'')+'">'+
      '<div class="duel-hud-value"><span>'+label+'</span><strong>'+hp+' <small>PV</small></strong>'+
      (delta?'<span class="duel-damage" aria-hidden="true">'+delta+'</span>':'')+
      '<span class="duel-hp-track"><i style="width:'+ratio+'%"></i></span></div>'+
      '<div class="duel-deck" title="Main : '+s.handCount+' carte(s)"><small>DECK</small><b>'+s.deckCount+'<em>/50</em></b>'+
      '<span>Cim. '+s.graveCount+'</span></div></div>';
  }
  function slots(side,zone,fields,ctx) {
    const {board,attacker,selected,esc,imageTag,aimReady,placementZones} = ctx;
    const mine=side==='mine', units=zone==='mon', label=units?'Monstre':'Soutien';
    return '<div class="duel-row duel-row-'+side+' duel-row-'+zone+'" aria-label="'+
      (mine?'Votre terrain':'Terrain adverse')+' · '+label+'">'+fields.map((m,i)=>{
      const c=(!mine&&m?.hidden)?null:m?.card, target=!!m&&!mine&&units&&aimReady, aiming=!!m&&mine&&units&&attacker===i;
      const place=mine&&board.myTurn&&!board.over&&selected.length&&!board.played&&placementZones?.[zone]?.[i];
      const classes=['slot',units?'unit':'support',m?'occupied':'vacant',m?.hidden?'hiddenCard':'',
        target?'target':'',aiming?'aiming':'',place?'placement place-'+place:'',units&&m?.mode==='def'?'defense':''].filter(Boolean).join(' ');
      const caption = c?.name || (m?'Face cachée':label+' '+(i+1));
      let visual='<span class="duel-vacant">'+label+' '+(i+1)+'</span>';
      if(m?.hidden) {
        visual='<span class="duel-card-back"><span>✦</span></span>'+
          (units?'<span class="duel-slot-flag">'+(m.mode==='atk'?'ATK':'DEF')+'</span>':'');
      }
      if(c&&(!m.hidden||mine&&!units)) {
        const mode=m.mode==='def'?'def':'atk';
        visual=units
          ? '<span class="duel-mini duel-mini-'+mode+'">'+imageTag(c)+
            '<span class="duel-unit-star" aria-hidden="true">✦</span>'+
            '<span class="duel-plaque">'+['atk','def'].map(stat=>'<span class="duel-power'+(mode===stat?' duel-power-active':'')+'">'+icons[stat]+'<b>'+esc(m[stat])+'</b></span>').join('')+'</span>'+
            (m.used?'<span class="duel-used" title="Action terminée">✓</span>':'')+'</span>'
          : cardFace(c,imageTag,esc);
      }
      return '<button type="button" class="'+classes+'" aria-label="'+(mine?'Moi':'Adversaire')+' · '+label+
        ' '+(i+1)+' · '+esc(caption)+(units&&c&&!m.hidden?' · ATK '+esc(m.atk)+' · DEF '+esc(m.def):'')+'" data-field="'+side+'/'+zone+'/'+i+'"'+
        (aiming?' aria-pressed="true"':'')+'>'+visual+'</button>';
    }).join('')+'</div>';
  }
  function render({room,selected,attacker,damage,placementZones,powerState,esc,imageTag,button}) {
    const b=room.board, can=b.myTurn&&!b.over, terrain=landscapes.has(b.terrainId)?b.terrainId:'neutral';
    const phase=b.over?'Terminé':!can?'Tour adverse':attacker!==null?(b.played&&b.turn>1&&b.mine.monsters[attacker]?.mode==='atk'?'Choisis ta cible':'Position ou détails'):selected.length?'Touche une case de ton terrain':
      !b.played?'Sélectionne tes cartes':b.turn===1?'Premier tour : aucune attaque':'Choisis un monstre ou termine ton tour';
    const activeUnit=attacker===null?null:b.mine.monsters[attacker];
    const aimReady=can&&b.played&&b.turn>1&&activeUnit?.mode==='atk'&&!activeUnit.used;
    const data={board:b,selected,attacker,esc,imageTag,aimReady,placementZones};
    const direct=aimReady&&!b.opponent.monsters.some(Boolean);
    const handPower=b.mine.hand.map(c=>AstralysDuelPower.inHand(c,b,powerState));
    const hand=b.mine.hand.map((c,i)=>{
      const order=selected.indexOf(i);
      return '<button type="button" aria-label="'+esc(c.name)+'" class="duel-hand-card'+(order>=0?' selected':'')+
        '" data-hand="'+i+'" aria-pressed="'+(order>=0)+'">'+cardFace(c,imageTag,esc,order,handPower[i])+'</button>';
    }).join('');
    const menu='<details class="tableMenu duel-menu"><summary aria-label="Menu de la partie">Menu</summary><div>'+
      '<p><b>Duel '+esc(room.code)+'</b></p>'+button('Partager l’invitation','invite')+(activeUnit?button('Détails de la carte','selectedDetails'):'')+
      '<button type="button" data-duel-guide>Comment jouer ?</button>'+button('Activer / couper les cinématiques','effects')+(!b.over?button('Abandonner','forfeit','class="quiet"'):'')+'</div></details>';
    const activeCard=selected.length?b.mine.hand[selected.at(-1)]:activeUnit?.card||null;
    const mainAction=can?(b.played?button('Fin du tour','end','class="gold"'):'<button type="button" disabled>Pose obligatoire</button>'):'<button type="button" disabled>Tour adverse</button>';
    const secondary=activeUnit&&can?button('Attaque / défense','selectedStance'):(attacker!==null||selected.length)?button('Annuler','cancelChoice','class="quiet"'):
      '<button type="button" disabled aria-label="Aucune carte sélectionnée">Annuler</button>';
    const extras=direct?button('Attaquer les PV','direct','class="gold"'):can&&b.options?.discard?button('Défausser (aucune pose possible)','forcedDiscard'):can&&b.options?.rituals?.length?button('✦ Sacrifice astral','ritualMenu'):'';
    const result=b.over?'<div class="duel-result"><div class="panel final"><h2>'+(b.won?'Victoire !':'Défaite')+'</h2><p>'+
      esc(b.reason)+'</p>'+button('Retour aux duels','forget','class="gold"')+'</div></div>':'';
    return '<article class="duel-stage terrain-'+terrain+'">'+
      hud('Toi',b.mine,'mine',damage?.mine)+hud('Adversaire',b.opponent,'foe',damage?.foe)+
      '<div class="duel-title"><b>Astralys</b><small>La Couronne brisée · Duel en ligne</small></div>'+
      '<aside class="duel-inspect"><strong>Carte sélectionnée</strong>'+
      (activeCard?'<div class="duel-inspect-card">'+cardFace(activeCard,imageTag,esc,-1,selected.length?handPower[selected.at(-1)]:activeUnit)+'</div><small>'+esc(activeCard.description)+'</small>':
        '<span class="duel-inspect-gem">✧</span><small>Sélectionne une carte pour voir ses caractéristiques.</small>')+'</aside>'+
      '<aside class="duel-context"><small>TERRAIN</small><b>'+esc(b.terrain||'Sanctuaire des astres')+
      '</b><small>TOUR</small><strong>'+b.turn+'</strong><span>'+esc(phase)+'</span></aside>'+
      '<div class="duel-board"><div class="duel-table">'+
        '<span class="duel-deck-pile deck-foe" aria-hidden="true"></span>'+
        slots('opponent','sup',b.opponent.supports,data)+slots('opponent','mon',b.opponent.monsters,data)+
        '<div class="duel-rift"><i></i><i></i><i></i>'+
        (direct?'<button type="button" class="duel-direct-zone" data-do="direct">Attaque directe · Touche le terrain</button>':'')+'</div>'+
        slots('mine','mon',b.mine.monsters,data)+slots('mine','sup',b.mine.supports,data)+
        '<span class="duel-deck-pile deck-mine" aria-hidden="true"></span></div></div>'+
      '<section class="duel-hand-zone" aria-label="Ta main"><div class="phase"><strong>T'+b.turn+' · </strong>'+esc(phase)+'</div>'+
        '<div class="hand">'+hand+'</div></section>'+
      '<div class="duel-controls"><p class="last" aria-live="polite">'+esc(b.lastEvent)+'</p>'+
        '<div class="duel-actions">'+secondary+menu+mainAction+
        (extras?'<div class="duel-extra">'+extras+'</div>':'')+'</div></div>'+result+'</article>';
  }
  return {render};
})();
