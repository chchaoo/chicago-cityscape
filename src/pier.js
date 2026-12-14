import * as T from 'three'
import {batch} from './geometry.js'

// Pier Park, sized from the mapped attractions and the DW60 specifications.
// The rotating truss and 42 free-hanging gondolas each use a single draw.
const tau = Math.PI * 2
const steel = 0xe7eaec, cobalt = 0x116bb3, glass = 0x29496b, pearl = 0xfcf1dc
const blueLED = [0x317fff,23], coral = [0xff593f,24]
const x0 = 1686.9, z0 = -555.8, deck = 8.5, hub = deck + 31.7
const yaw = .021, C=Math.cos(yaw), S=Math.sin(yaw)
const point=(x,y,z)=>[x0 + x*C + z*S, y, z0 + z*C - x*S]
const polar=(x,r,t)=>[x,r*Math.cos(t),r*Math.sin(t)]
const floorPoint=(x,y,z,r,t)=>[x+r*Math.cos(t),y,z+r*Math.sin(t)]

function wheel(scene,material) {
  const wheel = batch(scene,material)
  const cars = batch(scene,material)
  const fixed = batch(scene,material)
  const n=42, radius=28.05, step=tau/n
  for (const q of [fixed,wheel,cars]) {
    q.group.position.set(x0, hub, z0)
    q.group.rotation.order='YXZ'
    q.group.rotation.y=yaw
  }
  const spindle=(a,x,r,length,s)=>{
    const shape=new T.CylinderGeometry(r,r,length,32).rotateZ(Math.PI/2).translate(x,0,0)
    a.mesh(shape,s)
  }
  const rod=(a,b,r,s)=>{
    const start=new T.Vector3(...a),end=new T.Vector3(...b)
    const d=end.clone().sub(start)
    const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize())
    fixed.mesh(new T.CylinderGeometry(r,r*1.17,d.length(),10).applyQuaternion(q)
      .translate(...start.addScaledVector(d,.5).toArray()),s)
  }
  spindle(fixed,0,1.52,10,steel)
  for(const sign of [-1,1]) {
    // Two radial planes, with a triangular tie between each pair of hubs.
    for(let i=0;i<n;i++) {
      const a=i*step, b=(i+1)*step, x=sign*1.75
      wheel.beam(polar(x,radius,a),polar(x,radius,b),.39,steel)
      wheel.beam(polar(x,25.9,a),polar(x,25.9,b),.20,steel)
      wheel.beam(polar(x+sign*.21,radius,a),polar(x+sign*.21,radius,b),.24,'ice')
      wheel.beam(polar(x,i%2?25.9:radius,a),polar(x,i%2?radius:25.9,b),.16,blueLED)
      if(i%2===0) {
        wheel.beam(polar(sign*2.2,1.5,a),polar(x,28,a),.42,steel)
        wheel.beam(polar(sign*2.45,3.8,a),polar(sign*1.99,27.7,a),.27,blueLED)
        wheel.beam(polar(x,15,a),polar(x,15,b+step),.115,steel)
        wheel.beam(polar(x,15,a),polar(x,25.9,b),.10,steel)
        wheel.beam(polar(x,15,a),polar(x,25.9,a-step),.10,steel)
      }
    }

    // Three legs on each side, plus footings and a raised boarding platform.
    for (const side of [-1,0,1]) {
      const x=sign*(side===0?10:6.4),z=side*17
      rod([x,-31.2,z],[sign*3.25,0,0],.63,steel)
      fixed.beam([x+sign*.64,-30.8,z],[sign*3.9,-1,0],.15,'ice')
      fixed.box(x,-31.12,z,3.1,1.15,3.1,0xb7b9b8)
      fixed.box(x,-30.55,z,2.1,.4,2.1,cobalt)
    }
    spindle(fixed,sign*4.8,3.15,.85,0xf5f2e7)
    spindle(fixed,sign*5.25,2.85,.13,blueLED)
    spindle(fixed,sign*5.34,2.53,.1,0x072950)
    for(let i=0;i<6;i++) {
      const a=tau*i/6
      fixed.mesh(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([
        ...polar(sign*5.42,.84,a-Math.PI/6), ...polar(sign*5.42,2.1,a),
        ...polar(sign*5.42,.84,a+Math.PI/6)
      ],3)),'light')
    }
    spindle(fixed,sign*5.42,.845,.026,'light')
    fixed.box(sign*3.1,-31.23,0,3.8,1,11,0xd4cbbc)
    fixed.box(sign*5,-30.05,0,.13,.13,11,'gold')
    for(let j=-5;j<=5;j+=2)fixed.box(sign*5,-30.4,j,.12,.87,.12,0x344256)
  }
  for(let i=0;i<n;i++) {
    const a=step*i
    wheel.beam(polar(-1.85,radius,a),polar(1.85,radius,a),.19,0x646976)
    const cabin=i===0?0x304364:cobalt
    cars.box(0,-.17,0,.72,.44,.58,steel)
    cars.box(0,-.48,0,2.34,.31,1.96,cabin)
    cars.box(0,-.66,0,2.38,.1,1.99,'ice')
    cars.box(0,-1.34,0,2.2,1.3,1.8,glass)
    cars.box(0,-2.16,0,2.28,.45,1.92,cabin)
    cars.box(0,-2.42,0,2.02,.16,1.65,0x28455d)
    for(const s of [-1,1]){
      cars.box(1.12*s,-1.0,0,.06,.135,1.79,'ice')
      cars.box(1.12*s,-1.34,0,.085,1.34,.088,0x123765)
    }
  }
  wheel.flush()
  fixed.flush()
  cars.flush()

  const shape=cars.group.children[0].geometry
  shape.boundingSphere=new T.Sphere(new T.Vector3(),radius+4)
  const attr=shape.getAttribute('position').setUsage(T.DynamicDrawUsage)
  const stride=attr.array.length/n
  const original=attr.array.slice(0,stride)
  function rotate(time) {
    const angle=time*tau/120
    wheel.group.rotation.x=angle
    // Reposition copies of one upright cabin without accumulating drift.
    for(let i=0;i<n;i++) {
      const a=i*step+angle, y=radius*Math.cos(a), z=radius*Math.sin(a)
      let offset=i*stride
      for(let j=0;j<stride;j+=3) {
        attr.array[offset+j+1]=original[j+1]+y
        attr.array[offset+j+2]=original[j+2]+z
      }
    }
    attr.needsUpdate=true
  }
  rotate(0)
  return rotate
}

function park(scene,material,api) {
  const box=(x,y,z,w,h,d,s)=>api.box(...point(x,y,z),w,h,d,s,yaw)
  const round=(x,y,z,r,t,h,m,s)=>api.cylinder(...point(x,y,z),r,t,h,m,s,yaw)
  const beam=(a,b,w,s)=>api.beam(point(...a),point(...b),w,s)
  const moving=(x,z)=>{
    const obj=batch(scene,material)
    obj.group.position.set(...point(x,deck,z))
    return obj
  }
  // Deck, railings, promenades and stairs toward the lake.
  box(17,4,-.9,172,8.35,89,'warm')
  box(17,8.26,-.9,173,.48,90,0xcdc0a9)
  for(let i=0;i<9;i++){
    box(17,8.51,38.5-i*10,172,.035,.23,0xa59988)
  }
  for(let i=0;i<17;i++)box(-63+i*10,8.52,-1,.19,.038,87,0xafa08b)
  for(const [x,z,r] of [[-34,0,10],[-33.9,30.5,9],[-32,-28,7],[0,0,15]]){
    round(x,8.57,z,r,r,.06,24,0xb5987e)
    round(x,8.61,z,r-.7,r-.7,.04,24,0xdacdbb)
  }
  for(const [x,z] of [[23,-26],[31,-28],[-51,-32],[-50,28],[-49,5],[-50,16],[31,27],[24,27]]){
    box(x,9.96,z,5.8,2.91,4,'warm')
    round(x,11.98,z,.57,4.56,1.52,4,0xbf4f39)
    box(x,11.36,z,6.1,.19,4.4,'gold')
  }
  for(const z of [-45,43.2]) {
    for(let j=-67;j<102;j+=5)box(j,9,z,.19,1.15,.19,0x665954)
    box(17,9.55,z,172,.15,.15,'gold')
    for(let j=-60;j<102;j+=21) {
      box(j,10.8,z,.23,4.6,.23,0x373a40)
      round(j,13.2,z,.49,.32,.72,8,'light')
    }
  }
  for(let j=0;j<18;j++){
    box(6,4.15-j*.215,44.5+j*.79,59,8.1-j*.43,.89,0xb09e87)
    if(j%3===0)box(6,8.17-j*.43,44.88+j*.79,59,.07,.07,'gold')
  }
  for(const [x,z] of [[-56,11],[-51,-28],[0,32],[17,32],[42,39],[72,-37],[88,-34],[-20,36]]) {
    box(x,8.9,z,5.6,.94,3.9,0x9f7756)
    box(x,9.4,z,5.2,.32,3.45,0x71924d)
    box(x,10.4,z,.42,2.25,.42,0x51402c)
    api.mesh(new T.IcosahedronGeometry(2.42,0).translate(...point(x,12.88,z)),0x598249)
  }

  // Carousel and a second spinning ride near the entrance.
  const carousel=moving(-33.9,30.5)
  carousel.cylinder(0,.35,0,6.8,6.9,.7,24,0x885940)
  carousel.cylinder(0,2.3,0,1.45,1.6,4.6,12,coral)
  carousel.cylinder(0,4.5,0,7,7,.6,24,'gold')
  carousel.cylinder(0,5.9,0,.57,7,2.3,24,0xa53838)
  carousel.cylinder(0,7.4,0,.18,.27,1.3,8,'light')
  for(let i=0;i<12;i++){
    const a=i*tau/12
    const [x,,z]=floorPoint(0,0,0,5.7,a)
    carousel.cylinder(x,2.5,z,.085,.085,4,5,'gold')
    carousel.box(x,1.82,z,.57,.67,1.69,i%2?pearl:0xe79855,-a)
    carousel.beam([0,7.37,0],floorPoint(0,4.73,0,7,a),.21,pearl)
  }
  carousel.flush()
  round(-34,9,0,7.5,7.9,.9,24,0x8e6e60)
  round(-34,13.2,0,1.05,1.32,9.3,16,'gold')
  const swing=moving(-34,0)
  swing.cylinder(0,9.3,0,5.8,5.4,1.2,20,0xa02b2d)
  swing.cylinder(0,9.96,0,5.89,5.88,.18,20,'gold')
  swing.cylinder(0,10.74,0,1.32,5.86,1.5,20,pearl)
  for(let i=0;i<16;i++){
    const a=i*tau/16
    const p=floorPoint(0,3.5,0,7.6,a-.23)
    swing.beam(floorPoint(0,9.1,0,5,a),p,.084,0xd8d5be)
    swing.box(...p,1.08,.76,.87,i%2?coral:cobalt,-a)
  }
  swing.flush()
  round(-32.8,20,-28,.72,1.16,23,10,pearl)
  round(-32.8,31.7,-28,1.35,1.32,1.6,10,coral)
  const drop=moving(-32.8,-28)
  drop.cylinder(0,0,0,2.22,2.68,1.53,12,0xbc4328)
  drop.cylinder(0,.92,0,2.4,2.5,.3,12,'gold')
  drop.flush()

  // Tensile canopy over the skyline stage.
  const tentX=62,tentZ=-2
  round(tentX,10.45,tentZ,25,25,3.9,32,0xad6f50)
  round(tentX,12.56,tentZ,25.23,25.3,.3,32,'light')
  round(tentX,15,tentZ,10.8,25.3,4.74,32,pearl)
  round(tentX,19.7,tentZ,2,10.8,4.78,32,steel)
  for(let i=0;i<12;i++){
    const a=i*tau/12
    const a1=floorPoint(tentX,12.63,tentZ,25.35,a)
    const a2=floorPoint(tentX,17.41,tentZ,10.94,a)
    beam(a1,a2,.27,0xd1cdc7)
    beam(a2,[tentX,23,tentZ],.24,0xd1cdc7)
  }
  round(tentX,23.2,tentZ,.19,.33,3,8,'light')
  return time=>{
    carousel.group.rotation.y=-time*.4
    swing.group.rotation.y=time*.93
    drop.group.position.y=deck+3+16*(.5+.5*Math.sin(time*.49))**.35
  }
}

function halls(api){
  const box=(x,y,z,w,h,d,s)=>api.box(...point(x,y,z),w,h,d,s,yaw)
  const beam=(a,b,w,s)=>api.beam(point(...a),point(...b),w,s)
  // Western headhouse, turrets, glass atrium and steel vault mullions.
  box(-129,6.2,-1,116,12.6,74,'warm')
  box(-129,12.5,-1,117,.7,75,0xa39584)
  box(-134,16.3,-1,90,7.2,60,'stone')
  for(const x of [-181,-115])for(const z of [35,-37]) {
    box(x,9,z,11,18,11,'warm')
    box(x,18,z,11.3,.59,11.3,'light')
    api.cylinder(...point(x,20.23,z),1.89,8.3,4.6,4,0x497373,yaw+Math.PI*.25)
  }
  const vaultPoint=(x,t)=>[x,18+14.25*Math.sin(t),25.25*Math.cos(t)-1]
  for(let i=0;i<16;i++) {
    const a=i*Math.PI/16,b=(i+1)*Math.PI/16
    const p=[-133,18+14*Math.sin((a+b)*.5),25*Math.cos((a+b)*.5)-1]
    const rot=-Math.atan2(25*Math.sin((a+b)*.5),14*Math.cos((a+b)*.5))
    const d=Math.hypot(25*(Math.cos(a)-Math.cos(b)),14*(Math.sin(b)-Math.sin(a)))
    api.mesh(new T.BoxGeometry(69.95,d+.16,.21).rotateX(rot).rotateY(yaw).translate(...point(...p)),0x6091a3)
    beam(vaultPoint(-168,a),vaultPoint(-98,a),.33,i%4===0?'light':steel)
    for(let j=-168;j<=-98;j+=7)beam(vaultPoint(j,a),vaultPoint(j,b),.41,steel)
  }
  for (const x of [-168,-98]){
    const end = new T.CircleGeometry(1,32,0,Math.PI).scale(25,14,1).rotateY(Math.PI*.5+yaw)
    api.mesh(end.translate(...point(x,18,-1)),0x5c8798)
    for(let i=1;i<8;i++)beam([x,18,-1],vaultPoint(x,i*Math.PI/8),.37,steel)
  }
  // East exhibition halls, hotel, and the terminal ballroom.
  box(297,7.1,-13,377,5.8,69,'stone')
  box(297,10,-13,378,.38,69.8,0x938e86)
  for(let j=0;j<6;j++){
    const x=131+j*57
    box(x,12.2,-15,47,5.4,51,0x73787b)
    box(x,15,-15,47,.34,50,0xb9b7b1)
    box(x,15.51,-15,27,.87,12,0x7d9299)
  }
  for(let j=0;j<3;j++){
    const x=308+j*82
    box(x,12.3,33,66,15,20,'blue')
    box(x,20,33,67,.62,21,0xc0b8a7)
    box(x,20.43,43.6,65,.2,.26,'gold')
    for(let k=-30;k<=30;k+=5)box(x+k,13,43.2,.44,14,.32,steel)
  }
  box(652,11,-3,44,12,54,'warm')
  api.cylinder(...point(674,11,-3),26.5,26.5,12,28,'warm')
  api.cylinder(...point(674,17,-3),27,27,.78,28,'light')
  const dome=new T.SphereGeometry(1,28,8,0,tau,0,Math.PI/2)
  api.mesh(dome.scale(27,14,27).translate(...point(674,17.25,-3)),0x738b85)
  for(const z of [-32,26]){
    api.cylinder(...point(632,15,z),6.1,6.1,21,12,'warm')
    api.cylinder(...point(632,25.5,z),6.35,6.35,.8,12,'gold')
    api.cylinder(...point(632,31.15,z),.38,6.5,10.6,12,0x4c766d)
  }
}

function boats(api){
  // Moored on the southern promenade. Local +x points toward the bow.
  for(const [x,length,width,levels] of [
    [-112,39,9,2],[-39,33,7,2],[60,26,6,1],[143,55,12,3],
    [205,41,7,0],[291,47,10,2],[396,58,14,3],[485,38,10,2]
  ]){
    const z=74.4+width/2
    const pos=(u,y,v)=>point(x+u*length,y,z+v*width)
    const box=(u,y,v,w,h,d,s)=>api.box(...pos(u,y,v),w*length,h,d*width,s,yaw)
    const hullRing=[[-.48,-.43],[-.42,-.5],[.23,-.5],[.38,-.38],[.53,0],[.38,.38],[.23,.5],[-.42,.5],[-.48,.43]]
    const outline=hullRing.flatMap(([u,v])=>{
      let [a,,b]=pos(u,0,v)
      return [a,b]
    })
    api.sides([outline],-.3,.64,0x263344)
    api.sides([outline],.64,1.9,levels?pearl:0x593224)
    api.roof([outline],1.9,0xc3a17d)
    for(let i=0;i<levels;i++) {
      const y=3+i*2.35,w=.69-i*.09
      box(-.045,y,0,w,2.1,.78,glass)
      box(-.055,y+.97,0,w+.08,.43,.92,steel)
      box(-.045,y-.7,0,w+.02,.65,.82,pearl)
      box(-.055,y+.82,.455,w+.08,.095,.04,'gold')
      for(let j=0;j<=6;j++)box(-.045+w*(j/6-.5),y,0,.006,2.1,.801,steel)
    }
    if(levels===0){
      for(let j=0;j<4;j++) {
        const u=(j-1.6)*.20, h=22-Math.abs(j-1.4)*3
        api.beam(pos(u,1.8,0),pos(u,h,0),.23,0x745039)
        api.beam(pos(u,4,0),pos(u-.17,4,0),.46,pearl)
        for(const v of [-1,1])api.beam(pos(u,h,0),pos(u-.03,2,v*.46),.055,0x322c25)
        if(j<3)api.beam(pos(u,h-.4,0),pos(u+.20,21.6-Math.abs(j-.4)*3,0),.071,'gold')
      }
      api.beam(pos(.41,2,0),pos(.63,2.9,0),.23,0x715337)
      api.beam(pos(.28,17.8,0),pos(.63,2.9,0),.085,0x584e45)
      box(-.28,2.6,0,.25,1.6,.72,pearl)
    }else{
      const y=1.9+levels*2.35
      box(.054,y+.61,0,.21,1.25,.58,pearl)
      box(.054,y+1.25,0,.205,.59,.56,glass)
      box(.054,y+1.62,0,.227,.2,.65,pearl)
      api.beam(pos(.06,y+1.6,0),pos(.06,y+4.4,0),.131,steel)
      box(.06,y+4.43,0,.012,.27,.12,'light')
    }
    for(const s of [-1,1]){
      api.beam(pos(s*.32,1.97,-.38),point(x+s*length*.51,1.28,71),.097,0x8c7660)
    }
  }
  // A line of lamps also makes the edge readable from across the harbor.
  for(let i=-157;i<530;i+=12){
    api.box(...point(i,2.43,70),.26,5.25,.26,0x39404c,yaw)
    api.box(...point(i,5.1,70),.63,.88,.62,'gold',yaw)
  }
}

export function addPier(scene,cityMaterial,api){
  const turn=wheel(scene,cityMaterial)
  const spin=park(scene,cityMaterial,api)
  halls(api)
  boats(api)
  return time=>{turn(time);spin(time)}
}
