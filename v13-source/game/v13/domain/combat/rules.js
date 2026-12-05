function battleCore(s,ai,di=null){if(game.over)return false;let p=game[s],o=game[other(s)],a=p.mon[ai];if(!a||a.used||a.mode!=='atk'||game.turn===1)return false;if(di===null&&o.mon.some(Boolean)||di!==null&&!o.mon[di])return false;a.used=true;a.hidden=false;game.lastAttackTurn=game.turn;if(s==='p')game.attacks++;let an=cards[a.id].name;if(trap(s,ai)){log('Attaque de '+an+' annulée.');return true;}let av=effective(a);if(di===null){log(an+' attaque directement : −'+av.atk+' PV.');damage(other(s),av.atk);return true;}let d=o.mon[di];d.hidden=false;let dv=effective(d),dn=cards[d.id].name,{bonusA,bonusD}=combatStars94(s,a,d),ap=av.atk+bonusA,dp=(d.mode==='atk'?dv.atk:dv.def)+bonusD;log(`${an} (${ap}) contre ${dn} (${dp})${bonusA||bonusD?' · avantage astral':''}.`);if(d.mode==='atk'){if(ap>dp){destroy(other(s),di);damage(other(s),ap-dp);}else if(ap<dp){destroy(s,ai);damage(s,dp-ap);}else{destroy(s,ai);destroy(other(s),di);}}else{if(ap>dp)destroy(other(s),di);else if(ap<dp)damage(s,dp-ap);}return true;}

function canAttack92(){let m=attackFrom!==null?game?.p.mon[attackFrom]:null;return !!(canFight()&&!cinemaRunning&&!cinemaScheduled&&m&&!m.used&&m.mode==='atk'&&game.turn>1);}

function directReady92(){return canAttack92()&&!game.e.mon.some(Boolean);}

function canFight(){return game&&!game.over&&!busy&&game.side==='p'&&game.played;}
