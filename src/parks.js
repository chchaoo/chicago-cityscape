// Small-scale public spaces in Millennium and Grant parks. All dimensions in meters.
import * as T from 'three'

const PI = Math.PI, TAU=2*PI
const steel=0xc6d2d7, satin=0x9ca9b3, graphite=0x34414b
const mirror=[0xffffff,25], spray=[0xbef2ff,26], foam=[0xeafdff,26]
const vector = p=>new T.Vector3(...p)

function patch(api, nu, nv, sample, color, closed=false, reverse=false) {
  const positions=[], indices=[], stride=closed?nu:nu+1
  for(let j=0;j<=nv;j++){
    for(let i=0;i<stride;i++) positions.push(...sample(i/nu,j/nv))
  }
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){
    const a=j*stride+i,b=j*stride+(i+1)%stride
    if(reverse)indices.push(a,a+stride,b,b,a+stride,b+stride)
    else indices.push(a,b,a+stride,b,b+stride,a+stride)
  }
  const geom=new T.BufferGeometry()
  geom.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geom.setIndex(indices)
  geom.computeVertexNormals()
  api.mesh(geom,color)
}

function tube(api, pts, radius, color, n=14, sides=5) {
  const track=new T.CatmullRomCurve3(pts.map(vector))
  api.mesh(new T.TubeGeometry(track,n,radius,sides),color)
}

function gate(api) {
  const x=370.36, z=445.81
  api.box(x+3.45,-.08,z,31.1,.38,61.6,0xc0b4a1,.018)
  for(let i=-9;i<=9;i++)api.box(x+3.45+.051*i,.116,z+3*i,30.94,.014,.042,0x897e73,.018)
  for(let i=-4;i<=4;i++)api.box(x+3.45+3*i,.116,z-.054*i,.045,.014,61.5,0x897e73,.018)
  for(const s of [-1,1])for(let i=-2;i<=2;i++){
    const dx=x+3.45+15*s+.18*i,dz=z+i*10-.26*s
    api.box(dx,.34,dz,.85,.45,6.6,0x72685d,.018)
    api.box(dx,.594,dz,.89,.1,6.75,0xd3c2ab,.018)
    api.box(dx-.44*s,.41,dz,.04,.055,6.42,'light',.018)
  }
  // Deform a closed ellipsoid into two low feet with a deeply recessed
  // underside. Differentiate the warp in tangent space to preserve the
  // smooth specular normal field through the polar vertices and UV seam.
  const bean = new T.SphereGeometry(1,62,41)
  const {position,normal}=bean.attributes
  function warp(p) {
    const a=p.x,b=p.y,c=p.z
    const arch=Math.exp(-9.1*c*c)
    const hollow=Math.exp(-10.8*a*a-13.2*c*c)
    const tuck=Math.max(-b,0)**1.56*(4.59*arch+2.55*hollow)
    return new T.Vector3(
      x+6.46*a*(1.07-.15*arch*Math.max(0,-b))+.51*c*c,
      4.62+5.73*b+tuck-.23*c*c,
      z+10.14*c*(1-.055*b)
    )
  }
  for(let i=0;i<position.count;i++){
    const p=new T.Vector3().fromBufferAttribute(position,i)
    const a=new T.Vector3(Math.abs(p.x)<.8?1:0,Math.abs(p.x)<.8?0:1,0).cross(p).normalize()
    const b=p.clone().cross(a).normalize()
    const delta=d=>warp(p.clone().addScaledVector(d,.001)).sub(warp(p.clone().addScaledVector(d,-.001)))
    const point=warp(p), n=delta(a).cross(delta(b)).normalize()
    position.setXYZ(i,point.x,point.y,point.z)
    normal.setXYZ(i,n.x,n.y,n.z)
  }
  api.mesh(bean,mirror)
}

function pavilion(api) {
  const C=490.7
  const point=(x,y,z)=>[C+x+.017*(z-351),y,z-.017*x]
  const box=(x,y,z,w,h,d,c)=>api.box(...point(x,y,z),w,h,d,c,.017)
  box(0,6.8,315,33.3,14,57.4,0x687681)
  box(0,14.05,314,34.4,1.1,56,0xacb1b2)
  box(0,9.3,332,37.4,19.1,17,0x586776)
  box(0,2.1,293,76,4.7,5.4,0x718274)
  box(0,.34,353,52,1.16,28,0x726e69)
  box(0,1.05,353,45,.28,27,0xd5955c)
  box(0,8.9,343,37,16.9,1.25,0x74422a)
  box(0,19.1,344,33,5.1,2.1,0x262b35)
  box(0,17.4,350,37,1.7,18.3,0x352a29)
  for(let i=-9;i<=9;i++){
    box(i*1.86,8.65,344.6+.6*Math.cos(.82*i),1.69,14.8,.65,i%3?0xab5e30:0xc68546)
    box(i*1.86,16.06,349,.91,.26,10,'light')
    if(i%3===0)box(i*1.86,8.7,345+.6*Math.cos(.82*i),.145,13.3,.13,'gold')
  }
  for(let i=-5;i<=5;i++) box(i*3.1,15.7,358,1.25,.25,.42,'gold')
  for(const s of [-1,1]){
    box(39*s,3.8,289,12,8,14,0x76838a)
    box(37*s,3.04,355,20,6.6,20,0x71818c)
    box(26*s,6.5,347,14,13.4,20,0x8c969d)
    box(18.9*s,8.9,352,1.25,16.3,18.2,0xa66538)
    box(18*s,10.8,360.5,1.6,7.8,1.8,0x202126)
    for(let j=0;j<5;j++)box((22+j*4.4)*s,4.2,365,1.5,8.7,2.6,0x7d8d96)
    for(let i=0;i<6;i++)api.beam(point(27*s,.1,360),point((17+i*4)*s,18-i,363+i*1.7),.76,graphite)
  }
  // Ruled, twisting steel surfaces between paired, independently shaped rails.
  function ribbon(front,back,finish,bend=0) {
    const edge=pts=>new T.CatmullRomCurve3(pts.map(a=>vector(point(...a))))
    const a=edge(front), b=edge(back)
    const at=(u,v)=>{
      const p=a.getPoint(u).lerp(b.getPoint(u),v)
      p.y+=bend*Math.sin(PI*v)
      return p.toArray()
    }
    patch(api,20,5,at,finish)
    for(const t of [0,1]){
      tube(api,Array.from({length:11},(_,i)=>at(i/10,t)),.28,t?0xa9bbc8:0xe6edf1,18,4)
    }
  }
  ribbon([[-29,17,363],[-22,25,364],[-11,25,366],[0,21,366],[18,26,364],[30,15,364]],
         [[-27,13,342],[-18,23,342],[-9,24,342],[4,24,342],[17,23,344],[27,14,342]],steel,2.1)
  ribbon([[-26,18,357],[-16,29,359],[-2,33,358],[14,32,356],[23,21,352]],
         [[-24,17,341],[-16,32,334],[-5,36.4,333],[12,33.6,331],[21,20,335]],0xbcc9d3,1)
  ribbon([[-16,27,352],[-9,24,355],[2,26,356],[13,32,352],[18,28,348]],
         [[-17,21,340],[-11,28,338],[0,34,338],[11,35,339],[18,20,339]],mirror,-1.7)
  for(const s of [-1,1]){
    const flip=pts=>pts.map(([x,y,z])=>[s*x,y+(s>0?1:0),z+(s>0?1:0)])
    const panel=(a,b,c,h)=>ribbon(flip(s>0?a:b),flip(s>0?b:a),c,h)
    panel([[15,1,365],[21,12,364],[21,21,362],[11,29,359],[7,31,354]],
          [[21,2,340],[28,14,341],[27,23,342],[22,31,339],[16,34,329]],0xb1c3cf,2.3)
    panel([[23,1,371],[29,14,373],[36,23,369],[38,27,359]],
          [[17,2,363],[20,12,360],[26,18,356],[36,26,340]],0xe3e6e5,-1.8)
    panel([[42,5,374],[40,13,370],[45,22,362],[48,24,357]],
          [[30,6,365],[31,8,362],[37,18,354],[39,19,341]],satin,2)
    panel([[22,4,375],[31,10,379],[40,14,379],[47,12,372]],
          [[19,1,366],[28,7,368],[39,11,366],[47,18,366]],steel,1.3)
    panel([[20,12,351],[26,23,348],[34,27,341],[40,25,329]],
          [[13,11,338],[19,19,331],[27,25,323],[35,21,322]],0xadbcc5,1.2)
  }
  // Fan of red seating divided by radial aisle gaps.
  patch(api,36,3,(u,v)=>{
    const r=10+59*v,t=(u*2-1)*(.98-.292*v)
    return point(Math.sin(t)*r,-.07+v*1.41,360+Math.cos(t)*r)
  },0x9b8c81,false,true)
  patch(api,36,1,(u,v)=>{
    const t=(u*2-1)*.688
    return point(Math.sin(t)*69,-.29+1.63*v,360+Math.cos(t)*69)
  },0x7d7771)
  for(let i=0;i<45;i++){
    const r=12+i*1.19+(i>21?2.45:0), angle=.94-.006*i
    const seat=t=>point(Math.sin(t)*r,.36+i*.03,360+Math.cos(t)*r)
    for(let k=0;k<6;k++){
      const a=angle*(k/3-1), b=a+angle/3
      const p=seat(a+.018), q=seat(b-.018)
      const dx=q[0]-p[0],dz=q[2]-p[2]
      api.box((p[0]+q[0])/2,p[1],(p[2]+q[2])/2,Math.hypot(dx,dz),.73,.79,
        i%4?0xbb3934:0x912f30,Math.atan2(-dz,dx))
    }
  }
  // Opposing families of long diagonal shell curves form an acoustic trellis.
  for(const side of [-1,1])for(let i=-5;i<=5;i++){
    const d=i*.174, radius=Math.sqrt(1-d*d)
    const pos=t=>{
      const a=t*radius
      const x=.72*a-.694*d
      const z=side*(.694*a+.72*d)
      const rise=Math.max(0,1-a*a-d*d)
      const shell=Math.max(0,Math.min(1,(-z-.52)/.36))
      const y=5.4+16.9*rise**.83
      return point(x*52.7,y+Math.max(0,20.2-y)*shell+.24*side,444+99.8*z)
    }
    const arc=Array.from({length:17},(_,j)=>pos(j/8-1))
    tube(api,arc,.49,0xa3b3bd,18,6)
    for(const t of [-1,1]){
      const p=pos(t)
      if(p[2]<363)continue
      api.beam([p[0],-.25,p[2]],p,1.03,0x9eabb0)
      api.box(p[0],.73,p[2],1.76,1.95,1.76,0xb7b5af)
      api.box(p[0],4.78,p[2],1.18,.19,1.18,'light')
    }
    if(side===1&&i%2===0)for(let j=-1;j<=1;j++){
      const p=pos(j*.53)
      api.box(p[0],p[1]-1.06,p[2],1.4,1.75,1.61,graphite)
    }
  }
}

function fountain(api) {
  const x=732.8,z=1210.6
  const stone=0xd7ae8f, trim=0xf0d4b5, green=0x43786c, bronze=0x28594e
  const radial=(a,r,y)=>[x+r*Math.cos(a),y,z+r*Math.sin(a)]
  function ring(crossSection,color,flute=0){
    patch(api,80,crossSection.length-1,(u,v)=>{
      const [r,h]=crossSection[Math.round(v*(crossSection.length-1))]
      const angle=TAU*u
      const dr=flute*Math.min(1,r/38)*(2.15*Math.cos(angle*4)+5.2*Math.abs(Math.sin(angle*2))**18)
      return radial(angle,r+dr,h)
    },color,true,true)
  }
  ring([[44,-.7],[44,.12],[42,.12],[42,.28],[40.6,.28],[40.6,.88],[39.8,.88],[39.8,.25]],stone,1)
  ring([[40.72,.84],[40.72,.95],[39.7,.95],[39.7,.83]],trim,1)
  ring([[40,.67],[22,.67],[.03,.67]],0x438c8e,.97)
  // Stepped Georgia marble basins. Each bowl rises from a narrower collar.
  for(const [h,r,n] of [[.72,14.3,24],[3.6,8.5,16],[6.36,4.8,10]]){
    ring([[r*.8,h-.5],[r*.76,h+.52],[r*.51,h+.97],[r*.56,h+1.54],[r*.72,h+1.87],
          [r*.94,h+2.16],[r,h+2.47],[r,h+2.93],[r*.92,h+2.93],[r*.92,h+2.47]],stone)
    ring([[r*1.01,h+2.66],[r*1.01,h+2.87],[r*.88,h+2.88]],trim)
    api.cylinder(x,h+2.79,z,r*.95,r*.95,.14,40,0x689fa0)
    for(let i=0;i<n;i++){
      const a=i*TAU/n
      const curve=[[r*.88,h+2.86],[r*1.01,h+3.05],[r*1.13,h+2.57],[r*1.24,h+1.42],[r*1.3,h-.03]]
      tube(api,curve.map(([k,y])=>radial(a,k,y)),.14,i%3?spray:foam,5,3)
    }
  }
  // Bronze sea-horse groups and their inward arcs.
  const orb=(a,r,y,sx,sy,sz,color,tilt=0)=>{
    const g=new T.SphereGeometry(1,8,5).scale(sx,sy,sz).rotateZ(tilt).rotateY(-a)
    api.mesh(g.translate(...radial(a,r,y)),color)
  }
  for(let i=0;i<4;i++){
    const a=TAU*(i+.5)/4
    orb(a,28,1.14,4.5,1.08,3.56,bronze)
    for(const side of [-1,1]){
      const b=a+side*.05
      orb(b,27.5,2.4,3.3,1.33,1.07,green,-.38)
      orb(b,25.9,3.6,.97,2.26,.8,bronze,.47)
      orb(b,24.5,5.12,1.42,.65,.56,green,.2)
      for(const s of [-1,1]) tube(api,[radial(b,26.8,2.81),radial(b+s*.034,24,3.17),
        radial(b+s*.054,23,1.54)],.29,bronze,4,4)
      tube(api,[radial(b,23.3,4.91),radial(b,20.2,6.14),radial(b,17,5.42),
        radial(b,14.5,2.65),radial(b,13.6,.65)],.18,foam,9,4)
    }
  }
  for(let i=0;i<48;i++){
    const a=TAU*i/48
    const scale=1+.2*Math.cos(a*4)
    const r=35*scale**.29
    const jet=t=>radial(a,r-11.4*t,.66+(i%2?23:31)*t*(1-t))
    tube(api,Array.from({length:6},(_,j)=>jet(j*.2)),.13,i%3?foam:spray,8,3)
    api.cylinder(...radial(a,r,.79),.39,.39,.2,6,i%2?'ice':'light')
  }
  for(let i=0;i<12;i++){
    const a=TAU*i/12
    tube(api,[radial(a,3.4,9),radial(a,4.3,13.5),radial(a,5.8,15.6),
      radial(a,8.2,12.8),radial(a,10.2,6),radial(a,11.3,2)],.18,spray,9,3)
  }
  api.cylinder(x,27,z,.89,.74,36,14,foam)
  for(let i=0;i<14;i++){
    const a=TAU*i/14
    const h=35.1+9.2*(.5+.5*Math.cos(21.3*i))
    tube(api,[radial(a,.59,8.9),radial(a,.92,25),radial(a,1.15,h-5),radial(a,1.49,h),
      radial(a,2.12,h+1.5),radial(a,3.15,h-2.4)],.18+.08*Math.sin(i),i%2?foam:spray,8,3)
  }
}

export function addParks(api) {
  gate(api)
  pavilion(api)
  fountain(api)
}
