import {places,W,H,count} from './data.js'
import {clamp,mix,ease} from './motion.js'
import {makeWorld,loadArt,tick,scenery,optics,lensSize,cueRings} from './nature.js'
import {settings,photos,shoot,logBird,seenCount,write} from './store.js'
import {bindJournal} from './journal.js?v=b6e4867a27'
import {icon,replaceIcons} from './icons.js'
import {makeSound} from './sound.js'

const $=s=>document.querySelector(s), $id=id=>document.getElementById(id)
const canvas=$id('world'),ctx=canvas.getContext('2d',{alpha:false}),root=$id('walk')
const left=$('.left'),right=$('.right'),hint=$id('hint'),sign=$id('sighting'),zoom=$id('zoom'),veil=$id('veil')
const sound=makeSound(settings.sound)
const {min,max,abs,hypot,cos,PI,round}=Math
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let w=0,h=0,pixel=1,base=1,lens,area,index=0,busy=false,strolling=false,dir=1,started=false
let pause=false,queued=0,previous=0,lastSeen=0,clock=0,until=0,notifyT,tipT,photoT,nextCall=3,nextAir=2,nextStep=0
let target=null,glance=null,visible=null,nearby=null,locked=null,dwell=0,lockTime=0,searching=0
let focus=false,z=1,cz=1,level=0,x=530,y=H*.5,ax=x,ay=y,panVelocity=0,cam=null,stamp=0
let trail=[],lab='',lastPhoto='',lastZoom='',aiming=false,clickDelay=0,autoTurn=0,touchWave=null
const keys=new Set(),pointers=new Map()
let hold=null,pinch=0
const journal=bindJournal({go,active:()=>area.place,sound,
  review:d=>{if(!sound.on)setSound(true);sound.call(d,0,1.2)},
  onClose:()=>{pause=false;previous=0;queue()}
})
const dialog=journal.dialog
replaceIcons()
function notify(msg,ms=2350){
  clearTimeout(notifyT)
  const n=$id('message')
  n.textContent=msg;n.classList.add('in')
  notifyT=setTimeout(()=>n.classList.remove('in'),ms)
}
function tip(text,ms=4800){
  clearTimeout(tipT);hint.textContent=text;hint.hidden=!text
  if(text)tipT=setTimeout(()=>hint.hidden=true,ms)
}
function updateCount(){
  $id('count').textContent=seenCount()+' / '+count
  $id('journal').setAttribute('aria-label','观鸟手记 '+$id('count').textContent)
}
function soundUI(){
  $id('sound').innerHTML=icon(sound.on?'sound':'quiet')
  $id('sound').setAttribute('aria-label',sound.on?'关闭声音':'打开声音')
  $id('sound').title=sound.on?'关闭声音':'打开声音'
}
function setSound(on){
  sound.mute(!on);settings.sound=sound.on;write();soundUI()
}
function locationUI(){
  const p=area.place
  $id('where').textContent=p.name
  $id('location').setAttribute('aria-label',p.name+'，打开栖羽湖地图')
  const mini=$('.map-mini')
  mini.style.backgroundPosition=p.pin[0]+'% '+p.pin[1]+'%'
  for(const [el,k] of [[left,-1],[right,1]]){
    const name=places[(index+places.length+k)%places.length].name
    el.querySelector('span').textContent=name;el.setAttribute('aria-label','走去'+name)
    el.querySelector('i').innerHTML=icon('walk')
  }
  canvas.setAttribute('aria-label',p.name+'，左右拖动散步，点击小鸟观察')
  updateCount()
}
function resize(){
  w=root.clientWidth;h=root.clientHeight
  if(!w||!h)return
  pixel=min(devicePixelRatio||1,2,Math.sqrt(3060000/(w*h)))
  canvas.width=round(w*pixel);canvas.height=round(h*pixel)
  base=max(h/H,w/(W*.85));lens=lensSize(w,h)
  if(area&&focus&&target)z=bestZoom(target)
  if(!focus){ay=H/2;y=ay;ax=boundX(ax)}
}
function boundX(position){
  const half=w*.5/base
  return clamp(position,half,W-half)
}
function calm(){setStroll(false);panVelocity=0;glance=null}
function setStroll(on){
  if(on&&focus)lower()
  if(on){tip('沿路慢慢走，碰一下画面就停。',3200);glance=null;panVelocity=0;autoTurn=0}
  if(strolling===on)return
  strolling=on
  const el=$id('auto')
  el.setAttribute('aria-pressed',String(on))
  el.setAttribute('aria-label',on?'停下脚步':'自动漫步')
  el.innerHTML=icon(on?'pause':'walk')+'<span>'+(on?'停下脚步':'自动漫步')+'</span>'
}
async function go(id,seek='',walking=false){
  if(busy)return
  const p=places.find(o=>o.id===id)
  if(!p)return
  if(!walking)calm()
  keys.clear();pointers.clear();hold=null;pinch=0
  if(area?.place===p&&!seek){lower();return}
  const initial=!area
  if(!initial){
    busy=true;lower();tip('');$id('last').hidden=true
    veil.querySelector('span').textContent=p.name
    veil.querySelector('small').textContent=p.time
    veil.classList.add('shown');sound.fx('step')
  }else busy=true
  try{
    const [image]=await Promise.all([loadArt(p.id),new Promise(r=>setTimeout(r,initial||reduced.matches?0:270))])
    const next=makeWorld(p,image,settings.seen,seek)
    if(seek){
      for(const b of next.all)if(b.id===seek)b.arrive=-20
      tick(next,0)
    }
    area=next;index=places.indexOf(p)
    trail=[];touchWave=null
    x=ax=boundX(walking?(dir>0?0:W):w<h*.84?p.pocket:p.center);y=ay=H/2
    z=cz=1;level=0;lastZoom=''
    sound.change(p.id);locationUI()
    if(!initial)sound.fx('step',.19)
    nextCall=clock+1.1;nextAir=clock+.5;autoTurn=0
    const want=seek&&area.alive.find(b=>b.id===seek)
    if(want)pointTo(want)
    else if(initial)tip('左右拖动散步，轻点小鸟观察',7000)
    else if(!walking)tip(p.cue,3950)
    previous=0;busy=false
    refreshCamera(.016);paint()
    veil.classList.remove('shown');queue()
    if(initial){
      const preload=async()=>{for(const loc of places.filter(loc=>loc!==p)){try{await loadArt(loc.id)}catch{}}}
      setTimeout(preload,750)
    }
  }catch(e){
    busy=false;setStroll(false)
    if(area){veil.classList.remove('shown');notify('这段路暂时没打开，请再试一次。')}
    else{veil.querySelector('small').textContent='轻点重试';veil.onclick=()=>{veil.onclick=null;go('lake')}}
    console.error(e)
  }
}
function openPanel(type,id){
  if(!area||dialog.open)return
  calm();tip('');pause=true;keys.clear()
  sound.fx('page')
  journal.open(type,id)
}
function bestZoom(b){
  const wFit=lens.r*(lens.dual?2.04:1.33)/(b.d.span*b.scale),hFit=lens.r*1.32/(b.d.height*b.scale)
  const margin=b.d.kind==='heron'&&!lens.dual?.945:1
  return clamp(round(min(wFit,hFit)*10*margin/base)/10,1.12,9)
}
// Leave space for a full wingbeat during a dive or takeoff.
function flightSpan(b){
  return b.s*(b.d.kind==='song'?255:367)
}
function trackingPower(){
  if(!focus||!target?.fly)return z
  const fit=lens.r*1.84/(base*flightSpan(target))
  const wide=max(1.06,z*min(1,fit/bestZoom(target)))
  return mix(z,wide,ease(target.fly*3.8))
}
function scopeUI(){
  root.classList.toggle('scope',focus)
  $id('scope').setAttribute('aria-pressed',String(focus))
  $('#scope b').textContent=focus?'放下':'望远镜'
  $('#listen b').textContent=focus?'换一只':'循声'
  sign.hidden=zoom.hidden=!focus
  lab='';lastZoom='';visible=null;dwell=0;locked=null
  if(focus)showID('正在对焦')
}
function pointTo(b){
  calm();tip('');glance=b;until=clock+4.1
  trail.push(b.order)
  if(trail.length>area.all.length)trail.shift()
  if(!sound.on)notify('金色声圈标出了它的位置')
  if(!focus)ax=boundX(b.cx)
  if(focus)raise(b)
  b.callAt=area.t;b.mark=area.t
  sound.call(b,(b.cx-x)*base/w*1.4,1.3)
}
function listen(){
  const pool=area.alive.filter(b=>b.opacity>.4&&b.timer>area.t+1)
  if(!pool.length)return
  const next=pool.filter(b=>!trail.includes(b.order)&&b!==target)
  if(!next.length)trail=[]
  const queue=next.length?next:pool.filter(b=>b!==target&&b!==glance)
  const prio=b=>(settings.seen[b.id]?1:0)+abs(b.cx-x)/W
  pointTo(queue.sort((a,b)=>prio(a)-prio(b))[0]||pool[0])
}
function raise(b,mag){
  calm();tip('')
  if(!focus)sound.fx('lift')
  focus=true;target=b||null
  if(b){
    ax=b.cx;ay=b.cy
    z=mag||bestZoom(b)
    if(!trail.includes(b.order))trail.push(b.order)
  }else z=mag||2.4
  scopeUI()
}
function lower(){
  if(focus)sound.fx('down')
  focus=false;ay=H/2;ax=boundX(target?.cx??ax)
  glance=target=locked=null;z=1;scopeUI()
}
function closest(){
  return area.alive.filter(b=>b.opacity>.45&&b.timer>area.t).sort((a,b)=>abs(a.cx-x)-abs(b.cx-x))[0]
}
function power(value){
  if(!focus){raise(closest());return}
  z=clamp(value,1.1,9)
}
function showID(name,action=''){
  if(lab===name+action)return
  lab=name+action
  sign.querySelector('strong').textContent=name
  sign.querySelector('span').textContent=action
  sign.disabled=!action
  sign.setAttribute('aria-label',action?name+'，'+action+'，查看手记':name)
}
function recognize(b,quiet=false){
  const {first,newAction,saved}=logBird(b,area.place)
  if(first)updateCount()
  if(!saved){notify('浏览器空间不足，记录暂留在本页。');return}
  if(first){
    if(!quiet)sound.fx('new')
    if(!quiet)notify(seenCount()===count?'栖羽湖的二十种鸟，你都见过了':'初见 · '+b.d.name+' 已写进手记',2470)
  }else if(!quiet&&newAction&&settings.seen[b.id].acts.length===3)notify('看到了'+b.d.name+'的三种动作',1600)
}
function observe(dt){
  const factor=(round(cz*10)/10)+'×'
  if(lastZoom!==factor){
    $id('factor').textContent=factor;lastZoom=factor
    $('[data-go=plus]').disabled=z>=8.99;$('[data-go=minus]').disabled=z<=1.11
  }
  if(pointers.size>1||hold?.moved||level<.77)return
  let picked=null,best=lens.r*.52
  for(const b of area.alive){
    const dist=hypot(b.cx-cam.x,b.cy-cam.aimY)*cam.scale
    if(b.opacity>.45&&dist<best){picked=b;best=dist}
  }
  if(target&&area.alive.includes(target)&&target.opacity>.39&&hypot(target.cx-cam.x,target.cy-cam.aimY)*cam.scale<lens.r*.94)picked=target
  if(!picked){showID('拖动寻找小鸟');locked=visible=null;dwell=0;return}
  if(visible!==picked){visible=picked;dwell=0;showID('正在对焦');locked=null}
  dwell+=dt
  if(dwell>.43||locked===picked){
    if(!target&&picked.timer>area.t)target=picked
    locked=picked
    recognize(picked)
    showID(picked.d.name,picked.action)
  }
}
function stroll(dt){
  if(!strolling)return
  ax+=dir*dt*26
  if(clock>=nextStep){nextStep=clock+.71;sound.fx('step',.33*sinSide())}
  const atEdge=ax!==boundX(ax)
  if(atEdge){ax=boundX(ax);autoTurn+=dt;if(autoTurn>.74&&!busy)go(places[(index+places.length+dir)%places.length].id,'',true)}
}
function sinSide(){return Math.sin(clock*4.39)}
function refreshCamera(dt){
  if(!area)return
  if(locked&&!area.alive.includes(locked))locked=null
  if(target&&!area.alive.includes(target)){target=null;visible=null}
  if(glance&&(!area.alive.includes(glance)||clock>until))glance=null
  if(target&&focus){ax=target.cx;ay=target.cy}
  else if(glance&&!focus)ax=boundX(glance.cx)
  const keyX=Number(keys.has('ArrowRight')||keys.has('d'))-Number(keys.has('ArrowLeft')||keys.has('a'))
  const keyY=Number(keys.has('ArrowDown')||keys.has('s'))-Number(keys.has('ArrowUp')||keys.has('w'))
  if(keyX||keyY){
    target=null;glance=null;ax+=keyX*dt*176/cz;ay+=keyY*dt*125/cz
  }
  if(!pointers.size&&abs(panVelocity)>.18&&!target){
    ax+=panVelocity*dt;panVelocity*=Math.exp(-dt*5.7)
  }
  if(!focus){
    ax=boundX(ax);ay=H/2
  }else{
    ax=clamp(ax,(lens.r+lens.offset)/(base*z),W-(lens.r+lens.offset)/(base*z))
    ay=clamp(ay,lens.r/(base*z),H-lens.r/(base*z))
  }
  const k=reduced.matches||hold?.moved?1:1-Math.exp(-dt*(target?.fly?33:target?12:glance?5.5:11))
  x=mix(x,ax,k);y=mix(y,ay,k)
  const zoomGoal=trackingPower()
  cz=mix(cz,zoomGoal,reduced.matches?1:1-Math.exp(-dt*(zoomGoal<cz&&target?.fly?23:11)))
  level=clamp(level+(focus?1:-1)*(reduced.matches?1:dt*4.5))
  const scale=base*cz,ww=w/scale,hh=h/scale
  const offset=level*(h*.5-lens.center)/scale
  const xmin=mix(ww*.5,(lens.r+lens.offset)/scale,level)
  const ymin=mix(hh*.5,lens.r/scale,level)
  const mx=clamp(x,xmin,W-xmin),my=clamp(y,ymin,H-ymin)
  cam={w:ww,h:hh,width:w,height:h,x:mx,y:my+offset,aimY:my,scale}
  if(focus)observe(dt)
}
function screen(b){
  return [(b.cx-cam.x)*cam.scale+w/2,(b.cy-cam.y)*cam.scale+h/2]
}
function paint(){
  if(!area||!cam)return
  ctx.setTransform(pixel,0,0,pixel,0,0);ctx.fillStyle='#0c1b19';ctx.fillRect(0,0,w,h)
  scenery(ctx,area,cam,true,focus?target:null)
  if(glance&&!focus)cueRings(ctx,...screen(glance),clock-(until-4.1))
  if(touchWave&&clock-touchWave.t<1){
    ctx.save();const p=clock-touchWave.t;ctx.strokeStyle='rgba(255,252,211,'+(1-p)+')';ctx.lineWidth=1.4
    for(let i=0;i<3;i++){
      const r=5+34*(p-i*.14);if(r<0)continue
      ctx.beginPath();ctx.ellipse((touchWave.x-cam.x)*cam.scale+w/2,(touchWave.y-cam.y)*cam.scale+h/2,r,r*touchWave.squeeze,0,PI*2);ctx.stroke()
    }
    ctx.restore()
  }
  optics(ctx,lens,h,ease(level))
}
function queue(){
  if(!queued&&!pause&&!document.hidden)queued=requestAnimationFrame(advance)
}
function advance(now){
  queued=0
  if(!area||pause||document.hidden)return
  const dt=previous?clamp((now-previous)/1000,0,.095):.016
  if(previous&&dt<.016){queue();return}
  previous=now;clock+=dt
  tick(area,dt,target||glance)
  if(!busy)stroll(dt)
  refreshCamera(dt)
  if(clock>nextCall){
    nextCall=clock+2.6+Math.random()*4.1
    const b=target||area.alive[Math.floor(Math.random()*area.alive.length)]
    if(b&&!b.fly&&area.t-b.callAt>2){
      b.callAt=area.t
      const pan=(b.cx-x)*cam.scale/w
      sound.call(b,pan*1.6,(focus?.77:.54)/(1+abs(pan)*.67))
    }
  }
  if(clock>nextAir){nextAir=clock+1.1+Math.random()*1.9;sound.air()}
  for(const b of area.alive){
    if(b.id==='king'&&b.splash>0&&b.splash<.25&&area.t-(b.lastSplash||-15)>1){
      b.lastSplash=area.t
      if(abs(b.x-x)*cam.scale<w*.67)sound.fx('splash',(b.sx-x)*cam.scale/w)
    }
  }
  paint();queue()
}


function takePhoto(){
  if(clock<clickDelay||!cam)return
  clickDelay=clock+.38;tip('');sound.fx('shutter')
  const frame=document.createElement('canvas'),ratio=focus?lens.dual?4/3:1:clamp(w/h,.75,1.94)
  const flying=focus&&target?.fly>0
  const field=focus?lens.r*(lens.dual?2.39:1.88)/cam.scale:min(cam.w,cam.h*ratio)
  const len=min(W,H*ratio,max(field,flying?flightSpan(target)*ratio:0))
  frame.width=round(1440*min(ratio,1));frame.height=round(frame.width/ratio)
  const ww=len,hh=len/ratio
  const fc={x:clamp(flying?target.cx:cam.x,ww*.5,W-ww*.5),y:clamp(flying?target.cy:cam.aimY,hh*.5,H-hh*.5),w:ww,h:hh,width:frame.width,height:frame.height}
  const inFrame=area.alive.filter(b=>abs(b.cx-fc.x)<ww*.48&&abs(b.cy-fc.y)<hh*.48&&b.opacity>.55)
  const hero=inFrame.includes(target)?target:inFrame.sort((a,b)=>hypot(a.cx-fc.x,a.cy-fc.y)-hypot(b.cx-fc.x,b.cy-fc.y))[0]
  const time=Date.now()
  const rec={time,place:area.place.id,id:time+'-'+(++stamp),bird:hero?.id||'',action:hero?.action||'湖畔风景',star:false}
  scenery(frame.getContext('2d',{alpha:false}),area,fc,false,focus?target:null)
  if(hero)recognize(hero,true)
  const flash=$id('flash');flash.classList.remove('fire');void flash.offsetWidth;flash.classList.add('fire')
  frame.toBlob(async blob=>{
    if(!blob){notify('没能冲洗这张照片，再拍一次吧。');return}
    const {item,saved}=await shoot({...rec,blob})
    clearTimeout(photoT)
    lastPhoto=item.id;$('#last img').src=item.url
    $id('last').hidden=false
    $('#last span').textContent=saved?'已存入手记':'点开保存'
    if(!saved)notify('暂时保存在本页，请打开照片下载到设备。',4000)
    photoT=setTimeout(()=>$id('last').hidden=true,4000)
  },'image/jpeg',.93)
}
function pick(sx,sy){
  if(!area||!cam)return null
  let hit=null,minD=10
  for(const b of area.alive){
    if(b.opacity<.32)continue
    const [x,y]=screen(b)
    const X=max(25,b.d.span*b.s*cam.scale*.54),Y=max(27,b.d.height*b.s*cam.scale*.59)
    const d=hypot((sx-x)/X,(sy-y)/Y)
    if(d<1.12&&d<minD){minD=d;hit=b}
  }
  return hit
}
function tapAt(sx,sy){
  if(focus){
    const inside=hypot(abs(sx-w*.5)-lens.offset,sy-lens.center)<lens.r
    if(!inside){lower();return}
  }
  const b=pick(sx,sy)
  if(b){
    if(focus&&target===b){
      b.callAt=area.t
      sound.call(b,0,1.1)
      return
    }
    raise(b)
  }else{
    const tx=cam.x+(sx-w*.5)/cam.scale,ty=cam.y+(sy-h*.5)/cam.scale
    target=null
    if(focus){ax=tx;ay=ty;return}
    const isWater=area.place.water&&ty>area.place.water
    touchWave={x:tx,y:ty,t:clock,squeeze:isWater?.27:1}
    sound.fx(isWater?'splash':'page',(sx/w-.5)*1.5)
    ax=boundX(mix(ax,tx,.47))
  }
}
function gap(){
  const [[x0,y0],[x1,y1]]=[...pointers.values()]
  return hypot(x1-x0,y1-y0)
}
canvas.addEventListener('pointerdown',e=>{
  if(!area||busy||e.button!==0)return
  tip('');calm();canvas.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId,[e.clientX,e.clientY])
  if(pointers.size>=2){
    if(hold)hold.moved=true
    const at=pick(e.clientX,e.clientY)
    if(!focus)raise(at||closest(),1.3)
    pinch=z/max(1,gap());return
  }
  hold={x:e.clientX,y:e.clientY,ax:cam.x,ay:cam.aimY,t:e.timeStamp,prev:e.clientX,moved:false,vel:0}
})
canvas.addEventListener('pointermove',e=>{
  if(busy||!area)return
  if(!pointers.has(e.pointerId)){
    if(e.pointerType==='mouse')canvas.classList.toggle('hot',!focus&&!!pick(e.clientX,e.clientY))
    return
  }
  pointers.set(e.pointerId,[e.clientX,e.clientY])
  if(pointers.size>=2){power(gap()*pinch);return}
  if(!hold)return
  const sx=e.clientX-hold.x,sy=e.clientY-hold.y
  if(!hold.moved&&hypot(sx,sy)<5)return
  hold.moved=true;target=glance=null
  const dx=hold.prev-e.clientX
  const dt=max(9,e.timeStamp-hold.t)
  hold.vel=mix(hold.vel,dx*1000/(cam.scale*dt),.48)
  if(abs(dx)>.3)dir=Math.sign(dx)
  hold.prev=e.clientX;hold.t=e.timeStamp
  ax=hold.ax-sx/cam.scale
  if(focus)ay=hold.ay-sy/cam.scale
  else ax=boundX(ax)
})
function release(e){
  if(!pointers.has(e.pointerId))return
  pointers.delete(e.pointerId)
  if(pointers.size){
    const [[px,py]]=pointers.values()
    hold={x:px,y:py,ax:cam.x,ay:cam.aimY,t:e.timeStamp,prev:px,moved:true,vel:0}
    return
  }
  if(hold&&e.type==='pointerup'){
    if(!hold.moved)tapAt(e.clientX,e.clientY)
    else if(!focus&&!reduced.matches&&e.timeStamp-hold.t<100)panVelocity=clamp(hold.vel,-730,730)
  }
  hold=null
}
for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,release)
canvas.addEventListener('wheel',e=>{
  e.preventDefault()
  if(!area||busy)return
  calm();tip('')
  if(focus||e.ctrlKey)power(z*Math.exp(-e.deltaY*.0026))
  else{const dx=abs(e.deltaX)>abs(e.deltaY)?e.deltaX:e.deltaY;dir=Math.sign(dx)||1;ax=boundX(ax+dx/base)}
},{passive:false})
function operate(action){
  if(!area||busy)return
  tip('')
  if(action!=='sound'&&action!=='stroll'&&action!=='photo'&&action!=='scope')calm()
  switch(action){
    case 'map':case 'book':case 'help':openPanel(action);break
    case 'sound':setSound(!sound.on);if(sound.on)sound.call((target||closest()).d,0,.7);break
    case 'latest':if(photos.some(p=>p.id===lastPhoto))openPanel('photo',lastPhoto);$id('last').hidden=true;break
    case 'look':if(locked&&settings.seen[locked.id])openPanel('entry',locked.id);break
    case 'previous':case 'next':
      dir=action==='next'?1:-1
      go(places[(index+dir+places.length)%places.length].id)
      break
    case 'stroll':setStroll(!strolling);break
    case 'listen':listen();break
    case 'photo':takePhoto();break
    case 'scope':if(focus)lower();else raise(glance||closest());break
    case 'plus':power(z+.5);sound.fx('tick');break
    case 'minus':power(z-.5);sound.fx('tick');break
  }
}
function wake(e){
  if(!e.target.closest?.('[data-go=sound]'))sound.open()
}
document.addEventListener('pointerdown',wake,true)
root.addEventListener('click',e=>{
  const button=e.target.closest('button[data-go]')
  if(button)operate(button.dataset.go)
})
document.addEventListener('keydown',e=>{
  if(dialog.open||!area||busy||e.altKey||e.ctrlKey||e.metaKey)return
  const key=e.key.length===1?e.key.toLowerCase():e.key
  if(key===' '&&e.target.closest('button'))return
  const map={' ':'scope',m:'map',j:'book',c:'photo',l:'listen','+':'plus','=':'plus','-':'minus','?':'help'}
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','a','d','w','s'].includes(key)){
    e.preventDefault();keys.add(key);calm();tip('');return
  }
  if(e.repeat)return
  if(key==='Escape'){calm();lower();return}
  if(Object.hasOwn(map,key)){e.preventDefault();sound.open();operate(map[key])}
})
window.addEventListener('keyup',e=>keys.delete(e.key.length===1?e.key.toLowerCase():e.key))
window.addEventListener('blur',()=>{keys.clear();pointers.clear();hold=null})
document.addEventListener('visibilitychange',()=>{previous=0;sound.hidden();queue()})
window.addEventListener('pageshow',()=>{previous=0;queue()})
window.addEventListener('resize',resize)
const landing=()=>places.find(p=>p.id===location.hash.slice(1))?.id||'lake'
window.addEventListener('hashchange',()=>{if(dialog.open)dialog.close();go(landing())})
resize();soundUI();go(landing())

