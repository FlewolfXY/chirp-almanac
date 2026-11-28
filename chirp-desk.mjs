import {CHIRP_CHAPTERS, CHIRP_CHAPTER_BIAS, CHIRP_LETTER_CHANCE, CHIRP_PHOTO_CHANCE} from './chirp-rules.mjs';

const book = {
  key:'all', name:'随风寄来', ink:'#455748', paper:'#ecead9',
  line:'小邮差推来一封信。凑近点，里面好像有啾啾声。',
  caption:'邮局开窗了',
};
const chapters = [
  {ink:'#556c43', paper:'#e6ebd3', line:'翻过这一页，春泥里已经冒出了第一撮嫩芽。'},
  {ink:'#416968', paper:'#deede5', line:'窗外的蝉醒了，冰块在玻璃杯里轻轻碰响。'},
  {ink:'#8a5338', paper:'#f2e2c9', line:'刚出炉的栗子很烫，先放在翅膀边晾一晾。'},
  {ink:'#526879', paper:'#dfe8ed', line:'把冰凉的小爪子收进绒毛里，等炉火暖起来。'},
  {ink:'#915456', paper:'#f2deda', line:'天还亮着，街上的第一盏花灯已经点起来了。'},
  {ink:'#6c5a7f', paper:'#e7e1ec', line:'枕头底下藏着一扇窗，月亮探进来半张脸。'},
];
const shortTitle = ['春日','盛夏','金秋','暖冬','灯会','奇梦'];
const labels = ['SPRING','SUMMER','AUTUMN','WINTER','FESTIVAL','DREAM'];
const artDir = './art/chirp/';
const heroArt = artDir+'window.webp';
const pad = number => String(number).padStart(2,'0');
const chapterById = id => CHIRP_CHAPTERS.find(chapter=>chapter.id===id);
const chapterArt = chapter => artDir+chapter.ids[0].split('-')[1]+'.webp';
const choiceCount = (state,chapter) => chapter.ids.filter(id=>state.owned?.[id]?.length).length;

function choice(chapter,state) {
  const index=chapter.id-1;
  const count=choiceCount(state,chapter);
  return `<label class="cj-tab" style="--ct:${chapters[index].ink};--cp:${chapters[index].paper}">
    <input type="radio" name="chirp-chapter" value="${chapter.id}" aria-label="${chapter.name}，已藏 ${count} / 16 款">
    <span class="cj-tab-face"><img src="${chapterArt(chapter)}" alt=""><span><b>${shortTitle[index]}</b><small>${count} / 16</small></span></span>
  </label>`;
}

function unfinished(state) {
  const orders=Object.values(state.orders||{}).filter(o=>o.series==='chirp'&&o.phase!=='done').reverse();
  if(!orders.length)return '';
  return `<section class="cj-pending"><h2>上次拆到这里</h2><div class="open-list">${orders.map(o=>{
    const chapter=chapterById(o.season);
    const left=o.type==='box'?'余 '+o.packs.filter(p=>!p.done).length+' 包':'单包';
    return '<button data-action="resume" data-order="'+o.id+'"><b>'+ (chapter?.name||book.name)+'</b>'+left+' · '+o.id+' ↗</button>';
  }).join('')}</div></section>`;
}

export function chirpDesk(state) {
  const owned=CHIRP_CHAPTERS.reduce((n,ch)=>n+choiceCount(state,ch),0);
  return `<div class="wrap cj-desk">
    <nav class="cj-breadcrumb" aria-label="系列导航"><span>六章 · 96 幅小鸟插画</span><a href="#album/chirp">我的团啾收藏册 <span>${owned} / 96</span> ↗</a></nav>
    <section class="cj-book">
      <figure class="cj-plate" data-chirp-plate>
        <img src="${heroArt}" class="cj-cover-picture" alt="戴红帽的黄绿虎皮鹦鹉把信递给长尾山雀，头顶的樱花开了">
        <div class="cj-print" data-chirp-print hidden><img alt="" data-chirp-art><span aria-hidden="true" data-chirp-imprint></span></div>
        <figcaption data-chirp-caption>${book.caption}</figcaption>
      </figure>
      <div class="cj-flyleaf"><header class="cj-heading"><small>羽毛邮局 <span>／</span> 鸟信绘本</small>
        <h1>团啾岁时记</h1><p lang="en">The Little Birds’ Almanac</p>
      </header>
      <fieldset class="cj-select">
        <legend>今天想拆哪一章？</legend>
        <label class="cj-wind"><input name="chirp-chapter" type="radio" value="0" checked><span>随风寄来</span></label>
        <div class="cj-tabs">${CHIRP_CHAPTERS.map(ch=>choice(ch,state)).join('')}</div>
      </fieldset>
      <div class="cj-issue" data-chirp-issue>
        <div class="cj-message" aria-live="polite" aria-atomic="true"><b data-chirp-name>${book.name}</b><span data-chirp-line>${book.line}</span></div>
        <div class="cj-actions"><button class="primary cj-single" data-action="issue" data-series="chirp" data-type="single" data-season="0">拆一包 <span>4 张</span><i aria-hidden="true">↗</i></button><button class="plain cj-box" data-action="issue" data-series="chirp" data-type="box" data-season="0">领整盒 <span>10 包</span></button></div>
      </div></div>
    </section>
    ${unfinished(state)}
    <details class="cj-colophon"><summary>关于这套卡与随包来信</summary>
      <p>全套六章，每章 16 幅插画。选一章时，每张有 ${Math.round(CHIRP_CHAPTER_BIAS*100)}% 的机会从这一章抽同档卡，其余机会在六章中随机抽。「随风寄来」会在六章的同档卡里随机抽取。</p>
      <p>每包有 ${Math.round(CHIRP_LETTER_CHANCE*100)}% 的机会夹着一封手写信。另有 ${Math.round(CHIRP_PHOTO_CHANCE*100)}% 的机会遇见松果照相馆，抽出相纸就会显影。信与合照都收在团啾收藏册。集齐 96 款，还有一张完套纪念画。</p>
    </details></div>`;
}

export function bindChirpDesk(root) {
  const desk=root.querySelector('.cj-desk');
  if(!desk)return;
  const write=(selector,value)=>{desk.querySelector(selector).textContent=value};
  const print=desk.querySelector('[data-chirp-print]'), art=desk.querySelector('[data-chirp-art]');
  desk.querySelector('.cj-select').onchange=event=>{
    const input=event.target;
    if(input.name!=='chirp-chapter'||!input.checked)return;
    const id=Number(input.value), chapter=chapterById(id), mood=chapter?chapters[id-1]:book;
    const name=chapter?.name||book.name;
    desk.style.setProperty('--cj-ink',mood.ink);
    desk.style.setProperty('--cj-tint',mood.paper);
    desk.querySelector('.cj-plate').classList.toggle('has-print',!!chapter);
    print.hidden=!chapter;
    if(chapter){
      art.src=chapterArt(chapter);
      art.alt=name+'篇首插画';
      write('[data-chirp-imprint]',labels[id-1]+'  ·  '+pad(id));
    }
    write('[data-chirp-caption]',chapter?name+' · 篇首插画':book.caption);
    write('[data-chirp-name]',name);
    write('[data-chirp-line]',mood.line);
    for(const button of desk.querySelectorAll('[data-chirp-issue] button'))button.dataset.season=String(id);
  };
}
