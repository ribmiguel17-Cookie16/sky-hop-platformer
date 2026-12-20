'use strict';
const giftEvent=(()=>{
  const keys=['worm','football','redcar','policecar','officer','santa','lion'];
  const names={worm:'Minhoca',football:'Bola de Futebol',redcar:'Carro Vermelho',
    policecar:'Carro da Polícia',officer:'Polícia',santa:'Pai Natal',lion:'Leão'};
  const storageKey='pets-hobby-gifts-2026-v1';
  const cutoff=new Date(2026,11,25,0,0,0).getTime(), wait=30*60*1000;
  let profile={owned:[],lastOpened:0,order:null};
  function ensureOrder(){
    if(Array.isArray(profile.order) && profile.order.length===keys.length &&
      new Set(profile.order).size===keys.length && profile.order.every(k=>keys.includes(k))) return;
    // Keep the original positions of gifts opened before the shuffle was added.
    const fixed=keys.map(k=>profile.owned.includes(k)?k:null);
    const remaining=keys.filter(k=>!profile.owned.includes(k));
    for(let i=remaining.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [remaining[i],remaining[j]]=[remaining[j],remaining[i]];
    }
    let next=0;profile.order=fixed.map(k=>k || remaining[next++]);write();
  }
  function read(){
    try{
      const saved=JSON.parse(localStorage.getItem(storageKey)||'null');
      if(saved && Array.isArray(saved.owned)){
        profile={owned:saved.owned.filter(k=>keys.includes(k)),
          lastOpened:Number.isFinite(saved.lastOpened)?saved.lastOpened:0,order:saved.order};
      }
    }catch{}
    ensureOrder();
  }
  function write(){try{localStorage.setItem(storageKey,JSON.stringify(profile));}catch{}}
  function houseOpen(now=Date.now()){return now<cutoff;}
  function remaining(now=Date.now()){return Math.max(0,wait-(now-profile.lastOpened));}
  function owns(kind){return profile.owned.includes(kind);}
  function open(index,now=Date.now()){
    read();
    const kind=profile.order[index];
    if(!houseOpen(now) || !keys.includes(kind) || owns(kind) || remaining(now)>0) return null;
    profile.owned.push(kind);profile.lastOpened=now;write();return kind;
  }
  function buy(kind){
    read();
    if(houseOpen() || !keys.includes(kind) || owns(kind)) return false;
    profile.owned.push(kind);write();return true;
  }
  read();
  window.addEventListener('storage',e=>{if(e.key===storageKey) read();});
  return {keys,names,houseOpen,remaining,owns,open,buy,order:()=>profile.order.slice()};
})();
