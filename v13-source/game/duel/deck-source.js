/* Each handset reads only its own official save, on the same origin as the PWA. */
const AstralysOnlineDeck=(()=>{
  const OFFICIAL='v14official_astralys_alpha5_v1';
  const LEGACY='astralys_alpha5_v1';
  function valid(deck){
    return Array.isArray(deck)&&deck.length===50&&deck.every(id=>typeof id==='string'&&/^[A-Za-z0-9_]{1,30}$/.test(id));
  }
  function active(storage=localStorage){
    try{
      // This matches the main game's migration order. Never read a test save,
      // never transfer local ownership data, and never modify the save here.
      const current=storage.getItem(OFFICIAL);
      const raw=current===null?storage.getItem(LEGACY):current;
      if(raw===null)return {cards:null,source:'starter'};
      const saved=JSON.parse(raw);
      if(!valid(saved?.deck))return {cards:null,source:'starter'};
      return {cards:saved.deck.slice(),source:'active'};
    }catch{return {cards:null,source:'starter'};}
  }
  function forMatch(storage=localStorage){const current=active(storage);return current.cards?current:{cards:AstralysStarterDeck.generate(),source:'starter'};}
  return {active,forMatch};
})();
