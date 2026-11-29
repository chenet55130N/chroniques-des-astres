/* RC10 — Néantor, Seigneur du Néant. */
const bossDeck10old=A11.deckFor;
A11.deckFor=function(id,catalogue,seed=1,playerDeck=[]){
 if(id!==26)return bossDeck10old(id,catalogue,seed,playerDeck);
 const fam=[0,1,2,3,7,8,9], mon=catalogue.cards.filter(c=>c.type==='monster'&&fam.includes(c.f)&&c.tier===4).sort((a,b)=>(b.atk+.25*b.def)-(a.atk+.25*a.def)||a.id.localeCompare(b.id));
 let deck=[];for(let i=0;i<35;i++)deck.push(mon[Math.floor(i/3)].id);
 deck.push('P3','P2','P2','X0','V11X0','V11E0','V11E0','E0','V11H0','T4','K02','K06','K08','K09','K11');
 if(deck.length!==50||!deckValid10(deck)||deck.some(id=>!cards[id]||deck.filter(x=>x===id).length>3))throw Error('Deck Néantor RC10 invalide');return deck;
};
function bossActive10(){return !!(game?.final11&&game.crown11&&!game.over)}
function bossResistance10(){if(bossActive10()&&!game.resistanceRC10&&game.e.hp>0&&game.e.hp<=2000){game.resistanceRC10=true;log('Néantor · Ultime Résistance : +500 ATK et DEF jusqu’à la fin du duel.');}}
const bossEffective10old=effective;effective=function(m){let v=bossEffective10old(m);if(!bossActive10()||!m)return v;if(game.p.mon.includes(m)&&game.pulseRC10){v.atk=Math.floor(v.atk*.8);v.def=Math.floor(v.def*.8)}if(game.e.mon.includes(m)&&game.resistanceRC10){v.atk+=500;v.def+=500}return v;};
const bossDamage10old=damage;damage=function(s,n){let r=bossDamage10old(s,n);if(s==='e')bossResistance10();return r};
const bossPact10old=applyPact10;applyPact10=function(...args){let r=bossPact10old(...args);if(r)bossResistance10();return r};
const bossTransition10old=transition10;transition10=function(){if(game?.side==='p'&&game.pulseRC10)game.pulseRC10=false;let r=bossTransition10old();bossResistance10();return r};
const bossAI10old=aiTurn;aiTurn=function(){if(bossActive10()&&game.side==='e'&&game.lastBossTurnRC10!==game.turn){game.lastBossTurnRC10=game.turn;game.bossTurnsRC10=(game.bossTurnsRC10||0)+1;if(game.bossTurnsRC10%3===0){game.pulseRC10=true;log('Néantor · Pulsation du Néant : −20 % ATK/DEF jusqu’à la fin de ton prochain tour.');}bossResistance10()}return bossAI10old()};
const bossDuel10old=duelHTML;duelHTML=function(){let h=bossDuel10old();if(game?.final11&&!game.over){let status=game.crown11?'Pulsation : '+(game.pulseRC10?'active':(3-(game.bossTurnsRC10||0)%3)+' tour(s) de Néantor')+' · Ultime Résistance : '+(game.resistanceRC10?'active':'à 2 000 PV'):'Brisure : magie de destruction, délai de 3 tours';h=h.replace('<div class="placement8">','<div class="placement8"><small>'+esc(status)+'</small>');}return h};
const bossGuide10old=guide;guide=function(){return bossGuide10old()+'<section class="panel"><h2>Néantor — RC10</h2><p>Deck de 50 cartes dont 5 Pactes, IA renforcée. Une magie Orage primordial peut briser un fragment avec un délai de trois tours. La Couronne restaure Néantor à 8 000 PV et le rend vulnérable. Tous les trois tours de Néantor après activation, la Pulsation réduit de 20 % les ATK et DEF de tes monstres jusqu’à la fin de ton prochain tour. À 2 000 PV ou moins, Ultime Résistance confère +500 ATK et DEF à tous ses monstres jusqu’à la fin du duel.</p></section>'};
