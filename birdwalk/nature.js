import {W,H} from './data.js'
import {animate,createBird,mix,clamp,tau} from './motion.js'
import {drawBird} from './birds.js'

const {sin,cos,PI,max,min,abs,sqrt}=Math
const rand=(a,b)=>mix(a,b,Math.random())
function seed(n){const f=sin(n*948.24+189.2)*9467.82;return f-Math.floor(f)}
const stash=new Map()
export function loadArt(id){
  if(!stash.has(id)){
    const picture=new Image()
    const task=new Promise((resolve,reject)=>{
      picture.onload=()=>resolve(picture)
      picture.onerror=()=>{stash.delete(id);reject(new Error('画卷没有展开，请再走一次。'))}
      picture.src='./art/'+id+'.webp'
    })
    stash.set(id,task)
  }
  return stash.get(id)
}
export function makeWorld(place,image,seen,preferred){
  const area={place,image,t:0,all:[],alive:[],listen:null}
  const occupied=new Set()
  const slots=place.slots.slice()
  slots.forEach(([names,x,y,s,face],i)=>{
    let choice=names.split(' ')
    const uncommon=choice.filter(name=>!occupied.has(name)&&!seen[name])
    const rest=choice.filter(name=>!occupied.has(name))
    const pool=uncommon.length?uncommon:rest.length?rest:choice
    const id=choice.includes(preferred)&&!occupied.has(preferred)?preferred:pool[Math.floor(rand(0,pool.length))]
    occupied.add(id)
    const first=!seen[id]
    const b=createBird(id,x,y,s,face, i<2?rand(.02,2.25):rand(1,11))
    b.overLake=id==='egret'&&place.id==='lake'
    b.anchor=i<2||id==='night'
    b.slope=(place.id==='grove'||place.id==='night')?-.06:0
    b.timer=b.anchor?Infinity:first?rand(33,62):rand(19,49)
    b.arrive=i>1&&b.id!==preferred&&Math.random()<.38?rand(2,9): -20
    b.side=x>525?1:-1
    b.order=i
    area.all.push(b)
  })
  tick(area,0)
  return area
}
export function tick(area,dt,watch){
  area.t+=dt
  const t=area.t
  area.alive=[]
  for(const b of area.all){
    if(t<b.arrive)continue
    let flight=null
    if(b===watch&&b.timer>t)b.timer=max(b.timer,t+6)
    if(t>b.timer+2.3){
      b.arrive=t+rand(5,14);b.timer=b.arrive+rand(25,57);b.phase+=rand(0,2)
      continue
    }
    if(t>b.timer)flight={u:(t-b.timer)/2.3,entry:false,side:b.side}
    else if(t<b.arrive+2.3)flight={u:(t-b.arrive)/2.3,entry:true,side:b.side}
    if(b.d.kind==='duck'){
      animate(b,t)
      if(flight){
        const drift=flight.entry?1-flight.u:flight.u
        const delta=drift*(b.side===1?W-b.x+45:-b.x-45)
        b.x+=delta;b.cx+=delta;b.f=b.side*(flight.entry?-1:1)
      }
    }else animate(b,t,flight)
    area.alive.push(b)
  }
  area.alive.sort((a,b)=>a.y-b.y)
}
function oval(c,x,y,w,h,color,rotation=0){
  c.beginPath();c.ellipse(x,y,w,h,rotation,0,tau);c.fillStyle=color;c.fill()
}
function glint(c,x,y,r,col){
  c.fillStyle=col;c.beginPath();c.moveTo(x-r,y)
  c.quadraticCurveTo(x,y-.1*r,x,y-r*.86);c.quadraticCurveTo(x+.08*r,y,x+r,y)
  c.quadraticCurveTo(x,y+.08*r,x,y+r*.86);c.quadraticCurveTo(x-r*.1,y,x-r,y);c.fill()
}
function ring(c,x,y,w,life,color='#fffdd6'){
  if(life<0||life>1)return
  c.save();c.globalAlpha*=(1-life)*.7
  c.strokeStyle=color;c.lineWidth=.46
  c.beginPath();c.ellipse(x,y,w*(.16+life),w*.21*(.16+life),0,.15,6.12);c.stroke()
  c.beginPath();c.ellipse(x-.6,y+.44,w*(.14+life),w*.22*(.14+life),0,.35,3.13)
  c.strokeStyle='#204d5575';c.stroke()
  c.restore()
}
function splash(c,x,y,t,k=1){
  if(t<0||t>2.6)return
  for(let i=0;i<4;i++)ring(c,x,y,34*k,(t-i*.24)/1.75)
  if(t>1)return
  for(let i=0;i<21;i++){
    const vx=(seed(i*17)-.5)*65,vy=seed(i*46)*72+17
    const dy=t*(t*115-vy)
    if(dy>0)continue
    oval(c,x+vx*t*k,y+dy*k,.62*k,(1+abs(115*t-vy)*.024)*k,'#fcffffd9',vx*.01)
  }
}
function water(c,area){
  const {t,place:p}=area,night=p.id==='night',creek=p.id==='stream'
  if(!p.water)return
  const top=p.water,bottom=night?366:creek?433:p.id==='tide'?369:431
  c.save()
  for(let i=0;i<260;i++){
    const x=seed(i*4)*1050,y=top+seed(i*43)*(bottom-top),a=t*(1.6+seed(i))+.8*i
    if((night&&(x<429||x>620||y>306))||(creek&&((y>319&&y<400&&x>438&&x<787)||y<360&&x<246||y<330&&x>837)))continue
    const life=max(0,sin(a))**5
    if(life<.035)continue
    c.globalAlpha=life*.72
    const size=seed(i*9)*2.7+.7
    oval(c,x+sin(a*.66)*4,y+sin(i+t)*.78,size*.9,.33,'#ffffe3')
    if(i%13===0)glint(c,x+sin(a*.66)*4,y+sin(i+t)*.78,size,'#fffdd8')
    if(i%4===1)oval(c,x+3,y+1,6*life,.21,'#f9ffff')
  }
  c.restore()
  if(!creek&&!night){
    for(let i=0;i<8;i++)ring(c,117+seed(i)*800,top+18+seed(i*4)*96,19,(t*.29+i*.426)%2)
  }
  if(creek){
    for(let i=0;i<45;i++){
      const v=(seed(i)+t*1.63)%1
      oval(c,322+seed(i*6)*200,255+18*v,1.13,.46,'#ffffffa8')
    }
  }
  if(p.id==='tide'){
    const v=t*1.06
    for(let i=0;i<12;i++){
      const x=12+i*90,y=239+i%3*18+sin(i+v)*3
      oval(c,x,y,29+7*sin(i*.3+v),.43,'#fff3da8c',.022)
    }
    const k=max(0,sin(t*1.4))**12
    if(k>0){
      c.save();c.globalAlpha=k
      const g=c.createRadialGradient(889,146,0,889,146,24)
      g.addColorStop(0,'#fff6bf');g.addColorStop(1,'#fff0ab00')
      oval(c,889,146,24,24,g)
      c.restore()
    }
  }
}
function air(c,area,front){
  const {t,place:p}=area
  const dark=p.id==='night',leaf=p.id==='grove',petal=p.id==='stream',tide=p.id==='tide'
  const num=dark?52:leaf||petal?48:25
  c.save()
  for(let i=front?1:0;i<num;i+=2){
    const f=seed(i),a=t*(.6+f)+i*7
    c.globalAlpha=.22+.57*(.5+.5*sin(a))
    let x=(seed(i*5)*W+W+t*(tide?6:1.7)+13*sin(a*.61))%W,y=seed(i*2)*400+33+8*sin(a)
    if(dark){
      x=seed(i*5)*W+18*cos(a*.44);y=174+seed(i*7)*256+12*sin(a*.65)
      c.globalAlpha*=.55+.45*sin(i+t*1.9)
      const r=2.8+f*7
      const fire=c.createRadialGradient(x,y,0,x,y,r)
      fire.addColorStop(0,'#ffee70');fire.addColorStop(.24,'#eeff6e9f');fire.addColorStop(1,'#e7fd5700')
      oval(c,x,y,r,r,fire);oval(c,x,y,.73,.73,'#ffffd2')
    }else if(leaf||petal){
      y=(seed(i*7)*H+t*(6+f*12))%(H+20)-10
      x+=23*sin(a*.35)
      const r=leaf?2+f*2:1.55+f
      oval(c,x,y,r,r*(.19+.44*abs(sin(a*2))),petal?'#ffe7f2':i%3?'#eb8c2d':'#f4d842',a)
    }else{
      oval(c,x,y,.95,.94,'#ffffcf')
    }
  }
  c.restore()
}
function insect(c,area){
  const t=area.t
  if(area.place.id==='lake'||area.place.id==='stream'){
    const x=487+125*sin(t*.29)+19*sin(t*1.11),y=280+20*sin(t*.68)+4*cos(t*3)
    c.save();c.translate(x,y);c.scale(cos(t*.29)>0?1:-1,1)
    oval(c,0,0,6,.7,'#6d3b21');oval(c,4,0,2,1.34,'#d56932')
    for(let j of [-1,1])oval(c,0,-2*j*cos(t*55),5.9,.8,'#fffde3ae',j*.53*cos(t*55))
    c.restore()
  }
}
function bank(c,cam,t,place){
  const near=place.id==='lake',noct=place.id==='night',light=place.id==='stream'
  if(!near&&!light&&!noct)return
  // Field grasses at a closer depth than the water. Their bases slide faster as one walks.
  for(const edge of [0,1]){
    c.save()
    const side=edge?1:-1
    const origin=cam.x+side*cam.w*.495-(cam.x-place.center)*.23
    c.translate(origin,448)
    c.scale(-side,1)
    for(let i=0;i<22;i++){
      const h=13+seed(i*4)*(near?64:38),x=seed(i)*45-23,drift=7*sin(t*1.8+i*.63)+i*1.48-13
      c.beginPath();c.moveTo(x,5);c.quadraticCurveTo(x+drift*.5,-h*.68,x+drift*1.55,-h)
      c.quadraticCurveTo(x+drift*.45-4.7,-h*.6,x-6,6)
      c.fillStyle=noct?['#0e253b','#18394a','#113047'][i%3]:['#426b33db','#507b35e6','#8b9b47de','#334c30dc'][i%4];c.fill()
      if(i%5===1&&near){
        for(let j=0;j<9;j++)oval(c,x+drift*1.53+j*.77,-h-j*1.3,3.21,1.15,'#e8d193e0',-.7+sin(j*3)*.34)
      }
    }
    c.restore()
  }
}
let mirror
function drawAnimal(c,b,p,t,scale){
  const swimming=b.d.kind==='duck'
  const wet=(swimming||b.d.kind==='shore'||b.d.kind==='heron')&&p.id!=='night'&&!b.fly
  const splashy=b.id==='king'&&b.splash>-.16&&b.splash<.34
  const y=swimming?b.y:b.ground
  const radius=b.scale*(swimming?57:20)
  if(!b.fly){
    c.save()
    if(wet){
      oval(c,b.x,y+.5,radius+2,2.3,'#26363233')
      if(swimming){
        for(let i=0;i<5;i++)ring(c,b.x-b.f*13,y,radius+6,(t*.65+.2*i)%1)
      }
    }else oval(c,b.x,b.ground+1,radius*.94,1.48,'#281a1487')
    c.restore()
  }
  if(wet||splashy){
    c.save()
    c.beginPath();c.rect(0,0,W,splashy?b.sy:y);c.clip()
    drawBird(c,b)
    c.restore()
    if(wet){
      // Reflect the exact live pose in thin rippled bands below the waterline.
      const depth=min(58,b.d.height*b.s*.69),m=scale,x=(b.x-76),w=152
      const mat=c.getTransform()
      const sx=mat.a*x+mat.e,sw=w*m
      if(!mirror){mirror=document.createElement('canvas');mirror.width=512;mirror.height=240}
      const mc=mirror.getContext('2d')
      mc.clearRect(0,0,512,240)
      mc.drawImage(c.canvas,sx,(y-depth*1.12)*m+mat.f,sw,depth*m*1.12,0,0,512,240)
      let band=1.25
      for(let h=0;h<depth;h+=band){
        const v=h/depth
        c.globalAlpha=.35*((1-v)**1.35)*(.85+.15*sin(h*32+t*4))
        const drift=(.82+v*2.45)*sin(h*.82+t*3.91)+.58*sin(h*3-t*2.11)
        c.drawImage(mirror,0,240*(1-(h+band)/depth),512,band*240/depth,x+drift,y+h,w,band+.17)
      }
      c.globalAlpha=1
      for(let i=0;i<3;i++)ring(c,b.x-(swimming?4*b.f:5),y,radius+7,(t*.48+i*.332)%1)
      if(b.dip>.78&&!swimming)ring(c,b.x+b.s*b.f*(b.d.kind==='heron'?110:86),y,15,(t*.94)%1)
      if(swimming&&b.dip>.35)ring(c,b.x+b.f*13,y,radius,(t*.82)%1)
    }
  }else drawBird(c,b)
  if(b.id==='king'&&b.splash>=0&&b.splash<2.6)splash(c,b.sx,b.sy,b.splash)
}
export function scenery(c,area,cam,tinted=true,subject=null){
  const {place:p,t,image}=area
  const {x,y,w,h,width,height}=cam
  const scale=width/w
  c.save()
  c.scale(scale,scale)
  c.translate(-x+w/2,-y+h/2)
  c.drawImage(image,0,0,W,H)
  water(c,area);air(c,area,false)
  const m=c.getTransform().a
  for(const b of area.alive){
    if(b===subject)continue
    if(abs(x-b.x)>w/2+130||abs(y-b.y)>h/2+165)continue
    drawAnimal(c,b,p,t,m)
  }
  if(subject&&area.alive.includes(subject))drawAnimal(c,subject,p,t,m)
  if(p.id==='night'||p.id==='tide'){
    c.fillStyle=p.id==='night'?'#18297825':'#ff9b6b18'
    c.fillRect(0,0,W,H)
  }
  insect(c,area);air(c,area,true)
  if(tinted&&h>375)bank(c,cam,t,p)
  c.restore()
}
export function lensSize(w,h){
  const two=w>=h*1.04
  const r=two?min(w*.31,h*.375):min(w*.467,h*.324)
  return {r,offset:two?r*.48:0,center:h*(two?.467:.463),width:w,dual:two}
}
function rim(c,r,D){
  const turn=Math.acos(D/r)
  c.moveTo(0,-sqrt(r*r-D*D))
  c.arc(D,0,r,turn+PI,PI-turn)
  c.arc(-D,0,r,turn,tau-turn)
  c.closePath()
}
export function optics(c,l,h,progress){
  const {width:w,center:y,r,offset}=l
  if(!progress)return
  c.save();c.translate(w/2,y)
  const R=r*(1+.41*(1-progress)),D=offset
  c.globalAlpha=progress
  c.beginPath();c.rect(-w,-h,w*2,h*2);rim(c,R,D)
  c.fillStyle='#0b1718';c.fill('evenodd')
  for(const [dr,col,lw] of [[-2,'#112329cf',4],[3,'#8f855c',1],[7,'#655c3c90',.8],[-6,'#ffedb96e',1.1]]){
    c.beginPath();rim(c,R+dr,D);c.strokeStyle=col;c.lineWidth=lw;c.stroke()
  }
  c.beginPath();rim(c,R,D);c.clip()
  c.scale(1+D/R,1)
  const glass=c.createRadialGradient(0,0,R*.38,0,0,R)
  glass.addColorStop(0,'#081f2e00');glass.addColorStop(.82,'#09232e22');glass.addColorStop(1,'#051415c7')
  c.fillStyle=glass;c.fillRect(-R,-R,2*R,2*R)
  c.restore()
  c.save();c.globalAlpha=progress
  c.translate(w/2,y);c.strokeStyle='#132924aa';c.lineWidth=1.1;c.shadowColor='#fffdeab5';c.shadowBlur=2
  for(const sign of [-1,1]){
    for(let i=0;i<10;i++){
      const a=(.61+i*.029)*(r+D),height=i%4===0?6:i%2===0?4:2
      c.beginPath();c.moveTo(sign*a,-height);c.lineTo(sign*a,height);c.stroke()
    }
    c.beginPath();c.moveTo(sign*.61*(r+D),0);c.lineTo(sign*.88*(r+D),0);c.stroke()
    for(let s of [-1,1]){
      c.save();c.scale(sign,s);c.beginPath()
      const d=r*.43
      c.moveTo(d,d-13);c.lineTo(d,d-4);c.quadraticCurveTo(d,d,d-4,d);c.lineTo(d-13,d);c.stroke();c.restore()
    }
  }
  c.restore()
}
export function cueRings(c,x,y,t){
  if(t<0||t>4.2)return
  c.save();c.translate(x,y);c.shadowColor='#624014';c.shadowBlur=4;c.lineWidth=1.9
  for(let i=0;i<3;i++){
    const q=(t*.74+i*.333)%1
    c.strokeStyle='rgba(255,249,196,'+((1-q)*.98)+')'
    c.beginPath();c.arc(0,0,26+q*37,0,tau);c.stroke()
  }
  c.restore()
}

