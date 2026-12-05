function mirrorProfile124(value=save.mirror124){
 const recent=Array.isArray(value?.recent)?value.recent.filter(x=>x===true||x===false).slice(-10):[];
 const level=Number.isInteger(value?.level)?Math.max(1,Math.min(5,value.level)):3;
 const since=Number.isInteger(value?.since)?Math.max(0,Math.min(10,value.since)):0;
 return {level,recent,since};
}
function mirrorNext124(profile,won){
 const p=mirrorProfile124(profile);p.recent.push(won===true);p.recent=p.recent.slice(-10);p.since=Math.min(10,p.since+1);
 if(p.recent.length>=5&&p.since>=3){
  const rate=p.recent.filter(Boolean).length/p.recent.length;
  const next=Math.max(1,Math.min(5,p.level+(rate>.55?1:rate<.45?-1:0)));
  if(next!==p.level){p.level=next;p.since=0;}
 }
 return p;
}
function mirrorIs124(g=game){return !!(g?.free&&g.d11?.id==='mirror'&&!g.post11&&!g.pr12);}
function mirrorExpert124(level){return mirrorIs124()&&level>=4;}
function mirrorRecord124(g,won){
 if(!mirrorIs124(g)||g.mirrorRecorded124)return;
 g.mirrorRecorded124=true;save.mirror124=mirrorNext124(mirrorProfile124(),won);
}
