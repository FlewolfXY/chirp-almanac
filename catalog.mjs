import { CHIRP_CARDS } from './chirp-data.mjs';
import { chapterOf, chirpRank } from './chirp-rules.mjs';
export const SERIES={
  chirp:{id:'chirp',name:'团啾岁时记',en:'The Little Birds’ Almanac',number:'05',color:'#917146',paper:'#f7e7c8',motif:'啾',cover:9,blurb:'把九十六个毛绒绒的日子，夹进四季的小书。'},
};
export const CARDS={};

const chirpCrafts = [
  ['雏菊棉纸','嫩芽描金','雨滴透片','压花书签'],
  ['莲叶纹纸','金砂丝印','汽水珠光','流萤夜光'],
  ['秋叶拓印','栗壳铜箔','琥珀透片','桂花压纹'],
  ['雪绒棉纸','银箔细线','冰晶透窗','霜花浮雕'],
  ['灯笼压纹','剪纸金边','烟花碎箔','彩灯珠光'],
  ['星尘棉纸','微光银线','月色透片','流星幻彩'],
];
CHIRP_CARDS.forEach(({title:name,note:story,species:subject},i)=>{
  const no=String(i+1).padStart(2,'0'), id='chirp-'+no;
  const chapter=chapterOf(id), rarity=chirpRank(id);
  CARDS[id]={id,name,story,subject,series:'chirp',no,chapter:chapter.id,season:chapter.id,rarity,slot:chapter.name,
    craft:rarity==='SECRET'?'星砂透雕':chirpCrafts[chapter.id-1][i%4],image:'./art/chirp/'+no+'.webp'};
});
CARDS['chirp-complete']={id:'chirp-complete',name:'团啾岁时记 · 一年好梦',series:'chirp',no:'EX',
  story:'把最后一页翻过去，四季的小鸟又聚到了一起。它们在中间挪出一小块暖和的位置，刚好留给翻书的人。',
  subject:'四季的团啾',slot:'完套纪念',rarity:'GIFT',craft:'四季套色烫箔',image:'./art/chirp/complete.webp'};
