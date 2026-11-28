import { CARDS } from './catalog.mjs';

// A collected group gives the owner a new backdrop for their exhibition.
const themes = [
  {key:'window',name:'隔着窗户打招呼',wall:'蜂蜜色窗格',hint:'循着爪痕，找三位在窗边停过的小客人。',ids:['chirp-02','chirp-38','chirp-63']},
  {key:'sleep',name:'安静的一小会儿',wall:'杏茶绒毯',hint:'有吊床、月牙和一本慢慢读的书。',ids:['chirp-31','chirp-36','chirp-81']},
  {key:'rain',name:'雨天的回声',wall:'雨水玻璃',hint:'树下的伞、装进罐子的梅雨，还有核桃壳上的声音。',ids:['chirp-09','chirp-22','chirp-93']},
  {key:'moon',name:'把月光分一分',wall:'贝母月室',hint:'池塘里有一弯，饼上有一枚，杯沿也藏了一点。',ids:['chirp-82','chirp-68','chirp-88']},
  {key:'flower',name:'花朝寄来的信',wall:'雏菊压花纸',hint:'三位小鸟，一位等花瓣落下，一位给花枝系带，一位把花戴在头顶。',ids:['chirp-01','chirp-70','chirp-79']},
  {key:'snow',name:'围巾上的初雪',wall:'霜花窗纸',hint:'雪上的围巾、冰上的邮路，还有雪中亮着灯的末班车。',ids:['chirp-49','chirp-52','chirp-95']},
];
const owns = (state,id) => Boolean(state?.owned?.[id]?.length);
const progress = (state,ids) => ids.filter(id => owns(state,id)).length;
const unlocked = (state,t) => t.ids.every(id => owns(state,id));

export function discoveredThemes(before,after) {
  return themes.filter(t=>unlocked(after,t)&&!unlocked(before,t));
}
function selectedWall(state) {
  return themes.find(t=>t.key===state?.wall && unlocked(state,t)) || null;
}
export function activeWall(state) { const theme=selectedWall(state); return theme?'fp-wall-'+theme.key:''; }
export function isWallAvailable(state,key) { return key==='original'||themes.some(t=>t.key===key&&unlocked(state,t)); }
export function wallPicker(state) {
  const available=themes.filter(t=>unlocked(state,t));
  if(!available.length)return '';
  const selected=selectedWall(state)?.key||'original';
  return '<div class="fp-wall-picker" aria-label="选择展墙"><b>展墙</b>'+
    [{key:'original',wall:'原色展墙'},...available].map(t=>'<button data-a="wall" data-id="'+t.key+'" aria-pressed="'+(selected===t.key)+'"><i class="fp-swatch fp-wall-'+t.key+'"></i>'+t.wall+'</button>').join('')+'</div>';
}
function themePanel(state) {
  const count=themes.filter(t=>unlocked(state,t)).length;
  const rows=themes.map(t=>{
    const n=progress(state,t.ids);
    if(n<t.ids.length)return '<li class="fp-theme-locked"><span>'+t.hint+'</span><small>'+n+' / '+t.ids.length+' 条线索</small></li>';
    return '<li><strong>'+t.name+'</strong><small>已解锁展墙 · '+t.wall+'</small><span>'+t.ids.map(id=>CARDS[id].name).join('、')+'</span></li>';
  }).join('');
  return '<details class="fp-hidden-themes"><summary>隐藏专题 <b>'+count+' / '+themes.length+' 个</b></summary><ul>'+rows+'</ul></details>';
}
export function storyPanel(state) { return themePanel(state); }
