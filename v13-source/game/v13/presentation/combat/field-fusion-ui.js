/* Player input on the existing solo duel board. A draft never owns any cards. */
const FieldFusionUI = (() => {
  'use strict';
  const rules = AstralysFieldFusion;
  let draft = null;
  function active() {
    if (draft && (draft.game !== game || draft.turn !== game.turn || !rules.ready() || screen !== 'duel')) draft = null;
    return !!draft;
  }
  function eligible(r) {
    if (!r) return false;
    return rules.fragment(r.id) ? !!(game.final11 && !game.crown11) :
      cards[r.id].type === 'monster' || cards[r.id].effect === 'equip';
  }
  function start(zone, i, kind='fusion') {
    if (!rules.ready()) return;
    const r = zone && rules.ref(zone,i);
    if (zone && (!r || (kind==='place' ? zone!=='hand' || !rules.fragment(r.id) : !eligible(r)))) return;
    closeModal();
    draft = {game,turn:game.turn,kind,refs:r ? [r] : selected.map(j=>rules.ref('hand',j)).filter(eligible)};
    selected=[];attackFrom=null;fieldTarget=null;duelInspected=null;detail=null;
    render();
  }
  function cancel() { draft=null;closeModal();render(); }
  function finish() { draft=null;closeModal();persist();render(); }
  function choose(zone,i) {
    if (!active()) return false;
    if (draft.kind==='place') {
      if (zone==='sup' && rules.place(draft.refs[0],i)) finish();
      return true;
    }
    const r=rules.ref(zone,i);
    if (!eligible(r)) return true;
    const old=draft.refs.findIndex(x=>x.zone===zone && x.i===i);
    if (old<0) draft.refs.push(r);
    else draft.refs.splice(old,1);
    render();
    return true;
  }
  function searchAvailable() {
    if (!relicCan11() || game.searchTurn11===game.turn) return false;
    const p=game.p;
    return (p.grave.some(rules.fragment) || p.deck.some(rules.fragment)) &&
      (p.hand.length<5 || p.hand.some(id=>!rules.fragment(id)));
  }
  function search() {
    if (!searchAvailable()) return;
    draft=null;
    relicSearch11();persist();
  }
  function controlsHTML() {
    if (!game || game.over || pr12Training()) return '';
    const button=(label,action,disabled=false,primary=false)=>
      '<button type="button" '+(disabled?'disabled ':'')+(primary?'class="primary" ':'')+'onclick="FieldFusionUI.'+action+'">'+label+'</button>';
    const searchButton=relicCan11() ? button('Chercher / récupérer','search()',!searchAvailable()) : '';
    if (!active()) {
      const present=game.final11&&!game.crown11?new Set([...game.p.hand,...game.p.sup.flatMap((_,i)=>rules.members(game.p,i))].filter(rules.fragment)).size:null;
      const status=present===null?'':'<span class="ff-hint">Couronne · '+present+'/8 en main et en jeu</span>';
      if (!rules.ready() && !searchButton && !status) return '';
      return '<div class="ff-tools">'+status+(rules.ready()?button('Fusionner','start()'):'')+searchButton+'</div>';
    }
    let buttons='', hint='';
    if (draft.kind==='place') hint='Touche une case libre de ta rangée de soutiens.';
    else {
      const plan=rules.plan(draft.refs);
      const n=plan.count;
      if (n!==undefined) {
        hint=n+'/8 fragments sélectionnés';
        if (plan.error) hint+=' · '+plan.error;
      } else if (plan.kind==='monster') {
        hint=cards[plan.calc.result.id].name+' · '+plan.power.atk+' ATQ / '+plan.power.def+' DÉF';
      } else hint=plan.error || cards[plan.calc.result.id].name;
      const label=n===undefined?'Valider la fusion':n<=4?'Pré-fusionner':'Activer la Couronne';
      buttons=button(label,'confirm()',!!plan.error,true)+(n!==undefined?searchButton:'');
    }
    return '<div class="ff-tools"><span class="ff-hint" aria-live="polite">'+esc(hint)+'</span>'+buttons+button('Annuler','cancel()')+'</div>';
  }
  function confirm() {
    if (!active() || draft.kind!=='fusion') return;
    const plan=rules.plan(draft.refs);
    if (plan.error) return;
    if (plan.kind==='partial' || plan.kind==='activate') {
      if (!rules.commit(draft.refs)) return;
      finish();
      if (plan.kind==='activate' && !fxSpeed) {
        sound(920,.3);
        showModal('<h2>La Couronne astrale est restaurée</h2><img style="width:100%;max-height:42vh;object-fit:contain" src="./assets/astralis-9.webp" alt="La Couronne astrale"><p>Néantor retrouve 8 000 PV et devient vulnérable. Le combat continue.</p><button class="primary" onclick="closeModal()">Reprendre le combat</button>');
      }
      return;
    }
    const c=cards[plan.calc.result.id];
    const warning=plan.discarded.length?'<p>Équipement envoyé au cimetière après validation · '+esc(rules.title(plan.discarded))+'</p>':'';
    if(plan.calc.steps.some(step=>step.kind==='fusion')){
      const refs=draft.refs.slice(), currentDraft=draft, ordered=refs.filter(r=>cards[r.id].type==='monster').concat(refs.filter(r=>cards[r.id].effect==='equip'));
      const ingredients=ordered.slice(1).filter(r=>!plan.discarded.includes(r.id));
      AstralysFusionReview.open({
        calc:plan.calc,power:plan.power||{},notices:warning,zone:'mon',i:plan.slot,forced:true,
        mode:plan.kind==='equipment'?'targets':plan.reuse?'reuse':'monster',targets:plan.targets,
        ingredientPower:(id,step,left)=>{
          const ref=left?ordered[0]:ingredients[step];
          return ref?.id===id&&ref.unit?effective(ref.unit,'p'):handCardPower(cards[id])||{};
        },
        valid:()=>active()&&draft===currentDraft&&draft.refs.length===refs.length&&draft.refs.every((r,i)=>r===refs[i])&&rules.valid(refs)&&!rules.plan(refs).error,
        commit:options=>commitMonster(options.target)
      });
      return;
    }
    if (plan.kind==='equipment') {
      showModal('<h2>'+esc(c.name)+'</h2>'+cardHTML(c)+'<p>Choisis le monstre à équiper.</p>'+
        plan.targets.map(i=>'<button onclick="FieldFusionUI.commitMonster('+i+')">'+esc(cards[game.p.mon[i].id].name)+'</button>').join('')+'<button onclick="closeModal()">Annuler</button>');
      return;
    }
    const options=plan.reuse?'<button class="primary" onclick="FieldFusionUI.commitMonster()">Confirmer l’équipement</button><button onclick="closeModal()">Annuler</button>':
      invocationHTML91(c,'mon',plan.slot,true).replace('confirmInvocation91()','FieldFusionUI.commitMonster()');
    showModal('<h2>'+esc(c.name)+'</h2>'+cardHTML(c,plan.power)+'<p>'+plan.power.atk+' ATQ / '+plan.power.def+' DÉF · Case monstre '+(plan.slot+1)+'</p>'+warning+options);
    if (!plan.reuse) refreshInvocation91();
  }
  function commitMonster(target) {
    if (!active()) return;
    const u=invocation91;
    const options=target!==undefined?{target}:u?{mode:u.mode,star:u.star}:{};
    if (rules.commit(draft.refs,options)) finish();
  }
  function powers(id, handler) {
    const choices=rules.ready() && powerReady4('p',id) ? powerTargets4('p',id) : [];
    return choices.map(([a,b,label])=>'<button onclick="'+handler(a,b)+'">'+esc(label)+'</button>').join('') ||
      '<small>Pouvoir indisponible actuellement.</small>';
  }
  function openHand(id) {
    const i=game?.p.hand.indexOf(id);
    if (!rules.fragment(id) || !(i>=0)) return;
    const c=cards[id], quoted="'"+id+"'";
    const place=rules.ready()?'<button '+(game.p.sup.includes(null)?'':'disabled ')+'onclick="FieldFusionUI.start(\'hand\','+i+',\'place\')">Poser face cachée</button>':'';
    const fusion=rules.ready() && game.final11 && !game.crown11?'<button class="primary" onclick="FieldFusionUI.start(\'hand\','+i+')">Sélectionner pour la fusion</button>':'';
    const premature= !game.final11 && canPlay() && fusionPool5('p').includes(id) && fusionPool5('p').length>=2?
      '<button onclick="askPremature4('+quoted+')">Tenter une fusion prématurée</button>':'';
    showModal('<h2>'+esc(c.name)+'</h2>'+cardHTML(c)+'<p>'+esc(c.desc)+'</p>'+place+fusion+
      powers(id,(a,b)=>'applyHandPower4('+quoted+','+a+','+b+')')+premature+'<button onclick="closeModal()">Retour</button>');
  }
  function inspectSupport(i) {
    const ids=rules.members(game.p,i),id=ids[0];
    if (!rules.fragment(id)) return;
    const select=rules.ready()&&game.final11&&!game.crown11?'<button class="primary" onclick="FieldFusionUI.start(\'sup\','+i+')">Sélectionner pour la fusion</button>':'';
    const power=ids.length===1?powers(id,(a,b)=>'FieldFusionUI.useSupport('+i+',\''+id+'\','+a+','+b+')'):'';
    showModal('<h2>'+(ids.length===1?esc(cards[id].name):'Pré-fusion de '+ids.length+' fragments')+'</h2><p>Soutien '+(i+1)+' · Face cachée</p>'+
      (ids.length===1?cardHTML(cards[id])+'<p>'+esc(cards[id].desc)+'</p>':'<ul>'+ids.map(x=>'<li>'+esc(cards[x].name)+'</li>').join('')+'</ul>')+
      select+power+'<button onclick="closeModal()">Retour</button>');
  }
  function useSupport(i,id,a,b) {
    if (!rules.ready() || rules.members(game.p,i).length!==1 || game.p.sup[i]!==id || !resolvePower4('p',id,a,b)) return;
    rules.put(game.p,i,[]);game.played=true;selected=[];fieldTarget=null;attackFrom=null;finish();
  }
  function decorate(stage) {
    const choosing=active();
    stage.classList.toggle('ff-select',choosing);
    function mark(el,zone,i) {
      const r=rules.ref(zone,i);
      if (zone==='sup' && r && rules.fragment(r.id)) el.classList.add('ff-back');
      if (!choosing) return;
      const index=draft.refs.findIndex(x=>x.zone===zone && x.i===i);
      const allowed=draft.kind==='place'?zone==='sup' && !game.p.sup[i]:eligible(r);
      el.classList.toggle('ff-eligible',!!allowed);
      if (index>=0) {el.classList.add('ff-chosen');el.dataset.ffOrder=String(index+1);}
      if (!allowed && index<0) return;
      el.setAttribute('role','button');el.tabIndex=0;
      el.setAttribute('aria-pressed',String(index>=0));
      el.setAttribute('aria-label',r?rules.title(r.ids):'Soutien libre '+(i+1));
      el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();el.click();}};
    }
    stage.querySelectorAll('.slot[data-side="p"]').forEach(el=>mark(el,el.dataset.zone,Number(el.dataset.slot)));
    stage.querySelectorAll('.hand .card[onclick]').forEach(el=>{
      const match=/^selectHand\((\d+)\)$/.exec(el.getAttribute('onclick'));
      if (match) mark(el,'hand',Number(match[1]));
    });
  }
  const duel=duelHTML,hand=selectHand,mon=ownMon,sup=ownSup;
  duelHTML=function(...args){
    const html=duel(...args);
    return html.replace('<div class="placement8">','<div class="placement8">'+controlsHTML());
  };
  selectHand=function(i){if(!choose('hand',i))return hand(i);};
  ownMon=function(i){if(!choose('mon',i))return mon(i);};
  ownSup=function(i){
    if(choose('sup',i))return;
    if(fieldTarget!=='placing' && rules.fragment(game?.p.sup[i]))return inspectSupport(i);
    return sup(i);
  };
  return {active,start,cancel,choose,search,controlsHTML,confirm,commitMonster,openHand,inspectSupport,useSupport,decorate};
})();
