import {birds,places,localIDs,count,homes} from './data.js'
import {portrait} from './motion.js'
import {drawBird} from './birds.js'
import {settings,photos,ready,star,remove,write,seenCount} from './store.js'
import {icon} from './icons.js'
const clean=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const pad=v=>String(v).padStart(2,'0')
function date(time,clock=false){
  const d=new Date(time)
  return [d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('.')+(clock?'  '+pad(d.getHours())+':'+pad(d.getMinutes()):'')
}
const place=id=>places.find(p=>p.id===id)
const label=p=>birds[p.bird]?.name||place(p.place)?.name
const locCount=p=>localIDs(p).filter(id=>settings.seen[id]?.where.includes(p.id)).length
function illustration(c,id){
  const b=portrait(id),d=b.d
  const w=c.width,h=c.height
  const ctx=c.getContext('2d')
  const tall=d.kind==='heron'||d.kind==='shore'
  const axis=({longtail:-24,wagtail:-20,bulbul:-12,king:14,scops:0,owlet:0,mallard:8,moor:7})[id]??(tall?17:-9)
  const scale=Math.min(w*.84/Math.max(d.span,118),h*.87/(d.height+7))
  ctx.translate(w*.5-axis*scale,h*.5+(d.height*.47)*scale)
  ctx.scale(scale,scale)
  if(d.kind==='duck'){
    ctx.beginPath();ctx.rect(-120,-140,240,142);ctx.clip()
  }
  drawBird(ctx,b)
}
function sketch(id,seen=true){
  return `<canvas class="drawing ${seen?'':'unknown'}" width="434" height="270" data-bird="${id}" aria-hidden="true"></canvas>`
}
const itemPicture=p=>`<button class="snap" data-do="image" data-id="${p.id}"><img loading="lazy" src="${p.url}" alt="${label(p)}"><span>${p.star?icon('star'):''}${p.action}</span></button>`
const instructions=[
  ['walk','在湖边散步','按住画面左右拖动，点两侧的地名换一段路。左上角有地图，脚印会带你沿路慢慢走。'],
  ['hear','听听在哪里','轻点「循声」，镜头会移向一位鸟友。金色声圈提示它的位置。再点一次，换个方向听。'],
  ['focus','看清一只鸟','轻点小鸟就能跟随它。也可以举起望远镜，拖动取景，双指或滚轮调倍率。看清后，手记会自动记下它。'],
  ['camera','等一个动作','动作会变，稍微多看一会儿。按快门收藏这一瞬，手记里可以加星，也可以保存照片。'],
  ['invite','约在湖边','打开地图，点「邀请朋友来这里」复制地点链接。朋友打开就能从这片风景开始散步。也可以长按邀请链接分享。每个人都有自己的手记。']
]
export function bindJournal({go,sound,active,review,onClose}){
  const dialog=document.querySelector('#sheet')
  let current='book',tab='list',filter='all',source='book',lastID='',route=[]
  const btn=(action,html,cls='pill',attrs='')=>`<button class="${cls}" data-do="${action}" ${attrs}>${html}</button>`
  const warn=msg=>{const target=dialog.querySelector('.note');if(target)target.textContent=msg}
  function shell(type,title,content){
    current=type
    dialog.dataset.type=type
    dialog.innerHTML=`<div class="sheetbar">${route.length?btn('back',icon('book')+'返回','back'):''}<h2 tabindex="-1" id="heading">${title}</h2>
       ${btn('exit',icon('close'),'x','aria-label="关闭"')}</div>
      <div class="paper">${content}<div class="note" role="status"></div></div>`
    if(!dialog.open)dialog.showModal()
    dialog.scrollTop=0
    for(const canvas of dialog.querySelectorAll('[data-bird]'))illustration(canvas,canvas.dataset.bird)
    dialog.querySelector('#heading').focus({preventScroll:true})
  }
  function map(){
    const here=active()
    const pins=places.map(p=>btn('travel',`<strong>${p.name}</strong><small>${p===here?'所在处 · ':''}${locCount(p)}/${localIDs(p).length}</small>`,
      'map-pin'+(p===here?' here':''),`style="left:${p.pin[0]}%;top:${p.pin[1]}%" data-id="${p.id}"`)).join('')
    shell('map','栖羽湖地图',`<div class="atlas"><img src="./art/map.webp" alt="湖畔、石桥、秋林、海湾与月夜的林间小屋">${pins}</div>
      <div class="mapfoot"><b>${icon('pin')}${here.name} · ${here.time}</b><p>${here.cue}</p>
      <div class="invite-row">${btn('invite',icon('invite')+'邀请朋友来这里')}<span role="status" class="invite-status"></span></div>
      <input class="invite-url" aria-label="地点链接" readonly hidden></div>`)
  }
  function help(){
    shell('help','观鸟指南',`<div class="rules">${instructions.map(([i,h,d])=>`<section>${icon(i)}<div><h3>${h}</h3><p>${d}</p></div></section>`).join('')}</div>
      <p class="fine">电脑可用方向键移动，空格键举起或放下望远镜，C 键拍照，M 键打开地图，Esc 返回。<br>手记和照片留在当前浏览器里。鸟鸣与环境声为合成音效。</p>`)
  }
  function list(){
    const menu=`<div class="tabs">${[['list','鸟类图鉴'],['pics','我的照片'],['stars','星标']].map(([id,s])=>btn('tab',s,'',`data-id="${id}" aria-pressed="${tab===id}"`)).join('')}</div>`
    let body=''
    if(tab==='list'){
      const known=settings.seen
      const order=Object.keys(birds).filter(id=>filter==='all'||homes(id).includes(place(filter)))
      const options=`<div class="filters">${[{id:'all',name:'全部'},...places].map(p=>btn('filter',p.name,'',`data-id="${p.id}" aria-pressed="${p.id===filter}"`)).join('')}</div>`
      const grid=order.map(id=>{
        const d=birds[id],found=known[id]
        return btn('species',sketch(id,found!=null)+`<b>${found?d.name:homes(id)[0].name}</b><small>${found?'动作 '+found.acts.length+' / 3':'查看线索'}</small>`,'specimen'+(found?' seen':''),`data-id="${id}"`)
      }).join('')
      body=options+`<div class="species">${grid}</div>`
    }else{
      const items=photos.filter(item=>tab==='pics'||item.star)
      body=items.length?`<div class="gallery">${items.map(itemPicture).join('')}</div>`:
        `<div class="empty">${icon(tab==='pics'?'camera':'star')}<h3>${tab==='pics'?'等你带回第一张照片':'把喜欢的瞬间留在这里'}</h3>
        <p>${tab==='pics'?'举起望远镜，等它动一动，再按快门。':'打开一张照片，点一下星星。'}</p>${btn(tab==='pics'?'exit':'pics',tab==='pics'?'去观鸟':'看看照片')} </div>`
    }
    shell('book',`观鸟手记 <small>${seenCount()} / ${count}</small>`,menu+body)
  }
  function entry(id){
    lastID=id
    const d=birds[id],found=settings.seen[id],home=homes(id)
    const image=`<div class="plate">${sketch(id,!!found)}${found?`<i>${d.latin}</i>`:''}</div>`
    const links=home.map(p=>btn('travel',icon(found?.where.includes(p.id)?'check':'pin')+p.name,'pill',`data-id="${p.id}" data-seek="${id}"`)).join('')
    if(!found){
      const clue=d.note.split(/[。，！]/)[0]+'。'
      shell('entry','还没见过的鸟',image+`<p class="prose">${clue}听听它的声音，再到常去的地方找找看。</p>
        <div class="row">${btn('voice',icon('hear')+'听一声')}${links}</div>`)
      return
    }
    const gestures=d.acts.map((s,i)=>`<span class="act ${found.acts.includes(i)?'marked':''}">${found.acts.includes(i)?icon('check'):''}${s}</span>`).join('')
    const pics=photos.filter(p=>p.bird===id)
    shell('entry',d.name,image+`<div class="meta">初见于${place(found.place)?.name}　${date(found.date)}</div>
      <p class="prose">${d.note}</p><div class="gestures">${gestures}</div>
      <div class="row">${btn('voice',icon('hear')+'听一声')}${links}</div>
      <label class="memo">我的观察<textarea maxlength="200" rows="2" placeholder="在这里记下它的一件小事…" id="memo">${clean(found.memo)}</textarea></label>
      ${pics.length?`<div class="gallery">${pics.map(itemPicture).join('')}</div>`:''}`)
  }
  function photo(id){
    const p=photos.find(item=>item.id===id)
    if(!p){list();return}
    lastID=id
    shell('photo','湖畔留影',`<figure class="printed"><img src="${p.url}" alt="${label(p)} · ${p.action}">
      <figcaption><b>${label(p)} · ${p.action}</b><small>栖羽湖 · ${place(p.place).name}　${date(p.time,true)}</small></figcaption></figure>
      <div class="row">
      ${btn('star',icon('star')+(p.star?'已加星':'加星'),'pill fav',`aria-pressed="${!!p.star}"`)}
      <a download="栖羽湖-${label(p)}-${p.time}.jpg" href="${p.url}" class="pill">${icon('save')}保存照片</a>
      ${btn('delete','删除','delete')}
      </div><div id="remove"></div>`)
  }
  function enter(view,id){
    route.push({view:current,id:lastID,scroll:dialog.scrollTop})
    view==='entry'?entry(id):photo(id)
  }
  function previous(){
    const last=route.pop()
    if(!last){dialog.close();return}
    if(last.view==='entry')entry(last.id)
    else list()
    dialog.scrollTop=last.scroll
  }
  dialog.addEventListener('input',e=>{
    if(e.target.id==='memo'){
      settings.seen[lastID].memo=e.target.value
      if(!write())warn('没能写入本机，请检查浏览器存储空间。')
    }
  })
  dialog.addEventListener('close',()=>{route=[];onClose()})
  dialog.addEventListener('click',async e=>{
    if(e.target===dialog){
      const r=dialog.getBoundingClientRect()
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()
      return
    }
    const el=e.target.closest('[data-do]');if(!el)return
    const {do:key,id,seek}=el.dataset
    if(key!=='voice')sound.fx('page')
    const item=photos.find(p=>p.id===lastID)
    switch(key){
      case 'exit':dialog.close();break
      case 'invite':{
        const where=active()
        const link=new URL('./',location.href)
        link.hash=where.id
        const status=dialog.querySelector('.invite-status')
        const field=dialog.querySelector('.invite-url')
        const direct=document.createElement('a')
        direct.href=link.href
        direct.target='_blank'
        direct.rel='noopener noreferrer'
        direct.textContent=where.name+'的邀请链接 ↗'
        direct.setAttribute('aria-label','打开'+where.name+'的邀请链接')
        direct.style.cssText='color:inherit;text-decoration:underline;text-underline-offset:3px;user-select:text;-webkit-user-select:text;-webkit-touch-callout:default'
        status.replaceChildren(direct)
        try{
          await navigator.clipboard.writeText(link.href)
          status.replaceChildren('已复制 · ',direct)
          field.hidden=true
        }catch{
          field.hidden=false;field.value=link.href
          field.focus();field.select()
          status.replaceChildren('可长按 · ',direct)
          field.scrollIntoView({block:'nearest'})
        }
        break
      }
      case 'back':previous();break
      case 'tab':tab=id;list();break
      case 'pics':tab='pics';list();break
      case 'filter':filter=id;list();break
      case 'travel':dialog.close();go(id,seek);break
      case 'species':enter('entry',id);break
      case 'image':enter('photo',id);break
      case 'voice':review(birds[lastID]);break
      case 'star':{
        const done=star(item);photo(item.id)
        if(!await done)warn('星标暂时只保留在这次散步中。')
        break
      }
      case 'delete':dialog.querySelector('#remove').innerHTML=`<p>要从手记里删除这张照片吗？</p><div class="row">${btn('cancel','留下')}${btn('confirm','确定删除')}</div>`;break
      case 'cancel':dialog.querySelector('#remove').innerHTML='';break
      case 'confirm':el.disabled=true;if(await remove(item))previous();else{warn('删除没有成功。');el.disabled=false};break
    }
  })
  ready.then(()=>{if(dialog.open&&current==='book')list()})
  return {open:(what,id)=>{
    route=[]
    if(what==='book'){tab='list';filter='all';list()}
    else if(what==='map')map()
    else if(what==='help')help()
    else if(what==='photo'){tab='pics';route=[{view:'book',scroll:0}];photo(id)}
    else if(what==='entry'){tab='list';filter='all';route=[{view:'book',scroll:0}];entry(id)}
  },dialog}
}

