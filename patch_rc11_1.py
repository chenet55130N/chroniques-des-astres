from pathlib import Path
import sys
root=Path(sys.argv[1])
p=root/'index.html'
s=p.read_text()
def rep(a,b):
    global s
    assert s.count(a)==1,(a,s.count(a))
    s=s.replace(a,b,1)
rep("if(di===null&&(o.mon.some(Boolean)||p.directTurn8===game.turn)||di!==null&&!o.mon[di])return false;", "if(di===null&&o.mon.some(Boolean)||di!==null&&!o.mon[di])return false;")
rep("a.used=true;a.hidden=false;game.lastAttackTurn=game.turn;if(di===null)p.directTurn8=game.turn;", "a.used=true;a.hidden=false;game.lastAttackTurn=game.turn;")
rep("if(di===null){let n=Math.floor(av.atk*0.65);log(an+' attaque directement : −'+n+' PV.');damage(other(s),n);return true;}", "if(di===null){log(an+' attaque directement : −'+av.atk+' PV.');damage(other(s),av.atk);return true;}")
rep("return canAttack92()&&game.turn!==3&&game.p.directTurn8!==game.turn&&!game.e.mon.some(Boolean);", "return canAttack92()&&game.turn!==3&&!game.e.mon.some(Boolean);")
rep("if(p.directTurn8!==game.turn){m.mode='atk';battle('e',i,null);if(game.over)return;}continue;", "m.mode='atk';battle('e',i,null);if(game.over)return;if(!m.used&&m.double10===game.turn)i--;continue;")
rep("Attaques directes — RC8</h2><p>Une seule tentative d’attaque directe par camp et par tour, y compris avec un Pacte de double attaque. Si elle touche, les dégâts de base sont égaux à 65 % de l’ATK effective, arrondis à l’entier inférieur.", "Attaques directes — RC11.1</h2><p>Chaque monstre disponible peut attaquer directement si le terrain adverse ne contient aucun monstre. Une attaque consomme son droit d’attaque pour ce tour, sauf effet spécial prévu par une carte. Chaque attaque directe réussie inflige 100 % de son ATK effective.")
assert 'directTurn8' not in s
assert 'V11.0 RC11' in s
s=s.replace('V11.0 RC11','V11.0 RC11.1')
p.write_text(s)
sw=root/'sw.js'
w=sw.read_text()
assert 'v11-rc11-icon2-audio3' in w
sw.write_text(w.replace('v11-rc11-icon2-audio3','v11-rc11-1-icon2-audio3'))
print('RC11.1 : attaques directes multiples à 100 % ATK, moteur, interface, IA, guide et cache.')
