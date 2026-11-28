import { photoArchive } from './chirp-photos.mjs';
import {CHIRP_CHAPTERS} from './chirp-rules.mjs';

// Kept in postcard order; a saved letter number always refers to the same text.
const letters=[
  ['桃枝上','一张歪歪的拓印','长尾山雀','我想给你寄朵桃花，落款时尾巴蘸进了印泥。你翻到背面，那条歪线就是我的签名。'],
  ['屋檐下','雨给我的回信','家燕','我在泥窝门口摆了只空杯。春雨滴了半天，攒够了我洗一只脚。另一只明天再洗。'],
  ['橘子窗台','分你一半','虎皮鹦鹉','我把橘子最鼓的一瓣留给你。刚刚没忍住，先在边边啄了一个小窝。你拿的时候别让汁跑掉呀。'],
  ['荷叶背面','绿伞借条','翠鸟','午后那阵雨来得急，我借了一片荷叶。还给池塘的时候顺手一抖，三颗水珠先我一步跳了下去。'],
  ['瓜摊边','西瓜籽小船','文鸟','我把最弯的一粒西瓜籽放进洗果盆，吹了好久才靠岸。乘客是一粒盐，现在已经找不到了。'],
  ['夏夜阳台','萤火来坐过','白鹡鸰','我给晚回家的朋友留了个凳子。一只萤火虫先坐了上去。后来我们三个都坐在地板上。'],
  ['桂树梢','香气怎么封口','绣眼鸟','我把桂花夹在信纸里，压了四个角。写到这里才发现，爪尖比信还香。你凑近一点。'],
  ['面包房','栗子要出炉了','戴菊','我跟一只栗子挨着烤炉坐了一会儿。它先啪地笑开了口，我吓掉了头顶那根羽毛。'],
  ['枫叶信箱','最后一片书签','太平鸟','我拿红叶夹住昨天读到的那页，今早书里多了一点阳光。那一页我又读了一遍。'],
  ['雪地长椅','一行小脚印','北长尾山雀','我从长椅这头跳到那头，又倒着跳回来。雪上像来了两位客人。其实两位都挺想你。'],
  ['炉火旁','今日值夜','灰林鸮','轮到我守着煨梨的小炉子。梨皮轻轻皱了一下，我听见了。你先睡，甜的那半个我给你留着。'],
  ['腊月厨房','圆子滚远了','麻雀','我用翅尖搓圆子，最圆的一颗一路滚到了门槛。大家追着它笑。我把这一阵笑也包进了信里。']
];
export const letterCount=letters.length;
const seasonNames=['春','夏','秋','冬'];
const chipClass=id=>'chirp-ink-'+(1+Math.floor((id-1)/3));
const pad=value=>String(value).padStart(2,'0');

export function chirpEnvelope(id,archive=false){
  const entry=letters[id-1];
  if(!entry)return '';
  const [place,title,sender,body]=entry;
  return '<details class="chirp-envelope '+chipClass(id)+'"><summary><span class="chirp-env-fold" aria-hidden="true"><i></i></span><span><small>'+seasonNames[Math.floor((id-1)/3)]+'笺 · '+pad(id)+'</small><b>'+(archive?title:'卡片间滑出一封折叠的小信')+'</b></span><span class="chirp-env-action"><i>拆信</i><em>收起</em></span></summary>'+
    '<article class="chirp-letterpaper"><div class="chirp-mailmark"><span>'+place+'</span><small>团啾邮班 · '+pad(id)+'</small></div><h3>'+title+'</h3><p>'+body+'</p><footer>你的朋友，'+sender+'</footer></article></details>';
}

function archivePanel(st,opened) {
  const known=st.chirpLetters||[];
  const pending=letterCount-known.length;
  return '<details class="chirp-mailarchive"'+(opened?' open':'')+'><summary><strong>四季信匣</strong><span>'+known.length+' / '+letterCount+' 封</span></summary>'+
    (known.length?'<div class="chirp-archive-list">'+known.map(id=>chirpEnvelope(id,true)).join('')+'</div>':'')+
    (pending?'<p>'+(!known.length?'偶尔会有一封小信夹在四张卡之间，拆完那包就能在这里重读。':'还有 '+pending+' 封信在路上。')+'</p>':'<p>十二封都到了。随时回来，选一封慢慢读。</p>')+'</details>';
}
const chapterMarks = ['春','夏','秋','冬','节','梦'];

export function chirpAlbumPanel(st,selected,openLetters) {
  const chapter=CHIRP_CHAPTERS.find(ch=>ch.id===selected);
  const tabs=CHIRP_CHAPTERS.map(({id,name,ids})=>{
    const n=ids.filter(key=>st.owned?.[key]?.length).length;
    return `<button type="button" class="chirp-leaf-tab chirp-ink-${id}" data-a="chirp-chapter" data-id="${id}" aria-pressed="${id===selected}"><i aria-hidden="true">${chapterMarks[id-1]}</i><span><b>${name}</b><small>${n===ids.length?'已集齐':n+' / '+ids.length+' 款'}</small></span></button>`;
  }).join('');
  return `<section class="chirp-album-panel" aria-label="团啾岁时记分册"><header><h3>团啾分册</h3><a href="#chirp">回团啾邮班 ↗</a></header><div class="chirp-leaf-tabs">${tabs}</div>
    <div class="chirp-album-tools"><button data-a="chirp-chapter" data-id="0" aria-pressed="${!chapter}">全册 96 款</button>
    ${chapter?'<button data-action="issue" data-series="chirp" data-type="single" data-season="'+chapter.id+'">拆一包「'+chapter.name+'」 ↗</button>':''}</div>
    ${archivePanel(st,openLetters)}${photoArchive(st.chirpPhotos||[])}</section>`;
}
