import {CHIRP_CHAPTERS, CHIRP_CHAPTER_BIAS, CHIRP_LETTER_CHANCE, CHIRP_LETTER_COUNT, CHIRP_PHOTO_CHANCE, CHIRP_PHOTO_COUNT, chirpRank} from './chirp-rules.mjs';
import { isWallAvailable } from './stories.mjs';

export const SERIES = ['chirp'];
export const DREAMS = ['dawn','rain','moon','bloom','glass','reverse'];
const versions = ['original', ...DREAMS];
export const RULES = {
  ranks: ['N','R','SR','SSR','SECRET'],
  packsPerBox: 10, cardsPerPack: 4,
  numberedCount: [[2,.15],[3,.25],[4,.35],[5,.20],[6,.05]],
  third: [['R',.60],['SR',.40]],
  numbered: [['SSR',.90],['SECRET',.10]],
  ordinaryFourth: [['N',.10],['R',.65],['SR',.25]],
  limits: { SSR:99, SECRET:10 },
  parallelChance:.10, stampChance:.12, boxGiftChance:.35,
  dreamChance:.24, moodDreamChance:.55, moodWeight:2,
  parallels:['玫瑰金','翡翠绿','冰蓝色'],
  exchangeCost:5, secretStampCost:8, exhibitSize:8,
};
const STORE='chirp-almanac/friends/game/v1';
const regularIds={};
const pools={chirp:{}};
const chapterPools=new Map(CHIRP_CHAPTERS.map(chapter => [chapter.id,
  Object.fromEntries(RULES.ranks.map(rank=>[rank,chapter.ids.filter(id=>chirpRank(id)===rank)])),
]));
for(const rank of RULES.ranks){
  const ids=CHIRP_CHAPTERS.flatMap(chapter=>chapterPools.get(chapter.id)[rank]);
  pools.chirp[rank]=ids;
  for(const id of ids)regularIds[id]={series:'chirp',rank};
}
const specials=new Set(['chirp-complete']);
const isPlain=x=>x!==null && typeof x==='object' && !Array.isArray(x);
const regular=id=>Object.hasOwn(regularIds,id);
const validId=id=>regular(id)||specials.has(id);
const validSeries=id=>SERIES.includes(id);
const validTime=x=>Number.isSafeInteger(x)&&x>=0 && x<=8640000000000000;
const integer=x=>Number.isSafeInteger(x)&&x>=0;
const assert=(condition,text)=>{if(!condition)throw Error(text);};
const pick=a=>a[Math.floor(Math.random()*a.length)];
function weighted(weights) {
  let r=Math.random();
  for (const [choice,w] of weights){r-=w;if(r<0)return choice;}
  return weights.at(-1)[0];
}

export const rarityOf=id=>regular(id)?regularIds[id].rank:specials.has(id)?'GIFT':null;
export const inventory=(state,id)=>Object.hasOwn(state.owned,id)?state.owned[id]:[];
export function seenVersions(state,id){
  const seen=state.versionBook?.[id] || [];
  return versions.filter(version=>seen.includes(version));
}
export const seenDreams=(state,id)=>seenVersions(state,id).filter(version=>version!=='original');
function rememberVersion(state,card){
  const seen=state.versionBook[card.id]??=[];
  const version=card.dream??'original';
  if(!seen.includes(version))seen.push(version);
}
export function progress(state,series){
  const ids=Object.values(pools[series]||{}).flat();
  const owned=ids.filter(id=>inventory(state,id).length).length;
  return {owned,total:ids.length,complete:ids.length>0 && owned===ids.length};
}
export function spares(state,series,rank){
  return (pools[series]?.[rank]||[]).reduce((sum,id)=>sum+Math.max(0,inventory(state,id).length-1),0);
}
const giftNames={
  chirp:['燕尾剪纸贴','荷叶凉扇书签','小啾桂花糕模印','毛线雪花窗贴','小米谷穗藏书票','四季脚印邮戳'],
};
const sources=new Set(['box','single','trade','redeem','complete']);
function giftCopy(id,at,source){
  return {id,uid:id,serial:null,parallel:null,at,source,order:null,slot:null,isNew:true};
}
function blank(){
  return {edition:'chirp-almanac',version:1,issueCount:0,copyCount:0,serials:{},orders:{},owned:{},
    favorites:[],exhibit:[],exhibitPrints:{},versionBook:{},stamps:0,chirpLetters:[],chirpPhotos:[],gifts:[],completed:[]};
}
function drawDream(mood){
  if(Math.random()>=(mood?RULES.moodDreamChance:RULES.dreamChance))return;
  if(!mood)return pick(DREAMS);
  const index=Math.floor(Math.random()*(DREAMS.length-1+RULES.moodWeight));
  return index<DREAMS.length?DREAMS[index]:mood;
}
function printCopy(state,id,slot,mood){
  const limit=RULES.limits[rarityOf(id)];
  let serial=null;
  if(limit){
    const number=state.serials[id]||0;
    serial={edition:1+Math.floor(number/limit),number:1+number%limit,limit};
    state.serials[id]=number+1;
  }
  const card={id,uid:'c'+(++state.copyCount),serial,parallel:Math.random()<RULES.parallelChance?pick(RULES.parallels):null,slot,isNew:null};
  const dream=drawDream(mood);
  if(dream)card.dream=dream;
  return card;
}
function pickDesign(rank,chapter){
  const local=chapterPools.get(chapter)?.[rank];
  return pick(local && Math.random()<CHIRP_CHAPTER_BIAS ? local : pools.chirp[rank]);
}
function allocatePack(state,numbered,mood,chapter){
  const ranks=['N','N',weighted(RULES.third),weighted(numbered?RULES.numbered:RULES.ordinaryFourth)];
  return {cards:ranks.map((rank,i)=>printCopy(state,pickDesign(rank,chapter),i+1,mood)),flipped:[false,false,false,false],done:false,
    stamp:Math.random()<RULES.stampChance,
    chirpLetter:Math.random()<CHIRP_LETTER_CHANCE?1+Math.floor(Math.random()*CHIRP_LETTER_COUNT):0,
    chirpPhoto:Math.random()<CHIRP_PHOTO_CHANCE?1+Math.floor(Math.random()*CHIRP_PHOTO_COUNT):0,
    reward:null};
}
function issue(state,{series,type,mood,season}){
  assert(validSeries(series)&&['box','single'].includes(type),'这款封装暂未上架。');
  assert(mood==null||type==='single'&&DREAMS.includes(mood),'请选择心情单包的梦境。');
  assert(season==null||season===0||chapterPools.has(season),'请选择团啾岁时记中的一章。');
  // Received cards carry their own provenance. Empty wrappers need not fill the save.
  for(const [id,o] of Object.entries(state.orders))if(o.phase==='done')delete state.orders[id];
  const box=type==='box';
  const count=weighted(RULES.numberedCount);
  const slots=Array.from({length:RULES.packsPerBox},(_,i)=>i);
  for(let i=slots.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));[slots[i],slots[j]]=[slots[j],slots[i]];
  }
  const reservations=new Set(slots.slice(0,count));
  const packs=Array.from({length:box?RULES.packsPerBox:1},(_,i)=>allocatePack(state,reservations.has(i),mood,season));
  const id='FP-'+String(++state.issueCount).padStart(6,'0');
  state.orders[id]={id,series,type,phase:box?'lid':'sealed',activePack:box?null:0,packs,created:Date.now(),
    boxGift:box&&Math.random()<RULES.boxGiftChance?pick(giftNames[series]):null};
  if(mood)state.orders[id].mood=mood;
  state.orders[id].season=season??0;
  return id;
}
function acquire(s,c,source,order=null){
  const instances=s.owned[c.id]??=[];
  c.isNew=instances.length===0;
  const received={...c,at:Date.now(),source,order};
  instances.push(received);
  rememberVersion(s,received);
  return received;
}
function complete(s,series){
  if(!s.completed.includes(series)&&progress(s,series).complete){
    s.completed.push(series);
    const id=series+'-complete';s.owned[id]=[giftCopy(id,Date.now(),'complete')];
  }
}
function collectInsert(archive, id){
  if(id && !archive.includes(id)){
    archive.push(id);
    archive.sort((a,b)=>a-b);
  }
}
function flip(s,o,indices){
  assert(o.phase==='cards','这一包尚未到翻卡环节。');
  const p=o.packs[o.activePack],result=[];
  for(const i of indices){
    assert(integer(i)&&i<RULES.cardsPerPack,'卡片位置有误。');
    if(p.flipped[i])continue;
    p.flipped[i]=true;
    result.push(acquire(s,p.cards[i],o.type,o.id));
  }
  if(p.flipped.every(Boolean)){
    o.phase='summary';
    collectInsert(s.chirpLetters,p.chirpLetter);
  }
  complete(s,o.series);
  return result;
}
function finishPack(s,o){
  assert(o.phase==='summary','四张卡都翻开，就能收好这一包。');
  const i=o.activePack,p=o.packs[i];p.done=true;
  const at=Date.now(),finished=o.packs.every(pack=>pack.done);
  const stamp=p.stamp?1:0;
  s.stamps+=stamp;
  let gift=null;
  if(finished&&o.boxGift){
    gift={id:o.id+'-G',series:o.series,name:o.boxGift,at};s.gifts.push(gift);
  }
  o.activePack=null;o.phase=finished?'done':'tray';
  p.reward={stamp,gift,finished};
  return p.reward;
}
const finishValue=c=>(c.dream?2:0)+(c.parallel?1:0);
export function exchangeCost(series,action,rank){
  if(action==='trade')return RULES.exchangeCost;
  return rank==='SECRET'?RULES.secretStampCost:1;
}
function exchange(s,id,action){
  assert(regular(id),'请选择系列中的一张卡。');
  assert(!inventory(s,id).length,'这张卡已经入册了。');
  const {series,rank}=regularIds[id];
  const cost=exchangeCost(series,action,rank);
  if(action==='redeem'){
    assert(s.stamps>=cost,'神秘邮票还不够。');s.stamps-=cost;
  }else{
    assert(rank!=='SECRET','秘藏卡可以用 '+exchangeCost(series,'redeem',rank)+' 枚神秘邮票兑换。');
    assert(spares(s,series,rank)>=cost,'兑换需要本系列 '+cost+' 张同档余卡。');
    // Keep one of every design, prioritising special finishes and first impressions.
    const available=[];
    for(const sourceId of pools[series][rank]){
      const copies=inventory(s,sourceId);
      if(copies.length<2)continue;
      const onWall=s.exhibitPrints[sourceId];
      const keeper=copies.find(c=>c.uid===onWall) || copies.slice().sort((a,b)=>finishValue(b)-finishValue(a)||a.at-b.at)[0];
      available.push(...copies.filter(c=>c.uid!==keeper.uid));
    }
    available.sort((a,b)=>finishValue(a)-finishValue(b)||b.at-a.at);
    for(const copy of available.slice(0,cost)){
      const copies=s.owned[copy.id];copies.splice(copies.findIndex(c=>c.uid===copy.uid),1);
    }
  }
  const received=acquire(s,printCopy(s,id,null),action);
  complete(s,series);
  return received;
}
function toggle(s,field,id){
  assert(validId(id)&&inventory(s,id).length>0,'先收集这张卡，再把它摆出来。');
  const pos=s[field].indexOf(id);
  if(pos>=0){s[field].splice(pos,1);return false;}
  s[field].push(id);return true;
}
function exhibit(s,{id,uid}){
  const held=inventory(s,id);
  assert(validId(id)&&held.length,'先收集这张卡，再把它摆出来。');
  const copy=uid===undefined?held.at(-1):held.find(c=>c.uid===uid);
  assert(copy,'这张印本已经不在收藏册里。');
  const pos=s.exhibit.indexOf(id);
  if(pos>=0&&(uid===undefined||s.exhibitPrints[id]===copy.uid)){
    s.exhibit.splice(pos,1);delete s.exhibitPrints[id];
    return false;
  }
  if(pos<0){
    assert(s.exhibit.length<RULES.exhibitSize,'展厅八个位置都坐满了。');
    s.exhibit.push(id);
  }
  s.exhibitPrints[id]=copy.uid;
  return true;
}
function perform(s,action,args){
  if(action==='issue')return issue(s,args);
  if(action==='favorite')return toggle(s,'favorites',args.id);
  if(action==='exhibit')return exhibit(s,args);
  if(action==='wall'){
    assert(isWallAvailable(s,args.key),'展开这个隐藏专题，就能换上它的展墙。');
    s.wall=args.key;return args.key;
  }
  if(action==='trade'||action==='redeem')return exchange(s,args.id,action);
  if(action==='reorder'){
    const ids=args.ids;
    assert(Array.isArray(ids)&&ids.length===s.exhibit.length&&new Set(ids).size===ids.length&&ids.every(id=>s.exhibit.includes(id)),'展厅位置有误。');
    s.exhibit=ids.slice();return ids;
  }
  const o=s.orders[args.orderId];
  assert(o&&Object.hasOwn(s.orders,args.orderId),'这份包裹已经收好了，请回柜台看看。');
  if(action==='lid'){
    assert(o.phase==='lid','盒盖已经打开了。');o.phase='tray';return;
  }
  if(action==='pick'){
    const i=args.packIndex;
    assert(o.phase==='tray'&&integer(i)&&i<o.packs.length&&!o.packs[i].done,'这个卡包现在无法领取。');
    o.activePack=i;o.phase='sealed';return;
  }
  if(action==='tear'){
    assert(o.phase==='sealed','封口已经拆开了。');
    collectInsert(s.chirpPhotos,o.packs[o.activePack].chirpPhoto);
    o.phase='cards';return;
  }
  if(action==='flip'||action==='flipAll')return flip(s,o,action==='flip'?[args.index]:[0,1,2,3]);
  if(action==='packDone')return finishPack(s,o);
  throw Error('未知的邮局操作。');
}

const orderNumber=id=>typeof id==='string'&&/^FP-\d{6,16}$/.test(id)?Number(id.slice(3)):NaN;
const check=(valid)=>assert(valid,'这份文件的收藏或拆包记录不完整。');
function inspectSave(s){
  assert(isPlain(s)&&s.edition==='chirp-almanac','请选择从《团啾岁时记》朋友版导出的收藏存档。');
  check(s.version===1&&integer(s.copyCount)&&integer(s.issueCount)&&integer(s.stamps));
  check(isPlain(s.owned)&&isPlain(s.orders)&&isPlain(s.serials));
  check(['favorites','exhibit','gifts','completed'].every(k=>Array.isArray(s[k])));
  const validInsert=(id,count)=>Number.isInteger(id)&&id>=1&&id<=count;
  for(const [key,count] of [['chirpLetters',CHIRP_LETTER_COUNT],['chirpPhotos',CHIRP_PHOTO_COUNT]]){
    if(!Object.hasOwn(s,key))s[key]=[];
    const archive=s[key];
    check(Array.isArray(archive)&&archive.length<=count&&new Set(archive).size===archive.length
      &&archive.every(id=>validInsert(id,count)));
  }
  const legacyBook=!Object.hasOwn(s,'versionBook');
  if(legacyBook)s.versionBook={};
  check(isPlain(s.versionBook));
  for(const [id,entries] of Object.entries(s.versionBook)){
    check(regular(id)&&Array.isArray(s.owned[id])&&Array.isArray(entries)&&entries.length>0&&entries.length<=versions.length);
    check(new Set(entries).size===entries.length&&entries.every(version=>versions.includes(version)));
  }
  function checkSeen(c){
    if(legacyBook)rememberVersion(s,c);
    else check(s.versionBook[c.id]?.includes(c.dream??'original'));
  }
  for(const [id,n] of Object.entries(s.serials))check(regular(id)&&Object.hasOwn(RULES.limits,rarityOf(id))&&integer(n));
  const seenSerials=new Map(),inventoryUids=new Set(),packUids=new Set(),ownedByUid=new Map();
  const isOrder=id=>integer(orderNumber(id))&&orderNumber(id)>0&&orderNumber(id)<=s.issueCount;
  function checkPrint(c){
    check(isPlain(c)&&regular(c.id)&&typeof c.uid==='string'&&/^c[1-9]\d*$/.test(c.uid)&&Number(c.uid.slice(1))<=s.copyCount);
    check(c.parallel===null||RULES.parallels.includes(c.parallel));
    check(!Object.hasOwn(c,'dream')||DREAMS.includes(c.dream));
    check(c.slot===null||Number.isInteger(c.slot)&&c.slot>=1&&c.slot<=4);
    const limit=RULES.limits[rarityOf(c.id)];
    if(!limit){check(c.serial===null);return;}
    const ser=c.serial;
    check(isPlain(ser)&&ser.limit===limit&&integer(ser.edition)&&ser.edition>=1&&integer(ser.number)&&ser.number>=1&&ser.number<=limit);
    const offset=(ser.edition-1)*limit+ser.number;
    check(Number.isSafeInteger(offset)&&offset<=(s.serials[c.id]||0));
    const key=c.id+'/'+offset;
    check(!seenSerials.has(key)||seenSerials.get(key)===c.uid);
    seenSerials.set(key,c.uid);
  }
  for(const [id,copies] of Object.entries(s.owned)){
    check(validId(id)&&Array.isArray(copies)&&copies.length);
    for(const c of copies){
      check(isPlain(c)&&c.id===id&&validTime(c.at)&&sources.has(c.source)&&typeof c.isNew==='boolean'&&!inventoryUids.has(c.uid));
      if(regular(id)){
        checkPrint(c);
        checkSeen(c);
        if(c.source==='box'||c.source==='single')check(isOrder(c.order)&&c.slot!==null);
        else check(['trade','redeem'].includes(c.source)&&c.order===null&&c.slot===null);
      }else{
        check(c.uid===id&&c.serial===null&&c.parallel===null&&!Object.hasOwn(c,'dream')&&c.slot===null&&c.source==='complete');
      }
      inventoryUids.add(c.uid);ownedByUid.set(c.uid,c);
    }
  }
  for(const field of ['exhibit','favorites']){
    check(new Set(s[field]).size===s[field].length&&s[field].every(id=>validId(id)&&inventory(s,id).length));
  }
  check(s.exhibit.length<=RULES.exhibitSize);
  check(!Object.hasOwn(s,'wall')||isWallAvailable(s,s.wall));
  // Before individual prints could be framed, each design displayed its newest copy.
  if(!Object.hasOwn(s,'exhibitPrints'))s.exhibitPrints={};
  check(isPlain(s.exhibitPrints));
  for(const [id,uid] of Object.entries(s.exhibitPrints)){
    check(s.exhibit.includes(id)&&inventory(s,id).some(c=>c.uid===uid));
  }
  for(const id of s.exhibit)if(!Object.hasOwn(s.exhibitPrints,id))s.exhibitPrints[id]=inventory(s,id).at(-1).uid;
  check(new Set(s.completed).size===s.completed.length&&s.completed.every(validSeries));
  for(const series of SERIES)check(progress(s,series).complete===s.completed.includes(series)&&Boolean(inventory(s,series+'-complete').length)===s.completed.includes(series));
  function isGift(g){
    return isPlain(g)&&typeof g.id==='string'&&/^FP-\d{6,16}-G$/.test(g.id)&&isOrder(g.id.slice(0,-2))&&validSeries(g.series)&&validTime(g.at)&&giftNames[g.series].includes(g.name);
  }
  check(s.gifts.every(isGift));
  const giftIds=new Set(s.gifts.map(g=>g.id));
  check(giftIds.size===s.gifts.length);
  for(const [id,o] of Object.entries(s.orders)){
    check(isPlain(o)&&o.id===id&&isOrder(id)&&validSeries(o.series)&&validTime(o.created)&&['box','single'].includes(o.type));
    check(o.season===0||chapterPools.has(o.season));
    check(!Object.hasOwn(o,'mood')||o.type==='single'&&DREAMS.includes(o.mood));
    check(['lid','tray','sealed','cards','summary','done'].includes(o.phase)&&Array.isArray(o.packs)&&o.packs.length===(o.type==='box'?RULES.packsPerBox:1));
    check(o.boxGift===null||(o.type==='box'&&giftNames[o.series].includes(o.boxGift)));
    const active=['sealed','cards','summary'].includes(o.phase);
    check(active?integer(o.activePack)&&o.activePack<o.packs.length:o.activePack===null);
    check(o.type==='box'||!['lid','tray'].includes(o.phase));
    let numbered=0;
    for(const [i,p] of o.packs.entries()){
      check(isPlain(p)&&Array.isArray(p.cards)&&p.cards.length===4&&Array.isArray(p.flipped)&&p.flipped.length===4&&p.flipped.every(x=>typeof x==='boolean'));
      check(typeof p.done==='boolean'&&typeof p.stamp==='boolean');
      check(p.chirpPhoto===0||validInsert(p.chirpPhoto,CHIRP_PHOTO_COUNT));
      check(p.chirpLetter===0||validInsert(p.chirpLetter,CHIRP_LETTER_COUNT));
      const torn=p.done||i===o.activePack&&['cards','summary'].includes(o.phase);
      if(p.chirpPhoto && torn)check(s.chirpPhotos.includes(p.chirpPhoto));
      if(p.chirpLetter && p.flipped.every(Boolean))check(s.chirpLetters.includes(p.chirpLetter));
      for(const [j,c] of p.cards.entries()){
        checkPrint(c);
        const rank=rarityOf(c.id);check(regularIds[c.id].series===o.series&&c.slot===j+1&&!packUids.has(c.uid));
        check(j<2?rank==='N':j===2?['R','SR'].includes(rank):true);
        if(c.serial)numbered++;
        check(p.flipped[j]?typeof c.isNew==='boolean':c.isNew===null);
        if(p.flipped[j])checkSeen(c);
        const held=ownedByUid.get(c.uid);
        if(held)check(p.flipped[j]&&held.order===id&&held.id===c.id&&held.slot===c.slot&&held.parallel===c.parallel&&held.dream===c.dream&&held.serial?.edition===c.serial?.edition&&held.serial?.number===c.serial?.number);
        packUids.add(c.uid);
      }
      if(p.done){
        check(i!==o.activePack&&p.flipped.every(Boolean)&&isPlain(p.reward)&&p.reward.stamp===Number(p.stamp)&&typeof p.reward.finished==='boolean');
        const {gift}=p.reward;
        check(p.reward.finished&&o.boxGift?isGift(gift)&&giftIds.has(gift.id)&&gift.id===id+'-G':gift===null);
      }else{
        check(p.reward===null);
        if(i!==o.activePack||o.phase==='sealed')check(!p.flipped.some(Boolean));
        if(i===o.activePack)check(p.flipped.every(Boolean)===(o.phase==='summary'));
      }
    }
    if(o.type==='box')check(numbered>=2&&numbered<=6);
    check(o.packs.every(p=>p.done)===(o.phase==='done'));
    if(o.phase==='lid')check(!o.packs.some(p=>p.done));
    check(o.packs.filter(p=>p.reward?.finished).length===Number(o.phase==='done'));
  }
  return s;
}
export function validateSave(input){
  if(typeof input==='string'){
    assert(input.length<=50_000_000,'存档文件太大，无法读取。');
    try { input=JSON.parse(input); } catch { throw Error('请选择《团啾岁时记》朋友版导出的 JSON 存档。'); }
  }
  return inspectSave(input);
}
export const exportGame=state=>JSON.stringify(state);

// Compact disk-only tuples keep the album small. Export remains ordinary JSON.
function encode(s){
  const owned={};
  for(const [id,copies] of Object.entries(s.owned)){
    owned[id]=copies.map(c=>{
      const row=[c.uid,c.serial?.edition||0,c.serial?.number||0,c.parallel,c.at,c.source,c.slot,Number(c.isNew),c.order||null];
      if(c.dream)row.push(c.dream);
      return row;
    });
  }
  return JSON.stringify({...s,owned,encoding:'album-v1'});
}
function decode(raw){
  const s=JSON.parse(raw);
  if(s.encoding==='album-v1'){
    const held={};
    for(const [id,list] of Object.entries(s.owned)){
      check(validId(id)&&Array.isArray(list));
      held[id]=list.map(([uid,edition,number,parallel,at,source,slot,isNew,order,dream])=>{
        const card={id,uid,serial:edition?{edition,number,limit:RULES.limits[rarityOf(id)]}:null,parallel,at,source,slot,isNew:!!isNew,order};
        if(dream!==undefined)card.dream=dream;
        return card;
      });
    }
    s.owned=held;delete s.encoding;
  }
  return inspectSave(s);
}
let initial=null;
export function loadGame(){
  let raw;
  try{raw=globalThis.localStorage.getItem(STORE);}catch{
    return structuredClone(initial??=blank());
  }
  if(!raw)return structuredClone(initial??=blank());
  try{return decode(raw);}catch{throw Error('当前存档无法读取，可以从之前导出的 JSON 恢复。');}
}
export async function act(action,args={}){
  const execute=()=>{
    const s=action==='import'?validateSave(args.json):loadGame();
    // loadGame already checked any existing save before the early return.
    if(action==='init'){
      let exists=false;
      try { exists=globalThis.localStorage.getItem(STORE)!==null; } catch {}
      if(exists)return {state:s,result:false};
    }
    const result=action==='import'||action==='init'?true:perform(s,action,args);
    try{globalThis.localStorage.setItem(STORE,encode(s));}
    catch{throw Error('这次操作尚未保存。请检查浏览器存储空间或导出备份。');}
    return {state:s,result};
  };
  if(globalThis.navigator?.locks?.request)return navigator.locks.request(STORE,execute);
  return execute();
}
export const STORAGE_KEY=STORE;
