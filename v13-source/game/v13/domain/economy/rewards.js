function availableQuestRewards125(s){
    const quests=A11.quests.filter(q=>q.chapter<=Math.min(8,Math.floor(s.completed.length/3))&&!s.claimed.includes(q.id)&&A11.progress(s,q)>=q.target).map(q=>({id:q.id,challenge:false,stars:q.stars}));
    const challenges=E11.challenges.filter(q=>!s.economy.claims.includes(q.id)&&E11.progress(s,q)>=q.target).map(q=>({id:q.id,challenge:true,stars:q.stars}));
    return [...quests,...challenges];
}

function questRewardButton125(s){
    const rewards=availableQuestRewards125(s),total=rewards.reduce((n,r)=>n+r.stars,0);
    return '<div class="quest-all125"><button type="button" class="primary" onclick="claimAll125()" '+(rewards.length?'':'disabled')+'>'+(rewards.length?'Tout récupérer · +'+total+' étoiles':'Aucune récompense à récupérer')+'</button><small>'+rewards.length+' récompense'+(rewards.length===1?'':'s')+' disponible'+(rewards.length===1?'':'s')+'</small></div>';
}

function claimAll125(){
    if(claimingAll125||pendingMigrationB1)return false;
    claimingAll125=true;
    try{
        let s=E11.normalize(push11(),C11);
        const rewards=availableQuestRewards125(s);
        if(!rewards.length){openQuests11();return false;}
        const total=rewards.reduce((n,r)=>n+r.stars,0);
        const balance=s.stars;
        for(const r of rewards){
            s=r.challenge?E11.claim(s,C11,r.id):A11.claim(s,r.id);
            s=E11.sync(s,C11);
        }
        if(s.stars!==balance+total)throw Error('Total incohérent');
        save.c11=s;sync11();persist();render();
        openQuests11('+'+total+' étoiles récupérées · '+rewards.length+' récompense'+(rewards.length===1?'':'s'));
        return true;
    }catch(e){console.warn('Récupération groupée',e);openQuests11('Impossible de récupérer les récompenses. Réessaie.');return false;}
    finally{claimingAll125=false;}
}
