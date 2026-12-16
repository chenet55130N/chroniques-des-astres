/* Project the power of a fresh unit from the public referee response. */
const AstralysDuelPower = (() => {
  const catalogue=typeof AstralysDuelPowerData==='undefined'?null:AstralysDuelPowerData;
  const pair=power=>Number.isFinite(power?.atk)&&Number.isFinite(power?.def)?power:null;
  const ritual=cue=>cue.kind==='ritual'&&(cue.result==='Domination territoriale'?'domain':cue.result==='Éclipse totale'?'eclipse':null);

  // The old referee publishes the ritual cues but omits their current counters.
  // Keep the counters while the turns are observed, and treat gaps as unknown.
  function observe(room,previous){
    const b=room.board;
    if(!b)return null;
    const match=room.code+'/'+(room.round||1),frames=b.cueTrail||[];
    const cursor=frames.at(-1)?.n??0,side=b.myTurn?'p':'e';
    const prior=previous?.match===match&&previous.cursor<=cursor&&previous.turn<=b.turn?previous:null;
    const fresh=frames.filter(frame=>frame.n>(prior?.cursor??0));
    const continuous=fresh.every((frame,i)=>frame.n===(prior?.cursor??0)+i+1);
    const state={match,cursor,side,turn:b.turn,domain:prior?prior.domain:false,eclipse:prior?prior.eclipse:false};
    if(b.turn===1)return {...state,domain:false,eclipse:false};
    const elapsed=b.turn-(prior?.turn??b.turn);
    const cues=fresh.flatMap(frame=>frame.cues);
    const kinds=['domain','eclipse'];
    const apply=cue=>{
      const effect=ritual(cue);
      if(effect)state[effect]={owner:cue.side,remaining:effect==='domain'?3:2,terrain:b.terrainId};
      if(cue.kind==='terrain'&&state.domain&&cue.side!==state.domain.owner)state.domain={...state.domain,terrain:null};
    };
    if(!continuous){
      state.domain=state.eclipse=null;
    }else if(!prior||elapsed>1||(elapsed===1&&side===prior.side)){
      for(const effect of kinds){
        if(cues.some(cue=>ritual(cue)===effect)||state[effect]&&elapsed>1)state[effect]=null;
      }
      for(const cue of cues.filter(cue=>cue.kind==='terrain'))apply(cue);
      if(elapsed===1)advance();
    }else if(elapsed===1){
      for(const cue of cues.filter(cue=>cue.side===prior.side))apply(cue);
      advance();
      for(const cue of cues.filter(cue=>cue.side===side))apply(cue);
    }else{
      for(const cue of cues)apply(cue);
    }
    // The referee only offers these rituals when the corresponding effect is inactive.
    for(const effect of kinds){
      if(b.myTurn&&b.options?.rituals?.some(option=>option.id===effect))state[effect]=false;
    }
    return state;

    function advance(){
      for(const effect of kinds){
        const active=state[effect];
        if(active?.owner===side)state[effect]=active.remaining>1?{...active,remaining:active.remaining-1}:false;
      }
    }
  }

  function projection(card,board,state,gear){
    if(!pair(card)||!gear)return null;
    if(state?.eclipse)return {atk:card.atk,def:card.def};
    const terrainId=board.terrainId;
    const terrain=terrainId?catalogue?.terrains[terrainId]:null;
    const family=catalogue?.families[card.id];
    if((terrainId&&(!terrain||family===undefined))||(!terrainId&&board.terrain))return null;
    const delta=terrain?.good.includes(family)?terrain.bonus:terrain?.bad.includes(family)?{atk:-terrain.penalty.atk,def:-terrain.penalty.def}:{atk:0,def:0};
    if(state?.eclipse!==false&&(delta.atk||delta.def||gear.atk||gear.def))return null;
    if(state?.domain!==false&&!state?.domain&&(delta.atk||delta.def))return null;
    const scale=terrainId&&state?.domain?.terrain===terrainId?2:1;
    return {atk:Math.max(0,card.atk+gear.atk+delta.atk*scale),def:Math.max(0,card.def+gear.def+delta.def*scale)};
  }

  function inHand(card,board,state){
    return pair(card.power)||projection(card,board,state,{atk:0,def:0});
  }

  function equipmentPower(card){
    if(card?.effect!=='equip'&&card?.effect!=='equipShield')return null;
    const text=card.description||'';
    const split=text.match(/\+(\d+)\s+ATK\s*\/\s*\+(\d+)\s+DEF\b/i);
    if(split)return {atk:Number(split[1]),def:Number(split[2])};
    const both=text.match(/\+(\d+)\s+ATK\s*\/\s*DEF\b/i);
    if(both)return {atk:Number(both[1]),def:Number(both[1])};
    const one=text.match(/\+(\d+)\s+(ATK|DEF)\b/i);
    return one?{atk:one[2].toUpperCase()==='ATK'?Number(one[1]):0,def:one[2].toUpperCase()==='DEF'?Number(one[1]):0}:null;
  }

  function placement(plan,board,state,initial){
    if(pair(plan.card.power))return plan.card.power;
    let gear=initial?null:{atk:0,def:0};
    for(const step of plan.steps||[]){
      if(step.kind==='fail')gear={atk:0,def:0};
      else if(step.kind==='fusion'&&(gear?.atk||gear?.def))gear=null; // The old response omits retained equipment.
      else if(gear&&(step.kind==='equip'||step.kind==='equipReverse')){
        const added=equipmentPower(step.a)||equipmentPower(step.b);
        gear=added?{atk:gear.atk+added.atk,def:gear.def+added.def}:null;
      }
    }
    return projection(plan.card,board,state,gear);
  }
  return {observe,inHand,placement};
})();
