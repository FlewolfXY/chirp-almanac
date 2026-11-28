import { CARDS, SERIES } from './catalog.mjs';
import { inventory, progress, spares, seenDreams, seenVersions, exchangeCost } from './engine.mjs';

import { dreamName, dreamLayer } from './dream-art.mjs';
import { storyPanel, wallPicker, activeWall } from './stories.mjs';

import { CHIRP_CHAPTERS } from './chirp-rules.mjs';
import { chirpAlbumPanel } from './chirp-album.mjs';

const series = 'chirp';
const ranks = ['N','R','SR','SSR','SECRET'];
const finishes = { N:'绘本', R:'鎏金', SR:'幻彩', SSR:'限编珍宝', SECRET:'梦境秘藏', GIFT:'纪念' };
const sources = { box:'整盒拆包', single:'单包拆卡', trade:'重复卡交换', redeem:'邮票兑换', complete:'完套纪念' };
const parallelClass = {'玫瑰金':'rose','翡翠绿':'jade','冰蓝色':'ice'};
const motifs = {
  chirp:'<path d="M8 25c0-6 4-9 7-9 2-7 5-10 9-8l-1 5c7-3 14 1 14 9l5 2-5 3c-3 7-12 9-19 7l-8 2 2-5-6-3Z"/><path d="M16 26c3 2 7 2 11-1m-8 9-1 3m8-3 1 3"/><circle cx="30" cy="21" r="1" fill="currentColor"/>',
  star:'<path d="m22 5 3.8 11.5L37 21l-11.2 4.1L22 37l-4.2-11.9L7 21l10.8-4.5Z"/>',
  heart:'<path d="M22 35 8 21c-9-11 5-22 14-11 9-11 23 0 14 11L22 35Z"/>',
  mail:'<rect x="5" y="11" width="34" height="24" rx="2"/><path d="m6 13 16 12 16-12M6 33l10-10m22 10L28 23"/>',
  leaf:'<path d="M8 32C3 18 13 7 37 6c0 19-11 31-25 25M8 37l24-25m-12 13-1-9m6 4 6-1"/>',
  lens:'<circle cx="18" cy="18" r="10"/><path d="m26 26 10 10"/>',
};
const svg = (name,size=20) => '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+(motifs[name]||motifs.star)+'</svg>';
const esc = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const configs = { getState:()=>({}), act:()=>Promise.reject(new Error('存档尚未就绪')), notify:()=>{} };
export function configureAlbum(options) { Object.assign(configs,options); }
const state = () => configs.getState();
const copies = (st,id) => inventory(st,id) || [];
function exhibitedCopy(st,id){
  const held=copies(st,id);
  return held.find(v=>v.uid===st.exhibitPrints?.[id]) || held.at(-1) || null;
}
const seriesName = id => SERIES[id]?.name || id;
const noOf = card => String(card.no ?? card.id.split('-').at(-1)).padStart(2,'0');
function serialText(serial) {
  if (!serial) return '';
  const pad = Math.max(3, String(serial.limit).length);
  return (serial.edition>1?'再版 '+serial.edition+' · ':'')+'No.'+String(serial.number).padStart(pad,'0')+'/'+String(serial.limit).padStart(pad,'0');
}
const date = n => new Date(n).toLocaleDateString('zh-CN',{month:'short',day:'numeric'});
const fullDate = n => new Date(n).toLocaleString('zh-CN',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false});
const seriesCards = id => Object.values(CARDS).filter(c=>c.series===id && ranks.includes(c.rarity));
const rareClass = r=>Object.hasOwn(finishes,r)?r:'N';

export function cardFace(id,pull=null,options={}) {
  const c=CARDS[id]; if (!c) return '';
  const s=c.series, r=rareClass(c.rarity);
  const parallel=parallelClass[pull?.parallel] || '';
  const base='fp-card fp-s-'+s+' fp-r-'+r+(parallel?' fp-par-'+parallel:'');
  if (options.back && options.ownedBack) {
    return `<div class="${base} chirp-postcard chirp-ink-${c.chapter||1}" aria-label="鸟笺 · ${esc(c.name)}"><div class="chirp-card-postage"><i>${esc(c.slot)}</i><span><img src="${esc(c.image)}" alt=""></span></div>
      <div class="chirp-card-message"><small>给收信的人</small><p>${esc(c.story)}</p><strong>${esc(c.subject)}</strong></div><footer>团啾邮班 <span>№ ${esc(noOf(c))}</span></footer></div>`;
  }
  if (options.back) return '<div class="'+base+' fp-back" aria-label="'+esc(seriesName(s))+'卡背"><div class="fp-back-border"><div class="fp-back-weave"></div><span class="fp-back-orbit"></span><div class="fp-back-seal">'+svg(s,52)+'</div><span class="fp-back-letter">FEATHER POST</span><span class="fp-back-small">'+esc(seriesName(s))+'</span></div><i class="fp-gleam"></i></div>';
  const material=String(c.craft||finishes[r]);
  const shape=/异形|剪影|花瓣|镂空/.test(material) ? ' fp-cut' : '';
  const framed=/透卡|透明|琉璃/.test(material) ? ' fp-glass' : '';
  const glow=/夜光/.test(material) ? ' fp-night' : '';
  const sample=['SSR','SECRET'].includes(r)?serialText(pull?.serial):'';
  const chapterTone=c.chapter?' chirp-ink-'+c.chapter:'';
  const caption=chapterTone?c.slot:seriesName(s);
  const key=dreamName(pull?.dream) ? pull.dream : '';
  return '<div class="'+base+chapterTone+shape+framed+glow+' fp-letter-portrait fp-front"'+(key?' data-dream="'+key+'"':'')+' aria-label="'+esc(c.name)+'"><div class="fp-picture"><img src="'+esc(c.image)+'" alt="" draggable="false" '+(options.lazy?'loading="lazy"':'')+'><i class="fp-art-glaze"></i>'+dreamLayer(key)+(key?'<span class="fp-edition-mark">'+dreamName(key)+'</span>':'')+'</div><div class="fp-edge"><b></b><b></b><b></b><b></b></div><div class="fp-face-badge"><span>'+esc(r==='GIFT'?'✧':r)+'</span></div>'+ (r==='SECRET' ? '<div class="fp-secret-dust fp-petals" aria-hidden="true"><i></i><i></i><i></i><i></i></div>' : '')+
    '<div class="fp-caption"><span>'+esc(caption)+' <i></i> '+esc(noOf(c))+'</span><strong>'+esc(c.name)+'</strong>'+(sample?'<small>'+esc(sample)+'</small>':'')+'</div><i class="fp-gleam" aria-hidden="true"></i></div>';
}

let inspector, refreshed=null;
function notify(message){ configs.notify?.(message); }
async function change(action,args){try{await configs.act(action,args);return true;}catch(e){notify(e.message||'未能保存这次操作');return false;}}
function dialog(){
  if (inspector) return inspector;
  inspector=document.createElement('dialog'); inspector.className='fp-inspector'; inspector.setAttribute('aria-label','卡片鉴赏');
  document.body.append(inspector);
  inspector.addEventListener('click',e=>{ if(e.target===inspector)inspector.close(); });
  inspector.addEventListener('close',()=>{inspector.removeAttribute('data-expanded'); inspector.innerHTML=''; refreshed?.();});
  return inspector;
}
function resetTilt(el){
  if(!el)return;el.classList.remove('fp-touching');
  for(const k of ['--fp-rx','--fp-ry','--fp-lx','--fp-ly'])el.style.removeProperty(k);
}
function setupTilt(el, magnified=false) {
  if(!el)return;
  function move(e){
    if(e.pointerType!=='mouse' && !el.hasPointerCapture(e.pointerId))return;
    const b=el.getBoundingClientRect(), x=Math.min(1,Math.max(0,(e.clientX-b.left)/b.width)), y=Math.min(1,Math.max(0,(e.clientY-b.top)/b.height));
    if(magnified){
      el.style.setProperty('--fp-pan-x',x*100+'%');el.style.setProperty('--fp-pan-y',y*100+'%');return;
    }
    el.style.setProperty('--fp-ry',(x-.5)*26+'deg');el.style.setProperty('--fp-rx',(0.5-y)*22+'deg');
    el.style.setProperty('--fp-lx',x*100+'%');el.style.setProperty('--fp-ly',y*100+'%');el.classList.add('fp-touching');
  }
  el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);move(e);};el.onpointermove=move;
  el.onpointerup=e=>{if(el.hasPointerCapture(e.pointerId))el.releasePointerCapture(e.pointerId);resetTilt(el);};
  el.onpointercancel=el.onpointerleave=()=>resetTilt(el);
}

export function inspectCard(id,pull=null) {
  const c=CARDS[id];if(!c)return;
  const d=dialog();
  const lights={paper:'日光',amber:'烛光',night:'月光'};
  let back=false, magnified=false, light='paper';
  let specimen=pull || copies(state(),id).at(-1) || null;
  if(!specimen)return;
  let edition=specimen.dream||'';
  function render() {
    const st=state(),all=copies(st,id);
    const ordered=[...all].reverse(), favorite=(st.favorites||[]).includes(id), exhibited=(st.exhibit||[]).includes(id);
    const available=seenVersions(st,id).map(key=>key==='original'?'':key);
    const hasCopy=all.some(v=>v.uid===specimen?.uid) && (specimen?.dream||'')===edition;
    const wallPrint=exhibited ? exhibitedCopy(st,id) : null;
    const samePrint=hasCopy && exhibited && wallPrint?.uid===specimen?.uid;
    const showEdition=available.length>1;
    const editionSelect=showEdition?'<label class="fp-edition-select">梦境印本<select data-choice="edition">'+available.map(key=>'<option value="'+key+'"'+(key===edition?' selected':'')+'>'+esc(dreamName(key)||'原版')+'</option>').join('')+'</select></label>':'';
    const controls='<div class="fp-loupe-controls"><button type="button" data-i="reverse">'+(back?'看正面':'翻面读鸟笺')+'</button><button data-i="full">'+(d.hasAttribute('data-expanded')?'退出全屏':'全屏赏卡')+'</button><button data-i="zoom" aria-pressed="'+magnified+'"'+(back?' disabled':'')+'>'+(magnified?'还原画幅':'放大细节')+'</button></div>';
    const palette='<div class="fp-light-tools"><label>赏卡灯<select data-choice="light">'+Object.entries(lights).map(([key,name])=>'<option value="'+key+'"'+(key===light?' selected':'')+'>'+name+'</option>').join('')+'</select></label>'+editionSelect+'<button data-i="tone" aria-label="听这张卡的声音">听卡音 ♪</button></div>';
    const shown=hasCopy?{...specimen,dream:edition}:{id,dream:edition};
    d.innerHTML='<article class="fp-detail"><button class="fp-close" data-i="close" aria-label="关闭卡片鉴赏">×</button><div class="fp-lightbox fp-s-'+c.series+'" data-light="'+light+'"><div class="fp-tilt'+(magnified?' fp-magnified':'')+'" tabindex="0" aria-label="'+(magnified?'拖动查看放大的画面细节':'拖动转动卡面，方向键也可调整光线')+'">'+cardFace(id,shown,{back,ownedBack:true})+'</div>'+controls+palette+'</div>'+
      '<section class="fp-spec"><div class="fp-eyebrow">'+esc(seriesName(c.series))+' <i></i> '+esc(noOf(c))+'</div><h2>'+esc(c.name)+'</h2><div class="fp-tags"><b>'+esc(c.rarity==='GIFT'?'纪念卡':c.rarity+' · '+finishes[c.rarity])+'</b><span>'+esc(c.craft)+'</span>'+'<span>'+esc(c.subject)+'</span>'+(c.slot?'<span>'+esc(c.slot)+'</span>':'')+'</div><blockquote>'+esc(c.story)+'</blockquote>'+
      (ranks.includes(c.rarity)?'<p class="fp-edition-progress">梦境印本已发现 '+seenDreams(st,id).length+' / 6 种</p>':'')+
      '<p class="fp-print">'+(shown.serial?esc(serialText(shown.serial))+'　':'')+esc(dreamName(edition)||'原版')+' · '+esc(shown.parallel||'原色工艺')+(hasCopy?'':' · 曾经收藏')+'</p><div class="fp-actions"><button data-i="favorite" aria-pressed="'+favorite+'">'+svg('heart',17)+(favorite?'已喜欢':'特别喜欢')+'</button><button data-i="exhibit" '+(!hasCopy?'disabled ':'')+'aria-pressed="'+samePrint+'">'+(!hasCopy?'已交换印本':samePrint?'撤下展览':exhibited?'改展这一张':'放进展览馆')+'</button></div>'+
      '<details class="fp-history"><summary>获得记录 <b>'+all.length+' 张</b></summary><div class="fp-list-history">'+ordered.map((v,i)=>'<button data-copy="'+i+'" aria-pressed="'+(hasCopy&&specimen?.uid===v.uid)+'"><span>'+esc(dreamName(v.dream)||'原版')+' · '+esc(v.parallel||'原色')+' · '+esc(sources[v.source]||'收藏')+'</span><small>'+esc(serialText(v.serial)||fullDate(v.at))+(v.serial?' · '+esc(date(v.at)):'')+'</small></button>').join('')+'</div></details></section></article>';
    const tilt=d.querySelector('.fp-tilt');setupTilt(tilt,magnified);
    tilt.onkeydown=e=>{const positions={ArrowLeft:['20%','50%','-9deg'],ArrowRight:['80%','50%','9deg'],ArrowUp:['50%','20%','3deg'],ArrowDown:['50%','80%','-3deg']};const v=positions[e.key];if(!v)return;e.preventDefault();if(magnified){tilt.style.setProperty('--fp-pan-x',v[0]);tilt.style.setProperty('--fp-pan-y',v[1]);}else{tilt.classList.add('fp-touching');tilt.style.setProperty('--fp-lx',v[0]);tilt.style.setProperty('--fp-ly',v[1]);tilt.style.setProperty('--fp-ry',v[2]);}};
    d.querySelector('.fp-detail').onchange=e=>{
      const select=e.target, choice=select.dataset.choice;
      if(choice==='light')light=select.value;
      else if(choice==='edition'){edition=select.value;back=false;magnified=false;specimen=all.findLast(v=>(v.dream||'')===edition)||null;}
      else return;
      render();d.querySelector('[data-choice="'+choice+'"]')?.focus({preventScroll:true});
    };
    d.querySelector('.fp-detail').onclick=async event=>{
      const btn=event.target.closest('button');if(!btn)return;
      if(btn.hasAttribute('data-copy')){specimen=ordered[Number(btn.dataset.copy)];edition=specimen.dream||'';render();d.querySelector('.fp-history').open=true;return;}
      switch(btn.dataset.i){
        case 'close':d.close();return;
        case 'reverse':back=!back;magnified=false;break;
        case 'full':d.toggleAttribute('data-expanded');break;
        case 'zoom':magnified=!magnified;break;
        case 'tone':window.dispatchEvent(new CustomEvent('feather-card-tone',{detail:{id,dream:edition}}));return;
        case 'favorite':case 'exhibit':btn.disabled=true;if(!await change(btn.dataset.i,btn.dataset.i==='exhibit'?{id,uid:specimen.uid}:{id})){btn.disabled=false;return;}break;
        default:return;
      }
      render(); d.querySelector('[data-i="'+btn.dataset.i+'"]')?.focus({preventScroll:true});
    };
  }
  render();if(!d.open)d.showModal();
}

const optionsHtml=(values,current)=>values.map(([value,label])=>'<option value="'+esc(value)+'"'+(current===value?' selected':'')+'>'+esc(label)+'</option>').join('');
function smallCard(c,holdings,selectedPrint=null) {
  if (!holdings.length) return '<div class="fp-entry"><div class="fp-missing fp-s-'+c.series+'" aria-label="未获得的 '+esc(c.rarity)+' 卡 '+esc(noOf(c))+'"><div>'+svg(c.series,40)+'</div><span>未入册</span></div><div class="fp-entry-note"><span>No. '+esc(noOf(c))+'</span><b>'+esc(c.rarity)+'</b></div></div>';
  const specimen=selectedPrint || holdings.at(-1);
  return '<div class="fp-entry"><button class="fp-thumb" data-a="inspect" data-id="'+esc(c.id)+'" data-uid="'+esc(specimen.uid)+'"'+' aria-label="鉴赏'+esc(c.name)+'">'+cardFace(c.id,specimen,{lazy:true})+'</button><div class="fp-entry-note"><span>'+esc(c.name)+'</span><b>×'+holdings.length+'</b></div></div>';
}
function giftStrip(st) {
  const id='chirp-complete', card=CARDS[id];
  if(!copies(st,id).length)return '';
  return '<button class="fp-souvenir" data-a="inspect" data-id="'+id+'"><img src="'+esc(card.image)+'" alt=""><span><small>完套纪念卡</small><b>'+esc(card.name)+'</b></span><i>↗</i></button>';
}
function boxGifts(st) {
  const gifts=st.gifts||[];
  return '<div class="fp-mailbox"><details><summary>'+svg('star',20)+' 盒赠藏品 <b>'+gifts.length+'</b></summary>'+
    (!gifts.length?'<p>拆完整盒时，有机会发现盒底的小礼物。</p>':gifts.slice().reverse().map(g=>'<article><span>'+esc(date(g.at))+'</span><p>'+esc(g.name)+'</p></article>').join(''))+'</details></div>';
}
function exhibitPanel(st) {
  const ids=(st.exhibit||[]).filter(id=>CARDS[id]),favorites=(st.favorites||[]).filter(id=>CARDS[id]), ownedIds=Object.keys(st.owned||{}).filter(id=>CARDS[id] && copies(st,id).length && !ids.includes(id));
  return '<header class="fp-minor-title"><div><div class="fp-eyebrow">MY GALLERY</div><h1>我的展览馆</h1></div><span>'+ids.length+' / 8 个展位</span></header>'+
    wallPicker(st)+(ids.length?'<div class="fp-gallery '+activeWall(st)+'">'+ids.map((id,i)=>'<div class="fp-framed">'+smallCard(CARDS[id],copies(st,id),exhibitedCopy(st,id))+'<div class="fp-hang-tools"><button data-a="left" data-id="'+id+'" aria-label="向前移动'+esc(CARDS[id].name)+'" '+(i===0?'disabled':'')+'>←</button><button data-a="exhibit" data-id="'+id+'">撤展</button><button data-a="right" data-id="'+id+'" aria-label="向后移动'+esc(CARDS[id].name)+'" '+(i===ids.length-1?'disabled':'')+'>→</button></div></div>').join('')+'</div>':'<div class="fp-empty-gallery '+activeWall(st)+'">'+svg('star',30)+'<p>给第一张展品留好了位置。</p>'+(!Object.keys(st.owned||{}).length?'<a href="#chirp">去拆第一包 ↗</a>':'')+'</div>')+
    '<div class="fp-pick-hang"><label for="fp-hang-select">从藏册挑一张</label><div><select id="fp-hang-select" '+(!ownedIds.length?'disabled':'')+'>'+ownedIds.map(id=>'<option value="'+id+'">'+esc(CARDS[id].name)+'</option>').join('')+'</select><button data-a="hang" '+(!ownedIds.length||ids.length>=8?'disabled':'')+'>挂上展墙</button></div></div>'+
    (favorites.length?'<div class="fp-subhead"><h2>特别喜欢</h2><span>'+favorites.length+' 款</span></div><div class="fp-grid">'+favorites.map(id=>smallCard(CARDS[id],copies(st,id))).join('')+'</div>':'');
}
function listMissing(st,series,r) { return seriesCards(series).filter(c=>c.rarity===r && !copies(st,c.id).length); }
function exchangePanel(st,series,rank) {
  const missing=listMissing(st,series,rank), spare=spares(st,series,rank),cost=exchangeCost(series,'redeem',rank), required=exchangeCost(series,'trade',rank);
  const ordinary=rank!=='SECRET';
  return '<header class="fp-minor-title"><div><div class="fp-eyebrow">STAMP COUNTER</div><h1>邮票兑换处</h1></div><span>'+st.stamps+' 枚神秘邮票</span></header>'+
    '<div class="fp-swap"><div class="fp-trade-ink">'+svg('mail',32)+'</div><div><h2>给空卡位点一张</h2><p>同档的 '+required+' 张余卡可换一款缺卡，每款至少留一张。秘藏可用 '+exchangeCost(series,'redeem','SECRET')+' 枚邮票指定兑换。</p></div>'+
    '<div class="fp-controls"><label>档位<select data-filter="rank">'+optionsHtml(ranks.map(r=>[r,r+' · '+finishes[r]]),rank)+'</select></label><label>想换的卡<select data-choose="missing" '+(!missing.length?'disabled':'')+'>'+(missing.length?missing.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.name)+'</option>').join(''):'<option>该档位已集齐</option>')+'</select></label></div>'+
    '<div class="fp-actions">'+(ordinary?'<button data-a="trade" '+(!missing.length||spare<required?'disabled':'')+'>用重复卡换 · '+spare+' / '+required+'</button>':'')+'<button data-a="redeem" '+(!missing.length||st.stamps<cost?'disabled':'')+'>用 '+cost+' 枚邮票换</button></div></div>'+(Object.keys(st.owned||{}).length?'':'<p class="fp-new-album">拆包有机会收到邮票，重复卡也可以留着兑换。 <a href="#chirp">去拆第一包 ↗</a></p>');
}

export function mountAlbum(root, mode='album') {
  const section=mode==='gallery'?'exhibit':mode;
  let rarity='', status='',sort='number',exchangeRank='N';
  const chirpRoute=location.hash.split('/')[2];
  let chirpChapter=CHIRP_CHAPTERS.find(ch=>ch.key===chirpRoute)?.id||0;
  let openLetters=chirpRoute==='letters';
  let busy=false, disposed=false;
  function render() {
    if(disposed)return;
    const st=state();
    let body='';
    if(section==='exhibit')body=exhibitPanel(st);
    else if(section==='exchange')body=exchangePanel(st,series,exchangeRank);
    else{
      const p=progress(st,series), designs=seriesCards(series);
      const rows=designs.map(c=>{const all=copies(st,c.id);return {c,all,time:all.reduce((max,v)=>Math.max(max,v.at),0)};})
        .filter(({c,all,time})=>(!chirpChapter||c.chapter===chirpChapter)&&(!rarity||rarity===c.rarity)&&(!status||status==='owned'&&all.length||status==='missing'&&!all.length||status==='dream'&&seenDreams(st,c.id).length||status==='favorite'&&st.favorites.includes(c.id)||status==='new'&&time>Date.now()-86400000));
      if(sort==='recent')rows.sort((a,b)=>b.time-a.time || a.c.id.localeCompare(b.c.id));
      else if(sort==='first')rows.sort((a,b)=>(a.all[0]?.at??Infinity)-(b.all[0]?.at??Infinity)||a.c.id.localeCompare(b.c.id));
      const filter=(title,key,choices,val)=>'<label>'+title+'<select data-filter="'+key+'">'+optionsHtml(choices,val)+'</select></label>';
      const cards=rows.map(({c,all})=>smallCard(c,all)).join('');
      body='<header class="fp-minor-title"><div><div class="fp-eyebrow">THE COLLECTION</div><h1>我的收藏册</h1></div><span>'+p.owned+' / '+p.total+' 款</span></header>'+
        '<div class="fp-album-head fp-s-chirp'+(p.complete?' fp-cover-unlocked':'')+'"><div class="fp-cover-edging"></div><div><div class="fp-eyebrow">'+(p.complete?'完套纪念封面':'THE LITTLE BIRDS’ ALMANAC')+'</div><h2>'+esc(seriesName(series))+'</h2><span>梦境印本 '+designs.reduce((n,c)=>n+seenDreams(st,c.id).length,0)+' / '+(designs.length*6)+'</span></div><div class="fp-souvenirs">'+giftStrip(st)+'</div></div>'+
        (!p.owned?'<p class="fp-new-album">六章的空位都留好了。 <a href="#chirp">去拆第一包 ↗</a></p>':'')+
        chirpAlbumPanel(st,chirpChapter,openLetters)+storyPanel(st,series)+
        '<div class="fp-controls">'+filter('稀有度','rarity',[['','全部档位'],...ranks.map(r=>[r,r+' · '+finishes[r]])],rarity)+
        filter('收藏','status',[['','全部'],['owned','已拥有'],['missing','未拥有'],['favorite','特别喜欢'],['dream','发现梦境印本'],['new','近 24 小时获得']],status)+filter('排序','sort',[['number','按卡号'],['recent','最近获得优先'],['first','最早获得优先']],sort)+'</div>'+
        (cards?'<div class="fp-grid">'+cards+'</div>':'<p class="fp-no-results">这一页暂时没有符合条件的卡。<button data-a="clear">清除筛选</button></p>')+boxGifts(st);
    }
    root.innerHTML='<div class="fp-journal">'+body+'<nav class="fp-jump" aria-label="收藏室"><button data-a="section" data-id="album" aria-pressed="'+(section==='album')+'">收藏册</button><button data-a="section" data-id="exchange" aria-pressed="'+(section==='exchange')+'">邮票兑换</button><button data-a="section" data-id="exhibit" aria-pressed="'+(section==='exhibit')+'">展览馆</button></nav></div>';
  }
  const onChange=e=>{
    const f=e.target.dataset.filter;const val=e.target.value;if(!f)return;
    if(f==='rarity')rarity=val;if(f==='status')status=val;if(f==='sort')sort=val;if(f==='rank')exchangeRank=val;
    render();root.querySelector('[data-filter="'+f+'"]')?.focus({preventScroll:true});
  };
  const onClick=async e=>{
    const target=e.target.closest('button[data-a]');if(!target || target.disabled || busy)return;
    const {a,id}=target.dataset;
    if(a==='inspect'){
      const uid=target.dataset.uid, print=uid?copies(state(),id).find(v=>v.uid===uid):null;
      inspectCard(id,print);
      return;
    }
    if(a==='chirp-chapter'){
      chirpChapter=Number(id);
      const chapter=CHIRP_CHAPTERS.find(ch=>ch.id===chirpChapter);
      openLetters=false;
      history.replaceState(history.state,'','#album/chirp'+(chapter?'/'+chapter.key:''));
      render();root.querySelector('[data-a="chirp-chapter"][data-id="'+id+'"]')?.focus({preventScroll:true});return;
    }
    if(a==='wall'){if(await change('wall',{key:id}))render();return;}
    if(a==='section'){location.hash=id;return;}
    if(a==='clear'){rarity=status='';sort='number';chirpChapter=0;openLetters=false;history.replaceState(history.state,'','#album');render();return;}
    let cmd,args,obtained;
    if(a==='trade'||a==='redeem'){obtained=root.querySelector('[data-choose="missing"]')?.value;if(!obtained)return;cmd=a;args={id:obtained};}
    else if(a==='exhibit'||a==='hang'){cmd='exhibit';args={id:id || root.querySelector('#fp-hang-select')?.value};}
    else if(a==='left'||a==='right'){
      const ids=state().exhibit.slice(),from=ids.indexOf(id),to=from+(a==='left'?-1:1);if(from<0||to<0||to>=ids.length)return;
      [ids[from],ids[to]]=[ids[to],ids[from]];cmd='reorder';args={ids};
    } else return;
    busy=true;target.disabled=true;
    try{if(await change(cmd,args)){render();if(obtained){notify('已换得'+CARDS[obtained].name);inspectCard(obtained);}}else render();}
    finally{busy=false;}
  };
  root.addEventListener('change',onChange);root.addEventListener('click',onClick);
  refreshed=render;render();
  return ()=>{disposed=true;root.removeEventListener('change',onChange);root.removeEventListener('click',onClick);if(refreshed===render)refreshed=null;};
}
