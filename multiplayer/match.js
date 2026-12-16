/* Executed after the same catalogue, combat rules and core as the published game. */
(() => {
  render = persist = sound = enqueue = showModal = closeModal = () => {};
  finish = (winner, reason) => {
    if (game.over) return;
    game.over = true;
    game.winner = winner;
    game.reason = reason;
  };
  name = side => side === 'p' ? 'Joueur 1' : 'Joueur 2';
  fxSpeed = 0;

  const ordinaryEffects = new Set(['heal','heal2','burn','burn2','destroy','wipe','terrain','equip','trapBurn','trapBlock','trapDestroy']);
  const cardInfo = new Map();

  function requireMove(condition, message) {
    if (!condition) throw new RangeError(message);
  }
  function ordinary(id) {
    if (typeof id !== 'string' || !Object.hasOwn(cards, id)) return false;
    const c = cards[id];
    if (c.exclusive || c.id === 'CEL_X01' || crownIds7.includes(id) || relicIds11.includes(id)) return false;
    return c.type === 'monster' && Number.isFinite(c.atk) && Number.isFinite(c.def) ||
      ['magic','trap'].includes(c.type) && ordinaryEffects.has(c.effect);
  }
  function deckFor(ids) {
    if (ids === null || ids === undefined) ids = AstralysStarterDeck.generate();
    requireMove(Array.isArray(ids) && ids.length === DECK_SIZE, 'Le deck doit contenir 50 cartes.');
    requireMove(ids.every(ordinary), 'Ce deck contient une carte spéciale hors du format amical. Tu peux choisir le deck de prêt.');
    // Any number of identical ordinary cards is legal within the 50-card deck.
    return ids.slice();
  }
  function describeCard(id) {
    if (!cardInfo.has(id)) {
      const c = cards[id];
      cardInfo.set(id, {
        id, name: c.name, type: c.type, effect: c.effect, atk: c.atk, def: c.def,
        stars: (c.stars || []).map(index => ({ index, name: STARS[index] })),
        art: art(c), description: c.desc || ''
      });
    }
    return cardInfo.get(id);
  }
  function describePower(unit, side) {
    const card = describeCard(unit.id);
    return card.type === 'monster' ? { ...card, power: effective(unit, side) } : card;
  }
  function powerCatalogue() {
    const catalogue = Object.values(cards);
    const families = Object.fromEntries(catalogue.filter(c => c.type === 'monster').map(c => [c.id, c.f]));
    const terrains = Object.fromEntries(catalogue.filter(c => c.effect === 'terrain').map(c => [c.id, {
      good: c.good, bad: c.bad, bonus: { atk: c.a, def: c.d }, penalty: { atk: c.pa, def: c.pd }
    }]));
    return { families, terrains };
  }
  function create(first, second, startSide) {
    game = {
      p: player(deckFor(first)), e: player(deckFor(second)), side: startSide, turn: 1,
      i: 0, free: true, played: false, over: false, winner: null, reason: '',
      metrics11: {}, terrain: null, fusions: 0, attacks: 0, log: [], lastEvent: 'Le duel commence.'
    };
    flags10(game[startSide]).clock = 1;
    draw('p'); draw('e');
    return game;
  }
  function slot(i) { return Number.isInteger(i) && i >= 0 && i < 5; }
  function handChoice(hand, indices) {
    requireMove(Array.isArray(indices) && indices.length >= 1 && indices.length <= 5 &&
      new Set(indices).size === indices.length && indices.every(i => Number.isInteger(i) && i >= 0 && i < hand.length),
      'Sélection de cartes invalide.');
    return indices.map(i => hand[i]);
  }
  function allowedPlacement(side, action) {
    const p = game[side], i = action.slot, zone = action.zone;
    requireMove(!game.played && slot(i) && ['mon','sup'].includes(zone), 'Pose indisponible.');
    const ids = handChoice(p.hand, action.indices);
    const initial = placementInitial93(p, zone, i);
    requireMove(!initial || !locked10(initial), 'Cette carte est immobilisée.');
    const handPlan = playerPlacement141(ids);
    if (zone === 'mon' && cards[handPlan.result.id].effect === 'equip' && p.mon[i] &&
        cards[handPlan.result.id].f.includes(cards[p.mon[i].id].f)) {
      return { plan: handPlan, equip: true };
    }
    const plan = playerPlacement141(ids, initial);
    const c = cards[plan.result.id];
    requireMove(zone === 'mon' ? c.type === 'monster' : ['magic','trap'].includes(c.type),
      'Choisis une case compatible avec le résultat.');
    return { plan, equip: false };
  }
  function placedMonster(plan, initial, action) {
    const same = initial && plan.steps.every(step => step.kind === 'equip');
    const monster = same ? { ...initial } : { used: false, changed: false, born: game.turn };
    return Object.assign(monster, {id: plan.result.id, equips: plan.result.equips || [], bonus: plan.result.bonus || 0,
      star: action.star, mode: action.mode, hidden: !fused8(plan) && action.hidden});
  }
  function place(side, a) {
    const p = game[side], i = a.slot;
    const { plan, equip } = allowedPlacement(side, a);
    const c = cards[plan.result.id], initial = p.mon[i], fusion = fused8(plan);
    if (!equip && a.zone === 'mon') {
      requireMove(['atk','def'].includes(a.mode) && typeof a.hidden === 'boolean' &&
        c.stars.includes(a.star), 'Posture ou étoile invalide.');
    } else if (!equip) {
      requireMove(['set','cast'].includes(a.mode) && (c.type !== 'trap' || a.mode === 'set'), 'Pose de soutien invalide.');
      if (c.effect === 'equip' && (fusion || a.mode === 'cast')) {
        requireMove(slot(a.target) && p.mon[a.target] && c.f.includes(cards[p.mon[a.target].id].f),
          'Choisis un monstre compatible pour cet équipement.');
      }
    }
    const consumed = new Set(a.indices);
    p.hand = p.hand.filter((_, n) => !consumed.has(n));
    recordSteps(p, plan.steps);
    p.grave.push(...plan.discarded);
    game.played = true;
    if (equip) {
      cast(side, c.id, i);
      return name(side) + ' équipe un monstre.';
    }
    if (a.zone === 'mon') {
      const monster = placedMonster(plan, initial, a);
      p.mon[i] = monster;
      return name(side) + (fusion ? ' fusionne ses cartes et invoque ' : ' pose ') +
        (monster.hidden ? 'un monstre face cachée' : c.name) + '.';
    }
    p.sup[i] = null;
    p.revealedSup[i] = false;
    if (c.type === 'trap' || a.mode === 'set' && !fusion) {
      p.sup[i] = c.id;
      p.revealedSup[i] = fusion;
      return name(side) + ' pose ' + (fusion ? c.name : 'un soutien face cachée') + '.';
    }
    cast(side, c.id, c.effect === 'equip' ? a.target : null);
    return name(side) + ' active ' + c.name + '.';
  }
  function apply(state, side, a) {
    game = state;
    requireMove(!game.over, 'Ce duel est terminé.');
    if (a.kind === 'forfeit') {
      finish(other(side), 'Abandon');
      game.lastEvent = name(side) + ' abandonne.';
      return game;
    }
    requireMove(side === game.side, 'C’est le tour de ton adversaire.');
    const p = game[side], opponent = game[other(side)];
    switch (a.kind) {
      case 'place':
        game.lastEvent = place(side, a);
        break;
      case 'discard':
        requireMove(discardPose25(side, a.index), 'Défausse indisponible.');
        game.lastEvent = name(side) + ' défausse une carte.';
        break;
      case 'stance': {
        const m = slot(a.slot) && p.mon[a.slot];
        requireMove(m && !m.used && !locked10(m), 'Posture indisponible.');
        m.mode = m.mode === 'atk' ? 'def' : 'atk'; m.hidden = false;
        game.lastEvent = cards[m.id].name + ' passe en ' + (m.mode === 'atk' ? 'attaque.' : 'défense.');
        break;
      }
      case 'activate': {
        const id = slot(a.slot) && p.sup[a.slot], c = cards[id];
        requireMove(game.played && c?.type === 'magic', 'Ce soutien ne peut pas être activé maintenant.');
        if (c.effect === 'equip') requireMove(slot(a.target) && p.mon[a.target] &&
          c.f.includes(cards[p.mon[a.target].id].f), 'Équipement incompatible.');
        p.sup[a.slot] = null; p.revealedSup[a.slot] = false;
        cast(side, id, c.effect === 'equip' ? a.target : null);
        game.lastEvent = name(side) + ' active ' + c.name + '.';
        break;
      }
      case 'attack': {
        requireMove(game.played && slot(a.slot) && (a.target === null || slot(a.target)), 'Attaque indisponible.');
        const m = p.mon[a.slot], trapId = opponent.sup.find(id => cards[id]?.type === 'trap');
        requireMove(m && battleCore(side, a.slot, a.target), 'Cette attaque est impossible.');
        game.lastEvent = trapId ? cards[trapId].name + ' interrompt l’attaque de ' + cards[m.id].name + '.' :
          cards[m.id].name + (a.target === null ? ' attaque directement les PV adverses.' : ' attaque un monstre adverse.');
        break;
      }
      case 'skip':
        requireMove(!game.played, 'La pose a déjà été utilisée.');
        game.played = true; game.lastEvent = name(side) + ' passe la pose.';
        break;
      case 'end': {
        requireMove(game.played, 'Pose une carte ou passe la pose avant de terminer le tour.');
        const next = transition10();
        if (!game.over) draw(next);
        game.lastEvent = 'Tour de ' + name(next) + '.';
        break;
      }
      default: throw new RangeError('Commande inconnue.');
    }
    return game;
  }
  function preview(state, side, a) {
    game = state;
    requireMove(!game.over && side === game.side, 'La pose est indisponible.');
    const { plan, equip } = allowedPlacement(side, a);
    const result = describeCard(plan.result.id);
    const monster = result.type === 'monster' && placedMonster(plan, game[side].mon[a.slot], {star: result.stars[0]?.index, mode: 'atk', hidden: false});
    const card = monster ? describePower(monster, side) : result;
    return { card, equip, fusion: fused8(plan),
      discarded: plan.discarded.map(id => cards[id].name) };
  }
  function view(state, seat) {
    game = state;
    function board(s) {
      const mine = seat === s, p = game[s];
      return {
        hp: p.hp, deckCount: p.deck.length, graveCount: p.grave.length, handCount: p.hand.length,
        ...(mine ? { hand: p.hand.map(id => describePower({id}, s)) } : {}),
        monsters: p.mon.map(m => !m ? null : m.hidden && !mine ? { hidden: true, mode: m.mode } :
          { card: describeCard(m.id), ...effective(m), mode: m.mode, hidden: m.hidden, used: m.used, star: STARS[m.star] }),
        supports: p.sup.map((id,i) => !id ? null : !mine && !p.revealedSup[i] ? {hidden:true} :
          { card: describeCard(id), hidden: !p.revealedSup[i] })
      };
    }
    return { mine: board(seat), opponent: board(other(seat)), myTurn: game.side === seat, turn: game.turn, terrainId: game.terrain,
      played: game.played, terrain: game.terrain ? cards[game.terrain].name : '', over: game.over,
      won: game.over && game.winner === seat, reason: game.reason, lastEvent: game.lastEvent };
  }
  return { create, deckFor, apply, preview, view, powerCatalogue };
})()
