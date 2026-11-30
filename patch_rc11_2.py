from pathlib import Path
import sys
root=Path(sys.argv[1])
p=root/'index.html'
s=p.read_text()
def rep(a,b):
    global s
    assert s.count(a)==1,(a,s.count(a))
    s=s.replace(a,b,1)
rep("cards:({C:2,B:2,A:3,S:4}[rank])+(first&&!free?1:0),stars:({C:4,B:6,A:9,S:12}[rank])+Math.floor((duel.chapter||0)/2)+(first&&!free?5:0)", "cards:1,stars:6+Math.floor((duel.chapter||0)/2)+(first&&!free?5:0)")
rep("cards:({C:2,B:2,A:3,S:4}[grade]||2)+(first?1:0),stars:({C:4,B:6,A:9,S:12}[grade]||4)+(first?10:0)", "cards:1,stars:6+(first?10:0)")
# The global rank array is not the awarded grade. Bind the actual fifth parameter
# in the award function and fail the build if its signature is not recognized.
import re
award_sig=re.search(r'\bfunction\s+award\s*\(([^)]*)\)\s*\{',s)
assert award_sig, 'Missing award function'
award_args=award_sig.group(1).split(',')
assert len(award_args)>=5, ('Award signature',award_sig.group(0))
award_grade=award_args[4].split('=')[0].strip()
assert re.fullmatch(r'[A-Za-z_$][\w$]*',award_grade),award_grade
print('RC11.2: award signature',award_sig.group(0),'grade parameter:',award_grade)
rep("let fresh=pool.filter(c=>!s.economy.owned[c.id]);if(r()<.85){if(fresh.length)pool=fresh;else if(!reward.guaranteed||i!==0){let ceiling=Math.max(...pool.map(level));let missing=C.cards.filter(c=>ordinary(c)&&level(c)<=Math.min(cap,ceiling)&&!s.economy.owned[c.id]);if(missing.length)pool=missing;}}let c=pool[Math.floor(r()*pool.length)];s.economy.owned[c.id]", "pool=rewardBand112(C.cards.filter(c=>ordinary(c)&&level(c)<=rewardCap112(s)),"+award_grade+");if(!pool.length)throw Error('Aucune carte de récompense éligible');let fresh=pool.filter(c=>!s.economy.owned[c.id]);if(fresh.length&&r()<.85)pool=fresh;let c=pool[Math.floor(r()*pool.length)];s.economy.owned[c.id]")
rep("Les victoires offrent 2 à 4 cartes, plus une en première victoire de campagne ou d’épreuve. Les récompenses privilégient les cartes non possédées sans dépasser les raretés débloquées (hors récompense rare garantie).", "Une victoire offre une seule carte ordinaire, même la première fois. Le rang détermine sa tranche de puissance parmi les cartes accessibles : C faible, B intermédiaire, A élevée, S très élevée. Les étoiles sont indépendantes du rang ; les cartes manquantes sont privilégiées dans la tranche. Les fragments scénaristiques et les limites de progression sont conservés.")
marker='\nrender();\n</script>'
js=r'''
/* RC11.2 - reward power, separate from quantity and stars. */
function rewardPower112(c){
 const v=cards[c.id]||c,num=x=>Number.isFinite(Number(x))?Math.max(0,Number(x)):0;
 if(v.type==='monster'){let a=num(v.atk),d=num(v.def);return Math.max(a,d)+.35*Math.min(a,d);}
 let effect=String(v.effect||''),a=num(v.a),d=num(v.d);
 const weights={equip:350,terrain:650,burn:800,burn2:1500,heal:700,draw:1000,destroy:2200,wipe:3200,trapDestroy:2300,trap:1300,revive:2000,negate:1800,skip:2100,double:1800,steal:2600};
 let fallback=600+450*Math.max(0,['Commune','Peu commune','Rare','Épique','Légendaire'].indexOf(v.rarity));
 return (weights[effect]??fallback)+a+.5*d;
}
// Progression cap must be identical for C/B/A/S, not derived from the rank-specific legacy pool.
function rewardCap112(s){
 let mask=Number(s.fragments)||0;
 let chapter=0;for(let i=0;i<8;i++)if(mask&(1<<i))chapter++;
 return chapter<1?1:chapter<3?2:chapter<6?3:4;
}
function rewardBand112(eligible,rank){
 let sorted=[...eligible].sort((a,b)=>rewardPower112(a)-rewardPower112(b)||String(a.id).localeCompare(String(b.id)));
 let q=['C','B','A','S'].indexOf(rank),n=sorted.length;
 if(q<0)throw Error('Rang de victoire invalide : '+JSON.stringify(rank));
 if(!n)return [];
 let lo=Math.floor(q*n/4),hi=Math.max(lo+1,Math.floor((q+1)*n/4));
 return sorted.slice(lo,hi);
}
'''
rep(marker,'\n'+js+marker)
assert 'V11.0 RC11.1' in s
s=s.replace('V11.0 RC11.1','V11.0 RC11.2')
p.write_text(s)
sw=root/'sw.js'
w=sw.read_text()
assert 'v11-rc11-1-icon2-audio3' in w
sw.write_text(w.replace('v11-rc11-1-icon2-audio3','v11-rc11-2c-icon2-audio3'))
print('RC11.2 : une carte par victoire, rang = puissance, étoiles indépendantes.')
