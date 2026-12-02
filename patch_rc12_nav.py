from pathlib import Path
import re, subprocess, sys, tempfile

CSS = r'''<style id="rc12-simple-navigation">
#nav.ui12nav{display:flex;flex-wrap:nowrap;align-items:center;gap:5px;min-width:0;position:relative}
#nav.ui12nav>button,#nav.ui12nav>.ui12menu>summary{white-space:nowrap;font-size:12px;padding:8px 10px;min-height:38px;box-sizing:border-box}
#nav.ui12nav .ui12menu{position:relative;flex:none;margin:0;padding:0;border:0;background:none}
#nav.ui12nav .ui12menu>summary{display:flex;align-items:center;justify-content:center;list-style:none;border:1px solid #a68a61;border-radius:8px;color:#f5dfb7;background:linear-gradient(180deg,#302b3e,#141625);cursor:pointer;font:600 15px/1 system-ui;min-width:42px}
#nav.ui12nav .ui12menu>summary::-webkit-details-marker{display:none}
#nav.ui12nav .ui12menu[open]>summary{border-color:#f0d093;color:#ffe4a8}
.ui12drop{position:absolute;top:calc(100% + 8px);right:0;width:min(300px,calc(100vw - 20px));max-height:65vh;max-height:65dvh;overflow:auto;z-index:50;box-sizing:border-box;padding:10px;background:linear-gradient(140deg,#211c30,#101421);border:1px solid #af8d57;border-radius:12px;box-shadow:0 12px 30px #000b;text-align:left}
.ui12drop .ui12group{margin:0 0 6px;padding:0;background:none;border:0}
.ui12drop .ui12group>summary{color:#e9c88c;padding:9px 5px;font:600 13px/1.3 system-ui;cursor:pointer}
.ui12drop button{display:block;width:100%;margin:3px 0;text-align:left;font-size:14px;min-height:40px;padding:8px 10px;white-space:normal}
.ui12drop .ui12danger{margin-top:8px}
.ui12home{max-width:760px;margin:0 auto;gap:12px}
.ui12home .pr12hero{padding:16px;display:grid;gap:8px;text-align:left}
.ui12home .pr12hero .eyebrow{font-size:10px;letter-spacing:2px;line-height:1.4;margin:0}
.ui12home .pr12hero h2{font-size:clamp(23px,6.1vw,36px);line-height:1.13;margin:0}
.ui12home .pr12hero img{display:block;width:100%;max-height:250px;object-fit:cover;border-radius:10px}
.ui12home .pr12hero p{margin:2px 0;font-size:14px;line-height:1.4}
.ui12home .pr12hero>button.primary,.ui12home .ui12hero>button.primary{width:100%;min-height:48px;box-sizing:border-box;margin:3px 0 0}
.ui12home .ui12hero{min-height:0;padding:22px 16px;gap:10px}
.ui12home .ui12hero .brandLogoB2{margin:0;width:min(100%,360px)}
.ui12home .ui12hero .brandLogoB2 img{max-height:110px;object-fit:contain}
.ui12home .ui12hero p{margin:0;font-size:14px;line-height:1.4}
.ui12home .ui12stats{padding:12px 10px;margin:0;text-align:center;color:#c6bbac;font-size:13px;font-variant-numeric:tabular-nums}
.ui12home .ui12progress{padding:10px 12px}.ui12home .ui12progress>summary{cursor:pointer;color:#e4c792;font-weight:600;padding:4px 0}.ui12home .ui12progress>.panel{margin-top:8px}
@media(max-width:700px){body:not(.in-arena)>header{position:relative;display:flex;flex-direction:column;align-items:stretch;gap:8px;padding:13px 10px 10px}body:not(.in-arena)>header>div:first-child{padding-right:0}body:not(.in-arena)>header .brand{font-size:22px}body:not(.in-arena)>header .sub{font-size:8px;letter-spacing:1.5px}#nav.ui12nav{display:grid;grid-template-columns:repeat(4,minmax(0,1fr)) 39px;gap:4px;width:100%}#nav.ui12nav>button{padding:7px 2px;font-size:clamp(10px,2.95vw,12px);min-width:0;min-height:40px;line-height:1.1}#nav.ui12nav>.ui12menu>summary{min-width:0;padding:7px 2px;min-height:40px}.ui12drop{width:min(300px,calc(100vw - 20px))}.ui12home .pr12hero{padding:12px}.ui12home .pr12hero img{max-height:200px}}
</style>'''

JS = r'''// RC12.1 presentation only: existing actions, save schema and progression stay unchanged.
function ui12CloseMenu(){const d=document.getElementById('ui12menu');if(d)d.open=false;}
function ui12Nav(){const nav=[['home','Accueil'],['campaign','Campagne'],['free','Duel libre'],['collection','Collection']];
 const action=(label,fn,cls='')=>`<button type="button" class="${cls}" onclick="ui12CloseMenu();${fn}">${label}</button>`;
 const tabs=nav.map(([s,n])=>`<button type="button" class="${screen===s?'active':''}" ${screen===s?'aria-current="page"':''} onclick="go('${s}')">${n}</button>`).join('');
 const prologue=!pendingMigrationB1&&pr12State().stage<12;
 const extra=action('Catalogue',"go('catalogue')")+action('Fusions',"go('codex')")+action('Quêtes &amp; défis','openQuests11()')+action('Marché','openMarket11()')+(!prologue&&!pendingMigrationB1?action('Sanctuaire d’Orévan','pr12Sanctuary()'):'')+(!pendingMigrationB1&&E11.done(state11())?action('Après la campagne','openPost11()'):'')+action('Règles',"go('guide')");
 const settings=action(save.sound?'Son : activé':'Son : désactivé','save.sound=!save.sound;persist();render()')+action('Ambiance audio','audioSettings11()')+action('Effets visuels','visualSettings()');
 const storage=action('Exporter la sauvegarde','exportSave()')+action('Importer une sauvegarde',"document.getElementById('ui12Import').click()")+action('Réinitialiser la progression','resetAsk()','danger ui12danger');
 const group=(title,body,open=false)=>`<details class="ui12group" ${open?'open':''}><summary>${title}</summary>${body}</details>`;
 return tabs+`<details id="ui12menu" class="ui12menu"><summary aria-label="Plus de fonctions" title="Menu">☰</summary><div class="ui12drop">${group('Jeu &amp; ressources',extra,true)}${group('Paramètres',settings)}${group('Sauvegardes',storage)}${prologue?group('Prologue',action('Ignorer le prologue','pr12SkipAsk()')):''}</div></details><input id="ui12Import" type="file" accept="application/json,.json" hidden onchange="if(this.files[0])importSave(this.files[0])">`;
}
const ui12PanelOld=pr12Panel;pr12Panel=function(){return ui12PanelOld().replace(' <button onclick="pr12SkipAsk()">Ignorer le prologue</button>','');};
const ui12HomeOld=home;home=function(){if(pendingMigrationB1)return ui12HomeOld();const p=pr12State();
 const intro=p.stage<12?pr12Panel():`<section class="panel hero ui12hero"><h1 class="brandLogoB2"><img src="./assets/logo.svg" alt="Astralys — La Couronne brisée"></h1><p>${E11.done(state11())?'La légende s’achève. La tienne demeure.':'Poursuis ta quête à travers les royaumes célestes.'}</p><button class="primary" onclick="go('campaign')">${E11.done(state11())?'Revoir la campagne':'Poursuivre la campagne'}</button></section><details class="panel ui12progress"><summary>Progression de l’histoire</summary>${celStatus()}</details>`;
 return `<div class="stack ui12home">${intro}<p class="panel ui12stats">${save.wins} victoires · ${save.losses} défaites · ${save.stars} étoiles</p></div>`;
};
document.addEventListener('click',e=>{const d=document.getElementById('ui12menu');if(d?.open&&!d.contains(e.target))ui12CloseMenu();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){const d=document.getElementById('ui12menu');if(d?.open){ui12CloseMenu();d.querySelector('summary')?.focus();}}});
'''

def patch_html(s):
    assert 'rc12-simple-navigation' not in s
    start="const nav=[['home','Accueil'],['campaign','Campagne'],['free','Duel libre'],['collection','Collection'],['catalogue','Catalogue'],['codex','Fusions'],['guide','Règles']];"
    end=";let html='';if(screen==='home')html=home();"
    assert s.count(start)==1
    i=s.index(start);j=s.index(end,i)
    s=s[:i]+"$('nav').classList.add('ui12nav');$('nav').innerHTML=ui12Nav()"+s[j:]
    anchor='// Repair ownership after early legacy normalization.'
    assert s.count(anchor)==1 and s.count('</head>')==1
    s=s.replace(anchor,JS+'\n'+anchor,1).replace('</head>',CSS+'</head>',1)
    return s

if __name__=='__main__':
    root=Path(sys.argv[1]);p=root/'index.html';sw=root/'sw.js'
    s=patch_html(p.read_text());w=sw.read_text()
    v=[n for n in ('v11-rc12-m1-preview-1','v11-rc12-m1-official-1') if n in w]
    assert len(v)==1 and w.count(v[0])==1
    w=w.replace(v[0],v[0].replace('-1','-2'))
    s=s.replace('V11.0 RC12','V11.0 RC12.1')
    s=s.replace('RC12 · OFFICIELLE</div>','RC12.1 · OFFICIELLE</div>').replace('RC12 · TEST M1</div>','RC12.1 · TEST M1</div>')
    with tempfile.TemporaryDirectory() as d:
        for i,script in enumerate(re.findall(r'<script(?:\s[^>]*)?>(.*?)</script>',s,re.S)+[w]):
            f=Path(d)/f'{i}.js';f.write_text(script);subprocess.run(['node','--check',str(f)],check=True)
    p.write_text(s);sw.write_text(w)
    print('RC12.1: simplified navigation and home; unchanged gameplay/save data; new cache version.')
