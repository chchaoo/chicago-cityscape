import * as T from 'three'
import {landmarks,isLandmark} from './landmarks.js'
export const scenes=[
 ['The Lakefront',2210,172,1560,-40,112,246,31,1.08],
 ['Navy Pier',1890,66,-469,1670,49,-550,37,2],
 ['Chicago River',538,58,-218,80,40,-193,51,1.95],
 ['Marina City',110,103,-142,-87,96,-140,59,1.1],
 ['Willis Tower',-866,506,1425,-662,290,808,54,1.9],
 ['Grant Park',957,93,1365,735,56,1174,54,1.03],
 ['Millennium Park',530,55,557,483,12,375,49,0],
 ['Magnificent Mile',675,282,-1960,365,203,-1210,49,1.51],
 ['The Loop',-1280,920,1170,-156,82,195,44,2.52]
]
export const sites=[...landmarks,
 {name:'Cloud Gate',x:370,z:446,h:10,w:15,d:22,shot:[413,10,461,370,5,446,42]},
 {name:'Buckingham Fountain',x:733,z:1211,h:41,w:68,d:68,shot:[810,19,1295,733,14,1210,43]},
 {name:'Jay Pritzker Pavilion',x:491,z:351,h:36,w:80,d:55,shot:scenes[6].slice(1)},
 {name:'Centennial Wheel',x:1687,z:-556,h:60,w:10,d:56,shot:scenes[1].slice(1)}
]
const clamp=T.MathUtils.clamp
const TAU=Math.PI*2
const offset=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
const V=T.Vector3
function pose(arr){
 const [x,y,z,a,b,c,f]=arr
 const dx=x-a,dz=z-c
 return {x:a,y:b,z:c,yaw:Math.atan2(dx,dz),pitch:Math.atan2(y-b,Math.hypot(dx,dz)),r:Math.hypot(dx,y-b,dz),f}
}
function eye(s){
 const planar=s.r*Math.cos(s.pitch)
 return new V(s.x+Math.sin(s.yaw)*planar,s.y+s.r*Math.sin(s.pitch),s.z+Math.cos(s.yaw)*planar)
}
function mapHeights(db){
 const c=document.createElement('canvas')
 const size=3200
 c.width=c.height=size
 const g=c.getContext('2d',{alpha:false,willReadFrequently:true})
 g.translate(size/2,size/2)
 g.scale(.5,.5)
 function color(h,i){g.fillStyle='rgb('+Math.min(255,Math.ceil(h*.5))+','+i+',0)'}
 for(const [h,...rings] of db.buildings.slice().sort((a,b)=>a[0]-b[0])){
   if(isLandmark(h,rings[0]))continue
   color(h,0)
   g.beginPath()
   for(const p of rings){g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath()}
   g.fill('evenodd')
 }
 sites.forEach((s,i)=>{
   g.save();g.translate(s.x,s.z);g.rotate(-(s.yaw||0))
   color(s.h,i+1)
   g.fillRect(-s.w/2,-s.d/2,s.w,s.d)
   g.restore()
 })
 const raw=g.getImageData(0,0,size,size).data
 c.width=c.height=1
 return (x,z,component=0)=>{
   if(Math.max(Math.abs(x),Math.abs(z))>=size)return 0
   return raw[4*(Math.floor((z+size)*.5)*size+Math.floor((x+size)*.5))+component]*(component?1:2)
 }
}
export function navigation(canvas,camera,db,ui){
 const heights=mapHeights(db)
 let current=pose(scenes[0].slice(1)), goal={...current}, flight=null
 let tour=false,paused=false,elapsed=0,startAngle=0,index=0,light=1.08,toLight=light,clickTime=0
 let river=false,playing=false,progress=0
 const path=db.geo.riverRoute
 const track=new T.CatmullRomCurve3(Array.from({length:path.length/2},(_,i)=>new V(path[i*2],0,path[i*2+1])))
 track.arcLengthDivisions=1200
 const length=track.getLength(),span=3020
 function riverPose(t){
   const d=(t*span+435)/length
   const p=track.getPointAt(d)
   const target=track.getPointAt(d+124/length)
   const front=track.getPointAt(d+68/length)
   target.lerp(front,.44)
   const altitude=26+8*Math.cos(t*10)+7*Math.cos(t*23)
   return pose([p.x,altitude,p.z,target.x,altitude+7+6*Math.cos(t*18),target.z,64])
 }
 function cruise(){
   stop()
   river=playing=true;progress=0;index=2
   ui.title('River flight',-1,'CHICAGO RIVER')
   ui.river(true,true)
   ui.distance(0,0)
   fly(riverPose(0))
 }
 function seek(value){
   if(!river)return
   flight=null;progress=clamp(value,0,1)
   playing=false
   current=riverPose(progress);goal={...current}
   ui.river(true,false)
 }
 const keys=new Set(), pointers=new Map()
 const flyingKeys=['KeyW','KeyS','KeyA','KeyD','KeyE','KeyQ','ArrowUp','ArrowDown','ArrowLeft','ArrowRight']
 function fly(dest,duration,arc){
   const a=eye(current),b=eye(dest)
   const gap=a.distanceTo(b)
   if(gap<1){current={...dest};goal={...dest};flight=null;return}
   let lift=arc??Math.min(310,gap*.122)
   const liftCurve=t=>Math.pow(Math.sin(Math.PI*t),.68)
   for(let i=1;i<360;i++){
     let k=i/360
     const h=heights(a.x+(b.x-a.x)*k,a.z+(b.z-a.z)*k)
     if(h>0)lift=Math.max(lift,Math.min(675,(h+20-(a.y+(b.y-a.y)*k))/liftCurve(k)))
   }
   const turn=offset(current.yaw,dest.yaw)
   const seconds=tour?clamp(2.4+gap/1400+Math.abs(turn)*.48,2.7,6.1):clamp(1.25+gap/1350,1.5,3.55)
   flight={start:{...current},a,b,dest,lift,turn,curve:liftCurve,dt:0,duration:duration||seconds}
   goal={...dest}
 }
 function setLight(value){
   toLight=value;ui.time(Math.round(value))
 }
 function stop(){
   if(tour||paused){tour=false;paused=false;ui.tour(false)}
   if(river){
     river=playing=false;ui.river(false,false)
     ui.title('Chicago River',2)
   }
 }
 function manual(){
   stop()
   if(flight){goal={...current};flight=null}
   ui.tooltip(null)
 }
 function view(i,withLight=false){
   index=(i+scenes.length)%scenes.length
   const dest=scenes[index]
   const frame=pose(dest.slice(1))
   fly(frame)
   startAngle=frame.yaw
   elapsed=0
   if(withLight||tour)setLight(dest[8])
   ui.title(dest[0],index)
 }
 function play(){
   if(river){
     if(progress>=1){progress=0;fly(riverPose(0))}
     playing=!playing;ui.river(true,playing);return
   }
   if(paused){paused=false;tour=true;ui.tour(true);return}
   if(tour){tour=false;paused=true;ui.tour(false,true);return}
   tour=true;ui.tour(true)
   view(index,true)
 }
 function scene(i){stop();view(i)}
 function landmarkPose(k){
   const s=sites[k]
   if(s.shot)return pose(s.shot)
   if(k===0)return pose(scenes[4].slice(1))
   if(k===1)return pose(scenes[7].slice(1))
   const framed={
     5:[62,131,-106,-84,105,-153,67],
     6:[501,245,404,421,199,142,52],
     8:[286,119,-205,340.5,79,-409.1,46],
     10:[-745,150,-30,-884,132,158,61],
     11:[-658,143,-64,-638,63,-204,58],
     17:[-376,138,805,-372,108,1006,47],
     21:[-840,92,-30,-679,83,62,54],
     25:[-16,145,-4,17,121,-217,60]
   }
   if(framed[k])return pose(framed[k])
   let best,cap=Infinity
   const r=clamp(s.h*1.29,185,550)
   for(const lift of [.84,1.14,1.43]){
    for(let i=0;i<32;i++){
     const a=i/32*TAU
     const dx=Math.sin(a)*r,dz=Math.cos(a)*r
     let score=lift*6+Math.abs(offset(.92,a))
     for(let step=3;step<=40;step++){
       let t=step/40
       let x=s.x+t*dx,z=s.z+t*dz
       if(heights(x,z,1)===k+1)continue
       const roof=heights(x,z)
       let y=s.h*(.16+(lift-.16)*t)
       if(roof>y)score+=1+(roof-y)*.06
       if(t>.92&&roof>y-18)score+=72
     }
     if(score<cap){cap=score;best=pose([s.x+dx,s.h*lift,s.z+dz,s.x,s.h*.56,s.z,46])}
    }
   }
   return best
 }
 function landmark(k){
   stop()
   const s=sites[k]
   ui.title(s.name,-1,s.year?s.year+'   /   '+s.h+' M   /   '+Math.round(s.h*3.28084)+' FT':'CHICAGO  /  LANDMARK')
   fly(landmarkPose(k))
 }
 function mapMove(x,z){
   stop()
   let h=heights(x,z)
   const a=current.yaw
   const point=pose([x+Math.sin(a)*434,Math.max(347,h+223),z+Math.cos(a)*434,x,h*.48,z,49])
   fly(point)
   ui.title('Free flight',-1,(41.8867-z/111065).toFixed(4)+'° N   /   '+(87.6278-x/82995).toFixed(4)+'° W')
 }
 const pickRay=new T.Raycaster()
 function pick(x,y){
   pickRay.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},camera)
   let {origin:o,direction:d}=pickRay.ray
   for(let t=1;t<6400;t+=Math.min(4,1.6+t*.0015)){
     const x=o.x+d.x*t,y=o.y+d.y*t,z=o.z+d.z*t
     if(y<=heights(x,z)){
       let k=heights(x,z,1)-1
       if(k>=sites.length||k>=0&&Math.hypot(sites[k].x-x,sites[k].z-z)>Math.max(sites[k].w,sites[k].d))k=-1
       return {x,y,z,k}
     }
     if(y>540&&d.y>0)break
   }
   return null
 }
 function orbit(dx,dy){
   const speed=3.12/innerHeight
   goal.yaw-=dx*speed
   goal.pitch=clamp(goal.pitch+dy*speed,Math.max(-1.3,Math.asin(clamp((4-goal.y)/goal.r,-.96,.96))),1.51)
 }
 function pan(dx,dy){
   let mag=goal.r*2*Math.tan(goal.f*Math.PI/360)/innerHeight
   let c=Math.cos(goal.yaw),s=Math.sin(goal.yaw)
   goal.x-=mag*(dx*c+dy*s)
   goal.z-=mag*(-dx*s+dy*c)
 }
 function zoom(scale){
   goal.r=clamp(goal.r*scale,9,4650)
 }
 function dist(){
   let [a,b]=pointers.values()
   return Math.hypot(a.x-b.x,a.y-b.y)
 }
 canvas.oncontextmenu=e=>e.preventDefault()
 canvas.onwheel=e=>{e.preventDefault();manual();zoom(Math.exp(clamp(e.deltaY*(e.deltaMode?.037:.00117),-.46,.46)))}
 canvas.onpointerdown=e=>{
   canvas.setPointerCapture(e.pointerId)
   manual()
   pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,moved:0,pan:e.button!==0||e.shiftKey})
   canvas.classList.add('drag')
 }
 canvas.onpointermove=e=>{
   const x=e.clientX,y=e.clientY,a=pointers.get(e.pointerId)
   if(!a){
     if(pointers.size||tour||flight||e.pointerType==='touch')return
     let hit=pick(x,y)
     ui.tooltip(hit?.k>=0?sites[hit.k].name:null,x,y)
     return
   }
   const dx=x-a.x,dy=y-a.y,old=pointers.size===2?dist():0
   a.x=x;a.y=y;a.moved+=Math.abs(dx)+Math.abs(dy)
   if(pointers.size===2){
     const newD=dist()
     if(old>8&&newD>8)zoom(old/newD)
     pan(dx*.5,dy*.5)
     for(const p of pointers.values())p.moved=10
   }else if(a.pan)pan(dx,dy)
   else orbit(dx,dy)
 }
 canvas.onpointerleave=()=>ui.tooltip(null)
 function up(e){
   const a=pointers.get(e.pointerId);pointers.delete(e.pointerId)
   if(!pointers.size)canvas.classList.remove('drag')
   if(!a||a.moved>5||a.pan||e.type==='pointercancel')return
   let target=pick(a.x,a.y)
   const now=performance.now()
   if(target?.k>=0)landmark(target.k)
   else if(target&&now-clickTime<380&&Math.max(Math.abs(target.x),Math.abs(target.z))<3200){
     let r=clamp(current.r*.4,48,660)
     let point={...current,x:target.x,y:Math.max(target.y,2),z:target.z,r,pitch:Math.max(.4,current.pitch)}
     const p=eye(point)
     if(heights(p.x,p.z)>p.y)mapMove(target.x,target.z)
     else{fly(point,1.42);ui.title('Free flight',-1,'CHICAGO  /  CUSTOM VIEW')}
   }
   clickTime=now
 }
 canvas.onpointerup=up;canvas.onpointercancel=up
 window.addEventListener('keydown',e=>{
   if(ui.busy()||e.metaKey||e.ctrlKey||e.altKey)return
   if(e.target.type==='range'&&e.code.startsWith('Arrow'))return
   if(flyingKeys.includes(e.code)){
     e.preventDefault();manual();keys.add(e.code)
   }else if(!e.repeat){
     if(e.code==='Space'){e.preventDefault();play()}
     if(e.key==='Home'){e.preventDefault();stop();view(0,true)}
     if(/^[1-9]$/.test(e.key))scene(Number(e.key)-1)
     if(e.key==='0')cruise()
     if(e.code==='KeyH'||e.code==='Escape')ui.hide(e.code==='Escape')
   }
 })
 window.addEventListener('keyup',e=>keys.delete(e.code))
 window.addEventListener('blur',()=>{keys.clear();pointers.clear();canvas.classList.remove('drag')})
 function keyboard(dt){
   const key=n=>Number(keys.has(n))
   const speed=clamp(goal.r*.45,34,410)*dt
   const dx=(key('KeyD')-key('KeyA'))*speed, dz=(key('KeyS')-key('KeyW'))*speed
   const s=Math.sin(goal.yaw),c=Math.cos(goal.yaw)
   goal.x+=dx*c+dz*s;goal.z+=-dx*s+dz*c
   goal.y+=speed*(key('KeyE')-key('KeyQ'))
   if(key('ArrowLeft')||key('ArrowRight')||key('ArrowDown')||key('ArrowUp')){
     const p=eye(goal)
     goal.yaw+=(key('ArrowLeft')-key('ArrowRight'))*dt*.69
     goal.pitch=clamp(goal.pitch+(key('ArrowDown')-key('ArrowUp'))*dt*.49,-1.3,1.52)
     const q=eye(goal)
     goal.x+=p.x-q.x;goal.y+=p.y-q.y;goal.z+=p.z-q.z
   }
 }
 function update(dt){
   light+=Math.sign(toLight-light)*Math.min(Math.abs(toLight-light),dt*1.04)
   if(paused||tour&&ui.busy())dt=0
   if(keys.size)keyboard(dt)
   if(flight){
     const t=flight
     t.dt+=dt
     const f=clamp(t.dt/t.duration,0,1),k=f*f*(3-2*f)
     const a=t.a.clone().lerp(t.b,k)
     a.y+=t.lift*t.curve(k)
     const dest=t.dest,start=t.start
     const yaw=start.yaw+t.turn*k
     const pitch=clamp(T.MathUtils.lerp(start.pitch,dest.pitch,k)+Math.sin(Math.PI*k)*Math.atan(t.lift/675),-1.42,1.26)
     const r=T.MathUtils.lerp(start.r,dest.r,k)
     current={x:a.x-r*Math.cos(pitch)*Math.sin(yaw),y:a.y-r*Math.sin(pitch),z:a.z-r*Math.cos(pitch)*Math.cos(yaw),yaw,pitch,r,f:T.MathUtils.lerp(start.f,dest.f,k)}
     if(k>=1){current={...dest};flight=null}
   }else if(river){
     if(playing&&!ui.busy()){
       progress=Math.min(1,progress+dt/125)
       if(progress===1){playing=false;ui.river(true,false)}
     }
     current=riverPose(progress);goal={...current}
     ui.distance(progress,progress*span/1000)
   }else{
     if(tour&&!ui.busy()){
       elapsed+=dt
       const d=clamp(elapsed/10,0,1)
       goal.yaw=startAngle+([.085,-.25,.033,-.044,.24,-.26,.24,.21,-.19][index])*(1-Math.cos(Math.PI*d))*.5
       if(elapsed>10.5){view(index+1,true);return update(0)}
     }
     goal.x=clamp(goal.x,-3200,2850);goal.z=clamp(goal.z,-3150,3200)
     goal.y=clamp(goal.y,-2200,2400)
     let prev={...current}
     for(const k in current)current[k]+=(goal[k]-current[k])*(1-Math.exp(-dt*13))
     let p=eye(current)
     if(p.y<3||p.y>3300){
       current.y+=clamp(p.y,3,3300)-p.y
       goal.y=current.y
     }
     if(heights(p.x,p.z)>p.y-2.5&&p.y>2.9&&!tour){
       const before=eye(prev)
       if(heights(before.x,before.z)<before.y-2.5){
         current=prev;goal={...prev}
       }
     }
   }
   const pos=eye(current)
   camera.position.copy(pos)
   camera.lookAt(current.x,current.y,current.z)
   camera.fov=Math.min(83,current.f*Math.min(1.63,Math.max(1,1.58/camera.aspect)))
   camera.updateProjectionMatrix()
   return {light,heading:-Math.PI/2-current.yaw,tour,flight:!!flight,index}
 }
 return {update,scene,next:i=>river?seek(progress+i*.08):scene(index+i),home:()=>{stop();view(0,true)},play,landmark,mapMove,setLight,stop,cruise,seek}
}
