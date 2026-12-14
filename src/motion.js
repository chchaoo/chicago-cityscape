import * as T from 'three'
import {batch,random,pick,sample,pathLength} from './geometry.js'

function pointLayer(view,points,live=false){
 const positions=new Float32Array(points.length*3),types=new Float32Array(points.length)
 points.forEach(([x,y,z,t],i)=>{positions.set([x,y,z],i*3);types[i]=t})
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(positions,3))
 geo.setAttribute('kind',new T.BufferAttribute(types,1))
 const mat=new T.ShaderMaterial({
  uniforms:view.u, transparent:true,blending:T.AdditiveBlending,depthWrite:false,
  vertexShader:`
   attribute float kind;
   uniform float age,lamps;
   varying vec3 color;
   void main(){
     vec4 mv=modelViewMatrix*vec4(position,1.);
     float d=max(1.,-mv.z);
     float blink=.75+.52*sin(age*3.+position.x*.055);
     color=vec3(1.,.526,.189);
     if(kind==1.)color=vec3(.62,.85,1.);
     if(kind==2.)color=vec3(1.55,.064,.015)*blink;
     if(kind==3.)color=vec3(1.15,.095,.026);
     if(kind==4.)color=vec3(.4,.86,1.);
     if(kind==5.)color=vec3(.91,.725,.46);
     float size=kind==2.?18.:kind==3.||kind==4.?8.:12.;
     float s=clamp(1200./d,.41,1.2);
     color*=lamps*(1.-smoothstep(2200.,6800.,d))*s;
     if(kind==5.)color*=.55;
     gl_Position=projectionMatrix*mv;
     gl_PointSize=clamp(size*s*sqrt(projectionMatrix[1][1]*.45),3.,32.);
   }`,
  fragmentShader:`
    varying vec3 color;
    void main(){
     float r=length(gl_PointCoord-.5)*2.;
     float bright=1.4*exp(-r*r*166.)+.49*exp(-r*4.8)+.06*max(0.,1.-r);
     gl_FragColor=vec4(color*bright,1.);
    }`})
 const m=new T.Points(geo,mat)
 m.frustumCulled=false;m.renderOrder=25
 view.scene.add(m)
 return geo.attributes.position
}
function streets(view,geo,lights){
 const drivers=[],dots=[]
 const fittings=batch(view.scene,view.cityMaterial)
 function lampPost(x,y,z,type){
   lights.push([x,y,z,type])
   if(Math.abs(x)>1700||Math.abs(z)>2000)return
   const pole=type===5?.105:.147
   fittings.box(x,y*.5-.13,z,pole,y+.28,pole,0x44403d)
   fittings.box(x,y,z,.32,.54,.32,type===1?'ice':'gold')
   fittings.box(x,y+.31,z,.47,.12,.47,0x494848)
 }
 for(const [w,e,p] of geo.roads){
   let span=pathLength(p)
   const inTown=Math.abs(p[0])<2450&&Math.abs(p[1])<2700
   if(span<15||w<6.45||!inTown&&w<10||Math.abs(p[0])>5900||Math.abs(p[1])>6100)continue
   const gap=(w>10?34:47)*(inTown?1:1.55)
   let side=(random()<.5?-1:1)*(w/2+.63)
   for(let j=random()*gap;j<span;j+=gap){
     let [x,z]=sample(p,j,side)
     side=-side
     lampPost(x,e?11.8:5.8,z,random()>.84?1:0)
   }
   if(!inTown||span<52)continue
   const count=Math.floor(span/(w>12?31:86)+random())
   for(let j=0;j<count;j++){
     let s=random()>.5?1:-1
     drivers.push({p,span,t:span*(j+random()*.72)/count,speed:s*(w>14?18:8.7)*(.86+.27*random()),side:-s*w*.235,y:e?7.34:.5})
     dots.push([0,0,0,4],[0,0,0,3])
   }
 }
 for(const p of geo.paths){
   if(p[0]<240||p[0]>1670||p[1]<-630||p[1]>2350)continue
   const d=pathLength(p)
   for(let j=14;j<d;j+=40){
     const [x,z]=sample(p,j,1)
     lampPost(x,3.8,z,5)
   }
 }
 fittings.flush()
 let lamp=pointLayer(view,dots,true)
 const prototype=batch(view.scene,view.cityMaterial)
 prototype.box(0,0,0,1.92,.88,4.4,0x535961)
 prototype.box(0,.63,-.17,1.74,.61,2.4,0x6a7b86)
 prototype.box(0,.15,2.23,1.55,.22,.11,'light')
 prototype.box(0,.14,-2.24,1.48,.21,.11,'red')
 prototype.flush()
 const cars=new T.InstancedMesh(prototype.group.children[0].geometry,view.cityMaterial,drivers.length)
 view.scene.remove(prototype.group);view.scene.add(cars)
 cars.instanceMatrix.setUsage(T.DynamicDrawUsage);cars.frustumCulled=false
 const m=new T.Matrix4()
 return t=>{
   for(let i=0;i<drivers.length;i++){
     const d=drivers[i]
     const a=((d.t+t*d.speed)%d.span+d.span)%d.span
     let [x,z,yaw]=sample(d.p,a,d.side)
     if(d.speed<0)yaw+=Math.PI
     const dx=2.3*Math.sin(yaw),dz=2.3*Math.cos(yaw)
     lamp.setXYZ(i*2,x+dx,d.y+.18,z+dz);lamp.setXYZ(i*2+1,x-dx,d.y+.18,z-dz)
     cars.setMatrixAt(i,m.makeRotationY(yaw).setPosition(x,d.y,z))
   }
   cars.instanceMatrix.needsUpdate=lamp.needsUpdate=true
 }
}
function train(view,route){
 const len=pathLength(route)
 const b=batch(view.scene,view.cityMaterial)
 b.box(0,1.75,0,2.76,2.74,14.4,0x9ea0a0)
 b.box(0,1.9,0,2.82,1.11,14.5,0x252835)
 b.box(0,3.25,0,2.2,.37,11,0x80817c)
 b.box(0,.78,0,2.81,.24,14.45,0x2a647c)
 for(let i=-5;i<=5;i++)b.box(0,1.98,i*1.25,2.84,.85,.86,'light')
 for(const d of [1,-1])b.box(0,.32,4*d,2.35,.67,2.72,0x313139)
 b.flush()
 const cars=[b.group]
 for(let i=1;i<30;i++){
   let car=b.group.clone();view.scene.add(car);cars.push(car)
 }
 return t=>{
   cars.forEach((car,i)=>{
     let pos=((t*12+Math.floor(i/6)*len/5-i%6*15.25)+len)%len
     let [x,z,yaw]=sample(route,pos)
     car.position.set(x,9.12,z);car.rotation.y=yaw
   })
 }
}
function harbor(view){
 const moorings=batch(view.scene,view.cityMaterial),yachts=[]
 const white=0xe6e1d1
 function boat(x,z,yaw,r,sail){
   const b=sail?batch(view.scene,view.cityMaterial):moorings
   if(sail){
     yachts.push({x,z,r,yaw,model:b.group})
     x=0;z=0;yaw=0
   }
   let w=r*.31
   const at=(u,h,v)=>[x+Math.cos(yaw)*u+Math.sin(yaw)*v,h,z+Math.cos(yaw)*v-Math.sin(yaw)*u]
   if(sail){
     const hull=[[-.39,.49],[-.49,.18],[-.48,-.18],[-.32,-.36],[0,-.55],[.32,-.36],[.48,-.18],[.49,.18],[.39,.49]].flatMap(([u,v])=>[u*w,v*r])
     b.roof([hull],.91,0xf5ebd6);b.sides([hull],-.3,.91,0xf8eee0)
     b.sides([hull.map(k=>k*1.012)],.47,.74,0x243b52)
   }else b.box(x,.46,z,w,.87,r,white,yaw)
   b.box(x,1.11,z,w*.84,.64,r*.54,0x768498,yaw)
   b.box(x,1.54,z,w*.86,.28,r*.57,white,yaw)
   b.box(x,r*.67,z,.14,r*1.31,.14,white,yaw)
   if(sail){
     const coords=[]
     for(let i=0;i<=12;i++){
       let q=i/12
       coords.push(...at(0,1.95+r*1.25*(1-q),.23),...at(Math.sin(q*2.6)*r*.11,1.95+r*1.25*(1-q),r*.57*q+.23))
     }
     let indices=[]
     for(let i=0;i<24;i+=2)indices.push(i,i+1,i+2,i+1,i+3,i+2)
     let geom=new T.BufferGeometry()
     geom.setAttribute('position',new T.Float32BufferAttribute(coords,3))
     geom.setIndex(indices);geom.computeVertexNormals()
     b.mesh(geom,pick([white,0xdedbc8,0xb7c7cf,0xffeee2]))
     const jib=new T.BufferGeometry()
     jib.setAttribute('position',new T.Float32BufferAttribute([...at(0,r*1.21,-.5),...at(.1,2,-r*.51),...at(.9,2,-.54)],3))
     jib.computeVertexNormals();b.mesh(jib,0xe6dbbb)
     b.box(x,r*1.345,z,.29,.45,.29,'light')
     b.box(x,1.18,z,w*.88,.45,r*.46,'gold',yaw)
     b.beam(at(0,r*1.27,0),at(0,1.8,-r*.5),.084,white)
     for(const side of [-1,1]){
       b.beam(at(side*w*.39,.95,r*.35),at(0,r*1.12,0),.043,0xe5e2ce)
       b.beam(at(side*w*.47,.15,0),at(side*w*1.37,.15,r*1.35),.11,0xabbbb9)
     }
     b.flush()
   }
 }
 for(const [x,z,r,yaw] of [[1220,1140,19,.58],[1428,826,16,2.1],[1480,642,10,1.86],[1094,1254,10,2.98],[1520,999,14,.82]])boat(x,z,yaw,r,true)
 for(let i=0;i<9;i++)for(let j=0;j<20;j++){
   if(random()<.29)continue
   const x=1110+i*26+random()*11,z=610+j*32+random()*9
   if(z<1190-(x-1110)*.32&&x<1335)boat(x,z,.92+random()*.42,7+random()*6,false)
 }
 for(const [x,z,r] of [[1690,1255,16],[1915,1290,11],[1792,1640,15],[2021,513,10],[2115,1780,22],[2460,960,14],[2770,1320,21],[1724,755,19],[2355,2060,19],[1976,1900,13],[2801,200,11],[2394,345,17],[2602,500,12],[2239,645,12],[3150,-2100,24],[2904,-2500,15]])boat(x,z,1.55+random()*.75,r,true)
 moorings.flush()
 return time=>{
   for(const {model,x,z,r,yaw} of yachts){
     const travel=(x>1660?53:12)*Math.sin(time*(x>1660?.028:.049))
     model.position.set(x-travel*Math.sin(yaw),.08*Math.sin(time*1.4+r),z-travel*Math.cos(yaw))
     model.rotation.set(.013*Math.cos(time*1.52+z),yaw+.126*Math.sin(time*.23+x),.066*Math.sin(time*.93+r),'YXZ')
   }
 }
}
function gulls(view){
 const geo=new T.BufferGeometry(),pts=[],attrs=[]
 const triangle=(a,b,c,k)=>{for(const p of [a,b,c]){pts.push(...p);attrs.push(k)}}
 for(let side of [-1,1]){
   for(const [u1,u2] of [[0,.33],[.33,.68],[.68,.96]]){
     const feather=(u,a)=>[side*u,.22*Math.sin(u*3.),.04-.21*u+a*(1.-u*.95)]
     const a=feather(u1,.114),b=feather(u1,-.167),c=feather(u2,.114),d=feather(u2,-.167)
     triangle(a,b,c,u2);triangle(b,c,d,u2)
   }
   triangle([0,.045,.36],[side*.106,-.073,-.03],[side*.117,.019,-.37],.18)
   triangle([0,.045,.36],[side*.106,-.073,-.03],[0,.103,.02],.28)
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(pts,3))
 geo.setAttribute('feather',new T.Float32BufferAttribute(attrs,1))
 const mat=new T.ShaderMaterial({
   uniforms:view.u,side:T.DoubleSide,
   vertexShader:`
   uniform float age;
   attribute float feather;
   varying float shade;
   void main(){
     float i=float(gl_InstanceID);
     float phase=age*3.1+i*12.7;
     float power=smoothstep(.04,.77,sin(phase*.28));
     vec3 p=position;
     p.y+=abs(p.x)*(.087+.39*power*sin(phase*3.86-abs(p.x)));
     vec4 mv=viewMatrix*instanceMatrix*vec4(p,1.);
     gl_Position=projectionMatrix*mv;
     shade=(.85-.4*feather)*(.32+.68*smoothstep(-480.,-28.,mv.z));
   }`,
   fragmentShader:`
    uniform vec3 ambient;
    varying float shade;
    void main(){gl_FragColor=vec4(ambient*shade,1.);}
   `
 })
 const count=52
 const flock=new T.InstancedMesh(geo,mat,count)
 flock.frustumCulled=false;view.scene.add(flock)
 const m=new T.Matrix4()
 const roosts=[[1950,202,1340],[1540,51,590],[1495,104,-550],[2060,146,1530],[1150,30,1100],[770,83,1150],[1650,26,-11]]
 return time=>{
   for(let i=0;i<count;i++){
     let k=i%7,j=Math.floor(i/7)
     const [a,b,c]=roosts[k],r=101+Math.sin(i*17)*11+j*2.7
     const t=time*.08+k*1.76+j*.104+Math.sin(time*.16+i)*.035
     const x=a+r*Math.cos(t),y=b+8*Math.sin(t*2.1+i)+3*Math.sin(time*.38+i),z=c+r*Math.sin(t)
     flock.setMatrixAt(i,m.makeRotationY(-t).setPosition(x,y,z))
   }
   flock.instanceMatrix.needsUpdate=true
 }
}
function cruisers(view,p){
 const length=pathLength(p),ships=[]
 for(let i=0;i<10;i++){
   const ship=batch(view.scene,view.cityMaterial),{box,beam}=ship
   const roof=i%3?0xf9e8d4:0xd8502d
   box(0,.47,0,6.8,1.41,23.1,0x213048)
   box(0,1.27,0,7.23,.46,23.64,0xf6ebdf)
   box(0,2.49,-1,6.23,2.09,19.65,0x32465a)
   box(0,3.59,-1,6.79,.32,20.56,roof)
   for(let j=-5;j<=4;j++){
      box(0,2.55,2*j,6.3,1.41,1.72,'light')
      box(0,2.55,2*j,6.5,.18,2,0x8e8079)
   }
   for(let k=-1;k<=1;k+=2){
     box(3.43*k,1.89,0,.14,.1,23.6,0xc0ad8e)
     box(3.1*k,4.08,0,.12,.17,18,'gold')
     beam([3*k,.16,-11],[10*k,.09,-36],.37,0x91a7ac)
   }
   box(0,4.33,6.7,3.5,1.36,3.95,0x687987)
   box(0,5.08,6.7,3.81,.27,4.22,roof)
   ship.flush()
   ships.push(ship.group)
 }
 return t=>ships.forEach((boat,i)=>{
   let d=(t*5.12+i*length*.2+1110)%(length*2)
   let s=d>length?-1:1
   let [x,z,yaw]=sample(p,s>0?d:2*length-d,-s*5.33)
   boat.position.set(x,.054*Math.sin(t+i),z)
   boat.rotation.y=yaw+(s<0?Math.PI:0)
 })
}
export function activity(view,geo,lights){
 const cars=streets(view,geo,lights)
 pointLayer(view,lights)
 const trains=train(view,geo.loopRoute)
 const boats=cruisers(view,geo.riverRoute)
 const sails=harbor(view),birds=gulls(view)
 return time=>{cars(time);trains(time);boats(time);sails(time);birds(time)}
}
