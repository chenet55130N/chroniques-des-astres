// The astral matchup affects only the stat each monster uses in this attack.
function combatPower(side, a, d) {
  const {bonusA, bonusD} = combatStars94(side, a, d);
  const attacker = effective(a, side);
  const defender = d ? effective(d, other(side)) : null;
  const mode = d?.mode ?? null;
  attacker.atk += bonusA;
  if (defender) defender[mode] += bonusD;
  return {attacker, defender, mode, bonusA, bonusD};
}

function battleCore(s, ai, di = null, onClash) {
  if (game.over) return false;
  const p = game[s], opponent = other(s), o = game[opponent], a = p.mon[ai];
  if (!a || a.used || a.mode !== 'atk' || game.turn === 1) return false;
  const d = di === null ? null : o.mon[di];
  if (di === null ? o.mon.some(Boolean) : !d) return false;
  a.used = true;
  a.hidden = false;
  game.lastAttackTurn = game.turn;
  if (s === 'p') game.attacks++;
  const an = cards[a.id].name;
  if (trap(s, ai)) {
    log('Attaque de '+an+' annulée.');
    return true;
  }
  if (d) d.hidden = false;
  const powers = combatPower(s, a, d);
  if(game.eventCurseAttack){powers.attacker.atk=Math.max(0,powers.attacker.atk-game.eventCurseAttack);delete game.eventCurseAttack;}
  const {attacker, defender, mode, bonusA, bonusD} = powers;
  const ap = attacker.atk, dp = defender?.[mode];
  const result = AstralysCombatOutcome.resolve(ap, defender ? {power: dp, mode} : null);
  onClash?.(powers);
  if (defender) {
    log(`${an} (${ap}) contre ${cards[d.id].name} (${dp})${bonusA||bonusD?' · avantage astral':''}.`);
  } else {
    log(an+' attaque directement : −'+ap+' PV.');
    damage(opponent, result.defenderDamage);
    return true;
  }
  if (result.destroyAttacker) destroy(s, ai);
  if (result.destroyDefender) destroy(opponent, di);
  if (result.attackerDamage) damage(s, result.attackerDamage);
  if (result.defenderDamage) damage(opponent, result.defenderDamage);
  return true;
}

function canAttack92(){let m=attackFrom!==null?game?.p.mon[attackFrom]:null;return !!(canFight()&&!cinemaRunning&&!cinemaScheduled&&m&&!m.used&&m.mode==='atk'&&game.turn>1);}

function directReady92(){return canAttack92()&&!game.e.mon.some(Boolean);}

function canFight(){return game&&!game.over&&!busy&&game.side==='p'&&game.played;}
