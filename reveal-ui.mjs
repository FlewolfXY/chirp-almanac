import { CARDS } from './catalog.mjs';

import { STORAGE_KEY } from './engine.mjs';
const keyFor = (order, pull) => [order.id,order.created,pull.uid,pull.id].join('|');
const memoryKey = STORAGE_KEY+'/reveal';
let staged = new Map();
try {
  const entries = JSON.parse(sessionStorage.getItem(memoryKey) || '[]');
  staged = new Map(entries.slice(-48));
} catch {}
function stage(key, value) {
  if (value) staged.set(key,value);
  else staged.delete(key);
  while(staged.size>48) staged.delete(staged.keys().next().value);
  try { sessionStorage.setItem(memoryKey,JSON.stringify([...staged])); } catch {}
}

export function ceremony(pull) {
  const rank = CARDS[pull.id].rarity;
  if(rank==='SECRET') return 'birdwindow';
  if(rank==='SSR') return 'press';
  return rank==='SR'?'foil':'';
}
export function activeCeremony(order,pull) { return staged.get(keyFor(order,pull)); }

const label = {birdwindow:'推开小窗，看看谁来了',press:'揭开印纸，看这张卡'};
export function concealedStage(pull,step){
  let center='';
  switch(step){
    case 'press': {
      const s=pull.serial;
      const digits=v=>String(v).padStart(3,'0');
      center='<span class="press-border"><i>羽毛邮局 · 限编压印</i><b>No. '+digits(s.number)+'/'+digits(s.limit)+'</b><small>'+(s.edition>1?'第 '+s.edition+' 版':'初版')+'</small></span>';
      break;
    }
    case 'birdwindow':
      center='<span class="cj-window-moon"></span><span class="cj-window-light"><i></i><b>✦</b></span><span class="cj-window-curtain"></span><span class="cj-window-sill"></span>';
      break;
    default:return null;
  }
  return {html:'<span aria-hidden="true" class="magic-surface magic-'+step+'">'+center+'</span><span class="turn-label">'+label[step]+'</span>',label:label[step]};
}

export function bindPackMagic(main,order,{flip,cue}){
  const table=main.querySelector('.game-table');
  if(!table)return;
  // All listeners are scoped to this render and removed together on navigation.
  const controller=new AbortController(), opts={signal:controller.signal};
  const pack=order.packs[order.activePack];
  let paperAt=0;
  table.addEventListener('pointerover',e=>{
    const wrapper=e.target.closest('.packet-slot button,.packet-slot[data-action="pick"],.sealed-pack');
    if(!wrapper||e.pointerType!=='mouse'||wrapper.contains(e.relatedTarget))return;
    if(performance.now()-paperAt>450){paperAt=performance.now();cue('paperbrush');}
  },opts);
  const drawer=table.querySelector('.bottom-drawer');
  drawer?.addEventListener('toggle',()=>{if(drawer.open)cue('drawer');},opts);
  if(!pack)return ()=>controller.abort();

  const tokenForIndex=i=>keyFor(order,pack.cards[i]);
  function awaken(btn,i){
    if(!btn.classList.contains('foil-sleeping'))return;
    stage(tokenForIndex(i),null);
    btn.classList.replace('foil-sleeping','foil-awake');
    btn.querySelector('.turn-label').innerHTML=btn.querySelector('.saved-label').innerHTML;
    btn.setAttribute('aria-label','鉴赏'+CARDS[pack.cards[i].id].name);
    cue('holo');
  }
  for(const btn of table.querySelectorAll('.foil-sleeping')){
    let x=0,y=0,pointer=null,suppressClick=false;
    btn.addEventListener('pointerdown',e=>{
      if(!btn.classList.contains('foil-sleeping')||!e.isPrimary||e.button!==0)return;
      x=e.clientX;y=e.clientY;pointer=e.pointerId;suppressClick=false;
      btn.setPointerCapture?.(e.pointerId);
    },opts);
    btn.addEventListener('pointermove',e=>{
      if(e.pointerId!==pointer)return;
      const dx=e.clientX-x;
      if(Math.abs(dx)>Math.abs(e.clientY-y)*1.25 && Math.abs(dx)>16){
        awaken(btn,Number(btn.dataset.index));pointer=null;suppressClick=true;
      }
    },opts);
    btn.addEventListener('pointerup',()=>{pointer=null;},opts);
    btn.addEventListener('pointercancel',()=>{pointer=null;suppressClick=false;},opts);
    btn.addEventListener('click',e=>{
      if(suppressClick){suppressClick=false;e.stopPropagation();return;}
      if(btn.classList.contains('foil-sleeping')){e.stopPropagation();awaken(btn,Number(btn.dataset.index));}
    },opts);
  }
  table.addEventListener('click',e=>{
    const btn=e.target.closest('[data-action]');
    if(!btn)return;
    if(btn.dataset.action==='flipAll'){for(const p of pack.cards)stage(keyFor(order,p),null);return;}
    if(btn.dataset.action!=='flip')return;
    const i=Number(btn.dataset.index),pull=pack.cards[i],kind=ceremony(pull);
    if(!kind)return;
    const token=tokenForIndex(i);
    if(kind!=='foil' && staged.get(token)!==kind){
      e.stopPropagation();
      const mask=concealedStage(pull,kind);
      stage(token,kind);btn.innerHTML=mask.html;btn.setAttribute('aria-label',mask.label);
      cue(kind==='birdwindow'?'birdwindow':'steel');
      return;
    }
    e.stopPropagation();
    stage(token,CARDS[pull.id].rarity==='SR'?'foil':null);
    flip(i);
  },opts);
  return ()=>controller.abort();
}
