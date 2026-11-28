import { CHIRP_CHAPTERS, chapterOf } from './chirp-rules.mjs';
import { photoBooth } from './chirp-photos.mjs';
import { chirpEnvelope } from './chirp-album.mjs';
import { CARDS, SERIES } from './catalog.mjs';
import { cardFace } from './album.mjs';
import { dreamName } from './dream-art.mjs';
import { activeCeremony, concealedStage, bindPackMagic as bindOriginalMagic } from './reveal-ui.mjs';
export function bindPackMagic(main,order,callbacks) {
  const cleanup=bindOriginalMagic(main,order,callbacks);
  const letters=main.querySelectorAll('details.chirp-envelope');
  const sound=event=>{if(event.currentTarget.open)callbacks.cue('wax');};
  letters.forEach(el=>el.addEventListener('toggle',sound));
  return ()=>{cleanup?.();letters.forEach(el=>el.removeEventListener('toggle',sound));};
}

const pad = number => String(number).padStart(2,'0');
const escapeText = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
}[char]));
const note = text => '<p class="stage-note">'+text+'</p>';
const stars = {R:'鎏金',SR:'幻彩',SSR:'限编珍宝',SECRET:'梦境秘藏'};
const button = (action,text,style='primary',attrs='') =>
  '<button type="button" class="'+style+'" data-action="'+action+'" '+attrs+'>'+text+'</button>';

function wrapperStyle(order,index) {
  // A wrapping pattern depends only on the parcel and sleeve, never the cards inside.
  let hash=2166136261;
  for(const char of order.id+'-'+order.created+'-'+index) hash=Math.imul(hash^char.charCodeAt(0),16777619);
  return ['silk','fleck','ribbon','plain'][(hash>>>0)%4];
}
export function booster(seriesId,finish='',mood='',chapterId=0) {
  const series=SERIES[seriesId];
  const attr='style="--tint:'+series.color+';--tone:'+series.paper+'"';
  const stamp=mood?'<i class="mood-seal">'+escapeText(dreamName(mood))+'</i>':'';
  const chapter=CHIRP_CHAPTERS.find(ch=>ch.id===chapterId);
  const band=chapter?'<i class="chirp-sleeve-mark chirp-ink-'+chapterId+'">'+chapter.name+'</i>':'';
  return '<span class="booster sleeve-'+finish+' mood-'+mood+'" '+attr+' aria-hidden="true"><img src="./art/'+series.id+'/pack.webp" draggable="false" alt="">'+(finish?'<i class="sleeve-finish"></i>':'')+stamp+band+'<span class="label">'+series.name+'<small>FEATHER POST</small></span></span>';
}

function lid(series, actionable=true) {
  const art='<img src="./art/'+series.id+'/pack.webp" alt="" draggable="false"><span>'+series.name+'<small>'+series.en.toUpperCase()+'</small></span>';
  return actionable?button('lid',art,'boxlid','aria-label="掀开'+series.name+'盒盖"'):'<div class="boxlid" aria-hidden="true">'+art+'</div>';
}

function rewards(order) {
  const contents=order.packs.flatMap((pack,i)=>{
    const reward=pack.reward;
    if(!reward)return [];
    const prefix=order.type==='box'?'第 '+pad(i+1)+' 包 · ':'';
    const rows=[];
    if(reward.stamp)rows.push('<p><b>'+prefix+'神秘邮票 ×1</b> · 已放进收藏册，可用于兑换卡片。</p>');
    if(pack.chirpLetter)rows.push(chirpEnvelope(pack.chirpLetter,true));
    return rows;
  });
  return contents.length ? '<details class="receipt-gift" open><summary>包裹里的附赠品（'+contents.length+'）</summary>'+contents.join('')+'</details>':'';
}

function tray(order,series,fx) {
  const completed=order.packs.filter(pack=>pack.done).length;
  const cells=order.packs.map((pack,i)=>{
    const number=pad(i+1);
    if(pack.done)return '<div class="packet-slot"><span class="opened-slot">已拆</span><small>'+number+'</small></div>';
    return button('pick',booster(series.id,wrapperStyle(order,i),order.mood,order.season)+'<small>'+number+'</small>','packet-slot','aria-label="挑第 '+(i+1)+' 包" data-index="'+i+'"');
  });
  const lift=fx.lidOpened?'<div class="opening-lid" aria-hidden="true">'+lid(series,false)+'</div>':'';
  return '<h2>挑一包拆</h2>'+note('盒里还有 '+(order.packs.length-completed)+' 包，喜欢哪一包就拿哪一包。')+'<div class="tray-frame">'+lift+'<div class="pack-tray">'+cells.join('')+'</div></div>'+rewards(order);
}

function sealed(order,series) {
  const desc=order.type==='box'?'第 '+pad(order.activePack+1)+' 包':'独立卡包';
  return '<h2>'+desc+' · 撕开封口</h2>'+note('沿封口横向划开，或轻点卡包。')+
    button('tear',booster(series.id,wrapperStyle(order,order.activePack),order.mood,order.season)+'<span class="tear-seam" aria-hidden="true"></span>','sealed-pack','aria-label="撕开'+series.name+'卡包"')+
    '<div class="stage-foot">'+button('tear','撕开封口')+'</div>';
}

function revealMotion(rank) {
  return rank==='SECRET'?'secret-in':rank==='SSR'?'rare-in':'flip-in';
}
function showPull(pull,index,packIndex,{shown,fx,step}) {
  const c=CARDS[pull.id];
  const isFlipping=shown && fx.flipped?.includes(index);
  const anim=isFlipping?revealMotion(c.rarity):fx.dealt?'deal-in':'';
  const unitStyle=fx.dealt||fx.flipped?.length>1?'style="animation-delay:'+(index*45)+'ms"':'';
  if(!shown) {
    const mask=step && concealedStage(pull,step);
    const backId='chirp-01';
    const caption='翻开第 '+(index+1)+' 张';
    return button('flip',mask?.html || cardFace(backId,null,{back:true})+'<span class="turn-label">'+caption+'</span>',
      'card-choice '+anim,'data-index="'+index+'" aria-label="'+(mask?.label||caption)+'" '+unitStyle);
  }
  const parallel=pull.parallel?'<i>'+escapeText(pull.parallel)+'</i>':'';
  const newMark=pull.isNew?'<b>新入册</b>':'';
  const label=stars[c.rarity]||'绘本';
  const light=isFlipping&&['SSR','SECRET'].includes(c.rarity)?'<span aria-hidden="true" class="flash"></span>':'';
  const foil=step==='foil'&&c.rarity==='SR', variant=dreamName(pull.dream);
  const text=newMark+label+parallel+(variant?'<i>'+escapeText(variant)+'</i>':'');
  const action=foil?'滑动或轻点显出虹彩':'鉴赏'+escapeText(c.name);
  return button('inspect',cardFace(c.id,pull)+'<span class="turn-label">'+(foil?'滑动或轻点，唤出虹彩':text)+'</span>'+(foil?'<span hidden class="saved-label">'+text+'</span>':'')+light,
    'card-choice '+anim+(foil?' foil-sleeping':''),'data-index="'+index+'" data-pack-index="'+packIndex+'" data-id="'+c.id+'" aria-label="'+action+'" '+unitStyle);
}

function chirpPackPage(state,pack) {
  if(pack.chirpLetter)return chirpEnvelope(pack.chirpLetter);
  const card=CARDS[(pack.cards.find(copy=>copy.isNew)||pack.cards[0]).id];
  const chapter=chapterOf(card.id);
  const count=chapter.ids.filter(id=>state.owned[id]?.length).length;
  return `<aside class="chirp-pack-page chirp-ink-${chapter.id}"><i aria-hidden="true">${count===16?'合册章':'已投递'}</i><div><strong>${escapeText(card.name)}</strong><p>${escapeText(card.story)}</p><a href="#album/chirp/${chapter.key}">${chapter.name} · ${count} / 16 款 ↗</a></div></aside>`;
}

function opened(order,fx,state){
  const pack=order.packs[order.activePack];
  const complete=order.phase==='summary';
  const count=pack.flipped.filter(Boolean).length;
  const cards=pack.cards.map((pull,index)=>showPull(pull,index,order.activePack,{shown:pack.flipped[index],fx,step:activeCeremony(order,pull)}));
  const newCount=pack.cards.filter(c=>c.isNew).length;
  const progress=complete?('4 张已入册 · '+newCount+' 款首次获得'):('已翻 '+count+' / 4 张 · 轻点任意卡背，翻面后可放大赏卡。');
  const remaining=order.packs.filter(p=>!p.done).length;
  const cta=complete?button('packDone',remaining>1?'收好这一包，回盒里挑':'收好这一包，查看收据'):button('flipAll','快速全翻','plain');
  return '<h2>'+(complete?'这一包的收获':'看看卡背，挑一张翻开')+'</h2>'+note(progress)+
    '<div class="reveals">'+cards.join('')+'</div>'+(pack.chirpPhoto?photoBooth(pack.chirpPhoto,order.id,order.activePack):'')+(complete&&state?chirpPackPage(state,pack):'')+'<div class="stage-foot">'+cta+'</div>';
}

function bottomDrawer(order, series) {
  const gift=order.packs.find(p=>p.reward?.gift)?.reward.gift;
  if(order.type!=='box'||!gift)return '';
  const image='./art/'+series.id+'/pack.webp';
  const type=gift.name.includes('签语')?'签语':'盒赠';
  return '<details class="bottom-drawer"><summary><span class="drawer-notch"></span><b>拉开盒底的小抽屉</b><span class="drawer-arrow" aria-hidden="true">⌄</span></summary><div class="drawer-insert"><div class="drawer-print"><img src="'+image+'" alt=""><div><small>'+type+' · '+series.name+'</small><strong>'+escapeText(gift.name)+'</strong><i>'+escapeText(order.id)+'</i></div></div><p>已收进收藏册的「盒赠藏品」。</p></div></details>';
}
function receipt(order,series,state){
  const pulls=order.packs.flatMap(pack=>pack.cards);
  const numbers=pulls.filter(p=>p.serial).length;
  const kinds=new Set(pulls.map(p=>p.id)).size;
  const pack=order.packs.length===1;
  let gallery='';
  if(pack){
    gallery='<div class="reveals">'+order.packs[0].cards.map((p,i)=>showPull(p,i,0,{shown:true,fx:{}})).join('')+'</div>';
  }else{
    const list=pulls.filter(p=>p.serial).map(p=>{
      const packIndex=order.packs.findIndex(k=>k.cards.includes(p));
      return showPull(p,p.slot-1,packIndex,{shown:true,fx:{}});
    }).join('');
    gallery='<h3 class="receipt-label">这盒的限编卡</h3><div class="reveals receipt-picks">'+list+'</div>';
  }
  return '<h2>'+(pack?'这封卡包已收好':'一整盒都收好啦')+'</h2>'+note(pulls.length+' 张入册 · '+kinds+' 种卡面 · '+numbers+' 张限编')+
    gallery+bottomDrawer(order,series)+rewards(order)+'<div class="stage-foot"><a class="plain" href="#album">翻开团啾分册</a>'+
    button('issue',pack?'再领一包':'再开一盒','primary','data-series="'+series.id+'" data-type="'+order.type+'"'+(order.season?' data-season="'+order.season+'"':'')+(order.mood?' data-mood="'+order.mood+'"':''))+'</div>';
}

export function orderView(order,fx={},state=null) {
  if(!order||!SERIES[order.series])return '<a class="plain" href="#shop">回到邮局</a>';
  const series=SERIES[order.series];
  const parcel=order.mood?'今日梦包 · '+escapeText(dreamName(order.mood)):order.type==='box'?'编号盒装':'单包';
  const chapter=CHIRP_CHAPTERS.find(ch=>ch.id===order.season);
  const label=parcel+' · '+(chapter?.name||'随风寄来');
  let stage='';
  switch(order.phase){
    case 'lid':
      stage='<h2>掀开盒盖</h2>'+note('十封独立卡包，一共四十张。')+lid(series)+'<div class="stage-foot">'+button('lid','打开盒子')+'</div>';break;
    case 'tray':stage=tray(order,series,fx);break;
    case 'sealed':stage=sealed(order,series);break;
    case 'cards':
    case 'summary':stage=opened(order,fx,state);break;
    case 'done':stage=receipt(order,series,state);break;
  }
  return '<header class="game-head"><div><h1>'+series.name+'</h1><p class="meta">'+label+' · '+escapeText(order.id)+'</p></div><a class="backlink" href="#chirp">← 回团啾邮班</a></header>'+
    '<section class="game-table chirp-mail-table" style="--tint:'+series.color+';--tone:'+series.paper+'">'+stage+'</section>';
}

export function bindTear(main,callback) {
  const surface=main.querySelector('.sealed-pack');
  if(!surface)return;
  let origin=null, committed=false, blockMouseClick=false;
  function reset(){
    origin=null;surface.classList.remove('tear-dragging');surface.style.removeProperty('--tear');surface.style.removeProperty('--lean');
  }
  surface.addEventListener('pointerdown',e=>{
    if(committed||origin||!e.isPrimary||e.button!==0)return;
    origin={id:e.pointerId,x:e.clientX,y:e.clientY,width:surface.getBoundingClientRect().width};
    surface.setPointerCapture?.(e.pointerId);
  });
  surface.addEventListener('pointermove',e=>{
    if(origin?.id!==e.pointerId)return;
    const dx=e.clientX-origin.x, dy=e.clientY-origin.y;
    if(Math.abs(dy)>Math.abs(dx)+14){blockMouseClick=true;reset();return;}
    if(Math.abs(dx)<7)return;
    surface.classList.add('tear-dragging');
    const progress=Math.min(100,Math.abs(dx)/Math.max(1,origin.width*.55)*100);
    surface.style.setProperty('--tear',(dx<0?100-progress:progress)+'%');
    surface.style.setProperty('--lean',(Math.sign(dx)*progress*.03)+'deg');
  });
  surface.addEventListener('pointerup',e=>{
    if(origin?.id!==e.pointerId)return;
    const dx=Math.abs(e.clientX-origin.x), dy=Math.abs(e.clientY-origin.y);
    const torn=dx>Math.max(28,origin.width*.26)&&dx>dy*1.2;
    blockMouseClick=dx>7||dy>12;
    reset();
    if(torn && !committed){committed=true;callback();}
  });
  surface.addEventListener('pointercancel',()=>{blockMouseClick=true;reset();});
  surface.addEventListener('lostpointercapture',reset);
  surface.addEventListener('click',e=>{
    if(blockMouseClick&&e.detail!==0){e.preventDefault();e.stopImmediatePropagation();}
    blockMouseClick=false;
  },true);
}
