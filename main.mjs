import { chirpDesk, bindChirpDesk } from './chirp-desk.mjs';
import { bindPhotoBooth } from './chirp-photos.mjs';
import { CHIRP_PHOTO_CHANCE, CHIRP_LETTER_CHANCE } from './chirp-rules.mjs';
import {discoveredThemes} from './stories.mjs';
import {act, loadGame, exportGame, validateSave, RULES, STORAGE_KEY} from './engine.mjs';
import {CARDS} from './catalog.mjs';
import {mountAlbum,configureAlbum,inspectCard} from './album.mjs';
import {orderView,bindTear,bindPackMagic} from './pack.mjs';
import {createCounterAudio} from './audio.mjs';

const main=document.querySelector('#main'), sheet=document.querySelector('#sheet'), toast=document.querySelector('#toast');
const audio=createCounterAudio(), settingsKey=STORAGE_KEY+'/settings';
const defaults={volume:68,muted:false,reduce:false};
let prefs={...defaults},state,cleanup=null,busy=false,slideTimer,toastTimer;
try{const v=JSON.parse(localStorage.getItem(settingsKey));if(v){prefs.volume=Number.isFinite(v.volume)?Math.max(0,Math.min(100,v.volume)):68;prefs.muted=v.muted===true;prefs.reduce=v.reduce===true}}catch{}
function applyPrefs(save=false){
  audio.setVolume(prefs.volume/100);audio.setMuted(prefs.muted||document.hidden);
  document.documentElement.dataset.motion=prefs.reduce?'reduce':'auto';
  if(save)try{localStorage.setItem(settingsKey,JSON.stringify(prefs))}catch{}
}
applyPrefs();document.addEventListener('visibilitychange',()=>{clearTimeout(slideTimer);applyPrefs()});
bindPhotoBooth(document,()=>cue('shutter','chirp'));
const ranks=RULES.ranks;
function cue(name,series,detail={}){
  if(!document.hidden)audio.play(name,{shopId:'bird',...detail});
}
function notify(text){
  clearTimeout(toastTimer);toast.textContent=text;toast.classList.add('on');
  toastTimer=setTimeout(()=>toast.classList.remove('on'),3000);
}
async function commit(action,args){
  const before=state;
  const out=await act(action,args);
  state=out.state;
  if(before && ['flip','flipAll','trade','redeem','import'].includes(action)){
    const found=discoveredThemes(before,state);
    if(found.length){
      const news=found.map(t=>'发现「'+t.name+'」 · 解锁展墙「'+t.wall+'」').join('　');
      setTimeout(()=>notify(news),0);
    }
  }
  return out.result;
}
window.addEventListener('feather-card-tone',event=>{
  const {id,dream}=event.detail||{}, card=CARDS[id];
  if(card)cue('portrait',card.series,{dream,index:Number(card.no)||0});
});
configureAlbum({getState:()=>state,act:commit,notify});
const settingsButton=document.querySelector('#settings');
settingsButton.innerHTML='<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M4 6h6m4 0h6M4 12h11m4 0h1M4 18h2m5 0h9"/><circle cx="12" cy="6" r="2"/><circle cx="17" cy="12" r="2"/><circle cx="8" cy="18" r="2"/></svg>';
function nav(){return location.hash.slice(1)||'shop'}
function currentOrder(){return state?.orders[nav().split('/')[1]]}
function render(fx={}){
 cleanup?.();cleanup=null;
 const view=nav(), order=currentOrder();
 const root=view.split('/')[0];
 const section=['album','exhibit','exchange'].includes(root)?root:'shop';
 document.querySelectorAll('.mast nav a').forEach(a=>a.setAttribute('aria-current',a.hash==='#'+section?'page':'false'));
 if(!state){main.innerHTML='<div class="wrap"><h1>恢复收藏册</h1><p>现有存档无法读取。可以从设置中导入之前导出的 JSON。</p></div>';return}
 if(view.startsWith('order/')&&order){
   main.innerHTML='<div class="wrap">'+orderView(order,fx,state)+'</div>';
   bindTear(main,()=>perform('tear',{}));
   cleanup=bindPackMagic(main,order,{flip:index=>perform('flip',{index}),cue:name=>cue(name,order.series)});
 }else if(section!=='shop'){
   main.innerHTML='<div class="wrap" id="album-root"></div>';
   cleanup=mountAlbum(document.querySelector('#album-root'),section);
 }else {
   main.innerHTML=chirpDesk(state);
   bindChirpDesk(main);
 }
}
function navigate(hash){if(nav()===hash)render();else location.hash=hash}
window.addEventListener('hashchange',()=>{clearTimeout(slideTimer);sheet.close();render();scrollTo(0,0)});
window.addEventListener('storage',e=>{
 if(e.key!==STORAGE_KEY)return;
 try{state=loadGame();document.querySelector('.fp-inspector[open]')?.close();render()}catch(err){notify(err.message)}
});
function closeSheet(){sheet.close()}
function putSheet(title,body){
 sheet.innerHTML='<div class="sheet-head"><h2 id="sheet-title">'+title+'</h2><button class="iconbtn" data-action="close" aria-label="关闭">×</button></div>'+body;
 if(!sheet.open)sheet.showModal();
}
function probabilities(){
 const odds=RULES.numberedCount.map(([n,p])=>n+' 张 · '+Math.round(p*100)+'%').join('　');
 putSheet('卡包与盒配',`<p>每盒 10 包，每包 4 张。领盒时就封好全部 40 张，开包顺序由你选。单包取自相同盒配的一个随机位置。</p><div class="settings-group"><b>每包四个位置</b><p>① ② 绘本 N<br>③ 鎏金 R 60% · 幻彩 SR 40%<br>④ 限编位开出 SSR 90% 或 SECRET 10%。普通位开出 N 10%、R 65%、SR 25%。选「随风寄来」时同档各款等概率。选章节时，每张有 60% 的机会从所选章抽同档卡，其余从全部六章中抽。</p></div><div class="settings-group"><b>每盒限编数量</b><p>${odds}</p><p>平均每盒 3.75 张限编。每款 SSR 一版 99 张，SECRET 一版 10 张；发完后标记再版并重新编号。</p></div><div class="settings-group"><b>随包惊喜</b><p>每张有 10% 概率采用平行工艺，三种颜色各占三分之一。每包有 12% 概率附神秘邮票，「团啾岁时记」每包有 ${Math.round(CHIRP_LETTER_CHANCE*100)}% 概率夹一封鸟信，另有 ${Math.round(CHIRP_PHOTO_CHANCE*100)}% 概率捎来一张合照。每个整盒有 35% 概率附盒底小礼，打开最后一包后可拉开抽屉查看。</p></div><div class="settings-group"><b>梦境版本</b><p>每张普通系列池里的卡都有 ${Math.round(RULES.dreamChance*100)}% 机会印成梦版，六种气氛等概率。梦版可以与异色工艺叠加。稀有位在封盒时随机分散，与挑选顺序无关。</p></div>`);
}
function settings(){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 putSheet('邮局设置',`<div class="settings-row"><label for="vol">音量 <output id="vol-out">${prefs.volume}%</output></label><input type="range" id="vol" min="0" max="100" value="${prefs.volume}"></div>
 <div class="settings-row"><label><input type="checkbox" id="mute" ${prefs.muted?'checked':''}> 静音</label><button class="plain" data-action="sample">试听翻卡</button></div>
 <label class="settings-row">减少动态效果<input type="checkbox" id="motion" ${prefs.reduce||reduced?'checked':''} ${reduced?'disabled':''}></label>
 <div class="settings-group"><b>收藏存档</b><p>收藏、编号和未拆完的包裹自动存在当前浏览器。换设备时可以带上这份文件。</p><div class="stage-foot"><button class="plain" data-action="export" ${state?'':'disabled'}>导出 JSON</button><button class="plain" data-action="import">导入存档</button><input id="load-file" type="file" accept=".json,application/json" hidden></div></div><button class="tiny-link" data-action="odds">盒配与概率 ↗</button>`);
}
let importText=null;
sheet.addEventListener('input',e=>{if(e.target.id==='vol'){prefs.volume=Number(e.target.value);document.querySelector('#vol-out').textContent=prefs.volume+'%';applyPrefs(true)}});
sheet.addEventListener('change',async e=>{
 const input=e.target;
 if(input.id==='mute'){prefs.muted=input.checked;applyPrefs(true)}
 if(input.id==='motion'){prefs.reduce=input.checked;applyPrefs(true)}
 if(input.id==='load-file'&&input.files[0]){
   try{const file=input.files[0];if(file.size>50000000)throw Error('存档文件过大。');const raw=await file.text();const next=validateSave(raw);importText=raw;
   putSheet('恢复这份收藏？',`<p>文件中有 ${Object.keys(next.owned).length} 款已拥有卡片。恢复将替换当前设备的收藏和未拆包裹。</p><div class="stage-foot"><button class="plain" data-action="cancel-import">取消</button><button class="primary" data-action="restore">恢复收藏</button></div>`)}
   catch(err){notify(err.message);input.value=''}
 }
});
sheet.addEventListener('close',()=>{importText=null});
sheet.addEventListener('click',e=>{if(e.target===sheet){const r=sheet.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)sheet.close()}});
settingsButton.addEventListener('click',settings);
function saveFile(){
 const blob=new Blob([exportGame(state)],{type:'application/json'}),url=URL.createObjectURL(blob);
 const a=document.createElement('a');a.href=url;a.download='Chirp-Almanac-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);
}
async function perform(action,data){
 const order=currentOrder();
 if(action==='odds'){probabilities();return}
 if(action==='close'){closeSheet();return}
 if(action==='sample'){cue('newcard','chirp');return}
 if(action==='export'){saveFile();return}
 if(action==='import'){sheet.querySelector('#load-file').click();return}
 if(action==='cancel-import'){importText=null;settings();return}
 if(action==='resume'){navigate('order/'+data.order);return}
 if(action==='inspect'&&order){
   const pack=order.packs[Number(data.packIndex??order.activePack)],i=Number(data.index);
   if(pack?.flipped[i])inspectCard(pack.cards[i].id,pack.cards[i]);
   return;
 }
 if(busy)return;
 busy=true;
 try{
  if(action==='restore'&&importText){await commit('import',{json:importText});closeSheet();if(nav()==='shop')render();else navigate('shop');notify('收藏册已恢复。');return}
  if(action==='issue'){
   audio.unlock();
   const series='chirp';
   const id=await commit('issue',{series,type:data.type,...(data.season?{season:Number(data.season)}:{})});
   if(sheet.open)sheet.close();
   cue('start',series);navigate('order/'+id);return;
  }
  if(!order||!['lid','pick','tear','flip','flipAll','packDone'].includes(action))return;
  audio.unlock();
  const i=Number(data.index??0),before=order.activePack,flippedBefore=before===null?[]:order.packs[before].flipped.slice();
  const result=await commit(action,{orderId:order.id,index:i,packIndex:i});
  const updated=state.orders[order.id],fx={};
  if(action==='lid'){fx.lidOpened=true;cue('start',order.series)}
  if(action==='pick')cue('slide',order.series);
  if(action==='tear'){
    cue('rip',order.series);fx.dealt=true;
    clearTimeout(slideTimer);slideTimer=setTimeout(()=>{if(currentOrder()?.id===order.id&&currentOrder().phase==='cards')cue('slide',order.series)},150);
  }
  if(action==='flip'||action==='flipAll'){
    clearTimeout(slideTimer);
    fx.flipped=updated.packs[before].flipped.flatMap((v,j)=>v&&!flippedBefore[j]?[j]:[]);
    if(result.length){
      const best=result.slice().sort((a,b)=>ranks.indexOf(CARDS[b.id].rarity)-ranks.indexOf(CARDS[a.id].rarity))[0];
      const rank=CARDS[best.id].rarity;
      cue(rank==='SECRET'?'secret':rank==='SSR'?'rare':rank==='SR'?'wish':result.some(c=>c.isNew)?'newcard':'turn',order.series,{index:i});
    }
  }
  if(action==='packDone'){
    cue(result.finished?'finish':'gift',order.series);
    const message=[result.stamp?'神秘邮票 +1':'',result.letter?'收到一封小鸟来信':'',result.gift?'盒底藏着一份礼物':''].filter(Boolean).join(' · ');
    if(message)notify(message);
  }
  if(nav()==='order/'+order.id)render(fx);
 }catch(err){notify(err.message||'这次操作未能保存。')}finally{busy=false}
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(b&&!b.disabled&&(sheet.contains(b)||main.contains(b)))perform(b.dataset.action,b.dataset)});
try{const start=await act('init');state=start.state;}catch(e){try{state=loadGame()}catch{}notify(e.message)}
render();
