from pathlib import Path
import re,sys
root=Path(sys.argv[1])
p=root/'index.html';s=p.read_text()
old='const terrainProfiles=[{a:350,d:650,pa:400,pd:400},{a:650,d:250,pa:400,pd:350},{a:300,d:700,pa:450,pd:400},{a:500,d:500,pa:350,pd:350},{a:650,d:350,pa:400,pd:300}];'
assert s.count(old)==1
s=s.replace(old,'const terrainProfiles=Array.from({length:5},()=>({a:500,d:500,pa:500,pd:500}));')
# Reuse the published, illustrated fantasy landscape artwork, not the flat legacy scene
# or the mock-up's baked-in interface. Nothing overlays the interactive controls.
themes=[
 ('neutral','ec55cb503a8b15356dbadebd.webp','#ffe0a2','#f9bd62','#29233c'),
 ('T0','6c37071ac2a3cbcb50ef0c30.webp','#d4ff9a','#71dc78','#12392b'),
 ('T1','a6ae4a6b4aafaf0627908cc8.webp','#ffdc91','#ff7530','#3b160e'),
 ('T2','acc034b5ef620b43f0bb7046.webp','#c5faff','#30dafa','#10344d'),
 ('T3','028b428b83a1612f7e33ed96.webp','#ffeca2','#e1b5ff','#292044'),
 ('T4','4e1cf9ecacfeb4ae7229d05d.webp','#ecd4ff','#a779ff','#221336'),
]
css=['/* RC11.3 premium arenas — original landscape art with responsive live board */']
for k,asset,light,edge,stone in themes:
    assert (root/'art'/asset).is_file(),asset
    css.append(f'.stage3.terrain-{k}{{--premium-scene:url("./art/{asset}");--premium-light:{light};--edge:{edge};--stoneTint:{stone};}}')
css.append(r'''
.stage3:before{
 background-image:linear-gradient(180deg,#05091436 0%,transparent 23%,#04061024 62%,#070915d9 100%),var(--premium-scene);
 background-size:cover,cover;background-position:center,center 42%;
 filter:saturate(1.15) contrast(1.03);pointer-events:none;
}
.stage3:after{background:
 radial-gradient(ellipse at 50% 36%,transparent 20%,#080b161e 53%,#040611b8 100%),
 linear-gradient(0deg,#070b16e6 0%,transparent 32%,transparent 80%,#070b166b 100%);
}
.boardzone3:before{content:'';position:absolute;inset:-1% 0 0;z-index:-1;pointer-events:none;
 background:radial-gradient(ellipse at 50% 48%,transparent 36%,color-mix(in srgb,var(--edge) 32%,transparent) 48%,transparent 66%);
}
.stage3 .table3{border-style:solid;border-color:var(--premium-light);border-radius:8px;
 background-image:linear-gradient(145deg,color-mix(in srgb,var(--stoneTint) 84%,#050914),#090e1bdb),var(--stone);
 box-shadow:0 0 0 2px #15111b,0 0 0 4px var(--edge),
 0 0 18px color-mix(in srgb,var(--edge) 75%,transparent),
 0 10px 0 var(--stoneTint),0 18px 0 #11111b,0 24px 24px #000b,
 inset 0 0 0 2px color-mix(in srgb,var(--premium-light) 70%,transparent),inset 0 0 22px #0009;
}
.stage3 .table3:before{border-color:var(--edge);color:var(--premium-light);text-shadow:0 0 7px var(--edge);background:linear-gradient(var(--stoneTint),#10101b);pointer-events:none}
.stage3 .table3 .slot:not(.selectable):not(.target):not(.spent92){border-color:color-mix(in srgb,var(--premium-light) 66%,#394454);border-radius:3px;
 background-image:linear-gradient(140deg,color-mix(in srgb,var(--stoneTint) 50%,#080e19),#070b14e8),var(--stone);
 box-shadow:inset 0 0 0 1px #ffffff10,inset 0 0 10px #0008,0 1px 2px #0008;
}
.stage3 .table3 .slot>span{color:#e5dfc9;text-shadow:0 1px 2px #000}
.stage3 .phase3{color:var(--premium-light);text-shadow:0 0 8px var(--edge)}
.stage3 .hud3,.stage3 .ornate3,.stage3 .placement8{
 background:linear-gradient(145deg,#141b2af2,#070d17ee);
 border-color:color-mix(in srgb,var(--premium-light) 65%,#75603d);
 box-shadow:inset 0 0 0 1px #ffe2a625,0 3px 9px #000a;
}
.stage3 .hud3.foe{background:linear-gradient(145deg,#321d2af2,#100e1bee)}
.stage3 .hint3{text-shadow:0 1px 4px #000,0 0 5px #000;color:#fff4d8}
.stage3 .command3 button,.stage3 .tools3 button{box-shadow:inset 0 1px 0 #ffffff25,0 2px 6px #000b}
.stage3 .tools3 button.primary:not(:disabled){box-shadow:inset 0 1px 0 #fff8,0 0 10px #ffcf6655}
.stage3.terrain-neutral:before{background-image:linear-gradient(180deg,#13172c20,#17142932 48%,#070915dc 100%),var(--premium-scene)}
.stage3.terrain-T4:before{filter:saturate(1.14) hue-rotate(15deg)}
@media(orientation:portrait){
 .stage3:before{background-size:100% 100%,auto 76%;background-position:center,center top;background-repeat:no-repeat;}
 .stage3:after{background:linear-gradient(0deg,#070b16 0%,#070b16aa 24%,transparent 45%,transparent 78%,#070b1644 100%),radial-gradient(ellipse at 50% 40%,transparent 35%,#0406117a 100%)}
 .stage3 .table3{border-width:3px;}
}
@media(orientation:landscape) and (max-height:550px){.stage3 .table3{border-width:3px;box-shadow:0 0 0 2px var(--edge),0 0 10px var(--edge),0 9px 0 #11111b,inset 0 0 15px #000a}}
@media(prefers-reduced-motion:reduce){.stage3:before,.stage3:after,.stage3 .table3{transition:none}}
''')
assert s.count('</head>')==1
s=s.replace('</head>','<style id="premium-arenas-rc113">'+'\n'.join(css)+'</style></head>')
assert 'V11.0 RC11.2' in s
s=s.replace('V11.0 RC11.2','V11.0 RC11.3')
marker='\nrender();\n</script>'
assert s.count(marker)==1
s=s.replace(marker,'\nconst guide113old=guide;guide=function(){return guide113old()+\'<section class="panel"><h2>Terrains — RC11.3</h2><p>Les cinq terrains donnent +500 ATK / +500 DEF aux familles favorisées et −500 ATK / −500 DEF aux familles pénalisées, dans les deux camps. Le terrain neutre ne modifie aucune caractéristique. Les effets spéciaux de cartes restent applicables.</p></section>\'};\n'+marker)
p.write_text(s)
sw=root/'sw.js';cache=sw.read_text()
assert 'v11-rc11-2c-icon2-audio3' in cache
sw.write_text(cache.replace('v11-rc11-2c-icon2-audio3','v11-rc11-3-premium-icon2-audio3'))
print('RC11.3 : six décors illustrés, cinq terrains à ±500 ATK/DEF, cache renouvelé.')
