import { birds, W } from './data.js'
export const clamp=(x,l=0,h=1)=>Math.max(l,Math.min(h,x))
export const mix=(a,b,u)=>a+(b-a)*u
export const tau=2*Math.PI
const {sin,cos,abs,max,min,PI}=Math
export const ease=u=>(u=clamp(u),u*u*(3-2*u))
const arch=(t,a,b,k=.24)=>ease((t-a)/k)*ease((b-t)/k)
const cycle=(t,len)=>((t%len)+len)%len
const pulse=(t,c,w)=>Math.exp(-(((t-c)/w)**2))
const props={song:[0,-34,9,-38],owl:[0,-38,0,-49],duck:[0,-10,5,-30],heron:[-5,-82,6,-71],shore:[-6,-66,4,-58]}
export function createBird(id,x,y,size=1,dir=1,phase=0){
  const d=birds[id], [bx,by,cx,cy]=props[d.kind]
  const h=d.height
  return {id,d,home:x,ground:y,scale:size,dir,phase,callAt:-10,
    bx,by:d.kind==='shore'?-d.legs-19:d.kind==='heron'&&id!=='egret'?-56:by,
    mx:id==='king'?18:cx,my:['shore','heron'].includes(d.kind)?-h*.48:cy}
}
export function animate(b,now,pass=null){
  const {id,d,home:x0,ground:y0,scale,dir,phase}=b
  const t=now+phase, v=sin(t*1.47+cos(t*1.9)), step=cycle(t,12.6)
  const sample=cycle(t*1.061,4.75)
  let fly=0,speed=0,dx=0,dy=0,angle=0,mode=0,action='',f=dir
  let head=.042*sin(t*3.45)+.115*v+.21*(arch(sample,1,1.84,.13)-arch(sample,2.3,2.84,.14)),tilt=0,fold=0,fluff=0,chest=.85*sin(t*3.56)
  let reach=0,dip=0,peck=0,tail=0,fan=0,lift=0,leap=0,preen=0,carry=0,trail=0,walk=0,blink=max(pulse(sample,.5,.064),pulse(sample,4.1,.06))
  const called=now-b.callAt
  let song=called>=0&&called<1?(.2+.8*Math.pow(sin(called*19),2))*sin(PI*called):0
  function loop(u,rise,radius){
    const q=u*tau, s=sin(q), r=cos(q)
    fly=arch(u,0,1,.073)
    dx+=dir*radius*s
    dy-=rise*(1-r)*.5+sin(PI*u)*26
    f=r<0?-dir:dir
    if(b.overLake){
      // Take the broad sweep over open water, then return from the west.
      dx=-132*(1-r)-92*s*(1-u)
      dy-=sin(PI*u)*(34+42*s)
      f=132*s+92*(r*(1-u)-s/tau)>0?-1:1
    }
    angle=-.26*s
    trail=sin(PI*u)**2
    lift=sin(PI*u)
  }
  if(d.kind==='heron'){
    const a=cycle(t,id==='night'?16:32)
    fold=.54+.31*sin(.9*t)+.06*v
    if(id==='night'){
      reach=arch(a,3,7.6,.86);fold=1-reach*.95
      blink+=arch(a,11.7,14.15,.35)*.9
      mode=reach>.15?1:a>10?2:0
    }else{
      reach=arch(a,4,10,1.15)+arch(a,16,20,1.4)
      fold*=1-.97*reach
      dip=arch(a,8,9.3,.36)*(.6+.4*pulse(a,8.58,.14))+arch(a,11.2,13.7,.7)*(.73+.27*pulse(a,12.1,.22))
      head+=.25*reach
      carry=id==='egret'?arch(a,12.18,14.45,.22):0
      lift=arch(a,1.6,4.3,.52)*.8
      mode=(reach>.1||dip>.03)?1:0
      if(b.overLake&&a>=19.7&&a<20.4)f=-1
      if(a>=20.4&&a<=27.7){
        loop((a-20.4)/7.3,110,Math.min(169,x0-42,W-x0-42));mode=2;fold=.95
      }else if(carry>.1){action='叼起一条小鱼';mode=1}
      else if(lift>.55)action='单脚发呆'
      else if(a>27.7)action='回到原处发呆'
    }
    head*=.53
  }else if(d.kind==='duck'){
    const a=cycle(t,18.5)
    dx=sin(t*.19)*76*dir
    f=cos(t*.19)>0?dir:-dir
    dy=sin(t*2.8)*.8;speed=abs(cos(t*.19))
    dip=arch(a,11.4,15,.64)
    preen=arch(a,5.3,8.85,.5)
    head+=id==='moor'?.16*sin(t*8):0
    tail=id==='moor'?arch(a,5.2,8.6,.24)*abs(sin(t*4)):.05*v
    mode=dip>.05?2:preen>.04?1:0
  }else if(d.kind==='shore'){
    const a=cycle(t,17.8)
    head*=.68
    if(id==='gull'){
      preen=arch(a,2,6,.45)
      mode=preen>.1?1:0
      if(a>8&&a<14.4){loop((a-8)/6.4,94,169);mode=2}
    }else{
      const slide=(ease((a-1)/3.2)-ease((a-10.8)/3.2))
      dx=dir*(slide-.5)*64
      walk=arch(a,1,4.2,.38)+arch(a,10.8,14,.38)
      if(a>=9.6&&a<16.3)f=-dir
      const strides=(a>=10.8?a-10.8:a-1)*2.5*PI
      b.stride=strides
      dy=-abs(sin(strides))*1.9*walk
      dip=(arch(a,4.8,8.8,.46)+arch(a,14.5,16.1,.36))*(id==='avocet'?.98:.78+.22*sin(t*6.63))
      mode=dip>.03?2:walk>.05?1:0
    }
  }else if(d.kind==='owl'){
    const a=cycle(t,14)
    const u=arch(a,2,5.6,.25)-arch(a,6,7.6,.33)
    tilt=.48*u+.035*v
    fluff=arch(a,8.7,12.3,.45)
    if(id==='owlet')blink+=fluff*.98
    mode=abs(u)>.2?1:fluff>.25?2:0
    fold=.5+.5*sin(t*1.36)
  }else{
    const a=step
    tail=sin(t*3.3)*.05
    if(id==='king'){
      const z=cycle(t,15.3)
      reach=arch(z,2,5.2,.48)
      head=.22+.05*v+reach*(.39+.18*sin(t*8))
      mode=reach>.05?1:0
      const down=b.ground<260?91:51
      if(z>=5&&z<7.4){
        const q=(z-5)/2.4, u=clamp(q/.34), w=clamp((q-.34)/.66)
        fly=arch(q,0,1,.12)
        dx=dir*47*(ease(u)-ease(w))
        dy=down*(u*u-(1-(1-w)**3))-sin(w*PI)*26
        f=w>.01&&w<.915?-dir:dir
        angle=mix(1.06,-.94,ease((q-.30)/.11))*fly+1.19*ease(w)
        angle*=fly;head=.07;mode=2;action=q>.42?'带着水珠飞回来':'俯冲入水'
        if(q>.22&&q<.46)fan=.6
      }
      carry=arch(z,6,9.5,.17)
      if(carry>.1&&mode!==2){action='叼着小鱼';mode=2}
      b.splash=z-5.81;b.sx=x0+dir*47;b.sy=y0+down-8
    }else{
      const hop=cycle(t,9.3), h=clamp((hop-2.4)/.34), j=clamp((hop-5.8)/.35)
      leap=sin(PI*h)+sin(PI*j)
      dx=dir*(h-j)*10;dy=-9*leap
      dy+=b.slope?dx*b.slope:0
      const mid=arch(a,3.4,6,.3),end=arch(a,8,10.8,.3)
      mode=mid>.15?1:end>.15?2:0
      if(id==='wagtail'){
        tail=.39*sin(t*8)*(.68+.32*sin(t*1.2))-.06
        peck=end*Math.pow(abs(sin(t*4)),4)
        mode=leap>.05?1:end>.18?2:0
      }else if(id==='plum'){
        fan=mid;tail+=mid*.48;peck=.47*end*(.5+.5*sin(t*6.2))
      }else if(id==='cap'){
        peck=mid*(.42+.11*v)
        if(a>=8&&a<=11){loop((a-8)/3,48,67);mode=2}
      }else if(id==='longtail'){
        fluff=.58+.4*sin(t*2.19);blink+=mid*.93;head-=mid*.2;mode=leap>.05?2:mid>.1?1:0
      }else if(id==='redstart'){
        tail+=.38*mid*sin(t*12);fan=mid*.58;mode=leap>.05?2:mid>.1?1:0
      }else{
        fluff=mid
        head+=mid*(id==='whiteeye'?.44:.22)
        if(id==='thrush'){tail+=mid*sin(t*29)*.095;dx+=mid*sin(t*34)*1.5}
        song=max(song,end*max(0,sin(t*15)))
        head-=end*.28
      }
      if(leap>.18)action='轻轻一跃'
    }
  }
  if(pass){
    const {u,entry,side}=pass
    const e=entry?1-u:u
    fly=ease(e*7)
    dx=mix(dx,side*180,e);dy=mix(dy,-96,e*.86+.14*sin(PI*e))
    f=entry?-side:side;angle=.36*(entry?1:-1)*fly;trail=e*e*.32
    action=entry?'落下来了':'振翅离开';mode=-1
    b.opacity=1-ease((e-.76)/.24)
  }else b.opacity=1
  if(fly>.05){peck=0;dip=0;head*=1-fly;preen=0}
  if(called<1&&called>=0&&!fly&&mode===0){action='回应远处的叫声';head-=.13*song}
  const flap=d.kind==='heron'?2.25:d.kind==='shore'?3:id==='king'?8.8:6.2
  const beat=t*tau*flap
  const s=scale*(1-trail*.39)
  const gliding=(id==='gull'||d.kind==='heron')?arch(lift,.78,1.23,.16):0
  const x=x0+dx,y=y0+dy+sin(beat-.82)*s*3*fly*(1-gliding)
  let mx=b.mx,my=b.my
  if(d.kind==='heron'||d.kind==='shore'){
    mx=mix(id==='egret'?18:12,0,fly)+dip*16;my+=dip*15+fold*6
  }
  if(d.kind==='duck'){my+=dip*15;mx-=preen*8}
  if(id==='king')mx-=fly*14
  if(id==='wagtail'||id==='longtail')mx=-15+15*fly
  if(fly>.1&&d.kind==='song')my+=4*fly
  Object.assign(b,{t,x,y,s,f,fly,angle,fold,dip,reach,peck,gliding,head,fan,tail,lift,preen,carry,walk,speed,song,
    beat,leap,tilt,fluff,blink:clamp(blink),chest,mode,action:action||d.acts[mode]||'飞行',
    cx:x+f*s*mx,cy:y+s*my})
  return b
}
export function portrait(id){
  const b=createBird(id,0,0,1,1)
  animate(b,.95)
  Object.assign(b,{x:0,y:0,f:1,head:0,blink:0,tail:0,lift:0})
  return b
}

