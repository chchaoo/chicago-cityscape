import {foliage} from './foliage.js'
import {river} from './river.js'
import * as T from 'three'
import {random,pick,batch,inside,bounds,surface,sample,pathLength,style} from './geometry.js'
import {addLandmarks,isLandmark,landmarkLights} from './landmarks.js'
import {addPier} from './pier.js'
import {addParks} from './parks.js'
export function groundMap(geo,width,range,overview=false){
 const c=document.createElement('canvas')
 c.width=c.height=width
 const ctx=c.getContext('2d',{alpha:false})
 ctx.fillStyle=overview?'#263444':'#918d88';ctx.fillRect(0,0,width,width)
 ctx.translate(width/2,width/2);ctx.scale(width/range,width/range)
 function drawLine(points,loop=false){
   ctx.moveTo(points[0],points[1])
   for(let i=2;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1])
   if(loop)ctx.closePath()
 }
 function paint(rings,color,stroke,w=1){
   ctx.beginPath()
   for(const p of rings)drawLine(p,true)
   ctx.fillStyle=color;ctx.fill('evenodd')
   if(stroke){ctx.lineWidth=w;ctx.strokeStyle=stroke;ctx.stroke()}
 }
 function line(p,color,w){
   ctx.beginPath();drawLine(p);ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke()
 }
 ctx.lineJoin='round';ctx.lineCap='round'
 for(const rings of geo.parks)paint(rings,overview?'#344d4a':'#5c7547')
 if(!overview){
   for(const rings of geo.grass)paint(rings,pick(['#657f4a','#748b52','#658448','#64814b']))
   for(const rings of geo.pitches)paint(rings,'#527c50','#c2be95',1.25)
   for(const rings of geo.beaches)paint(rings,'#c7af86')
   for(const rings of geo.plazas)paint(rings,'#b7aaa0')
   if(range<8000)for(const p of geo.paths)line(p,'#bbb0a0',2.45)
   for(const [e,p] of geo.rail)line(p,'#575351',e?2:3)
   for(const [w,e,p] of geo.roads)line(p,'#a9a198',w+3.8)
 }
 for(const rings of geo.water)paint(rings,overview?'#0c1826':'#294453',overview?'#516373':null,6)
 for(const [w,e,p] of geo.roads){
   if(overview&&w<7)continue
   line(p,overview?(w>12?'#74818c':'#485665'):(w<7?'#666875':'#4a4b56'),overview?w*1.6:w)
 }
 if(!overview){
   if(range<8000){
     ctx.setLineDash([4.5,6.5])
     for(const [w,,p] of geo.roads)if(w>8)line(p,w>14?'#dfbc81':'#bfb7aa',.71)
     ctx.setLineDash([])
   }
   for(const [e,p] of geo.rail)line(p,'#817569',1.3)
 }
 return c
}
function houses(api,buildingList,periphery,lights){
 const modern=['silver','blue','teal','dark','white','blue','silver','black','stone','white']
 const bricks=[0xae9e87,0x897575,0x916350,0xbca996,0xd4cabb,0x996c58,0xb3a081,0x797574,0x926759,0x807979,0xcac7c1,0x6a5752]
 const tops=[0x74787b,0x67696b,0x959694,0x777b83,0x8e8d8a,0xbebebb,0x5c595a]
 const sorted=buildingList.slice().sort((a,b)=>Math.floor(a[1][0]/740)*100+Math.floor(a[1][1]/740)-Math.floor(b[1][0]/740)*100-Math.floor(b[1][1]/740))
 let last=0
 for(const [h,...rings] of sorted){
   const p=rings[0]
   if(!periphery&&isLandmark(h,p))continue
   if(h===5&&p[0]>440&&p[0]<540){
     const [a,b,c,d]=bounds(p)
     if(a>440&&c<540&&b>275&&d<398&&c-a>75)continue
   }
   if(p[0]>1360&&p[0]<1870&&p[1]>-700&&p[1]<-430){
     const [a,b,c,d]=bounds(p)
     if((a+c)/2>1480&&(a+c)/2<1795&&(b+d)/2>-614&&(b+d)/2<-500)continue
   }
   const tile=Math.floor(p[0]/1550)*10+Math.floor(p[1]/1550)
   if(Math.abs(tile-last)>7){api.flush();last=tile}
   const seed=random()
   let facade=style((h>80||h>29&&random()<.63)?pick(modern):[pick(bricks),9])
   if(periphery&&h<26)facade=[facade[0],0]
   api.sides(rings,-.35,h,facade,seed)
   api.roof(rings,h,pick(tops))
   if(periphery||h<15||Math.abs(p[0])>2350||Math.abs(p[1])>3000)continue
   const [x,z,X,Z]=bounds(p)
   const w=X-x,d=Z-z
   if(h>35){
     api.sides(rings,h-.43,h+.65,0xa5a29b)
     if(h>135){
       lights.push([x+w*.5,h+2,z+d*.5,2])
       for(let j=0;j<p.length;j+=Math.max(2,Math.floor(p.length/8)*2))lights.push([p[j],h+1,p[j+1],random()>.56?0:1])
     }
   }
   if(w<8||d<8)continue
   for(let k=0;k<Math.min(6,w*d/450);k++){
     const px=x+w*(.22+random()*.56),pz=z+d*(.22+random()*.56)
     if(!inside(px,pz,p)||rings.slice(1).some(q=>inside(px,pz,q)))continue
     const dw=Math.min(w*.26,3.8+random()*9),dd=Math.min(d*.34,4+random()*9),dh=k?1.2+random()*2.2:1.9+random()*3.9
     api.box(px,h+dh*.5,pz,dw,dh,dd,pick(tops),.018)
     if(h>55){
       api.box(px,h+dh+.12,pz,dw*.89,.41,dd*.82,0x46474c,.018)
       if(random()>.6)api.cylinder(px,h+dh+.5,pz,1.3,1.35,.72,8,0x96948e)
     }
   }
 }
 api.flush()
}
function overpass(api,geo,lights){
 const {box,beam,roof,sides,cylinder}=api
 for(const p of geo.piers){
   roof(p,.78,0x877967);sides(p,-.6,.78,0x695846)
 }
 const bronze=0x663431,iron=0x9a4935
 for(const p of geo.bridges){
   let [x,z,X,Z]=bounds(p[0])
   const cx=(x+X)/2,cz=(z+Z)/2
   const river=cx>-1050&&cx<1250&&cz>-306&&cz<1500
   const h=river?6.6:2.4
   roof(p,h,0x575766);sides(p,h-1.42,h,river?bronze:0x696768)
   if(!river)continue
   const vertical=(Z-z>X-x)
   let r=p[0]
   for(let i=0,j=r.length-2;i<r.length;j=i,i+=2){
     const x1=r[j],z1=r[j+1],x2=r[i],z2=r[i+1],d=Math.hypot(x1-x2,z1-z2)
     if(d<14||(Math.abs(z1-z2)>Math.abs(x1-x2))!==vertical)continue
     const at=(t,y)=>[x1+(x2-x1)*t,y,z1+(z2-z1)*t]
     const count=Math.ceil(d/6.4)
     beam(at(0,h+1.6),at(1,h+1.6),.42,bronze)
     for(let k=0;k<count;k++){
       let t=k/count,t2=(k+1)/count
       beam(at(t,h+.12),at(t,h+1.8),.29,iron)
       beam(at(t,h+1.65),at(t2,h-.83),.25,iron)
       beam(at(t,h-.83),at(t2,h+1.65),.23,bronze)
       if(k%3===0){
         const [lx,,lz]=at(t,h)
         box(lx,h+2.56,lz,.16,5.1,.16,0x393133)
         cylinder(lx,h+5.23,lz,.31,.3,.76,8,'light')
         lights.push([lx,h+5.48,lz,0])
       }
     }
     if(d>35&&Math.abs(cx)<900){
       for(const t of [.06,.94]){
         let [px,,pz]=at(t,h)
         box(px,h*.56,pz,4.35,h+2.4,4.35,0xa99176)
         if(d>56){
           box(px,h+2.7,pz,4.8,5.4,4.8,'stone')
           cylinder(px,h+6.32,pz,.52,3.72,2.1,4,0x39464b,.785)
         }
       }
     }
   }
 }
 const rails=geo.rail.filter(([e,p])=>e&&Math.abs(p[0])<1900&&Math.abs(p[1])<2400)
 for(const [,p] of rails){
   for(let i=2;i<p.length;i+=2){
     const x=p[i-2],z=p[i-1],X=p[i],Z=p[i+1],l=Math.hypot(X-x,Z-z)
     if(l<.55)continue
     const yaw=Math.atan2(X-x,Z-z),cx=(x+X)/2,cz=(z+Z)/2
     box(cx,8.4,cz,3.09,1.05,l+.39,0x57443b,yaw)
     for(const s of [-1,1])box(cx+Math.cos(yaw)*s*.82,9,cz-Math.sin(yaw)*s*.82,.24,.28,l+.38,0x978d84,yaw)
   }
   let length=pathLength(p)
   for(let u=6;u<length;u+=29){
     let [x,z,yaw]=sample(p,u,1.38)
     if((x<-786&&x>-950&&z<1050)||(z< -40&&z>-147&&x<50))continue
     box(x,4.1,z,.7,8.5,.7,0x684d3e,yaw)
   }
 }
}
export function buildLand(view,geo){
 let {scene,u,waterMaterial,groundMaterial}=view
 function texture(range,res){
   const tex=new T.CanvasTexture(groundMap(geo,res,range))
   tex.anisotropy=4;return tex
 }
 u.roads.value=texture(6500,Math.min(6144,view.renderer.capabilities.maxTextureSize))
 u.outerRoads.value=texture(25000,2048)
 scene.add(surface(geo.land,groundMaterial,-.25))
 scene.add(surface(geo.water,waterMaterial,0))
}
export function buildCity(view,db){
 const {scene,cityMaterial}=view
 const api=batch(scene,cityMaterial)
 const lights=[]
 houses(api,db.buildings,false,lights)
 houses(api,db.outer,true,lights)
 addLandmarks(api)
 addParks(api)
 lights.push(...landmarkLights)
 api.flush()
 const pier=addPier(scene,cityMaterial,api)
 overpass(api,db.geo,lights)
 river(api,db.geo,lights)
 api.flush()
 foliage(api,db.trees)
 return {lights,pier}
}
