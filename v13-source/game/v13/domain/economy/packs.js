function pack124FusionOutputs(){
 if(pack124FusionIds)return pack124FusionIds;
 const result=new Set(Object.values(supportRecipes8));
 const m=C11.cards.filter(c=>c.type==='monster');
 for(let i=0;i<m.length;i++)for(let j=i;j<m.length;j++){
  const f=fusePair(m[i].id,m[j].id);if(f.kind==='fusion')result.add(f.id);
 }
 for(const c of C11.cards)if(c.id.startsWith('F')||c.ingredients?.length)result.add(c.id);
 pack124FusionIds=result;return result;
}

function pack124Pools(){
 const known=new Set(activeRecipes123().map(([,id])=>id)),fusion=pack124FusionOutputs();
 const unlocked={completed:Array.from({length:27},(_,i)=>i)};
 return pack124Rarities.map(r=>C11.cards.filter(c=>c.rarity===r&&c.type!=='relic'&&!/^CEL_|^PR12|^R_/.test(c.id)&&E11.available(unlocked,c)&&(c.effect==='terrain'||!fusion.has(c.id)||known.has(c.id))));
}

function pack124Ready(g,pools){return !!g&&g.normal.every((w,i)=>!(w||g.bonus[i])||pools[i].length>=2);}

function pack124Pick(weights,rng){let n=rng()*100;for(let i=0;i<weights.length;i++){n-=weights[i];if(n<0)return i;}throw Error('Probabilités invalides');}

function pack124Draw(g,pools,rng=Math.random){
 if(!pack124Ready(g,pools))throw Error('Pochette indisponible');
 const out=[];
 for(const weights of [g.normal,g.normal,g.bonus]){
  const i=pack124Pick(weights,rng);
  const pool=pools[i].filter(c=>out.filter(id=>id===c.id).length<2);
  if(!pool.length)throw Error('Tirage indisponible');
  out.push(pool[Math.floor(rng()*pool.length)].id);
 }
 return out;
}

function pack124Random(){
 if(typeof crypto!=='undefined'&&crypto.getRandomValues)return crypto.getRandomValues(new Uint32Array(1))[0]/4294967296;
 return Math.random();
}

function pack124Transaction(s,key,pools,rng=Math.random){
 const g=pack124Grades[key];
 if(!g||s.completed.length<g.unlock||s.stars<g.cost||!pack124Ready(g,pools))return null;
 const next=E11.normalize(s,C11),ids=pack124Draw(g,pools,rng);
 next.stars-=g.cost;
 for(const id of ids)next.economy.owned[id]=(next.economy.owned[id]||0)+1;
 next.economy.serial++;
 next.metrics.purchases=(next.metrics.purchases||0)+3;
 return {state:E11.sync(next,C11),ids};
}
