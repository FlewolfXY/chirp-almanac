// A small articulated bird renderer. All positions are in local skeletal units.
// Feather fans, beaks, eyelids, necks, legs and posture are drawn independently.
import {mix,clamp} from './motion.js'
const {sin,cos,PI,atan2,hypot,abs,min,max}=Math
const cream='#fff7e3', ink='#1b2025', sheen='#fffbe9',sh='#1b2037'
let c
const paths=new Map()
function paint(fill,line,w){
  if(fill){c.fillStyle=fill;c.fill()}
  if(line){c.strokeStyle=line;c.lineWidth=w;c.stroke()}
}
function path(s,fill,stroke,w=1){
  let p=paths.get(s)
  if(!p){p=new Path2D(s);paths.set(s,p)}
  if(fill){c.fillStyle=fill;c.fill(p)}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke(p)}
}
function oval(x,y,a,b,color,r=0,line=null,w=.8){
  c.beginPath();c.ellipse(x,y,a,b,r,0,PI*2);paint(color,line,w)
}
function dot(x,y,r,color){oval(x,y,r,r,color)}
function line(a,b,x,y,col,w=1){
  c.beginPath();c.moveTo(a,b);c.lineTo(x,y);paint(null,col,w)
}
function curve(a,b,m,n,x,y,col,w=1){
  c.beginPath();c.moveTo(a,b);c.quadraticCurveTo(m,n,x,y);paint(null,col,w)
}
function poly(coords,col,edge,w=.5){
  c.beginPath();c.moveTo(coords[0],coords[1])
  for(let i=2;i<coords.length;i+=2)c.lineTo(coords[i],coords[i+1])
  c.closePath();paint(col,edge,w)
}
function grad(x,y,x2,y2,...colors){
  const g=c.createLinearGradient(x,y,x2,y2)
  colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));return g
}
function glow(x,y,r,...colors){
  const g=c.createRadialGradient(x,y,0,x,y,r);colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));return g
}
function at(x,y,turn=0,sx=1,sy=sx){c.save();c.translate(x,y);c.rotate(turn);c.scale(sx,sy)}
const end=()=>c.restore()
function feather(x,y,X,Y,w,col,edge='#1a19202b',shaft=false){
  const a=atan2(Y-y,X-x),j=sin(a)*w,k=cos(a)*w,dx=X-x,dy=Y-y
  c.beginPath();c.moveTo(x,y)
  c.bezierCurveTo(x+dx*.18-j,y+dy*.18+k,X-j*.59,Y+k*.59,X,Y)
  c.bezierCurveTo(X+j*.42,Y-k*.42,x+dx*.36+j,y+dy*.36-k,x,y)
  paint(col,edge,.45)
  if(shaft)line(x+dx*.15,y+dy*.15,x+dx*.94,y+dy*.94,'#fff6db47',.48)
}
function eye(b,x,y,r,ring,amount=1){
  const iris=b.d.iris
  at(x,y)
  if(ring)oval(0,0,r*1.51,r*1.39,ring)
  const open=1-b.blink*amount
  if(open<.16){
    curve(-r,0,0,r*.72,r,0,ink,max(.95,r*.32))
  }else{
    c.scale(1,.1+open*.9)
    dot(0,0,r*1.11,ink)
    dot(0,0,r,glow(-.16*r,.23*r,r*1.04,iris,iris,'#201917'))
    dot(.08*r*sin(b.t*2),0,r*(ring&&b.d.kind!=='owl'?.62:.72),'#0d1015')
    dot(r*.22,-.39*r,r*.245,'#fff')
    dot(-.31*r,r*.32,r*.095,'#d8efff')
    curve(-r*.81,-r*.68,0,-r*1.63,r*.8,-.64*r,'#150f11b5',.66)
  }
  end()
}
function claws(x,y,k,col,perch=true){
  if(perch){
    curve(x,y,x+4*k,y-1,x+6*k,y+2,col,1.37)
    curve(x+6*k,y+2,x+7*k,y+4,x+6*k,y+4.3,ink,.68)
    curve(x,y,x+1*k,y,x+2*k,y+3,col,1.5)
    curve(x,y,x-3*k,y-1,x-4*k,y+1,col,1.4)
  }else{
    line(x,y,x+8,y+.8,col,1.4);line(x,y,x+5,y+2,col,1)
  }
}
function flightWing(b,far,span){
  const {d,id,beat:t,gliding:g}=b
  const col=id==='pond'?'#e9ebe9':id==='avocet'?'#ecebe6':id==='king'?'#137695':d.wing
  const tip=(id==='egret'||id==='pond')?'#d8dee1':d.dark
  const up=mix(sin(t-(far?.11:0)),.2,g)
  const tipUp=mix(sin(t-1),.08,g)
  const dir=far?1:-1
  // Elbow and wrist follow the leading edge. The primaries lag the power stroke.
  const ex=dir*(7+(1-up*up)*14)-5,ey=-up*34-6
  const wx=ex+dir*14+8,wy=ey-(up*.56+tipUp*.44)*27
  const reach=.7+up*.23
  at(8,-6,0,span/103*(far?.94:1))
  if(far)c.globalAlpha*=.91
  poly([-15,7,0,-6,ex,ey-2,wx,wy-2,wx-12,wy+tipUp*4,ex-26,ey+up*17,-27,9],col)
  for(let i=0;i<10;i++){
    const p=i/9, ax=mix(wx,ex,p), ay=mix(wy,ey,p)
    const fx=wx+dir*(14+21*(1-abs(tipUp)))*(1-p)-reach*(22+55*p)
    const fy=wy-tipUp*(53-48*p*p)+up*(19*p)-6
    feather(ax+3,ay,fx,fy,8.3,i===9?col:tip,far?'#17212a55':'#4840426e',true)
  }
  for(let i=0;i<8;i++){
    const p=i/8
    feather(mix(ex,0,p),ey*(1-p)-4,mix(ex-48,-32,p),ey*(1-p)+up*12+5,10,col,'#262d394d',true)
  }
  const winglight=grad(0,-36,12,20,far?'#31334233':'#fff4ce50','#25334830')
  for(let i=0;i<9;i++){
    const p=i/9
    const ax=wx*p,ay=wy*p-3
    feather(ax,ay,ax-29-6*p,ay-6*tipUp*p+6,9,col)
    feather(ax,ay,ax-28-6*p,ay-6*tipUp*p+6,8,winglight,null)
  }
  curve(3,-4,ex,ey-9,wx,wy-2,'#ffefd896',2)
  end()
}
function songBill(b){
  const {d,id}=b, len=d.billL||14, h=id==='king'?4.35:3.6
  at(15,2,b.song*.25)
  poly([0,-1.1,len+1,.1,2,h],id==='king'?'#9c4c37':d.bill,ink)
  end()
  poly([14,2,16,-h+1,16+len,2],grad(15,-h,16,2,id==='thrush'?'#ffdc61':'#51535b',d.bill),ink)
  line(16,2,16+len,2,ink,.6)
  dot(18,.1,.65,ink)
  fish(b,len+11,2)
}
function fish(b,x,y){
  if(!b.carry)return
  at(x,y,1.05+.29*sin(b.t*29),b.carry)
  poly([-6,0,-13,-4,-12,3],'#598382')
  oval(0,0,8,2.75,grad(0,-3,0,3,'#184b5f','#b9d3c5','#fffbc3'),0,'#1a4748',.6)
  dot(4,-.45,.86,ink);end()
}
function passHead(b){
  const {id,d}=b
  const fluffy=id==='longtail',king=id==='king'
  const headColor=d.head
  const r=king?1.13:fluffy?1.1:1
  at(0,0,0,r)
  const common='M-20 8 Q-21 -13 -8 -16 Q6 -21 15 -10 Q19 -7 18 1 Q20 11 10 19 Q2 23 -16 16 Z'
  path(common,grad(-6,-17,7,17,headColor,headColor,id==='whiteeye'?'#efce33':king?'#125576':id==='cap'||id==='redstart'?ink:d.chest))
  if(id==='whiteeye'){
    path('M-5 1 Q4 0 17 1 L18 4 Q10 4 1 7Z','#4c5120')
    path('M17 4 Q16 17 8 22 Q-1 27 -8 18 Q0 8 17 4','#f2d841')
  }else if(id==='wagtail'){
    path('M-15 -1 Q-4 -6 4 -14 Q14 -14 18 0 L16 12 Q5 17 -9 14 Q-19 8 -15 -1',cream)
    path('M17 0 Q0 -6 -18 3 Q-5 5 5 2 L17 3Z',ink)
    path('M-11 12 Q1 19 17 6 Q13 24 1 31 Q-1 18 -11 12',ink)
  }else if(king){
    path('M-19 -2 L-3 -6 L15 -3 L18 2 L-7 6 L-24 1Z','#10384a')
    path('M-17 6 Q-7 5 1 1 Q5 6 10 6 L-12 14Z','#cb6528')
    path('M-25 12 Q-19 7 -10 6 Q-15 12 -12 13 Q-18 16 -25 16 Z','#fff5d8')
    path('M16 3 Q17 13 5 22 L-8 16 Q2 18 16 3','#fffbec')
    for(let i=0;i<6;i++){
      const x=-17+i*5,y=-7-sin((i/6)*PI)*6
      feather(x,y,x+5,y-1.7,2,'#47d8f3',null)
      feather(x-2,y+4,x+3,y+3,1.6,'#40afce',null)
    }
    line(-10,5,2,1,'#35cde6',1.5)
  }else if(id==='cap'){
    path('M-20 -1 Q-17 -17 -5 -18 Q10 -21 16 -8 Q3 -10 -7 -4 Z','#fffef5')
    path('M17 1 Q18 20 5 24 L-9 22 Q-16 5 -4 1Z','#22262c')
  }else if(id==='redstart'){
    path('M-18 8 Q-3 -5 16 -6 Q20 9 9 20 L-5 24Z','#242529')
    curve(-10,1,0,-8,14,-7,'#e1dcd3',1.45)
  }else if(id==='longtail'){
    path('M-21 3 Q-12 -9 -1 -15 L8 -13 Q-7 -5 -8 6 L-17 12Z','#3d3539')
    path('M-18 2 L-12 2 L-12 10 L-21 15Z','#aa7261')
    curve(3,-5,7,-8,11,-4,'#e89355',1.5)
  }else if(id==='bulbul'){
    path('M-18 0 Q-21 -15 -24 -28 Q-14 -22 -5 -20 Q12 -18 17 -3 L4 1Z','#262530')
    at(-11,-12,.21*b.fluff);feather(10,7,-12,-25,10,'#262530',null);feather(6,5,-6,-24,6,'#27232c',null);end()
    path('M-17 6 Q-9 17 1 10 Q12 2 17 4 Q18 24 9 25 Q-6 23 -17 6Z','#fffbe6')
    path('M-16 7 Q-5 11 5 3 Q0 14 -6 14Z','#d52e23')
    path('M-10 4 L-4 11 L4 3 L-2 2Z','#f43629')
    line(-13,8,-2,20,'#342929',2.2)
  }else if(id==='thrush'){
    for(let i=0;i<12;i++)oval(-15+(i*7%26),-9+(i*9%15),1.4,.65,'#658ad3',-.63)
  }
  path('M-18 -6 Q-13 -19 0 -17 Q11 -17 16 -8 Q0 -18 -18 -6Z','#fff2cc40')
  for(let i=0;i<9;i++){
    const x=-15+i*2.6
    line(x-1,-12-3*sin(i*.34),x+1,-13-3*sin(i*.34),'#fff2d747',.54)
  }
  songBill(b)
  eye(b,7,-1.5,id==='whiteeye'?4:3.5,id==='whiteeye'?'#fffdf8':null)
  end()
}
function songWing(b){
  const {id,d}=b
  at(-3,-5,.03*b.tail+b.fluff*.08)
  const sw=grad(-8,-19,-18,12,d.wing,d.wing,d.dark)
  for(let i=0;i<7;i++){
    feather(7,0,-47+1.8*i,1+i*2.35,6.5,d.dark,'#eee2c476',true)
  }
  path('M-40 4 Q-29 -18 -6 -17 Q17 -16 17 -1 Q13 12 -6 12 Q-24 12 -40 4Z',sw,'#34242c38',.74)
  for(let j=0;j<3;j++)for(let i=0;i<6;i++){
    const x=5-i*5.4+j*2,y=-11+j*5.6+i*i*.18
    let color=d.wing
    if(id==='king'&&i%2===0)color='#1e82a1'
    feather(x+3,y-2,x-8,y+3,5,color,'#291e282f')
    if(id==='king'||id==='thrush')oval(x-4,y+.75,1.8,.79,id==='king'?'#4dcce1':'#678ae5',-.27)
    else line(x-6,y+2,x-3,y+1,'#fff4cc3d',.77)
  }
  if(id==='wagtail'||id==='longtail'){
    path('M-8 -12 Q-6 0 -24 8 L-17 10 Q-3 4 -4 -9Z','#fff5df')
    line(-21,-6,-35,3,cream,1.6)
    line(-26,9,-40,11,cream,1.1)
  }
  if(id==='redstart')path('M-25 -7 Q-16 -9 -7 -6 L-13 5 L-30 5Z','#fefbf0')
  end()
}
function passerine(b){
  const {id,d,fly}=b,king=id==='king',fluffy=id==='longtail',rust=['plum','redstart','cap'].includes(id)
  const round=1+b.fluff*.065+(fluffy?.18:0)
  const by=b.by+b.chest+3*b.fluff+3*b.peck+4*b.leap
  if(fly<.8)for(const f of [-1,1]){
    let x=6*f-3
    let foot=-b.leap*8+fly*-22
    const tx=x+2-b.leap*6*f
    const k=f<0?(king?'#a43e2b':'#393439'):d.leg
    line(x+2,-23,x-2,-10+foot*.66,k,2.4);line(x-2,-10+foot*.66,tx,foot,k,2)
    if(fly<.3)claws(tx,foot,1,k)
  }
  at(0,by,-.32+fly*.31+b.peck*.94-.08*b.fluff)
  at(-23,4,b.tail+.22-.07*fly)
  for(let i=-2;i<=2;i++){
    const col=rust?'#c85c29':d.dark
    const v=i*(.054+.123*b.fan)
    feather(6,0,-d.tail*cos(v),-d.tail*sin(v),6.4,(id==='redstart'&&i===0)?d.dark:col,(id==='wagtail'||fluffy)&&i===2?cream:'#efd99d69',true)
  }
  end()
  if(fly>.04)flightWing(b,true,king?80:88)
  at(0,0,0,fluffy?.91:1,round)
  const body=grad(-3,-22,5,24,d.back,d.back,d.chest,d.chest)
  oval(0,0,35,22.8,body,-.04,'#65463650')
  path('M-32 4 Q-30 18 -9 22 C11 29 40 14 35 -8 Q27 -17 17 -6 Q-2 15 -32 4Z',grad(20,-7,7,25,d.chest,d.chest,'#361e244a'))
  for(let j=0;j<3;j++)for(let i=0;i<8;i++){
    const x=25-i*5+j,y=8+j*4.4+sin(i*.52)*3
    if(x*x/1120+y*y/532>1)continue
    feather(x+1,y-2,x-1.7,y+2,1.65,id==='thrush'?'#738cca':'#fff1d11a',null)
  }
  if(['wagtail','bulbul'].includes(id))path('M11 -5 L32 -7 Q34 5 25 15 Q20 7 11 -5Z',ink)
  if(id==='king'){
    path('M-39 1 Q-22 -24 12 -22 L8 -16 Q-14 -18 -39 1Z','#20c5ec')
    line(-25,-12,-3,-20,'#83eafa',1.8)
  }
  if(id==='bulbul')feather(-13,13,-36,10,7,'#da3424')
  if(!fly||fly<.28)songWing(b)
  end()
  const headX=king?19:fluffy?18:23
  at(headX+(b.reach*5),-15+b.fluff*3+fly*4+b.reach*5,.27-.24*fly+b.head+b.peck*.2)
  passHead(b);end()
  if(fly>=.28)flightWing(b,false,king?87:91)
  end()
}


function waderLegs(b){
  const {d,id,fly,f}=b,shore=d.kind==='shore',by=b.by+13
  const w=id==='egret'?2.6:id==='stilt'?1.8:2.5
  for(const i of [-1,1]){
    let color=i<0?grad(-6,-26,16,-30,d.leg,'#483039'):d.leg
    const h=i===1&&!shore?b.lift*(1-fly):0
    const tx=-6+i*8,ty=by-8
    const u=(b.stride||0)+(i<0?PI:0)
    const step=b.walk*sin(u),lift=max(0,cos(u))*b.walk
    const fx=mix(tx-i*5-3+step*22-h*7,-85,fly)
    const fy=mix(3-lift*11-h*42,b.by+11+i*3,fly)
    const kx=mix(tx+step*4+4-h*14,-43,fly),ky=mix((ty+fy)*.48-5*h,b.by+14,fly)
    const upper=shore?d.chest:d.wing
    line(tx,ty,tx+(kx-tx)*.51,ty+(ky-ty)*.52,upper,6.7)
    line(mix(tx,kx,.46),mix(ty,ky,.46),kx,ky,color,w+.5)
    line(kx,ky,fx,fy,color,w);dot(kx,ky,w*.77,color)
    line(kx+.3,ky+1,fx+.3,fy,'#ffebc544',.67)
    if(h>.18||id==='night'||fly>.22){
      at(fx,fy,fly*PI)
      claws(0,-1,1,id==='egret'?'#e7bc36':color,id==='night')
      end()
    }
    if(id==='oyster'||id==='gull')claws(fx,-1,1,color,false)
  }
}
function folded(b,rx,ry){
  const {d,id}=b
  at(-3,-5,-.11,rx/45,ry/27)
  const snow=id==='egret',sole=id==='avocet'
  for(let i=0;i<6;i++)feather(1,3,-56+i*1.9,-8+i*3.64,8,d.dark,'#55483f66',true)
  path('M-47 6 Q-33 -20 -3 -21 C24 -24 35 7 16 14 Q-14 25 -47 6Z',grad(0,-23,-10,19,d.wing,d.wing,snow?'#c8cfd2':d.dark),'#5f53452b')
  for(let j=0;j<3;j++)for(let i=0;i<9;i++){
    const x=17-i*5.35-j,y=-13+i*i*.227+8*j-i*j*.65
    if(i===8&&j>1)continue
    const destx=x-11-i*.58,desty=y+6.8
    const col=sole&&i===4?ink:j===2?'#fff4cf21':'#fff8dd1f'
    feather(x+3,y,destx,desty,5.1,col,snow?'#93857548':'#74655340')
    line(x-4,y+2,destx+.4,desty-.3,'#fffaed57',.55)
  }
  if(snow||id==='pond'){
    for(let i=0;i<11;i++){
      const j=i*.97+b.t
      curve(9-i*2,-16+i*2,-25,3+i*.6,-61+sin(j*.3)*6,-1+i*1.43+sin(j)*1.84,'#fffef1a6',i%2?.7:1.2)
    }
  }
  if(sole)path('M-21 -16 Q2 -24 13 -16 L21 6 Q1 2 -4 -6Z','#242332')
  if(id==='oyster')feather(-24,-1,-49,11,6.5,cream)
  if(id==='mallard'){
    path('M-10 -3 L-37 2 L-44 11 L-12 9Z','#fffcd7')
    path('M-13 -1 L-37 4 L-41 9 L-14 7Z','#464282')
  }
  if(id==='moor')curve(4,13,-17,17,-32,9,cream,2.3)
  end()
}
function wader(b){
  const {d,id,fly,fold,dip}=b
  const tall=id==='egret', dark=id==='night',pond=id==='pond',heron=d.kind==='heron'
  const rx=heron?46:40,ry=heron?30:22
  const steel=dark||pond,stilt=id==='stilt',black=id==='oyster',gull=id==='gull',up=id==='avocet'
  const white=black?d.head:d.chest
  const start=tall?26:24
  waderLegs(b)
  at(-5,b.by+(b.chest+dip*6)*(1-fly),.03+dip*.36-fly*.13)
  feather(-17,1,-rx-12,-6,15,d.wing)
  if(fly>.04)flightWing(b,true,heron?136:122)
  oval(0,0,rx,ry,grad(-5,-ry,5,ry,d.back,d.chest,d.chest,'#908477'),-.05,'#4d4f4e63')
  path('M-28 16 Q-10 35 20 18 Q36 12 39 -6 Q33 10 14 15 Q-12 24 -28 16Z','#fff1cb25')
  if(black)oval(18,-4,25,18,white,.2)
  end()
  // Each neck has a separately articulated S curve; the bill follows its tip.
  let hx=tall?45-fold*12:steel?36-fold*9:39,hy=-d.height+13.5+fold*(tall?25:steel?14:4)
  const dist=tall?62:steel?51:41
  const len=heron?(dark?41:pond?42:55):up?53:black?42:gull?27:45
  const a=mix(b.head*.53+.02,up?1.36+.18*sin(b.t*7):1.04,dip)+b.preen*2.29
  hx=mix(hx,start+dist+sin(b.t*5)*dip*2,dip)
  hy=mix(hy,-(len+8)*.8+(up?11:8),dip)
  hx=mix(hx,23,b.preen);hy=mix(hy,b.by-31,b.preen)
  hx=mix(hx,heron?57:65,fly);hy=mix(hy,b.by-13,fly)
  const nw=tall?16.3:steel?24:black?25:gull?19:13.4
  const by=b.by+b.chest+dip*6
  const crook=(heron?1:0)*(1-dip)*(1-fly)
  const c1=38+crook*(steel?20:42),c2=hx-8-crook*(steel?18:34)
  const y1=by+3+dip*18,y2=hy+10+crook*8
  function neck(color,w,x,y){
    c.beginPath();c.moveTo(start+x,by+y);c.bezierCurveTo(c1+x,y1+y,c2+x,y2+y,hx+x,hy+y);paint(null,color,w)
  }
  neck('#544b454d',nw+1.6,0,0)
  neck(grad(0,hy,0,by+12,white,white,black?'#292732':d.chest),nw,0,0)
  neck(black?'#ffffff19':'#fffff282',nw*.34,3.8,0)
  neck(black?'#0f0e2744':'#66584324',nw*.19,-nw*.32,0)
  if(pond)for(let i=-2;i<3;i++)neck('#8e684777',1.44,i*4,1)
  oval(start-2,by+1,16,heron?22:14,grad(start,by-19,start+8,by+20,white,white,'#fce8c22b'),-.25)
  if(fly<.25){
    at(-6,by,dip*.32);folded(b,rx,ry);end()
  }
  at(hx,hy,a*(1-fly)-.03)
  if(heron){
    for(let i=0;i<3;i++){
      curve(-4,-10,-31,-18+i*6,-41-i*4,(dark?30:9)+i*3+sin(b.t*3)*2.1,'#62584959',2.6)
      curve(-4,-10,-31,-18+i*6,-41-i*4,(dark?30:9)+i*3+sin(b.t*3)*2.1,cream,1.55)
    }
  }
  const r=heron?14:12
  oval(0,0,r+4,r,grad(-2,-r,2,r,d.head,white,white),0,'#514b4047',.6)
  if(dark||pond||up){
    path('M-18 3 Q-22 -6 -10 -13 Q0 -20 12 -10 L16 -4 Q4 -8 -7 -3 L-14 5Z',d.head)
  }
  if(stilt)path('M-14 4 Q-24 -7 -11 -11 Q-4 -15 0 -11 Q-9 -6 -14 4Z',ink)
  if(gull)oval(-8,-3,2.8,4.3,'#443b40',.3)
  if(heron)path('M4 -4 L19 -1 L16 4 L4 3Z',dark?'#9cac93':'#d8c74e')
  if(up){
    path('M11 1 Q43 7 67 -8 Q51 8 11 5Z',d.bill)
  }else{
    const h=heron?5:stilt?1.75:4.5
    const q=len+10
    poly([11,-h*.6,q,2,q-(black?2:0),black?5:2.5,11,h+2+b.song*2],d.bill,ink,.45)
    line(12,-h*.6,q,2,black?'#ffad4d':'#fff4dc6e',.82)
    line(15,2,q-2,2,dark?'#171925':'#341f2277',.69)
    if(pond)poly([q-15,.5,q,2,q-15,3.9],ink)
    if(black)line(23,3,q-1,3,'#ff8e32',1.78)
    fish(b,q-5,2)
  }
  eye(b,6,-2,heron?3.82:3.15,black?'#ef6b2d':gull?'#eeecdb':heron&&!dark?'#f2d749':null)
  end()
  if(fly>=.25){at(-7,b.by);flightWing(b,false,heron?132:125);end()}
}
function waterbird(b){
  const {d,id,dip,preen}=b, mallard=id==='mallard'
  const h=mallard?dip*1.13:dip*.38,rx=mallard?47:40
  at(0,-11+dip*13+b.chest,h)
  if(mallard){
    curve(-36,-10,-58,-12,-55,-20,ink,3)
    curve(-55,-20,-51,-25,-48,-18,ink,2.2)
    oval(-34,-8,17,15,'#1e2f32',.13)
  }
  feather(-24,-1,-rx-14,-16-b.tail*18,12,d.dark)
  oval(0,0,rx,25,grad(0,-24,2,23,d.back,d.chest,d.chest,'#686059'),-.05,'#35252b70')
  if(mallard)oval(29,-7,19,24,'#753d2c',-.22)
  else feather(-27,-6,-43,-15-b.tail*15,6,'#fff5e8')
  at(-5,-4)
  folded(b,rx*.9,22)
  end()
  const x=35+5*sin(b.t*6)*(mallard?.22:1)+dip*10-preen*30,y=-36+dip*29+preen*10
  curve(26,-11,37,-17,x,y,mallard?'#743b30':d.head,25)
  if(mallard)oval(32,-19,13,3.47,cream,.03)
  at(x,y,.04+b.head+.34*dip+preen*2.02)
  oval(0,0,18.5,17,glow(5,-6,25,mallard?'#308567':'#444753',d.head,mallard?'#112a36':'#23252f'))
  if(mallard){
    path('M-14 -10 Q-1 -21 13 -8 L16 -4 Q-1 -13 -14 -6Z','#4698876b')
    path('M13 2 Q22 7 38 7 Q46 9 41 13 L17 12 Q12 11 13 2Z','#d09b33')
    path('M14 -2 Q26 5 38 5 Q45 6 43 10 Q36 14 13 8Z',d.bill)
    dot(40,8,2,'#4b3831')
  }else{
    path('M9 -12 Q23 -16 21 -3 L38 6 L15 8Z',d.bill)
    poly([30,2,38,6,30,7],'#ffdc5d')
  }
  eye(b,6,-2,3.5,null)
  end();end()
}
function owl(b){
  const {id,d,fly}=b,sc=id==='scops',y=-41+b.chest
  if(!fly)for(let i=-1;i<=1;i+=2){
    line(i*11,-21,i*10,0,d.leg,4)
    claws(i*9,-1,i,d.leg)
    claws(i*14,-1,-i,d.leg)
  }
  at(0,y)
  feather(-18,-2,-37,48,12,d.wing)
  oval(0,0,28+b.fluff*2.5,40,glow(5,-5,41,d.chest,d.chest,d.wing))
  for(let i=0;i<8;i++)for(let j=0;j<5;j++){
    const x=(i-3.5)*5.3+sin(j*2+i), yy=-6+j*8+(i%2)*3
    if(x*x/680+yy*yy/1250<1){
      curve(x-2,yy,x,yy+1,x+2,yy-1,'#6c412d85',1.3)
      feather(x,yy,x+.6,yy+6,sc?1.6:3,d.wing,null)
    }
  }
  for(let i of [-1,1]){
    at(23*i,-4,0,i,1)
    if(fly>.2)flightWing(b,true,87)
    else{
      oval(2,0,10,36,d.wing,.02)
      for(let k=0;k<7;k++)for(let j=0;j<3;j++)oval(-3+5*j,k*7-13+j,1.5,2.4,k%2?'#dec498':d.head,1.17)
    }
    end()
  }
  end()
  at(0,y-31+4*b.fluff,b.tilt+b.head*.25)
  oval(0,0,33,28,glow(0,0,34,d.chest,d.head,d.dark))
  for(let i of [-1,1]){
    at(0,0,0,i,1)
    if(sc){
      feather(15,-10,33,-37-7*b.fluff,14,d.dark)
      feather(17,-13,32,-35-6*b.fluff,9,'#b18c66')
      feather(14,-14,31,-35-6*b.fluff,4,d.wing)
    }
    oval(13,4,15,18,glow(12,-1,21,d.dark,d.dark,d.chest,d.head),.33)
    for(let k=0;k<10;k++){
      const a=k*.45-1.86
      line(13+12*cos(a),3+15*sin(a),13+15*cos(a),3+18*sin(a),k%2?'#ffe2aaab':'#422c1a99',1.35)
    }
    for(let k=0;k<12;k++){
      const x=2+k*7%24
      oval(x,-24+(k%4)*3.7+x*.19,1.05,1.64,'#ecd7ae98',-.25)
    }
    eye(b,12.5+b.fold,0,8.2,ink)
    path('M2 -3 Q9 -14 29 -15 Q14 -9 7 -4 L4 5Z','#efd4a5')
    curve(4,-6,13,-13,28,-15,'#5d4432',1.4)
    end()
  }
  path('M-5 6 Q0 -2 5 6 L0 17Z',d.bill,'#473431',.65)
  if(b.song>.4)oval(0,14,3,b.song*4,ink)
  end()
}
export function drawBird(ctx,b){
  if(b.opacity<=0)return
  c=ctx
  c.save()
  c.translate(b.x,b.y)
  c.scale(b.s*b.f,b.s)
  c.globalAlpha*=b.opacity;c.lineCap='round';c.lineJoin='round'
  if(b.fly){c.translate(0,b.by);c.rotate(b.angle);c.translate(0,-b.by)}
  if(b.d.kind==='duck')waterbird(b)
  else if(b.d.kind==='song')passerine(b)
  else if(b.d.kind==='owl')owl(b)
  else wader(b)
  c.restore()
}

