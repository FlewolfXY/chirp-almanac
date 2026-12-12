// Quiet, layered soundscape. The calls are musical interpretations, synthesized locally.
const calls={
  pip:[[0,.12,3450,5100,3900],[.21,.095,3990,4870,4150]],
  chirp:[[0,.1,2900,3750,3300],[.16,.088,3800,4400,3800],[.28,.11,3550,4100,3500]],
  zit:[[0,.071,2540,3800,3220],[.08,.15,3560,3720,1900]],
  tiny:[[0,.09,4220,5360,3900],[.13,.09,3750,4900,4100],[.31,.18,4210,4790,3200]],
  trill:Array.from({length:7},(_,i)=>[i*.086,.08,2350+i*92,3360+i*80,2250]),
  flute:[[0,.22,1490,2010,1940],[.25,.12,2090,2280,1990],[.45,.32,1920,1690,1450]],
  warble:[[0,.14,2100,2700,2480],[.17,.12,2200,2250,1870],[.34,.19,1400,2320,1970],[.54,.16,2040,2620,1840]],
  peep:[[0,.13,1320,1700,1570],[.21,.16,1450,1630,1390],[.42,.12,1270,1480,1310]],
  whit:[[0,.18,1760,2490,2200],[.29,.26,2200,2300,1550]],
  tik:[[0,.08,870,1690,1140],[.4,.17,1130,1540,790]],
  gull:[[0,.24,830,1220,980],[.25,.14,1020,1350,870],[.44,.41,870,1140,580]],
  hoot:[[0,.5,436,494,402],[.65,.36,418,435,390]],
  tu:[[0,.21,824,936,823],[.39,.24,801,948,835],[.85,.23,803,932,826]],
  quack:[[0,.22,363,452,223],[.29,.15,355,412,271],[.53,.12,381,448,271]],
  croak:[[0,.27,355,397,219],[.36,.18,270,380,221]]
}
export function makeSound(enabled=true){
  let ctx,bus,noise,delay,wet,wind=[],place='lake'
  const api={on:enabled,open,mute,change,call,fx,air,hidden}
  let wanted=false
  function open(){
    if(!api.on)return
    try{
      if(!ctx){
        const Audio=window.AudioContext||window.webkitAudioContext
        if(!Audio)return
        ctx=new Audio()
        bus=ctx.createGain();bus.gain.value=.59
        const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-14
        limiter.ratio.value=4;bus.connect(limiter).connect(ctx.destination)
        noise=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate)
        const arr=noise.getChannelData(0)
        for(let i=0;i<arr.length;i++)arr[i]=Math.random()*2-1
        delay=ctx.createDelay();delay.delayTime.value=.137
        wet=ctx.createGain();wet.gain.value=.095
        const damp=ctx.createBiquadFilter();damp.frequency.value=2850
        delay.connect(damp).connect(wet).connect(bus)
        change(place)
      }
      wanted=true
      if(ctx.state!=='running')ctx.resume().catch(()=>{})
    }catch{api.on=false}
  }
  function mute(value){
    api.on=!value
    if(!value)open()
    if(ctx)bus.gain.setTargetAtTime(value?0:.59,ctx.currentTime,.035)
  }
  function hidden(){
    if(!ctx)return
    if(document.hidden)ctx.suspend().catch(()=>{})
    else if(api.on&&wanted)open()
  }
  function position(node,pan=0,echo=false){
    if(ctx.createStereoPanner){
      const p=ctx.createStereoPanner()
      p.pan.value=Math.min(.96,Math.max(-.96,pan));node.connect(p);node=p
    }
    node.connect(bus);if(echo)node.connect(delay)
  }
  function hiss(offset,duration,freq,quality,volume,pan=0,loop=false){
    const t=ctx.currentTime+offset,s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain()
    s.buffer=noise;s.loop=loop
    f.type='bandpass';f.frequency.value=freq;f.Q.value=quality
    s.connect(f).connect(g);position(g,pan)
    g.gain.value=0
    s.start(t,Math.random()*1.75)
    if(loop){
      g.gain.setTargetAtTime(volume,t,.64)
      const o=ctx.createOscillator(),a=ctx.createGain()
      o.frequency.value=.08+Math.random()*.16;a.gain.value=volume*.36
      o.connect(a).connect(g.gain);o.start()
      wind.push(()=>{g.gain.setTargetAtTime(0,ctx.currentTime,.22);o.stop(ctx.currentTime+.09);s.stop(ctx.currentTime+1)})
    }else{
      g.gain.setValueAtTime(0,t)
      g.gain.linearRampToValueAtTime(volume,t+Math.min(.35,duration*.24))
      g.gain.exponentialRampToValueAtTime(.0001,t+duration)
      s.stop(t+duration+.01)
    }
  }
  function change(id){
    place=id;if(!ctx)return
    for(const stop of wind)stop()
    wind=[]
    hiss(0,1,290,.7,.156,-.48,true);hiss(0,1,610,.86,.062,.65,true)
    if(id==='stream'||id==='lake')hiss(0,1,2500,.94,id==='lake'?.017:.078,.24,true)
    if(id==='grove')hiss(0,1,1720,1.3,.034,-.5,true)
    if(id==='tide')hiss(0,1,1250,1.1,.112,.05,true)
  }
  function tone(offset,duration,lo,mid,hi,vol,pan=0,voice='sine',rate=0,depth=0){
    const time=ctx.currentTime+offset,o=ctx.createOscillator(),g=ctx.createGain(),end=time+duration
    o.type=voice
    o.frequency.setValueAtTime(lo,time);o.frequency.exponentialRampToValueAtTime(mid,time+duration*.36);o.frequency.exponentialRampToValueAtTime(hi,end)
    g.gain.setValueAtTime(.00001,time)
    g.gain.linearRampToValueAtTime(vol,time+duration*.17)
    g.gain.exponentialRampToValueAtTime(Math.max(.0002,vol*.68),time+duration*.57)
    g.gain.exponentialRampToValueAtTime(.00001,end)
    if(rate){
      const lfo=ctx.createOscillator(),amt=ctx.createGain()
      amt.gain.value=depth;lfo.frequency.value=rate
      lfo.connect(amt).connect(o.frequency);lfo.start(time);lfo.stop(end)
    }
    o.connect(g);position(g,pan,true);o.start(time);o.stop(end+.02)
  }
  const ready=()=>api.on&&ctx&&ctx.state!=='suspended'&&!document.hidden
  function call(b,pan=0,volume=1){
    if(!ready())return
    const v=b.d?.voice||b.voice||b
    const pitch=.96+Math.random()*.06
    const rasp=v==='croak'||v==='quack'
    for(const [t,d,a,m,z] of calls[v]||calls.pip){
      const gain=volume*(m>3400?.042:m>1900?.065:m>1000?.087:.145)
      tone(t,d,a*pitch,m*pitch,z*pitch,gain,pan,rasp?'triangle':'sine',rasp?68:24,rasp?60:a*.015)
      tone(t,d*.94,a*1.99,m*2,z*1.98,gain*(rasp?.54:.115),pan,'sine',39,a*.012)
      if(rasp){
        hiss(t,d,1220,4,gain*1.9,pan)
        tone(t,d*.86,a*3,m*3,z*3,gain*.39,pan,'sine',78,63)
      }
    }
  }
  function fx(k,pan=0){
    if(!ready())return
    if(k==='shutter'){
      hiss(0,.063,2100,.84,.39);hiss(.082,.076,1240,1.35,.41)
      tone(0,.08,330,141,62,.32);tone(.08,.092,430,195,121,.18)
    }else if(k==='lift'||k==='down'){
      hiss(0,.32,980,1.24,.16)
      tone(.085,.105,480,286,125,.18);hiss(.115,.092,2740,2,.16)
    }else if(k==='page')hiss(0,.21,2380,1.14,.17)
    else if(k==='new'){
      [784,1175,1568].forEach((n,i)=>tone(i*.104,.48,n,n,n,.041))
    }else if(k==='step'){
      hiss(0,.265,460,.86,.26,pan);hiss(.095,.215,1800,.82,.082,pan)
    }else if(k==='splash'){
      hiss(0,.55,2480,.75,.26,pan)
      for(let i=0;i<6;i++)tone(i*.045,.16,472+i*117,926+i*190,984,.036,pan)
    }else tone(0,.061,540,297,146,.1)
  }
  function air(){
    if(!ready())return
    const pan=Math.random()*1.8-.9
    if(place==='night'){
      for(let i=0;i<5;i++)tone(.084*i,.074,3940,4200,4080,.014,pan)
    }else if(place==='tide'){
      hiss(0,1.78,1405,.82,.17,pan)
    }else if(place==='lake'||place==='stream'){
      const q=300+Math.random()*380
      tone(0,.14,q,1.27*q,2.6*q,.045,pan)
      hiss(.05,.25,2200,1.4,.067,pan)
    }else hiss(0,.98,3100,1.22,.05,pan)
  }
  return api
}

