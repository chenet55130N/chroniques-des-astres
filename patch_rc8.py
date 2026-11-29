from pathlib import Path
import sys
root=Path(sys.argv[1]);p=root/'index.html';s=p.read_text()
def rep(a,b):
 global s
 assert s.count(a)==1,(a,s.count(a))
 s=s.replace(a,b,1)
rep("if(di===null&&o.mon.some(Boolean)||di!==null&&!o.mon[di])return false;", "if(di===null&&(o.mon.some(Boolean)||p.directTurn8===game.turn)||di!==null&&!o.mon[di])return false;")
rep("a.used=true;a.hidden=false;game.lastAttackTurn=game.turn;", "a.used=true;a.hidden=false;game.lastAttackTurn=game.turn;if(di===null)p.directTurn8=game.turn;")
rep("if(di===null){log(an+' attaque directement : −'+av.atk+' PV.');damage(other(s),av.atk);return true;}", "if(di===null){let n=Math.floor(av.atk*0.65);log(an+' attaque directement : −'+n+' PV.');damage(other(s),n);return true;}")
rep("return canAttack92()&&game.turn!==3&&!game.e.mon.some(Boolean);", "return canAttack92()&&game.turn!==3&&game.p.directTurn8!==game.turn&&!game.e.mon.some(Boolean);")
rep("m.mode='atk';battle('e',i,null);if(game.over)return;if(!m.used&&m.double10===game.turn)i--;continue;", "if(p.directTurn8!==game.turn){m.mode='atk';battle('e',i,null);if(game.over)return;}continue;")
rep("let score=power.atk+0.12*power.def-indices.length*90+(field?25:0);", "let threat=Math.max(0,...o.mon.filter(m=>m&&!m.hidden&&m.mode==='atk').map(m=>effective(m).atk));let score=Math.max(power.atk+0.12*power.def,threat>power.atk?power.def+0.10*power.atk:0)-indices.length*90+(field?25:0);")
rep("&&Math.random()<.6)","&&(p.mon.some(Boolean)||o.mon.some(Boolean)))")
rep("&&Math.random()<.5)","&&(x.c.a+x.c.d*.25>=400))")
rep("if(sf){let {a,b,calc,c,target}=sf;", "if(sf&&(!best||p.mon.some(Boolean)||sf.c.effect==='destroy'||sf.c.type==='trap'&&o.mon.some(Boolean))){let {a,b,calc,c,target}=sf;")
rep("}else if(spell){p.hand.splice(spell.i,1);", "}else if(spell&&(!best||p.mon.some(Boolean)||spell.c.effect==='destroy'||spell.c.type==='trap'&&o.mon.some(Boolean)||['burn','burn2'].includes(spell.c.effect))){p.hand.splice(spell.i,1);")
rep("let mode=effective(result).atk>=enemyMax||!o.mon.some(Boolean)?'atk':'def';", "let mode=effective(result).atk>=enemyMax||!o.mon.some(Boolean)?'atk':'def';if(enemyMax>0&&effective(result).def>effective(result).atk+200&&effective(result).def>=enemyMax&&effective(result).atk<enemyMax+300)mode='def';")
rep("else if(unknown.length&&(a>=1000||Math.random()<.3))", "else if(unknown.length&&a>=Math.max(1500,game.i>=3?2000:1600))")
rep("else if(m.mode==='atk'&&targets.some(x=>!x.v.hidden&&effective(x.v).atk>a+500)){m.mode='def';}", "else if(m.mode==='atk'&&targets.some(x=>!x.v.hidden&&x.v.mode==='atk'&&effective(x.v).atk>a)){m.mode='def';}")
marker='\nrender();\n</script>'
rep(marker, "\nconst guide8old=guide;guide=function(){return guide8old()+'<section class=\"panel\"><h2>Attaques directes — RC8</h2><p>Une seule tentative d’attaque directe par camp et par tour, y compris avec un Pacte de double attaque. Si elle touche, les dégâts de base sont égaux à 65 % de l’ATK effective, arrondis à l’entier inférieur. Les attaques contre des monstres, les bonus, les pièges et les pouvoirs spéciaux restent inchangés. Le premier tour et la restriction du troisième tour restent inchangés.</p></section>'};\n"+marker)
s=s.replace('V11.0 RC7','V11.0 RC8')
p.write_text(s)
p=root/'sw.js';s=p.read_text();assert 'v11-rc7' in s;p.write_text(s.replace('v11-rc7','v11-rc8'))
