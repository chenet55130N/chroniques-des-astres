/* Separate recovery interface, with no change to the duel controls. */
(function(){
  "use strict";
  let displayed=[];
  const primary="v13phase1_astralys_alpha5_v1";
  function activeDuel(){return typeof game!=="undefined"&&game&&!game.over;}
  function escHTML(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
  function number(n){return Number.isSafeInteger(n)&&n>=0?n.toLocaleString("fr-FR"):"—";}
  function open(message=""){
    if(activeDuel()){
      showModal("<h2>Sauvegardes automatiques</h2><p>Termine ou quitte le duel avant de restaurer une sauvegarde.</p>");
      return;
    }
    const manager=globalThis.astralysV13Backup;
    displayed=manager?manager.list():[];
    const rows=displayed.map((entry,i)=>{
      const state=JSON.parse(entry.raw);
      const stamp=new Date(entry.timestamp);
      return '<div class="v13backup-entry"><strong>Sauvegarde '+(i+1)+'</strong><p>'+
        escHTML(Number.isFinite(stamp.getTime())?stamp.toLocaleString("fr-FR"):"Date inconnue")+
        '</p><small>Victoires : '+number(state.wins)+' · Défaites : '+number(state.losses)+
        ' · Étoiles : '+number(state.stars)+'</small><button type="button" class="secondary" onclick="restoreV13Backup('+i+')">Restaurer</button></div>';
    }).join("");
    showModal('<h2>Sauvegardes automatiques (V13 TEST)</h2>'+
      '<p>Les trois derniers états valides distincts sont conservés. Une restauration remplace la progression actuelle sur cet appareil. Si elle est valide, celle-ci est d’abord archivée.</p>'+
      (message?'<p role="status">'+escHTML(message)+'</p>':'')+
      (rows||'<p>Aucune sauvegarde disponible pour le moment.</p>')+
      '<p><small>Les sauvegardes officielles et RC12 TEST restent indépendantes.</small></p>');
  }
  function restore(index){
    if(activeDuel())return open();
    const selected=displayed[index];
    if(!selected)return open("Cette sauvegarde n’est plus disponible.");
    if(!window.confirm("Restaurer cette sauvegarde et recharger Astralys ?"))return;
    try{
      const recovery=AstralysRecoveryV13.create(localStorage,primary,globalThis.astralysV13Backup,value=>!!validSaveB1(value));
      const result=recovery.restore(selected);
      if(!result.ok)return open("Restauration impossible : aucun remplacement de la sauvegarde principale n’a été confirmé.");
      // Protect against any unload handler re-persisting the old in-memory state.
      save=JSON.parse(result.raw);
      window.location.reload();
    }catch(error){open("Restauration indisponible. Vérifie le stockage de cet appareil.");}
  }
  globalThis.openV13Backups=open;
  globalThis.restoreV13Backup=restore;
})();
