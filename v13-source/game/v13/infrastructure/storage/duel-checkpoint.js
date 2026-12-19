/* Keep the current solo duel independent of exported saves and backup history. */
(function(){
  "use strict";
  const progressKey="v13phase1_astralys_alpha5_v1";
  const duelKey=progressKey+":duel";
  const version=1;
  const read=key=>{try{return localStorage.getItem(key);}catch(_){return undefined;}};
  // The engine can normalize the durable save during startup.
  const progressAtBoot=read(progressKey);
  const duelAtBoot=read(duelKey);
  const owner=globalThis.crypto?.randomUUID?.()??Math.random().toString(36);

  const record=value=>value!==null&&typeof value==="object"&&!Array.isArray(value);
  const card=id=>typeof id==="string"&&Object.hasOwn(cards,id);
  const cardList=list=>Array.isArray(list)&&list.every(card);
  const slots=(list,valid)=>Array.isArray(list)&&list.length===5&&list.every(slot=>slot===null||valid(slot));
  const unit=m=>record(m)&&card(m.id)&&cards[m.id].type==="monster"&&
    Number.isInteger(m.star)&&(m.mode==="atk"||m.mode==="def")&&
    (m.equips===undefined||cardList(m.equips));
  const groups=p=>p.crownGroups===undefined || record(p.crownGroups) && Object.entries(p.crownGroups).every(([i,ids])=>
    /^[0-4]$/.test(i) && Array.isArray(ids) && ids.length>=2 && ids.length<=4 &&
    ids[0]===p.sup[i] && new Set(ids).size===ids.length && ids.every(AstralysFieldFusion.fragment));
  const player=p=>record(p)&&Number.isFinite(p.hp)&&p.hp>=0&&cardList(p.deck)&&
    cardList(p.hand)&&cardList(p.grave)&&slots(p.mon,unit)&&slots(p.sup,card)&&groups(p)&&
    Array.isArray(p.revealedSup)&&p.revealedSup.length===5;
  const pendingTrial=g=>g?.over&&g.trialV14?.settlement?.saved===false;
  const resumable=g=>g&&(!g.over||g.pr12?.kind==="lesson"||pendingTrial(g));
  function validDuel(g){
    return record(g)&&record(g.d11)&&typeof g.d11.name==="string"&&
      (typeof g.d11.id==="string"||Number.isInteger(g.d11.id))&&
      typeof g.over==="boolean"&&typeof g.played==="boolean"&&resumable(g)&&
      (g.side==="p"||g.side==="e")&&Number.isSafeInteger(g.turn)&&g.turn>=1&&
      (g.terrain===null||(card(g.terrain)&&cards[g.terrain].effect==="terrain"))&&
      Array.isArray(g.log)&&g.log.every(line=>typeof line==="string")&&player(g.p)&&player(g.e);
  }

  // JSON duplicates the units listed in an Inversion pact. Record their board
  // positions so the restored pact points to the same units as the board.
  function inversionSlots(g){
    const units=g.invert10?.units;
    if(!Array.isArray(units))return undefined;
    return units.map(unit=>{
      const mine=g.p.mon.indexOf(unit),opponent=g.e.mon.indexOf(unit);
      return mine>=0?["p",mine]:opponent>=0?["e",opponent]:null;
    });
  }

  function restoreInversion(g,locations){
    const units=g.invert10?.units;
    if(!Array.isArray(units))return;
    if(Array.isArray(locations)&&locations.length===units.length){
      g.invert10.units=units.map((unit,i)=>{
        const [side,slot]=Array.isArray(locations[i])?locations[i]:[];
        const current=(side==="p"||side==="e")&&Number.isInteger(slot)?g[side].mon[slot]:null;
        return current&&current.id===unit?.id?current:unit;
      });
      return;
    }
    // Older checkpoints contain a copy of each affected unit and its full state.
    const available=[...g.p.mon,...g.e.mon].filter(Boolean);
    g.invert10.units=units.map(unit=>{
      const match=available.findIndex(current=>JSON.stringify(current)===JSON.stringify(unit));
      return match>=0?available.splice(match,1)[0]:unit;
    });
  }

  document.addEventListener("DOMContentLoaded",()=>{
    let active=null,lastWrite,lastProgress,queued=false,displaced=false;
    const activeDuel=()=>screen==="duel"&&resumable(game);
    const changed=(key,previous)=>{
      const current=read(key);
      return previous!==undefined&&current!==undefined&&current!==previous;
    };
    const replaced=()=>changed(duelKey,lastWrite)||changed(progressKey,lastProgress);

    function leaveDisplacedDuel(){
      if(displaced)return;
      displaced=true;
      queueMicrotask(()=>{
        game=null;
        busy=false;
        screen="home";
        skipCinematics();
        closeModal();
        render();
        showModal('<h2>Duel repris dans un autre onglet</h2><p>Recharge le jeu pour reprendre ici.</p><button class="primary" onclick="location.reload()">Reprendre ici</button>');
      });
    }

    function clear(){
      try{
        if(lastWrite!==undefined&&read(duelKey)===lastWrite)localStorage.removeItem(duelKey);
      }catch(_){}
      active=null;
      lastWrite=undefined;
      lastProgress=undefined;
    }

    function checkpoint(){
      queued=false;
      if(displaced)return;
      if(!activeDuel()){
        if(active)clear();
        return;
      }
      if(active===game&&replaced()){
        leaveDisplacedDuel();
        return;
      }
      const progress=read(progressKey);
      if(!progress)return;
      try{
        const next=JSON.stringify({version,owner,progress,duel:game,inversionSlots:inversionSlots(game),history:v133HistoryRows()});
        if(next!==lastWrite)localStorage.setItem(duelKey,next);
        active=game;
        lastWrite=next;
        lastProgress=progress;
      }catch(_){}
    }

    // Let synchronous actions and their rule wrappers complete before recording the state.
    function schedule(){
      if(queued||displaced||(!active&&!activeDuel()))return;
      queued=true;
      queueMicrotask(checkpoint);
    }
    const renderGame=render,persistProgress=persist;
    render=function(...args){
      const result=renderGame.apply(this,args);
      schedule();
      return result;
    };
    persist=function(...args){
      if(displaced)return;
      if(active&&replaced()){
        leaveDisplacedDuel();
        return;
      }
      const result=persistProgress.apply(this,args);
      if(active)lastProgress=read(progressKey);
      schedule();
      return result;
    };
    document.addEventListener("visibilitychange",()=>{
      if(document.hidden)schedule();
    });
    window.addEventListener("storage",event=>{
      if((event.key===duelKey||event.key===progressKey)&&active&&active===game&&replaced())leaveDisplacedDuel();
    });

    if(!duelAtBoot||duelAtBoot!==read(duelKey))return;
    lastWrite=duelAtBoot;
    try{
      const saved=JSON.parse(duelAtBoot);
      if(pendingMigrationB1||!progressAtBoot||saved?.version!==version||
        saved.progress!==progressAtBoot||!validDuel(saved.duel)){
        clear();
        return;
      }
      game=saved.duel;
      AstralysFieldFusion.migrate(game);
      restoreInversion(game,saved.inversionSlots);
      restoreV133History(saved.history);
      active=game;
      lastProgress=read(progressKey);
      screen="duel";
      busy=false;
      checkpoint();
      if(game.side==="e"&&!game.over&&!game.pr12?.finished)queueOpponentTurn();
      else render();
      if(pendingTrial(game))v14TrialResult();
    }catch(_){
      clear();
      game=null;
      screen="home";
      busy=false;
      closeModal();
      render();
    }
  },{once:true});
})();
