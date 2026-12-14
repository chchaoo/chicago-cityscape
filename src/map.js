import {groundMap} from './town.js'
import {sites} from './navigation.js'
const gold='#ffdc9b'
function circle(ctx,x,y,r,color,border,width=1){
 ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill()
 if(border){ctx.lineWidth=width;ctx.strokeStyle=border;ctx.stroke()}
}
export function cartography(geo,mini,large,camera){
 let base=groundMap(geo,2200,10200,true)
 let g=mini.getContext('2d')
 const compass=document.createElement('canvas')
 compass.width=compass.height=440
 const ctx=compass.getContext('2d')
 circle(ctx,220,220,217,'rgba(13,21,34,.91)','#ffffff87',2)
 for(let i=0;i<72;i++){
   ctx.save();ctx.translate(220,220);ctx.rotate(i*Math.PI/36)
   ctx.fillStyle=i%9===0?gold:'#ffffff89'
   if(i!==0)ctx.fillRect(-1,15,2,i%9===0?15:i%3===0?10:4)
   ctx.restore()
 }
 ctx.fillStyle=gold;ctx.font='bold 31px "DM Sans"';ctx.textAlign='center';ctx.fillText('N',220,36)
 circle(ctx,220,220,180,'#182230','#ffffff44',2)
 function fov(c,x,y,angle,distance,r){
   const f=Math.atan(Math.tan(camera.fov*Math.PI/360)*camera.aspect)
   c.save();c.translate(x,y);c.rotate(angle)
   const cone=c.createRadialGradient(0,0,7,0,0,distance)
   cone.addColorStop(0,'#ffcb71bf');cone.addColorStop(1,'#ffcd7200')
   c.fillStyle=cone;c.beginPath();c.moveTo(0,0);c.arc(0,0,distance,-f,f);c.closePath();c.fill()
   circle(c,0,0,r*1.72,'#eeb76635')
   circle(c,0,0,r,gold,'#fff5dc',r*.25)
   c.restore()
 }
 const big=large.getContext('2d')
 let last=0
 function render(heading,expanded=false,force=false){
   let now=performance.now()
   if(!force&&now-last<60)return
   last=now
   const x=camera.position.x,z=camera.position.z
   const range=Math.min(6700,Math.max(3000,Math.hypot(x,z)*1.75+1630))
   const scale=360/range,cx=x*.6,cz=z*.6
   g.clearRect(0,0,440,440)
   g.drawImage(compass,0,0)
   g.save();g.beginPath();g.arc(220,220,179,0,Math.PI*2);g.clip()
   g.translate(220-cx*scale,220-cz*scale)
   g.drawImage(base,-5100*scale,-5100*scale,10200*scale,10200*scale)
   for(let i of [0,1,3,5,27,29])circle(g,sites[i].x*scale,sites[i].z*scale,4,'#ffe7bdcc')
   fov(g,x*scale,z*scale,heading,195,11)
   g.restore()
   if(!expanded)return
   big.drawImage(base,-300,-300,1800,1800)
   big.save();big.translate(600,600)
   const s=1200/6800
   big.textAlign='center'
   big.font='500 28px "Plex Mono"';big.fillStyle='#eeeef1df'
   for(let [name,a,b] of [['RIVER NORTH',-887,-846],['WEST LOOP',-1922,579],['SOUTH LOOP',-323,1948],['GRANT PARK',652,1500],['LAKE MICHIGAN',2000,1117],['GOLD COAST',126,-1975],['STREETERVILLE',1015,-881]]){
     big.fillText(name,a*s,b*s)
   }
   for(const l of sites)circle(big,l.x*s,l.z*s,8,gold,'#102133',4)
   fov(big,x*s,z*s,heading,256,13)
   big.fillStyle='#fff';big.font='bold 29px "DM Sans"';big.fillText('N',546,-534)
   big.restore()
 }
 function locate(e){
   let box=large.getBoundingClientRect(),side=Math.min(box.width,box.height)
   const x=(e.clientX-box.x-box.width/2)*6800/side,z=(e.clientY-box.y-box.height/2)*6800/side
   let idx=-1,best=18*6800/1200
   for(let i=0;i<sites.length;i++){
     let d=Math.hypot(x-sites[i].x,z-sites[i].z)
     if(d<best){best=d;idx=i}
   }
   return {idx,x,z}
 }
 return {render,locate}
}
