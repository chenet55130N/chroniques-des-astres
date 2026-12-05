/* V13 phase 1: recovery without touching official or RC12 test data. */
(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  else root.AstralysRecoveryV13=api;
})(typeof globalThis==="object"?globalThis:this,function(){
  "use strict";
  function create(storage,key,manager,validate,now=Date.now){
    function valid(raw){try{return typeof raw==="string"&&!!validate(JSON.parse(raw));}catch(_){return false;}}
    function restore(selected){
      if(!selected||!valid(selected.raw))return {ok:false,reason:"invalid"};
      const list=manager.list();
      if(!list.some(e=>e.raw===selected.raw&&e.timestamp===selected.timestamp))return {ok:false,reason:"stale"};
      let current,previousHistory;
      try{current=storage.getItem(key);previousHistory=storage.getItem(manager.backupKey);}catch(_){return {ok:false,reason:"storage"};}
      if(current===selected.raw)return {ok:true,raw:current,unchanged:true};
      const next=[...(valid(current)?[{timestamp:now(),raw:current}]:[]),
        ...list.filter(e=>e.raw!==current&&e.raw!==selected.raw)].slice(0,manager.limit);
      // Protect the current valid state before replacing the primary save.
      // If the second write fails, restore the old history on a best-effort basis.
      const guarded=[...(valid(current)?[{timestamp:now(),raw:current}]:[]),selected,
        ...list.filter(e=>e.raw!==current&&e.raw!==selected.raw)].slice(0,manager.limit);
      try{storage.setItem(manager.backupKey,JSON.stringify(guarded));}
      catch(_){return {ok:false,reason:"history"};}
      try{storage.setItem(key,selected.raw);}
      catch(_){
        try{
          if(previousHistory===null)storage.removeItem(manager.backupKey);
          else storage.setItem(manager.backupKey,previousHistory);
        }catch(_){}
        return {ok:false,reason:"primary"};
      }
      try{storage.setItem(manager.backupKey,JSON.stringify(next));}catch(_){} // guarded history still protects both states
      return {ok:true,raw:selected.raw};
    }
    return Object.freeze({restore});
  }
  return Object.freeze({create});
});
