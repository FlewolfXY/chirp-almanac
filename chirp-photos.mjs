import { STORAGE_KEY } from './engine.mjs';
const photographs=[
  ['橘瓣合影','窗台上','它把橘子推到朋友面前。桌面倒映出两张脸，和橘子上两枚小小的喙印。'],
  ['躲雨的第三位','荷塘边','它们挤在一把荷叶伞底下，数了半天。怎么照片里有三双眼睛？'],
  ['奶油胡子','草莓茶摊','谁偷吃了蛋糕上的奶油？两只小鸟都笑得闭上了眼。'],
  ['杯底的流星','星图下面','快门按下去时，猫头鹰的杯子里落了一颗星。喜鹊刚好看见。'],
  ['番薯熟了','枫树院子','炉上的热气也变成了两只小鸟。它们一张嘴，仿佛也想分一口。'],
  ['有人抄近道','雪后小坡','一串脚印，两串脚印。第三串的主人收起脚，用肚皮滑进了镜头。'],
];
const filmKey=STORAGE_KEY+'/photo-sleeves';
const sleeves = new Map();
try {
  const saved=JSON.parse(sessionStorage.getItem(filmKey)||'[]');
  if(Array.isArray(saved))for(const entry of saved.slice(-100)){
    if(Array.isArray(entry)&&typeof entry[0]==='string'&&typeof entry[1]==='boolean')sleeves.set(entry[0],entry[1]);
  }
} catch {}
function rememberSleeve(key,open){
  sleeves.delete(key);
  sleeves.set(key,open);
  if(sleeves.size>100)sleeves.delete(sleeves.keys().next().value);
  try {sessionStorage.setItem(filmKey,JSON.stringify([...sleeves]));} catch {}
}
const pad = id => String(id).padStart(2,'0');
const art = id => './art/chirp/photo-'+id+'.webp';
function print(id){
  const [name,place,story]=photographs[id-1];
  return '<figure class="cp-print"><div class="cp-film"><img src="'+art(id)+'" alt="'+name+'，'+story+'"></div><figcaption><span>'+place+'</span><b>'+name+'</b><small>松果照相馆　'+pad(id)+'</small></figcaption></figure>';
}
export function photoBooth(id,order,index){
  if(!photographs[id-1])return '';
  const key=order+'/'+index+'/'+id, opened=sleeves.get(key)===true;
  return '<aside class="cp-booth" data-developed="'+opened+'" aria-label="随包偶遇的松果照相馆"><div class="cp-strip"><i class="cp-camera" aria-hidden="true"><b></b></i><div><small>松果照相馆</small><strong>咔嚓。谁挤进了镜头？</strong></div><button type="button" data-photo-develop="'+key+'" aria-expanded="'+opened+'">'+(opened?'收起相纸':sleeves.has(key)?'再看合照':'抽出相纸')+'</button></div><div class="cp-pocket"'+(opened?'':' hidden')+'>'+print(id)+'<p>'+photographs[id-1][2]+'</p><small>这张合照已贴进团啾收藏册。</small></div></aside>';
}
export function photoArchive(ids){
  return '<details class="cp-archive"><summary><b>松果照相簿</b><span>'+ids.length+' / '+photographs.length+' 张</span></summary>'+
    (ids.length?'<div class="cp-prints">'+ids.map(id=>'<button type="button" data-photo-inspect="'+id+'" aria-label="放大合照「'+photographs[id-1][0]+'」">'+print(id)+'</button>').join('')+'</div>':'<p>卡包里偶尔会传来快门声。第一张合照的位置已经留好了。</p>')+'</details>';
}
export function bindPhotoBooth(root,onShutter){
  let dialog;
  root.addEventListener('click',event=>{
    const pull=event.target.closest('[data-photo-develop]');
    if(pull){
      const booth=pull.closest('.cp-booth'), pocket=booth.querySelector('.cp-pocket');
      const open=pocket.hidden;
      pocket.hidden=!open;
      booth.dataset.developed=String(open);
      pull.setAttribute('aria-expanded',String(open));
      pull.textContent=open?'收起相纸':'再看合照';
      const key=pull.dataset.photoDevelop;
      if(open&&!sleeves.has(key))onShutter?.();
      rememberSleeve(key,open);
      return;
    }
    const target=event.target.closest('[data-photo-inspect]');
    if(!target)return;
    const id=Number(target.dataset.photoInspect);
    if(!photographs[id-1])return;
    if(!dialog){
      dialog=document.createElement('dialog');
      dialog.className='cp-lightbox';
      dialog.setAttribute('aria-label','松果照相馆 · 合照');
      document.body.append(dialog);
      dialog.addEventListener('click',e=>{if(e.target===dialog||e.target.closest('[data-cp-close]'))dialog.close()});
    }
    dialog.innerHTML='<div class="cp-paper"><button type="button" data-cp-close aria-label="收起合照" autofocus>×</button>'+print(id)+'<p>'+photographs[id-1][2]+'</p></div>';
    dialog.showModal();
  });
}
