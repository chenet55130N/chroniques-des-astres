/* Each ingredient stays in its own zone until a legal player action is committed.
   A face-down group uses its first real card in the support slot. The remaining
   identities travel with that slot and never become collectible cards. */
const AstralysFieldFusion = (() => {
  'use strict';
  const fragment = id => relicIds11.includes(id);
  const title = ids => ids.map(id => cards[id].name).join(' · ');
  function members(p, i) {
    const id = p.sup[i];
    if (!id) return [];
    const stack = p.crownGroups?.[i];
    return Array.isArray(stack) && stack[0] === id ? stack.slice() : [id];
  }
  function put(p, i, ids) {
    if (p.crownGroups) delete p.crownGroups[i];
    p.sup[i] = ids[0] || null;
    p.revealedSup[i] = false;
    if (ids.length > 1) (p.crownGroups ||= {})[i] = ids.slice();
  }
  function migrate(g) {
    if (!g || !Object.hasOwn(g, 'altar11')) return;
    const mask = g.altar11;
    delete g.altar11;
    if (!g.final11 || g.crown11 || !mask) return;
    const p = g.p;
    const present = new Set([...p.hand, ...p.deck, ...p.grave, ...p.sup.flatMap((_,i) => members(p,i))]);
    const old = R11.fragments.filter(f => (f.bit & mask) && !present.has(f.id)).map(f => f.id);
    const count = old.length;
    for (let i=0; i<p.sup.length && old.length; i++) if (!p.sup[i]) put(p,i,old.splice(0,4));
    while (old.length && p.hand.length < 5) p.hand.push(old.shift());
    p.deck.push(...old.reverse());
    if (count) g.log.unshift('Reprise du duel : les fragments déjà assemblés ont été replacés sur les soutiens disponibles, puis en main ou au sommet du deck.');
  }
  function ready() {
    return !!(game && canPlay() && !flags10(game.p).skipThis && !cinemaRunning && !cinemaScheduled);
  }
  function ref(zone, i) {
    if (!game || !Number.isInteger(i) || i<0 || !['hand','mon','sup'].includes(zone)) return null;
    const p = game.p, value = p[zone][i];
    if (!value) return null;
    const id = zone === 'mon' ? value.id : value;
    if (!cards[id] || (zone === 'mon' && locked10(value))) return null;
    const ids = zone === 'sup' ? members(p,i) : [id];
    return {zone,i,id,ids,unit:zone === 'mon' ? value : null};
  }
  function valid(refs) {
    const seen = new Set();
    return refs.every(r => {
      if (!r) return false;
      const cur = ref(r.zone,r.i), key = r.zone+r.i;
      if (!cur || seen.has(key) || cur.id!==r.id || cur.unit!==r.unit ||
          cur.ids.length!==r.ids.length || cur.ids.some((id,j)=>id!==r.ids[j])) return false;
      seen.add(key);
      return true;
    });
  }
  function dest(refs,zone) {
    const existing = refs.find(r=>r.zone===zone);
    return existing ? existing.i : game.p[zone].indexOf(null);
  }
  function crownPlan(refs) {
    const ids = refs.flatMap(r=>r.ids);
    const n = new Set(ids).size;
    const result = {kind:'crown',ids,count:n};
    if (!game.final11 || game.crown11 || !relicCan11()) return {...result,error:'La Couronne se réunit pendant le duel final de la campagne.'};
    if (n!==ids.length || !ids.every(fragment)) return {...result,error:'Sélectionne des fragments différents.'};
    if (n===8) return refs.some(r=>r.zone==='sup') ? {...result,kind:'activate'} : {...result,error:'Pose au moins un fragment sur un soutien.'};
    if (n>4) return {...result,error:'Pré-fusion limitée à quatre. Sélectionne les huit fragments pour activer la Couronne.'};
    if (refs.length<2) return {...result,error:'Choisis au moins deux cartes pour une pré-fusion.'};
    const slot = dest(refs,'sup');
    return slot<0 ? {...result,error:'Une case de soutien libre est nécessaire.'} : {...result,kind:'partial',slot};
  }
  function plan(refs) {
    if (!ready() || !valid(refs)) return {error:'Cette sélection a changé.'};
    if (!refs.length) return {error:'Touche les ingrédients dans ta main et sur ton terrain.'};
    if (refs.some(r=>fragment(r.id))) return crownPlan(refs);
    if (refs.length<2) return {error:'Choisis une deuxième carte.'};
    if (!refs.every(r=>cards[r.id].type==='monster' || cards[r.id].effect==='equip'))
      return {error:'Choisis des monstres ou des équipements compatibles.'};
    const monsters=refs.filter(r=>cards[r.id].type==='monster');
    const equipment=refs.filter(r=>cards[r.id].effect==='equip');
    if (!monsters.length) {
      const calc=sequence(equipment.map(r=>r.id));
      if (!calc.steps.length || calc.steps.some(step=>step.kind!=='fusion') || cards[calc.result.id].effect!=='equip')
        return {error:'Ces équipements n’ont pas de recette commune.'};
      const targets=game.p.mon.flatMap((m,i)=>m && cards[calc.result.id].f.includes(cards[m.id].f) ? [i] : []);
      return targets.length ? {kind:'equipment',calc,targets,discarded:[]} : {error:'Le nouvel équipement a besoin d’un monstre compatible.'};
    }
    const slot=dest(refs,'mon');
    if (slot<0) return {error:'Une case monstre libre est nécessaire.'};
    const first=monsters[0], steps=[], discarded=[];
    let unit={id:first.id,fusionMaterials:first.unit?.fusionMaterials,equips:(first.unit?.equips||[]).slice(),bonus:first.unit?.bonus||0};
    for (const other of monsters.slice(1)) {
      let next;
      if (unit.id==='CEL_X02' && other.id==='CEL_X02') {
        const left=unit.fusionMaterials || [], right=other.unit?.fusionMaterials || [];
        const materials=[...left,...right];
        if (left.length!==2 || right.length!==2 || !celExact(materials))
          return {error:'Les deux Gardiens doivent réunir les quatre maîtres différents.'};
        const kept=unit.equips.filter(id=>cards[id].f.includes(celUnique.f));
        const detached=unit.equips.filter(id=>!kept.includes(id));
        next={result:{id:celUnique.id,fusionMaterials:materials,equips:kept},
          steps:[{a:unit.id,b:other.id,out:celUnique.id,kind:'fusion',materials,kept,detached}]};
      } else next=sequence([other.id],unit);
      const step=next.steps[0];
      if (step.kind!=='fusion' || cards[next.result.id].type!=='monster')
        return {error:'Ces monstres n’ont pas de fusion compatible dans cet ordre.'};
      if (other.unit?.fusionMaterials) {
        step.materials = [...(unit.fusionMaterials ?? [unit.id]), ...other.unit.fusionMaterials];
        next.result.fusionMaterials = step.materials;
      }
      for (const id of other.unit?.equips||[]) {
        if (cards[id].f.includes(cards[next.result.id].f)) {
          next.result.equips.push(id);
        } else step.detached.push(id);
      }
      unit=next.result;
      unit.bonus=unit.equips.reduce((n,id)=>n+cards[id].a,0);
      steps.push(step);
    }
    for (const r of equipment) {
      if (!cards[r.id].f.includes(cards[unit.id].f)) { discarded.push(r.id); continue; }
      const next=sequence([r.id],unit);
      unit=next.result; steps.push(...next.steps);
    }
    if (!steps.length) return {error:'Aucun équipement compatible avec ce monstre.'};
    const reuse=monsters.length===1 ? first.unit : null;
    const result={...(reuse || unit10(unit.id,undefined,'atk')), ...unit};
    // An equipped survivor keeps identity-based effects, including an Inversion pact.
    if (reuse) Object.defineProperty(result,'previewSource',{value:reuse});
    return {kind:'monster',slot,reuse,calc:{result,steps},discarded,power:effective(result,'p')};
  }
  function consume(refs) {
    const p=game.p, hand=new Set();
    for (const r of refs) {
      if (r.zone==='hand') hand.add(r.i);
      else if (r.zone==='sup') put(p,r.i,[]);
      else p.mon[r.i]=null;
    }
    p.hand=p.hand.filter((_,i)=>!hand.has(i));
  }
  function finishPose() {
    selected=[];attackFrom=null;fieldTarget=null;duelInspected=null;detail=null;
    const f=flags10(game.p);
    game.played=!f.extraPlay;
    f.extraPlay=0;
  }
  function place(r,slot) {
    if (!ready() || !valid([r]) || r.zone!=='hand' || !fragment(r.id) ||
        !Number.isInteger(slot) || slot<0 || slot>=5 || game.p.sup[slot]!==null) return false;
    consume([r]);put(game.p,slot,[r.id]);finishPose();
    log('Tu poses un fragment face cachée.');enqueue({kind:'hidden',side:'p',zone:'sup',slot,mode:'set',steps:[]});
    return true;
  }
  function commit(refs,options={}) {
    const p=game?.p, result=plan(refs);
    if (result.error) return false;
    if (result.kind==='equipment' && !result.targets.includes(options.target)) return false;
    if (result.kind==='monster' && !result.reuse &&
        ((options.mode && !['atk','def'].includes(options.mode)) ||
        (options.star!==undefined && !cards[result.calc.result.id].stars.includes(options.star)))) return false;
    consume(refs);finishPose();
    if (result.kind==='activate') {
      game.crown11=true;game.e.hp=8000;metric11('crownActivations');
      log('La Couronne astrale brise l’immortalité de Néantor.');
      enqueue({kind:'crownActivate',side:'p',ids:result.ids.slice(),hp:game.e.hp});
      return result;
    }
    if (result.kind==='partial') {
      put(p,result.slot,result.ids);
      log('Pré-fusion de '+result.count+' fragments sur un soutien.');
      enqueue({kind:'crownPartial',side:'p',ids:result.ids.slice(),zone:'sup',slot:result.slot});
      return result;
    }
    const {calc,discarded}=result;
    recordSteps(p,calc.steps);p.grave.push(...discarded);
    const fusions=calc.steps.filter(step=>step.kind==='fusion');
    if (game.trialV14?.deck!=='loan') for (const step of fusions) {
      if (step.out==='CEL_X01') {
        celState().seen=true;
        if(celExact(step.materials||[]))rememberFusionChain(save,step.materials,step.out,true);
        celRefreshDiscovery();
      } else rememberFusionPair(save,step.a,step.b,step.out);
    }
    game.fusions+=fusions.length;
    game.metrics11.chain=Math.max(game.metrics11.chain||0,fusions.length);
    metric11('equips',calc.steps.filter(step=>step.kind==='equip').length);
    if (result.kind==='equipment') {
      metric11('supportFusions',fusions.length);
      cast('p',calc.result.id,options.target);
    } else {
      const m=result.reuse || calc.result;
      m.equips=calc.result.equips;m.bonus=calc.result.bonus;
      if (!result.reuse) {m.star=options.star??m.star;m.mode=options.mode||'atk';}
      m.hidden=false;
      p.mon[result.slot]=m;detail=m.id;duelInspected={side:'p',slot:result.slot,unit:m};
      equipPeak6();
      const family={0:'dragons',4:'flora',6:'aqua'}[cards[m.id].f];
      if (family) metric11(family);
      if (cards[m.id].name.startsWith('Archonte')) metric11('archons');
      if (pr12Training()) {pr12Mark(1);if(fusions.length)pr12Mark(7);}
    }
    log('Fusion : '+cards[calc.result.id].name+'.');
    if(discarded.length) log('Équipement incompatible au cimetière : '+discarded.map(id=>cards[id].name).join(', ')+'.');
    enqueue({kind:'fusion',side:'p',id:calc.result.id,zone:result.kind==='monster'?'mon':'sup',
      slot:result.kind==='monster'?result.slot:undefined,mode:options.mode||'atk',steps:calc.steps,c18Rejected:discarded});
    return result;
  }
  function shatter() {
    if (!game?.final11 || game.crown11 || (game.lastBreak9!==undefined && game.turn-game.lastBreak9<3)) return false;
    const p=game.p, i=p.sup.findIndex(fragment);
    if(i<0) return false;
    const ids=members(p,i);
    // Keep the representative card on its support while another piece can be broken.
    const id=ids.splice(ids.length>1 ? 1 : 0,1)[0];
    put(p,i,ids);p.grave.push(id);game.lastBreak9=game.turn;
    log('Néantor brise '+cards[id].name+' : récupère-le au cimetière.');
    return true;
  }
  return {fragment,title,members,put,migrate,ready,ref,valid,plan,commit,place,shatter};
})();
