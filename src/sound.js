// Original nocturne in D-flat. Each chart entry gives a bass note, the
// piano's inner voices, and a set of upper tones for the improvised line.
const chords = {
  Db:   [37,[53,56,60,63],[65,68,70,72,75,77,80]],
  Db6:  [37,[53,58,63,68],[65,68,70,73,75,77,80]],
  FmC:  [36,[53,56,63,67],[65,67,68,72,75,77,79]],
  Bbm:  [34,[49,53,56,60],[65,68,70,72,73,75,77,80]],
  Bb11: [34,[49,56,60,63],[65,68,70,72,73,75,77,80]],
  Abm:  [44,[54,59,63,70],[66,68,70,73,75,78,80]],
  Db13: [37,[53,59,63,70],[65,68,70,73,75,77,80]],
  Gb:   [42,[53,58,61,68],[65,68,70,73,75,77,80]],
  Gb6:  [42,[51,58,61,68],[66,68,70,73,75,78,80]],
  Gbm:  [42,[51,57,61,68],[66,68,69,73,75,78,80]],
  Fm:   [41,[51,56,60,67],[65,67,68,72,75,77,79]],
  Bb13: [34,[50,56,60,67],[65,67,70,72,74,77,79]],
  Bb7:  [34,[50,56,61,66],[66,68,70,73,74,78,80]],
  Ebm:  [39,[54,58,61,65],[65,66,68,70,73,75,77,80]],
  Eb11: [39,[49,54,58,65],[65,68,70,73,75,77,80]],
  Ab:   [44,[54,60,63,65],[65,68,70,72,75,77,80]],
  AbGb: [42,[51,56,60,65],[65,68,70,72,75,77,80]],
  Sus:  [44,[54,58,61,65],[65,68,70,73,75,77,80]],
  Cb:   [35,[51,54,58,61],[66,68,70,73,75,78,80]],
  C7:   [36,[52,55,58,61],[64,67,70,73,76,79]],
  DbF:  [41,[49,56,60,63],[65,68,70,72,75,77,80]]
}

const charts = [
  ['Db','FmC','Bb11','Abm Db13','Gb','Gbm','Fm Bb13','Ebm Ab'],
  ['Db6','DbF','Gb','AbGb','Fm','Bb11','Ebm','Sus Ab'],
  ['Gb','Fm Bbm','Ebm','Abm Db13','Gb6','Cb','Ebm','Sus Ab'],
  ['Bbm','Fm','Gb','AbGb','Fm','Bb7','Eb11','Sus Ab'],
  ['Db','Db6','Abm','Db13','Gb','Gbm','Fm Bb7','Ebm Ab'],
  ['Gb','C7','Fm','Bbm','Gb6','Fm Bb13','Ebm','Ab']
]
const figures = [
  [[.53,0],[1.55,1],[2.04,-1]],
  [[.08,0],[2.51,-1],[3.07,-2]],
  [[1.06,0],[1.6,1],[2.62,2]],
  [[.04,0],[1.58,-2]],
  [[.63,0],[2.03,1]],
  [[1.58,0],[2.08,-1],[3.09,0]],
  [[.05,0]],[[.05,0],[2.57,2]],[[1.54,0]],[],[]
]
const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v))
const choose=a=>a[Math.floor(Math.random()*a.length)]
const hz=p=>440*2**((p-69)/12)

function install(ctx) {
  const {sampleRate:rate}=ctx
  const gain=(to,value)=>{
    const node=ctx.createGain()
    node.gain.value=value
    node.connect(to)
    return node
  }
  const filter=(to,type,hz,q=.55)=>{
    const f=ctx.createBiquadFilter()
    f.type=type
    f.frequency.value=hz
    f.Q.value=q
    f.connect(to)
    return f
  }
  const stereo=(to,pan)=>{
    const p=ctx.createStereoPanner()
    p.pan.value=pan
    p.connect(to)
    return p
  }
  const master=gain(ctx.destination,0)
  const comp=ctx.createDynamicsCompressor()
  comp.threshold.value=-16
  comp.knee.value=9
  comp.ratio.value=3
  comp.attack.value=.012
  comp.release.value=.38
  comp.connect(master)
  const output=filter(comp,'highpass',34)
  const piano=filter(output,'lowpass',3900,.5)

  // A diffuse stereo room with a short pre-delay and softer late reflections.
  const room=ctx.createConvolver()
  const ir=ctx.createBuffer(2,Math.ceil(rate*3.65),rate)
  for(let ch=0;ch<2;ch++) {
    const d=ir.getChannelData(ch)
    let low=0,power=0
    for(let i=Math.floor(rate*.027);i<d.length;i++){
      const t=i/rate-.027
      low+=(Math.random()*2-1-low)*(.36/(1+1.35*t))
      const sample=low*(1-Math.exp(-35*t))*Math.exp(-1.6*t)
      d[i]=sample
      power+=sample*sample
    }
    const norm=.51/Math.sqrt(power)
    for(let i=0;i<d.length;i++)d[i]*=norm
  }
  room.normalize=false
  room.buffer=ir
  room.connect(filter(output,'highpass',185))
  const send=gain(room,.32)
  piano.connect(send)
  // Opposing delays gently widen the suspended notes.
  for(const sign of [-1,1]){
    const delay=ctx.createDelay(.05)
    delay.delayTime.value=.019+sign*.003
    const lfo=ctx.createOscillator()
    lfo.frequency.value=.26+sign*.041
    lfo.connect(gain(delay.delayTime,.0018))
    lfo.start()
    piano.connect(delay)
    delay.connect(stereo(gain(output,.135),sign*.89))
  }

  // Filtered stereo air and traffic. Two different loop lengths and a
  // slow swell keep the shoreline sound independent of the piano rhythm.
  function atmosphere(length,lo,hi,cycle){
    const level=gain(output,0)
    const lp=filter(level,'lowpass',hi)
    const hp=filter(lp,'highpass',lo)
    const swell=gain(hp,.8)
    const lfo=ctx.createOscillator()
    lfo.frequency.value=cycle
    lfo.connect(gain(swell.gain,.21))
    lfo.start()
    const b=ctx.createBuffer(2,Math.ceil(length*rate),rate)
    for(let k=0;k<2;k++){
      const d=b.getChannelData(k)
      for(let j=0;j<d.length;j++)d[j]=Math.random()*2-1
    }
    const src=ctx.createBufferSource()
    src.buffer=b
    src.loop=true
    src.connect(swell)
    src.start()
    return level.gain
  }
  const city=atmosphere(5.71,80,330,.042)
  const air=atmosphere(7.23,320,1460,.103)
  const rain=atmosphere(6.31,1100,6400,.064)
  let dark=.5
  function mix(x,y,z,light,wet=0,snow=0) {
    const t=ctx.currentTime
    dark=clamp(light/3)
    const water=clamp(.17+(x-440)/1150)
    const above=clamp(y/1350)
    const center=clamp(1-Math.hypot(x,z*.68)/3900)
    city.setTargetAtTime((.024+.068*center)*(1-.68*water)*(1-.74*above)*(1-.42*dark),t,.9)
    air.setTargetAtTime(.012+.024*water+.01*above+.012*snow,t,1.3)
    rain.setTargetAtTime(.045*wet,t,.39)
    piano.frequency.setTargetAtTime(4200-1700*dark,t,1.35)
    send.gain.setTargetAtTime(.28+.09*dark+.08*above,t,1.7)
  }

  const wave=partials=>ctx.createPeriodicWave(new Float32Array(partials.length),Float32Array.from(partials))
  const soft=wave([0,1,.145,.05,.015,.006])
  const round=wave([0,1,.43,.21,.065,.028])
  function note(p,start,volume,length,bass=false) {
    const f=hz(p)*(1+Math.random()*.0012-.0006)
    const source=ctx.createOscillator()
    source.setPeriodicWave(bass?round:soft)
    source.frequency.value=f
    const pan=bass?0:clamp((p-63)*.025,-.43,.43)
    const end=start+length
    const release=bass ? .34 : .86
    const voice=gain(stereo(bass?output:piano,pan),0)
    const a=voice.gain
    const peak=volume*(.92+Math.random()*.14)
    a.setValueAtTime(0,start)
    a.linearRampToValueAtTime(peak,start+(bass ? .027 : .009))
    a.exponentialRampToValueAtTime(peak*(bass ? .77 : .71),start+.21)
    a.exponentialRampToValueAtTime(peak*.69*Math.exp(-length*(bass ? .60 : .56)),end)
    a.exponentialRampToValueAtTime(.00001,end+release)
    if(!bass){
      // The short, slightly inharmonic tine transient decays before the body.
      const hammer=ctx.createOscillator()
      hammer.frequency.value=f*2.002+1.2
      const envelope=gain(source.frequency,0)
      const depth=envelope.gain
      depth.setValueAtTime(f*(.31+3.7*peak)*(1-.28*dark),start)
      depth.exponentialRampToValueAtTime(f*.027,start+.56)
      depth.exponentialRampToValueAtTime(.001,start+1.1)
      hammer.connect(envelope)
      hammer.start(start)
      hammer.stop(start+1.1)
      const tine=ctx.createOscillator()
      tine.frequency.value=f*4.018+.7
      const ring=gain(voice,0)
      ring.gain.setValueAtTime(.25,start)
      ring.gain.exponentialRampToValueAtTime(.0001,start+.81)
      tine.connect(ring)
      tine.start(start)
      tine.stop(start+.82)
    }
    source.connect(voice)
    source.start(start)
    source.stop(end+release+.02)
  }

  let chart=0, bar=0, when=-1, lastNote=72, prevFigure=null, opening=true
  function playBar(){
    const beat=60/(70-dark*7+Math.random()*2)
    const harmony=charts[chart][bar].split(' ')
    const span=4*beat/harmony.length
    const intensity=(.91+Math.random()*.14)*(1-.08*dark)
    for(let i=0;i<harmony.length;i++){
      const [root,body,colors]=chords[harmony[i]]
      const time=when+i*span
      note(root,time,.134*intensity,span*(.75+Math.random()*.2),true)
      const roll=.012+Math.random()*.039
      const lag=.023+Math.random()*.05
      const voiced=body.filter((_,k)=>opening||k!==1||Math.random()>.33)
      if(Math.random()<.22)voiced.reverse()
      voiced.forEach((p,k)=>{
        const duration=span*(.72+Math.random()*.27)
        note(p,time+lag+k*roll,.062*intensity,duration)
      })
      if(!opening&&span>3&&Math.random()<.23){
        note(root+7,time+beat*2.57,.061*intensity,beat*.93,true)
      }
      const target=lastNote*.62+(.38*73)+choose([-4,-2,0,1,3])
      const options=colors.filter(p=>!voiced.includes(p)&&Math.abs(p-Math.max(...voiced))!==1)
      let index=0
      for(let k=1;k<options.length;k++){
        if(Math.abs(options[k]-target)<Math.abs(options[index]-target))index=k
      }
      let figure=choose(figures)
      if(figure===prevFigure)figure=choose(figures)
      if(bar===7&&i===harmony.length-1)figure=[]
      if(opening)figure=[[.26,0],[1.53,1],[2.56,-1]]
      prevFigure=figure
      const phrase=figure.filter(([b])=>b*beat<span-.28)
      for(let j=0;j<phrase.length;j++){
        const [b,step]=phrase[j]
        const p=options[clamp(index+step,0,options.length-1)]
        if(lastNote===p&&j>0)continue
        const next=phrase[j+1]?.[0]??span/beat
        const length=Math.max(.31,Math.min(2.4,(next-b)*beat*.85))
        note(p,time+b*beat+.025+Math.random()*.049,(j ? .066 : .079)*intensity,length)
        lastNote=p
      }
    }
    opening=false
    when+=beat*4
    if(++bar===8){
      bar=0
      chart=choose(charts.map((_,i)=>i).filter(i=>i!==chart))
    }
  }
  function schedule(){
    const now=ctx.currentTime
    if(when<now)when=now+.06
    while(when<now+2.35)playBar()
  }
  return {mix,schedule,level:master.gain}
}

export function soundtrack(){
  let ctx, audio, timer, sleep, active=false, lastMix=-1, change=0
  let X=0,Y=140,Z=0,L=1
  function set(x,y,z,light,wet=0,snow=0){
    X=x;Y=y;Z=z;L=light
    if(active&&ctx.currentTime-lastMix>.17){
      lastMix=ctx.currentTime
      audio.mix(x,y,z,light,wet,snow)
    }
  }
  async function toggle(){
    if(typeof AudioContext==='undefined')return false
    if(!ctx){
      ctx=new AudioContext({latencyHint:'playback'})
      audio=install(ctx)
    }
    clearTimeout(sleep)
    clearInterval(timer)
    const request=++change
    active=!active
    if(active){
      try { await ctx.resume() }
      catch(error){if(request===change)active=false;throw error}
      if(request!==change)return active
      audio.mix(X,Y,Z,L)
      audio.schedule()
      timer=setInterval(audio.schedule,450)
      audio.level.setTargetAtTime(.87,ctx.currentTime,.11)
    }else{
      audio.level.setTargetAtTime(0,ctx.currentTime,.041)
      sleep=setTimeout(()=>{if(!active)ctx.suspend()},390)
    }
    return active
  }
  return {toggle,set}
}
