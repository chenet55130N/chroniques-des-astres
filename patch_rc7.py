from pathlib import Path
import sys
root=Path(sys.argv[1]);p=root/'index.html';s=p.read_text();marker='\nrender();\n</script>';assert s.count(marker)==1
old="if(s==='e'&&d?.mode==='def'&&!g[s].mon[ai])metric11('defenseWins');"
assert s.count(old)==1
s=s.replace(old,"if(s==='e'&&d?.mode==='def'&&o.mon[di]&&lost1>0)metric11('defenseWins');")
s=s.replace(marker,'\n'+Path(__file__).with_name('rc7.js').read_text()+marker).replace('V11.0 RC6','V11.0 RC7');p.write_text(s)
p=root/'sw.js'
if p.exists():
 s=p.read_text();assert 'v11-rc6' in s;p.write_text(s.replace('v11-rc6','v11-rc7'))
