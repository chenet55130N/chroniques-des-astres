from pathlib import Path
import sys
root=Path(sys.argv[1]);p=root/'index.html';s=p.read_text()
def rep(a,b):
 global s
 assert s.count(a)==1,(a,s.count(a))
 s=s.replace(a,b,1)
rep('game.turn-game.lastBreak9<4','game.turn-game.lastBreak9<3')
rep('game.e.hp=Math.max(4000,Math.min(6000,game.e.hp));','game.e.hp=8000;')
rep("(x.c.effect==='destroy'&&o.mon.some(m=>m&&!m.hidden&&effective(m).atk>2000))", "(x.c.effect==='destroy'&&o.mon.some(m=>m&&!m.hidden&&effective(m).atk>(game.final11?1400:2000)))||(game.final11&&x.c.effect==='wipe'&&o.mon.filter(Boolean).length>=2&&o.mon.reduce((v,m)=>v+(m&&!m.hidden?effective(m).atk:0),0)>p.mon.reduce((v,m)=>v+(m?effective(m).atk:0),0)+1200)")
rep("spell.c.effect==='destroy'||spell.c.type==='trap'", "spell.c.effect==='destroy'||game.final11&&spell.c.effect==='wipe'||spell.c.type==='trap'")
rep("let score=Math.max(power.atk+0.12*power.def,threat>power.atk?power.def+0.10*power.atk:0)-indices.length*90+(field?25:0);", "let score=Math.max(power.atk+0.12*power.def,threat>power.atk?power.def+0.10*power.atk:0)-indices.length*90+(field?25:0);if(game.final11){let visible=o.mon.filter(m=>m&&!m.hidden);score+=Math.max(0,...c.stars.map(st=>visible.reduce((v,m)=>v+(beats(st,m.star)?180:beats(m.star,st)?-120:0),0)));}")
rep('Néantor reste immortel avant l’activation ; après celle-ci, ses PV sont compris entre 4 000 et 6 000. Une brisure de fragment au maximum tous les quatre tours.', 'Les règles du boss final sont détaillées dans la section Néantor RC10.')
marker='\nrender();\n</script>'
rep(marker,'\n'+Path(__file__).with_name('rc10.js').read_text()+marker)
s=s.replace('V11.0 RC9','V11.0 RC10');p.write_text(s)
p=root/'sw.js';s=p.read_text();assert 'v11-rc9' in s;p.write_text(s.replace('v11-rc9','v11-rc10'))
