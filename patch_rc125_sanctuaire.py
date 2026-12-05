from pathlib import Path
import math,random,re,sys,subprocess,tempfile,xml.etree.ElementTree as ET
root=Path(sys.argv[1]);p=root/'index.html';sw=root/'sw.js'
s=p.read_text();w=sw.read_text()
official=root.name=='astralys-beta'
assert official or root.name=='astralys-rc12-test'
assert ('rc12preview_astralys_alpha5_v1' in s)==(not official)
label='RC12.5 · OFFICIELLE CHOC ASTRAL R2' if official else 'RC12.5 · TEST CHOC ASTRAL R2'
new_label='RC12.5 · OFFICIELLE R3' if official else 'RC12.5 · TEST R3'
cache='v11-rc125-choc-official-2' if official else 'v11-rc125-choc-preview-2'
assert s.count(label)==1 and w.count(cache)==1
# A dedicated card-free scene, inspired by the approved sanctuary concept.
# The scene is resolution-independent and entirely local; all cards stay dynamic.
rng=random.Random(12503)
parts=['''<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1600" viewBox="0 0 900 1600" preserveAspectRatio="xMidYMid slice">
<defs>
 <linearGradient id="sky" x2=".2" y2="1"><stop stop-color="#080c26"/><stop offset=".44" stop-color="#161735"/><stop offset=".74" stop-color="#3b285a"/><stop offset="1" stop-color="#0b102c"/></linearGradient>
 <radialGradient id="violet"><stop stop-color="#8f4cf4" stop-opacity=".85"/><stop offset=".42" stop-color="#482ca8" stop-opacity=".58"/><stop offset="1" stop-color="#28146d" stop-opacity="0"/></radialGradient>
 <radialGradient id="blue"><stop stop-color="#589bff" stop-opacity=".85"/><stop offset=".5" stop-color="#3857ce" stop-opacity=".46"/><stop offset="1" stop-color="#27308a" stop-opacity="0"/></radialGradient>
 <radialGradient id="halo"><stop stop-color="#fff5c9" stop-opacity=".95"/><stop offset=".12" stop-color="#ffe2a6" stop-opacity=".65"/><stop offset=".46" stop-color="#b58df8" stop-opacity=".27"/><stop offset="1" stop-color="#7758e9" stop-opacity="0"/></radialGradient>
 <radialGradient id="moon" cx=".35" cy=".28"><stop stop-color="#fff7d9"/><stop offset=".72" stop-color="#d8bbce"/><stop offset="1" stop-color="#776492"/></radialGradient>
 <linearGradient id="stone" x2="1" y2=".15"><stop stop-color="#070d24"/><stop offset=".22" stop-color="#34365e"/><stop offset=".46" stop-color="#74739f"/><stop offset=".68" stop-color="#252845"/><stop offset="1" stop-color="#0b0d25"/></linearGradient>
 <linearGradient id="gold" x2="1" y2=".2"><stop stop-color="#866139"/><stop offset=".18" stop-color="#d1aa68"/><stop offset=".45" stop-color="#fff0b5"/><stop offset=".57" stop-color="#f8cf82"/><stop offset=".83" stop-color="#9f7243"/><stop offset="1" stop-color="#e5b96e"/></linearGradient>
 <linearGradient id="arch" x2="0" y2="1"><stop stop-color="#252b52"/><stop offset=".55" stop-color="#11172e"/><stop offset="1" stop-color="#4c3a69"/></linearGradient>
 <linearGradient id="floor" x2="0" y2="1"><stop stop-color="#363354"/><stop offset=".33" stop-color="#232443"/><stop offset="1" stop-color="#070b20"/></linearGradient>
 <linearGradient id="dais" x2="0" y2="1"><stop stop-color="#554774"/><stop offset=".35" stop-color="#1b1b38"/><stop offset=".88" stop-color="#090e22"/><stop offset="1" stop-color="#68517b"/></linearGradient>
 <linearGradient id="pyramid"><stop stop-color="#0f1231"/><stop offset="1" stop-color="#574778"/></linearGradient>
 <radialGradient id="altar"><stop stop-color="#fff4ce"/><stop offset=".035" stop-color="#f9d1ff"/><stop offset=".23" stop-color="#9e70dc"/><stop offset=".72" stop-color="#312e60"/><stop offset="1" stop-color="#191d3a"/></radialGradient>
 <linearGradient id="robe" x2="1" y2=".15"><stop stop-color="#2a294b"/><stop offset=".27" stop-color="#c1b6cd"/><stop offset=".5" stop-color="#6c668e"/><stop offset=".75" stop-color="#d0c7d7"/><stop offset="1" stop-color="#3e385b"/></linearGradient>
 <filter id="soft"><feGaussianBlur stdDeviation="9"/></filter><filter id="mist"><feGaussianBlur stdDeviation="26"/></filter>
 <filter id="shine"><feGaussianBlur stdDeviation="4" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
 <symbol id="star" viewBox="-20 -20 40 40"><path d="M0 -20Q2 -3 20 0Q2 3 0 20Q-2 3 -20 0Q-2 -3 0 -20Z" fill="#fff1ba"/></symbol>
 <symbol id="pillar" viewBox="0 0 100 850"><path d="M8 20H92L84 47H16Z" fill="url(#gold)"/><rect x="17" y="46" width="66" height="735" rx="7" fill="url(#stone)" stroke="#706087" stroke-width="2"/><path d="M28 52V779M43 52V779M70 52V779" stroke="#a8a0d4" opacity=".23" stroke-width="2"/><path d="M11 778H89L95 794H5Z M5 801H95V820H5Z M0 826H100V849H0Z" fill="url(#stone)" stroke="url(#gold)" stroke-width="2"/><path d="M10 14H90M18 45H82M5 797H95" stroke="#ffdaa3" stroke-width="3" filter="url(#shine)"/></symbol>
 <symbol id="statue" viewBox="0 0 180 410"><g stroke="#d0bfae" stroke-width="1.3"><path d="M49 85Q25 123 25 216L13 316 5 374 127 374Q119 320 107 271L100 142 87 93Z" fill="url(#robe)"/><path d="M54 26Q71 8 94 27L105 44 100 60 112 74 97 82 92 103 66 109 53 89 47 66Z" fill="url(#robe)"/><path d="M43 42Q37 17 70 13 102 11 106 39L92 35 81 27 66 46 58 86 43 107Z" fill="#625b8b"/><path d="M62 112Q80 108 89 131L107 158 143 153 152 160 109 177 77 161 59 139" fill="url(#robe)"/><path d="M74 182L109 198 139 185 149 194 111 216 72 204" fill="url(#robe)"/><path d="M43 157Q50 246 27 358M67 172Q54 256 50 370M91 211Q85 277 105 371" fill="none" stroke="#e1d4e5" opacity=".48" stroke-width="3"/><ellipse cx="145" cy="155" rx="30" ry="15" fill="none" stroke="#ffe0a2" transform="rotate(-20 145 155)"/><circle cx="145" cy="155" r="20" fill="url(#halo)" stroke="#ffe2a8" filter="url(#shine)"/><path d="M8 375H132L145 386H0Z M0 389H145V405H0Z" fill="url(#stone)" stroke="url(#gold)"/></g></symbol>
</defs>
<rect width="900" height="1600" fill="url(#sky)"/>
<ellipse cx="450" cy="555" rx="500" ry="480" fill="url(#violet)"/>
<ellipse cx="110" cy="455" rx="330" ry="620" fill="url(#blue)" transform="rotate(-28 110 455)"/>
<ellipse cx="820" cy="400" rx="320" ry="570" fill="url(#violet)" transform="rotate(32 820 400)"/>
<g opacity=".40" filter="url(#mist)">''']
for i in range(44):
 x=rng.randrange(-140,1041);y=rng.randrange(50,1080)
 parts.append(f'<ellipse cx="{x}" cy="{y}" rx="{rng.randrange(40,200)}" ry="{rng.randrange(12,75)}" transform="rotate({rng.randrange(-55,55)} {x} {y})" fill="{rng.choice(["#6164d1","#8150c2","#343aa3","#b48ae9","#4273d5"])}" opacity="{rng.uniform(.14,.46):.2f}"/>')
parts.append('</g><g>')
for i in range(420):
 x=rng.randrange(900);y=rng.randrange(1100);r=rng.choice([.6,.8,1,1.3,1.8,2.2])
 parts.append(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{rng.choice(["#fff6dd","#c6ceff","#b49aff","#f9dcad"])}" opacity="{rng.uniform(.18,.95):.2f}"/>')
parts.append('</g><g filter="url(#shine)">')
for i in range(24):
 x=rng.randrange(30,870);y=rng.randrange(40,970);r=rng.randrange(7,22)
 parts.append(f'<use href="#star" x="{x-r/2}" y="{y-r/2}" width="{r}" height="{r}" opacity="{rng.uniform(.4,.9):.2f}"/>')
parts.append('''</g>
<circle cx="150" cy="75" r="105" fill="url(#blue)" opacity=".6"/><circle cx="150" cy="75" r="74" fill="#191a43" stroke="#ae96d7" stroke-width="2"/><path d="M166 5A74 74 0 0 1 199 135" fill="none" stroke="#d6b7ff" stroke-width="6" opacity=".55" filter="url(#shine)"/>
<circle cx="450" cy="460" r="218" fill="url(#halo)"/>
<circle cx="450" cy="460" r="116" fill="url(#moon)" stroke="#f9e3ca" stroke-width="2" filter="url(#shine)"/>
<g fill="#9b7ca9" opacity=".16"><ellipse cx="410" cy="418" rx="43" ry="17"/><ellipse cx="487" cy="477" rx="36" ry="29"/><ellipse cx="435" cy="515" rx="18" ry="22"/></g>
<path d="M450 458L128 1090H772Z" fill="url(#pyramid)" stroke="#d4b47c" stroke-width="2"/>
<path d="M450 458L772 1090H450Z" fill="#0b1028" opacity=".7"/>
<g fill="none" stroke-linecap="round">
 <path d="M-65 1170V525Q-65 5 450 -80Q965 5 965 525V1170" stroke="#05091c" stroke-width="94"/>
 <path d="M-18 1170V527Q-18 75 450 3Q918 75 918 527V1170" stroke="url(#arch)" stroke-width="72"/>
 <path d="M7 1110V529Q7 96 450 30Q893 96 893 529V1110" stroke="url(#gold)" stroke-width="3"/>
 <path d="M77 1075V590Q77 240 450 168Q823 240 823 590V1075" stroke="#0c142e" stroke-width="69"/>
 <path d="M97 1075V590Q97 258 450 190Q803 258 803 590V1075" stroke="url(#stone)" stroke-width="35"/>
 <path d="M114 1075V590Q114 275 450 210Q786 275 786 590V1075" stroke="url(#gold)" stroke-width="3" opacity=".9"/>
 <path d="M174 1030V620Q174 370 450 294Q726 370 726 620V1030" stroke="#171a38" stroke-width="43"/>
 <path d="M190 1030V620Q190 391 450 310Q710 391 710 620V1030" stroke="url(#gold)" stroke-width="2" opacity=".8"/>
</g>
<g><use href="#pillar" x="-14" y="407" width="104" height="730"/><use href="#pillar" x="810" y="407" width="104" height="730"/>
<use href="#pillar" x="96" y="520" width="70" height="605"/><use href="#pillar" x="734" y="520" width="70" height="605"/>
<path d="M25 506H83V691L54 714 25 691Z M817 506H875V691L846 714 817 691Z" fill="#202247" stroke="url(#gold)" stroke-width="2"/>
<use href="#star" x="39" y="591" width="30" height="30"/><use href="#star" x="831" y="591" width="30" height="30"/>
</g>
<ellipse cx="450" cy="755" rx="340" ry="350" fill="url(#halo)" opacity=".42"/>
<g fill="none" stroke="url(#gold)" opacity=".70"><circle cx="450" cy="765" r="272" stroke-width="2"/><circle cx="450" cy="765" r="282" stroke-width="1"/><circle cx="450" cy="765" r="235" stroke-width="1" stroke-dasharray="2 13"/><path d="M450 503V1027M188 765H712" stroke-width="1" opacity=".4"/></g>
<use href="#star" x="426" y="490" width="48" height="48" filter="url(#shine)"/>
<path d="M0 1090L450 1000 900 1090V1600H0Z" fill="url(#floor)"/>
<g stroke="#9e83b9" opacity=".25" fill="none">''')
for x in range(-1300,2201,180):
 parts.append(f'<path d="M450 1000L{x} 1600"/>')
for y in [1110,1140,1190,1260,1360,1490,1599]:
 parts.append(f'<path d="M0 {y}Q450 {y+45} 900 {y}"/>')
parts.append('''</g>
<g opacity=".95"><use href="#statue" x="8" y="690" width="183" height="415"/><g transform="translate(900 0) scale(-1 1)"><use href="#statue" x="8" y="690" width="183" height="415"/></g></g>
<g opacity=".32" filter="url(#mist)"><ellipse cx="100" cy="1190" rx="190" ry="50" fill="#a784f4"/><ellipse cx="820" cy="1240" rx="205" ry="70" fill="#8460e7"/><ellipse cx="430" cy="1410" rx="460" ry="34" fill="#7658c8"/></g>
<g>
<ellipse cx="450" cy="1295" rx="410" ry="123" fill="#050718" opacity=".65" filter="url(#soft)"/>
<path d="M62 1187V1258C62 1342 838 1342 838 1258V1187Z" fill="url(#dais)" stroke="#b48b58" stroke-width="3"/>
<ellipse cx="450" cy="1188" rx="388" ry="109" fill="#191d3a" stroke="url(#gold)" stroke-width="6"/>
<path d="M91 1164V1218C91 1295 809 1295 809 1218V1164Z" fill="url(#dais)" stroke="url(#gold)" stroke-width="3"/>
<ellipse cx="450" cy="1164" rx="359" ry="100" fill="url(#altar)" stroke="url(#gold)" stroke-width="5"/>
<ellipse cx="450" cy="1164" rx="334" ry="89" fill="none" stroke="#ffe1a1" stroke-width="2.5" filter="url(#shine)"/>
<ellipse cx="450" cy="1164" rx="276" ry="71" fill="none" stroke="#e9b97d" stroke-width="2" stroke-dasharray="10 10"/>
<ellipse cx="450" cy="1164" rx="235" ry="62" fill="none" stroke="#b98df0" stroke-width="3"/>
<ellipse cx="450" cy="1164" rx="163" ry="43" fill="none" stroke="#ffe2b2" stroke-width="3" filter="url(#shine)"/>
<path d="M450 1084L538 1164 450 1244 362 1164Z M146 1164H754 M450 1082V1246" stroke="#ffd99d" stroke-width="2" fill="none" opacity=".83"/>
<path d="M159 1301Q450 1363 741 1301L690 1341Q450 1393 210 1341Z M210 1350Q450 1402 690 1350L645 1389Q450 1435 255 1389Z" fill="url(#dais)" stroke="#8c704d" stroke-width="2"/>
<g fill="none" stroke="#ffe1a0" stroke-width="2.5" filter="url(#shine)">''')
for i in range(13):
 a=math.radians(12+i*13);x=450+340*math.cos(a);y=1175+87*math.sin(a)+26
 parts.append(f'<path d="M{x-7:.1f} {y-10:.1f}l7 8 -4 9m-3 -9l11 1" opacity=".85"/>')
parts.append('''</g>
<path d="M450 1146L472 1160 450 1178 428 1160Z" fill="#fff0be" filter="url(#shine)"/>
<ellipse cx="450" cy="1160" rx="178" ry="80" fill="url(#halo)"/>
<use href="#star" x="414" y="1124" width="72" height="72" filter="url(#shine)"/>
</g>
<path d="M450 1190L420 1575H480Z" fill="url(#halo)" opacity=".6" filter="url(#soft)"/>
<g fill="none" stroke="url(#gold)" opacity=".55"><path d="M0 125Q450 -88 900 125" stroke-width="2"/><path d="M0 1500Q450 1687 900 1500" stroke-width="3"/></g>
</svg>''')
svg=''.join(parts)
ET.fromstring(svg)
assets=root/'assets';assets.mkdir(exist_ok=True)
asset=assets/'sanctuaire-invocation-125.svg'
asset.write_text(svg)
css=r'''
<style id="sanctuaire125">
.cine-screen:is(.fusion,.summon,.hidden,.magic,.ritual,.stance,.trap26,.effectsB2):before{background:linear-gradient(180deg,#07091dcc 0%,#090a2522 24%,#090b1e06 51%,#08091c40 83%,#080b19e8 100%),url("./assets/sanctuaire-invocation-125.svg") center/100% 100% no-repeat;opacity:1}
.cine-screen:is(.fusion,.summon,.hidden,.magic,.ritual,.stance,.trap26,.effectsB2){background:#10152c}
.cine-screen:is(.fusion,.summon,.hidden,.magic,.ritual,.stance,.trap26,.effectsB2) .cine-vignette{box-shadow:inset 0 0 60px #06091b99}
.cine-screen:is(.fusion,.summon,.hidden,.magic,.ritual,.stance,.trap26,.effectsB2) .cine-title{color:#ffe8b0;text-shadow:0 2px 6px #030510,0 0 22px #ac7aeb}
.cine-screen:is(.fusion,.summon,.hidden,.magic,.ritual,.stance,.trap26,.effectsB2) .cine-sub{background:linear-gradient(90deg,transparent,#0b1029f2 25%,#0b1029f2 75%,transparent);border-top:1px solid #d5ad70;color:#ffe4ae}
.cine-screen:is(.fusion,.summon,.hidden,.magic,.stance) .cine-card{border:2px solid #ffdfa2;border-radius:8px;box-shadow:0 0 8px #fff0c1,0 0 22px #bc83fb99,0 12px 30px #000b}
.cine-screen:is(.summon,.hidden,.magic,.stance) .seal{opacity:.62;box-shadow:0 0 16px #fbc86b,inset 0 0 24px #dca144aa,0 0 0 8px #a37ad522}
.cine-screen:is(.fusion,.summon,.hidden,.magic,.stance) :is(.summon-stage,.fusion-stage):before{content:'';position:absolute;left:50%;top:50%;width:min(82vw,56vh,480px);aspect-ratio:1;border:1px solid #d5bbf0;border-radius:50%;pointer-events:none;background:radial-gradient(ellipse,transparent 58%,#8d70e52b 72%,transparent 73%);box-shadow:0 0 20px #9169ec66,inset 0 0 25px #957df333;transform:translate(-50%,-50%);animation:sanctuaire125ring var(--duration) ease-out both}
.cine-screen.fusion .fusion-stage:before{border:2px solid #f5d894;box-shadow:0 0 28px #bb7ffcaa,inset 0 0 45px #ca97f965;animation:sanctuaire125fusion var(--duration) ease-out both}
.cine-screen.fusion .fusion-stage:after{content:'';position:absolute;inset:10%;border-radius:50%;pointer-events:none;background:radial-gradient(circle,#fff6cb33 0%,#ae81fa22 25%,transparent 64%);animation:sanctuaire125pulse var(--duration) ease-out both}
.cine-screen:is(.fusion,.summon,.hidden,.magic,.stance) .cine-top span{font:700 clamp(12px,2.6vw,19px) Georgia,serif;letter-spacing:3px;color:#ffe0a1}
@keyframes sanctuaire125ring{0%{opacity:0;transform:translate(-50%,-50%) scale(.8)}40%{opacity:.74;transform:translate(-50%,-50%) scale(1.02)}100%{opacity:.3;transform:translate(-50%,-50%) scale(1.08)}}
@keyframes sanctuaire125fusion{0%{opacity:.25;transform:translate(-50%,-50%) scale(.82)}45%{opacity:.8;transform:translate(-50%,-50%) scale(.98)}65%{opacity:1;transform:translate(-50%,-50%) scale(1.13)}100%{opacity:.55;transform:translate(-50%,-50%) scale(1.18)}}
@keyframes sanctuaire125pulse{0%,30%{opacity:0}52%{opacity:.86}100%{opacity:.18}}
@media(orientation:landscape){.cine-screen:is(.fusion,.summon,.hidden,.magic,.ritual,.stance,.trap26,.effectsB2):before{background-size:cover;background-position:center,center 62%}}
@media(prefers-reduced-motion:reduce){.cine-screen:is(.fusion,.summon,.hidden,.magic,.stance) :is(.summon-stage,.fusion-stage):before,.cine-screen.fusion .fusion-stage:after{animation:none!important;opacity:.3}}
</style>
'''
assert s.count('</head>')==1
s=s.replace('</head>',css+'</head>',1).replace(label,new_label,1)
new_cache='v11-rc125-sanctuaire-official-3' if official else 'v11-rc125-sanctuaire-preview-3'
w=w.replace(cache,new_cache,1)
# The extra local background is precached with the other local assets, including for offline use.
assert re.search(r'["\x27]\./index\.html["\x27]',w)
w=re.sub(r'(["\x27]\./index\.html["\x27])',r'\1,"./assets/sanctuaire-invocation-125.svg"',w,count=1)
assert 'choc125scene' in s and 'choc125pregrid' in s and '},2000);' in s
assert 'enemyCinemaFactor124' in s and 'mirrorNext124' in s
assert new_cache in w and './assets/sanctuaire-invocation-125.svg' in w
assert 'sanctuaire125' in s and 'url("./assets/sanctuaire-invocation-125.svg")' in s
assert not re.search(r'\.cine-screen:is\([^)]*(?:battle|terrain|choc125)',css)
assert len(svg)>20000 and '<image' not in svg and '<text' not in svg
with tempfile.TemporaryDirectory() as d:
 d=Path(d)
 for i,script in enumerate(re.findall(r'<script(?:\s[^>]*)?>(.*?)</script>',s,re.S)+[w]):
  f=d/f'{i}.js';f.write_text(script);subprocess.run(['node','--check',str(f)],check=True)
p.write_text(s);sw.write_text(w)
print(new_label+': dedicated sanctuary and altar (local vector), preserved dynamic cards, Choc astral with 2-second preview, enemy speed and adaptive Mirror; distinct saves and caches.')
