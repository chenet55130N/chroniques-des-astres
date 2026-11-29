from pathlib import Path
import sys
root=Path(sys.argv[1]); p=root/'index.html'; s=p.read_text()
def rep(a,b):
 global s
 assert s.count(a)==1,(a,s.count(a))
 s=s.replace(a,b,1)
rep("const grade=(turn,hp)=>turn<=9&&hp>=5000?'S':turn<=15&&hp>=2500?'A':turn<=23?'B':'C';", "const grade=(turn,hp)=>turn<=15&&hp>=6000?'S':turn<=26&&hp>=3000?'A':turn<=38?'B':'C';")
rep("cards:Math.min(3,rank==='S'?3:rank==='A'?2:1),stars:(ranks.indexOf(rank)+2)*2+Math.floor((duel.chapter||0)/2)+(first&&!free?5:0)", "cards:({C:2,B:2,A:3,S:4}[rank])+(first&&!free?1:0),stars:({C:4,B:6,A:9,S:12}[rank])+Math.floor((duel.chapter||0)/2)+(first&&!free?5:0)")
rep('3.65,3.80,3.95][d.id]', '3.65,3.80,3.65][d.id]')
rep('let c=pool[Math.floor(r()*pool.length)];s.economy.owned[c.id]', 'let fresh=pool.filter(c=>!s.economy.owned[c.id]);if(r()<.85){if(fresh.length)pool=fresh;else if(!reward.guaranteed||i!==0){let ceiling=Math.max(...pool.map(level));let missing=C.cards.filter(c=>ordinary(c)&&level(c)<=Math.min(cap,ceiling)&&!s.economy.owned[c.id]);if(missing.length)pool=missing;}}let c=pool[Math.floor(r()*pool.length)];s.economy.owned[c.id]')
rep('function post(s,C,mode,id,won){','function post(s,C,mode,id,won,grade=\'C\'){')
rep("if(!won){if(mode==='tower')e.tower=0;", "if(!won){if(mode==='tower')e.tower=Math.floor(e.towerRecord/5)*5;")
rep("let reward={cards:first?3:1,stars:first?20:6,guaranteed:first};s.stars+=reward.stars;return award(s,C,reward,{chapter:8},first?'S':'C')", "let reward={cards:({C:2,B:2,A:3,S:4}[grade]||2)+(first?1:0),stars:({C:4,B:6,A:9,S:12}[grade]||4)+(first?10:0),guaranteed:first};s.stars+=reward.stars;return award(s,C,reward,{chapter:8},grade)")
rep('E11.post(s,C11,g.post11.mode,g.post11.id,won)', 'E11.post(s,C11,g.post11.mode,g.post11.id,won,rank)')
rep("if(!game?.final11||game.crown11||!game.altar11)return false;let f=", "if(!game?.final11||game.crown11||!game.altar11||(game.lastBreak9!==undefined&&game.turn-game.lastBreak9<4))return false;game.lastBreak9=game.turn;let f=")
rep('game.e.hp=Math.max(4000,game.e.hp);','game.e.hp=Math.max(4000,Math.min(6000,game.e.hp));')
rep('<h3>Tour : record ${s.economy.towerRecord}</h3>', '<h3>Tour : record ${s.economy.towerRecord}</h3><p>Point de passage : étage ${Math.floor(s.economy.towerRecord/5)*5}. En cas de défaite, reprise à l’étage suivant ce point.</p>')
rep('serial:0};}return sync(s,C)}','serial:0};}if(done(s))s.economy.tower=Math.max(s.economy.tower,Math.floor(s.economy.towerRecord/5)*5);return sync(s,C)}')
rep('return save.c11;}','if(E11.done(save.c11)){let e=save.c11.economy;e.tower=Math.max(e.tower,Math.floor(e.towerRecord/5)*5);}return save.c11;}')
marker='\nrender();\n</script>'
rep(marker, "\nconst guide9old=guide;guide=function(){return guide9old()+'<section class=\"panel\"><h2>Progression — RC9</h2><p>Rang S : 15 tours maximum et 6 000 PV minimum ; A : 26 tours et 3 000 PV ; B : 38 tours ; C au-delà. Les victoires offrent 2 à 4 cartes, plus une en première victoire de campagne ou d’épreuve. Les récompenses privilégient les cartes non possédées sans dépasser les raretés débloquées (hors récompense rare garantie). La Tour conserve un point de passage tous les cinq étages. Néantor reste immortel avant l’activation ; après celle-ci, ses PV sont compris entre 4 000 et 6 000. Une brisure de fragment au maximum tous les quatre tours.</p></section>'};\n"+marker)
s=s.replace('V11.0 RC8','V11.0 RC9');p.write_text(s)
p=root/'sw.js';s=p.read_text();assert 'v11-rc8' in s;p.write_text(s.replace('v11-rc8','v11-rc9'))
