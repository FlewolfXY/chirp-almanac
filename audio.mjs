// Tunings, mallet colours and the little two-note signature of each counter.
const VOICES = {
  fruit: {hz:523, wave:'sine', tail:.12, partial:2, shimmer:.15, slide:1.24, interval:4},
  bake:  {hz:392, wave:'triangle', tail:.085, partial:2.76, shimmer:.13, slide:1.03, interval:7},
  zoo:   {hz:494, wave:'sine', tail:.22, partial:2.48, shimmer:.29, slide:.995, interval:12},
  desk:  {hz:440, wave:'triangle', tail:.08, partial:3.48, shimmer:.19, slide:1, interval:2},
  sweet: {hz:587, wave:'triangle', tail:.15, partial:2, shimmer:.25, slide:.965, interval:9},
  woods: {hz:349, wave:'sine', tail:.13, partial:3.13, shimmer:.24, slide:1.016, interval:5},
  ocean: {hz:440, wave:'sine', tail:.19, partial:2.01, shimmer:.16, slide:.76, interval:7},
  bird:  {hz:659, wave:'sine', tail:.102, partial:2, shimmer:.12, slide:.84, interval:4},
  tea:   {hz:466, wave:'sine', tail:.18, partial:2.72, shimmer:.32, slide:1.004, interval:5},
};
const CUES = new Set(['shutter','birdwindow','portrait','paperbrush','wax','steel','fissure','holo','drawer','rip','slide','turn','newcard','secret','tap','start','open','rare','wish','pair','jackpot','tide','post','steam','gift','finish','preview']);
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

export function createCounterAudio(){
  let ctx, master, compressor, noiseBuffer, resuming;
  let volume=.75, muted=false, waiting=null, lastTear=0, lastBig=0;
  const groups=new Set();
  const level=()=>muted ? 0 : .83 * volume;
  const clock=()=>globalThis.performance?.now?.() ?? Date.now();

  function build(){
    const Constructor=globalThis.AudioContext || globalThis.webkitAudioContext;
    if(!Constructor)return false;
    ctx=new Constructor();
    master=ctx.createGain();
    master.gain.value=level();
    compressor=ctx.createDynamicsCompressor();
    compressor.threshold.value=-15;
    compressor.knee.value=13;
    compressor.ratio.value=5;
    compressor.attack.value=.005;
    compressor.release.value=.10;
    compressor.connect(master);
    master.connect(ctx.destination);
    // Noise is generated once. Offset each cut to keep repeated openings tactile.
    noiseBuffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.45),ctx.sampleRate);
    const samples=noiseBuffer.getChannelData(0);
    for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
    return true;
  }

  function silence(group){
    if(!groups.delete(group))return;
    const now=ctx.currentTime;
    group.bus.gain.cancelScheduledValues(now);
    group.bus.gain.setTargetAtTime(0,now,.006);
    for(const source of group.sources){
      try { source.stop(now+.028); } catch { /* Already ended. */ }
    }
  }

  function updateLevel(){
    if(!master)return;
    const now=ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setTargetAtTime(level(),now,.008);
    if(!level()){
      waiting=null;
      for(const group of groups)silence(group);
      lastTear=0;
      lastBig=0;
    }
  }

  function start(cue,detail){
    const now=ctx.currentTime+.004;
    const voice=VOICES[detail.shopId] || VOICES.fruit;
    const big=cue==='rare' || cue==='jackpot' || cue==='secret';
    const opening=['open','rare','wish'].includes(cue);
    const quick=opening && lastTear>0 && now-lastTear<.15;
    if(opening)lastTear=now;
    // Leave one celebration in the foreground while later taps still make contact.
    if(big){
      for(const other of groups)if(other.big)silence(other);
      lastBig=now;
    }
    if(groups.size>=4){
      const oldest=[...groups].find(g=>!g.big) ?? [...groups][0];
      silence(oldest);
    }
    const group={bus:ctx.createGain(),sources:new Set(),big};
    groups.add(group);
    group.bus.gain.value=big?1:(lastBig>0 && now-lastBig<.6?.68:1);
    group.bus.connect(compressor);

    function route(source,chain,at,end,offset){
      const nodes=[source,...chain];
      for(let i=0;i<nodes.length;i++)nodes[i].connect(nodes[i+1] || group.bus);
      group.sources.add(source);
      source.onended=()=>{
        for(const node of nodes)node.disconnect();
        group.sources.delete(source);
        if(!group.sources.size){
          groups.delete(group);
          group.bus.disconnect();
        }
      };
      if(offset!==undefined)source.start(at,offset);else source.start(at);
      source.stop(end);
    }

    function envelope(at,length,peak,attack){
      const gain=ctx.createGain();
      gain.gain.setValueAtTime(.0001,at);
      gain.gain.exponentialRampToValueAtTime(peak,at+attack);
      gain.gain.exponentialRampToValueAtTime(.0001,at+length);
      return gain;
    }

    function tone(offset,hz,length,peak,wave='sine',slide=1){
      const at=now+offset;
      const osc=ctx.createOscillator();
      osc.type=wave;
      osc.frequency.setValueAtTime(hz*slide,at);
      if(slide!==1)osc.frequency.exponentialRampToValueAtTime(hz,at+length*.58);
      route(osc,[envelope(at,length,peak,Math.min(.008,length*.14))],at,at+length+.004);
    }

    function rustle(offset,length,center,peak,q=.82){
      const at=now+offset;
      const source=ctx.createBufferSource();
      source.buffer=noiseBuffer;
      const band=ctx.createBiquadFilter();
      band.type='bandpass';
      band.Q.value=q;
      band.frequency.setValueAtTime(center,at);
      band.frequency.exponentialRampToValueAtTime(center*.65,at+length);
      const readAt=Math.random()*Math.max(0,noiseBuffer.duration-length-.01);
      route(source,[band,envelope(at,length,peak,Math.min(.01,length*.2))],at,at+length+.003,readAt);
    }

    function mallet(offset,semitones,peak=.18,length=voice.tail){
      const hz=voice.hz*2**(semitones/12);
      tone(offset,hz,length,peak,voice.wave,voice.slide);
      if(voice.shimmer*peak>.012)
        tone(offset,hz*voice.partial,length*.65,peak*voice.shimmer);
    }
    function melody(notes,offset,spacing,peak=.19){
      notes.forEach((note,i)=>mallet(offset+i*spacing,note,peak));
    }
    function kick(offset,peak=.20){
      tone(offset,118,.16,peak,'sine',2.22);
      rustle(offset,.036,1120,peak*.42);
    }
    function fanfareBeat(offset){
      // Two foil hats pick up into a brushed snare and a low tonic on the downbeat.
      rustle(offset,.036,5100,.13,1.0);
      rustle(offset+.052,.045,4900,.155,1.0);
      rustle(offset+.103,.083,1870,.32,.70);
      tone(offset+.106,196,.071,.135,'triangle',1.38);
      tone(offset+.171,voice.hz/4,.20,.23,'sine',1.18);
    }
    function stampChord(offset){
      if(!(Number(detail.pairs)>=3 || detail.clear))return;
      rustle(offset,.055,1850,.24,.70);
      kick(offset,.20);
      [0,4,7].forEach((note,i)=>mallet(offset+i*.009,note,.115,.21));
    }
    function tear(){
      const strength=quick?.64:1;
      rustle(0,.037,2200,.15*strength);
      rustle(.024,.057,3800,.23*strength);
      if(!quick)rustle(.059,.035,2700,.115);
    }
    const n=Math.max(0,Number(detail.index)||0);
    const streak=Math.max(0,Number(detail.streak)||0);
    const sub=[0,2,4,7,9][(Math.floor(n)+Math.min(4,Math.floor(streak)))%5];
    switch(cue){
      case 'portrait': {
        const notes={dawn:[0,4,9],rain:[7,2,-3],moon:[0,7,14],bloom:[4,9,12],glass:[0,12,19],reverse:[9,4,-3]}[detail.dream] || [0,voice.interval,7];
        notes.forEach((pitch,i)=>mallet(i*.115,pitch+sub-5,.14-i*.018,.32));
        break;
      }
      case 'shutter':
        rustle(0,.022,2200,.20); tone(.005,485,.019,.105,'triangle',1.5);
        rustle(.072,.038,1480,.16); rustle(.18,.145,730,.09); break;
      case 'birdwindow':
        rustle(0,.12,840,.09); tone(.125,1290,.069,.095,'sine',.68);
        tone(.228,1480,.074,.075,'sine',1.36); break;
      case 'paperbrush': rustle(0,.075,1600,.06); break;
      case 'wax': rustle(0,.07,2400,.11); mallet(.04,-10,.12,.10); break;
      case 'steel': tone(0,390,.09,.15,'triangle'); tone(.012,1480,.17,.07); break;
      case 'fissure': [0,.04,.09].forEach((t,i)=>tone(t,1050+i*380,.11,.07)); break;
      case 'holo': melody([2,9,14],0,.065,.11); break;
      case 'drawer': rustle(0,.18,650,.15); mallet(.19,4,.18,.26); break;
      case 'rip':
        tear(); rustle(.07,.15,4200,.23); rustle(.15,.11,1800,.13); break;
      case 'slide':
        [0,.042,.084,.126].forEach((t,i)=>rustle(t,.048,1250+i*290,.17)); break;
      case 'turn':
        rustle(0,.047,1300,.13); mallet(.028,sub-5,.16); break;
      case 'newcard':
        rustle(0,.046,1400,.12); mallet(.03,0,.18); mallet(.123,12,.19,.24); break;
      case 'secret':
        rustle(0,.15,2900,.21); kick(.09,.23);
        melody([-12,0,4,7,12,16],.12,.084,.20);
        [0,7,12,19].forEach((v,i)=>mallet(.68+.035*i,v,.15,.38)); break;
      case 'tap':
        tone(0,440,.045,.095,'sine',1.09);
        break;
      case 'start':
        rustle(0,.074,1540,.16);
        mallet(.03,-12,.20);
        mallet(.098,-5,.22);
        mallet(.18,0,.19,.21);
        break;
      case 'open':
        tear();
        mallet(.077,sub-5,.21);
        mallet(.124,sub-5+voice.interval,quick?.105:.155);
        break;
      case 'wish':
        tear();
        kick(.085,.13);
        melody([0,4,7,12],.088,.061,.21);
        tone(.288,voice.hz,.23,.10);
        break;
      case 'rare':
        tear();
        kick(.082,.27);
        melody([-12,0,4,7,12],.086,.058,.23);
        fanfareBeat(.218);
        kick(.384,.17);
        [0,7,16].forEach((note,i)=>mallet(.387+i*.012,note,.15,.34));
        if(detail.hasWish)mallet(.528,19,.135,.24);
        break;
      case 'pair': {
        const pairs=clamp(Math.trunc(Number(detail.pairs)||1),1,4);
        mallet(0,-5,.20,.085);
        mallet(.058,0,.24,.105);
        kick(.128);
        melody([4,7],.13,.058,.22);
        if(pairs>1)mallet(.238,12,.19,.19);
        break;
      }
      case 'jackpot':
        mallet(0,-5,.20,.09);
        mallet(.065,0,.23,.10);
        kick(.145,.27);
        melody([0,4,7,12],.145,.060,.22);
        fanfareBeat(.222);
        kick(.393,.18);
        [0,4,12].forEach((note,i)=>mallet(.395+i*.008,note,.14,.30));
        break;
      case 'tide':
        rustle(0,.19,1470,.18,.6);
        [0,.075,.151].forEach((t,i)=>tone(t,voice.hz*[.78,1,1.5][i],.17,.21,'sine',.53));
        mallet(.238,12,.17);
        break;
      case 'post':
        [0,.095,.19].forEach((t,i)=>{
          rustle(t,.03,1390,.17);
          tone(t,180+i*30,.060,.15,'triangle',1.17);
          mallet(t+.019,[0,4,7][i],.16);
        });
        mallet(.305,12,.20,.19);
        stampChord(.392);
        break;
      case 'steam':
        rustle(0,.20,2650,.23,.53);
        tone(.038,815,.16,.12,'sine',.56);
        mallet(.155,0,.23);
        mallet(.219,7,.19,.20);
        stampChord(.316);
        break;
      case 'gift': {
        const lift=Math.min(3,Math.max(0,(Number(detail.round)||1)-1));
        rustle(0,.063,1500,.135);
        melody([-5+lift,lift,7+lift],.047,.066,.18);
        break;
      }
      case 'finish':
        kick(0,.145);
        melody([7,4,2,0],0,.085,.185);
        mallet(.252,-12,.15,.26);
        break;
      case 'preview':
        tear();
        kick(.095,.18);
        melody([0,voice.interval,12],.09,.082,.22);
        break;
    }
    return true;
  }

  function unlock(){
    if(muted || volume===0)return false;
    try{
      if(!ctx && !build())return false;
      if(ctx.state==='running')return true;
      if(!resuming && ctx.state!=='closed'){
        resuming=Promise.resolve(ctx.resume()).then(()=>{
          const pending=waiting;waiting=null;
          if(pending && level() && ctx.state==='running' && clock()-pending.time<750)
            start(pending.cue,pending.detail);
        }).catch(()=>{waiting=null;}).finally(()=>{resuming=null;});
      }
      return ctx.state==='running';
    }catch{
      waiting=null;return false;
    }
  }

  function play(cue,detail={}){
    if(!CUES.has(cue) || muted || volume===0)return false;
    try{
      if(unlock()){
        waiting=null;
        return start(cue,detail || {});
      }
      if(ctx && ctx.state!=='closed')waiting={cue,detail:detail || {},time:clock()};
    }catch{waiting=null;}
    return false;
  }

  return {
    unlock,play,
    setVolume(value){
      if(!Number.isFinite(value))return;
      volume=clamp(value,0,1);updateLevel();
    },
    setMuted(value){muted=Boolean(value);updateLevel();},
  };
}
