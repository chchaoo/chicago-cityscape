import {gunzipSync,strFromU8} from 'fflate'
import {makeView} from './renderer.js'
import {buildCity,buildLand} from './town.js'
import {activity} from './motion.js'
import {sites,scenes,navigation} from './navigation.js'
import {cartography} from './map.js'
import {soundtrack} from './sound.js'

const $=q=>document.querySelector(q),all=q=>[...document.querySelectorAll(q)]
const icon=(q,name)=>$(q+' use').setAttribute('href','#'+name)
const pad=n=>String(n).padStart(2,'0')
const canvas=$('#city'),panel=$('#panel'),large=$('#bigMap canvas'),hover=$('#hover')
const resume=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
let timer
function toast(text){
 const dom=$('#toast');dom.textContent=text;dom.style.opacity=1
 clearTimeout(timer);timer=setTimeout(()=>dom.style.opacity=0,2500)
}
async function progress(percent,note){
 $('#progress').style.width=percent+'%';$('#status').textContent=note
 await resume()
}
function save(blob,filename){
 const a=document.createElement('a')
 a.download=filename;a.href=URL.createObjectURL(blob)
 document.body.append(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(a.href),18000)
}
function decode(){return Uint8Array.from(atob(window.payload),c=>c.charCodeAt(0))}
function bootUI(){
 $('#total').textContent=pad(scenes.length)
 $('#ticks').innerHTML=scenes.map(([name],i)=>'<button aria-label="'+name+'" class="'+(i===0?'active':'')+'"></button>').join('')
 $('#cards').innerHTML=scenes.map(([name],i)=>'<button class="'+(i===0?'selected':'')+'"><img alt="" src="'+window.thumbs[i]+'"><small>'+pad(i+1)+'</small><span>'+name+'</span></button>').join('')
 $('#cards').insertAdjacentHTML('beforeend','<button class="river-card"><img alt="" src="'+window.riverThumb+'"><svg><use href="#play"/></svg><span>River flight</span></button>')
 const ui={
   busy:()=>panel.open,
   title(name,index,meta){
     $('#title').textContent=name
     $('#title').classList.toggle('landmark',index<0||name.length>16)
     $('#title').animate([{opacity:0,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:540,easing:'ease-out'})
     $('#number').textContent=index<0?meta:pad(index+1)
     $('#total').hidden=$('#ticks').hidden=index<0
     all('#ticks button').forEach((el,i)=>el.classList.toggle('active',i===index))
     all('#cards button').forEach((el,i)=>el.classList.toggle('selected',i===index))
   },
   tour(on,paused){icon('#tour',on?'pause':'play');$('#tour span').textContent=on?'Pause tour':paused?'Resume tour':'Start tour'},
   river(visible,playing){
     $('.view').classList.toggle('river',visible)
     $('#cards .river-card').classList.toggle('selected',visible)
     $('#riverSeek').hidden=$('#leaveRiver').hidden=!visible
     $('#back').setAttribute('aria-label',visible?'Back along the river':'Previous view')
     $('#forward').setAttribute('aria-label',visible?'Forward along the river':'Next view')
     if(visible){icon('#tour',playing?'pause':'play');$('#tour span').textContent=playing?'Pause':'Play'}
     else ui.tour(false)
   },
   distance(t,km){
     $('#riverSeek').value=Math.round(t*1000)
     $('#number').textContent='CHICAGO RIVER  /  '+km.toFixed(2)+' KM'
   },
   time(t){all('#lighting button').forEach((b,i)=>{b.classList.toggle('active',i===t);b.setAttribute('aria-pressed',String(i===t))})},
   hide(restore){
     if(restore)$('#hud').classList.remove('off')
     else if($('#hud').classList.toggle('off'))toast('Press H to show controls')
   },
   tooltip(text,x,y){
     canvas.style.cursor=text?'pointer':''
     if(!text){hover.style.opacity=0;return}
     hover.textContent=text
     hover.style.left=Math.max(9,Math.min(x+15,innerWidth-hover.offsetWidth-12))+'px'
     hover.style.top=Math.max(9,y-50)+'px'
     hover.style.opacity=1
   }
 }
 ui.time(1)
 return ui
}
async function start(){
 await progress(9,'Reading the street grid')
 const db=JSON.parse(strFromU8(gunzipSync(decode())))
 await progress(22,'Preparing the skies')
 const v=await makeView(canvas,window.skies)
 window.skies=null
 let setting='auto',autoPixels=2850000,frameMean=18,measure=0,boost=0
 function resize(){
   const pixels={auto:autoPixels,high:6100000,balanced:1950000,lite:1036800}[setting]
   const scale=Math.min(1,Math.sqrt(pixels/(innerWidth*innerHeight))/Math.min(devicePixelRatio,2))
   v.resize(scale)
 }
 resize()
 await progress(35,'Tracing the lakefront')
 buildLand(v,db.geo)
 await progress(55,'Raising the skyline')
 const {lights,pier}=buildCity(v,db)
 await progress(72,'Casting the light')
 v.bake()
 const motion=activity(v,db.geo,lights)
 const ui=bootUI(),nav=navigation(canvas,v.camera,db,ui),audio=soundtrack()
 await progress(84,'Mapping the city')
 const map=cartography(db.geo,$('#mini'),large,v.camera)
 let time=0,state=nav.update(0),mode=0
 function weatherMenu(show){
   $('#weather').hidden=!show
   $('#sky').setAttribute('aria-expanded',show)
 }
 $('#sky').onclick=()=>weatherMenu($('#weather').hidden)
 document.addEventListener('pointerdown',e=>{if(!e.target.closest('#sky,#weather'))weatherMenu(false)})
 document.addEventListener('keydown',e=>{if(['Escape','KeyH'].includes(e.code))weatherMenu(false)})
 all('#weather button').forEach((el,i)=>el.onclick=()=>{
   mode=i
   all('#weather button').forEach((b,j)=>{b.classList.toggle('active',i===j);b.setAttribute('aria-pressed',j===i)})
   icon('#sky',['cloud','mist','rain','snow'][i])
   $('#sky').classList.toggle('on',i>0)
   weatherMenu(false)
 })
 const expanded=()=>panel.open&&!$('#bigMap').hidden&&!$('#browse').hidden
 function draw(dt,reflect=true){
   time+=dt
   state=nav.update(dt)
   motion(time);pier(time)
   const p=v.camera.position
   const w=v.u.weather.value
   for(let i=0;i<3;i++){
     let k=w.getComponent(i),target=Number(i+1===mode)
     w.setComponent(i,k+Math.sign(target-k)*Math.min(Math.abs(target-k),dt*.68))
   }
   audio.set(p.x,p.y,p.z,state.light,w.y,w.z)
   v.render(time,state.light,reflect)
   map.render(state.heading,expanded())
 }
 function tabs(i){
   all('.tabs button').forEach((el,j)=>el.classList.toggle('active',i===j))
   ;['#cards','#places','#bigMap'].forEach((el,j)=>$(el).hidden=i!==j)
   if(i===2)map.render(state.heading,true,true)
   if(i===0)$('#cards').scrollTop=0
   if(i===1&&innerWidth>700)$('#query').focus()
 }
 function open(i){
   const guide=i===-1
   $('#browse').hidden=guide;$('#help').hidden=!guide
   $('#panelName').textContent=guide?'Controls & credits':'Explore Chicago'
   ui.tooltip(null)
   panel.showModal()
   if(!guide)tabs(i)
 }
 const close=()=>panel.close()
 $('#home').onclick=nav.home
 $('#explore').onclick=()=>open(0);$('#explore').setAttribute('aria-label','Explore Chicago')
 $('#guide').onclick=()=>open(-1)
 $('#compass').onclick=()=>open(2)
 $('.close').onclick=close
 panel.onclick=e=>{if(e.target===panel){let b=panel.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)close()}}
 all('.tabs button').forEach((b,i)=>b.onclick=()=>tabs(i))
 all('#cards button').forEach((el,i)=>el.onclick=()=>{close();if(i===scenes.length)nav.cruise();else nav.scene(i)})
 $('#riverSeek').oninput=e=>nav.seek(Number(e.target.value)/1000)
 $('#leaveRiver').onclick=()=>nav.scene(2)
 function list(){
   const q=$('#query').value.toLowerCase().trim()
   $('#results').replaceChildren()
   sites.forEach((s,i)=>{
     if(q&&!(s.name+' '+(['Sears','John Hancock','','Vista','','Corncobs'][i]||'')+(i===26?' The Bean':'' )).toLowerCase().includes(q))return
     const item=document.createElement('button')
     const label=document.createElement('span'),info=document.createElement('small')
     label.textContent=s.name
     info.textContent=s.year?s.h+' m':'↗'
     item.append(label,info)
     item.onclick=()=>{close();nav.landmark(i)}
     $('#results').append(item)
   })
   if(!$('#results').children.length)$('#results').innerHTML='<p>No matching landmarks.</p>'
 }
 list();$('#query').oninput=list
 large.onclick=e=>{
   let {x,z,idx}=map.locate(e);close()
   if(idx>=0)nav.landmark(idx)
   else nav.mapMove(Math.max(-3000,Math.min(2700,x)),Math.max(-2980,Math.min(3000,z)))
 }
 large.onpointermove=e=>{
   const {idx}=map.locate(e)
   large.style.cursor=idx>=0?'pointer':'crosshair'
   $('#bigMap p').textContent=idx>=0?sites[idx].name:'Select a marker or click anywhere on the map to fly there.'
 }
 all('#ticks button').forEach((b,i)=>b.onclick=()=>nav.scene(i))
 all('#lighting button').forEach((b,i)=>b.onclick=()=>nav.setLight([0,1.08,2,3][i]))
 $('#back').onclick=()=>nav.next(-1);$('#forward').onclick=()=>nav.next(1)
 $('#tour').onclick=nav.play
 $('#music').onclick=async()=>{
   try{
     const active=await audio.toggle()
     $('#music').dataset.hint=active?'Sound off':'Sound on'
     $('#music').setAttribute('aria-pressed',active)
     $('#music').classList.toggle('on',active)
     icon('#music',active?'audio':'mute')
   }catch{toast('Audio is unavailable in this browser')}
 }
 $('#screen').onclick=async()=>{
   try{if(document.fullscreenElement)await document.exitFullscreen()
   else await document.documentElement.requestFullscreen()}
   catch{toast('Use F11 for full screen')}
 }
 document.onfullscreenchange=()=>{
   icon('#screen',document.fullscreenElement?'restore':'full')
   $('#screen').dataset.hint=document.fullscreenElement?'Exit full screen':'Full screen'
 }
 $('#capture').onclick=()=>{
   const w=Math.min(3840,Math.round(2304*innerWidth/innerHeight)),h=Math.round(w*innerHeight/innerWidth)
   const filename='Chicago - '+$('#title').textContent+' - '+new Date().toISOString().replaceAll(':','-').slice(0,19)+'.png'
   v.resize(1/Math.min(2,devicePixelRatio),w,h)
   v.render(time,state.light)
   canvas.toBlob(blob=>{if(blob){save(blob,filename);toast('Photo saved  ·  '+w+' × '+h)}else toast('Photo could not be saved')},'image/png')
   resize();draw(0)
   $('#flash').animate([{opacity:.55},{opacity:0}],{duration:440})
 }
 $('#extract').onclick=()=>save(new Blob([gunzipSync(decode())],{type:'application/json'}),'Chicago - Map data (ODbL).json')
 $('#notices').onclick=()=>save(new Blob([window.notices],{type:'text/plain'}),'Chicago - Credits.txt')
 $('#quality').onchange=e=>{setting=e.target.value;resize()}
 window.addEventListener('resize',resize)
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();toast('Graphics interrupted. Reload to restart.')})
 await progress(94,'Opening the lakefront')
 draw(0)
 await progress(100,'Chicago, Illinois')
 let last=performance.now(),frame=0,lastPose=''
 function run(now){
   requestAnimationFrame(run)
   const delta=now-last
   if(document.hidden||delta<10)return
   last=now
   if(delta<150){
     frameMean+=.06*(delta-frameMean)
     if(++measure>140&&setting==='auto'){
       measure=0
       const area=canvas.width*canvas.height
       if(frameMean>33&&area>1290000){
          autoPixels=Math.max(1180000,area*.74);resize();boost=0
       }else if(frameMean<19&&++boost>2&&autoPixels<3500000){
          autoPixels=Math.min(3500000,autoPixels*1.23);resize();boost=0
       }
     }
   }
   const pose=v.camera.matrixWorld.elements.join('/')+'/'+state.light+'/'+canvas.width+'/'+canvas.height
   const reflect=frame++%4===0||lastPose!==pose||state.tour||state.flight
   lastPose=pose
   draw(Math.min(.079,delta/1000),reflect)
 }
 requestAnimationFrame(run)
 $('#load').style.opacity=0
 window.ready=true
 setTimeout(()=>$('#load').remove(),700)
}
start().catch(e=>{
 console.error(e)
 $('#status').textContent='The 3D scene could not start. Open this file in Chrome or Edge with hardware acceleration enabled.'
})
