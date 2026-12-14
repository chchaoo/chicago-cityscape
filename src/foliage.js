// Deciduous canopies use shared low-poly templates with smoothly varying
// normals. The highest detail is reserved for the park and river walks.
import * as T from 'three'

const tau=Math.PI*2
const palette=[
  0x637e3f,0x53733e,0x607a36,0x719144,0x758e43,0x456938,
  0x63833c,0x4c6b3b,0x819747,0x4c7040,0x637f41,0x688742
]
const bark=[0x67513a,0x544638,0x584e42,0x6a5843]

function quality(x,z) {
  const river=-90-Math.min(145,Math.max(0,x*.57))
  if((x-415)**2+(z-412)**2<190**2 ||
    (x-733)**2+(z-1211)**2<180**2 ||
    (x>-930&&x<1150&&Math.abs(z-river)<55) ||
    (x>1210&&x<1890&&z>-680&&z< -430))return 3
  if((x>295&&x<1010&&z>280&&z<2000) ||
    (x>1130&&x<1880&&z> -1100&&z<300) ||
    (x> -990&&x< -700&&z> -200&&z<1250))return 2
  if(Math.abs(x)<1700&&Math.abs(z)<1800)return 1
  return 0
}

function form(points,faces) {
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setIndex(faces)
  g.computeVertexNormals()
  return g
}

// Staggered rings form an irregular, slightly top-heavy volume. A single
// ring is sufficient for the subsidiary tufts of more distant trees.
function crown(random,sides,count=2) {
  const pts=[random()*.32-.16,-.87,random()*.3-.15], idx=[]
  for(let j=0;j<count;j++){
    for(let i=0;i<sides;i++){
      const theta=(i+j*.5+random()*.26)*tau/sides
      const profile=count===3?[.83,1,.72][j]:count===2?(j?.9:1):1
      const r=profile*(.83+random()*.31)
      const y=(count===3?[-.52,.07,.71][j]:count===1?.03:j?.6:-.39)+random()*.32-.16
      pts.push(Math.cos(theta)*r,y,Math.sin(theta)*r)
    }
  }
  const top=1+sides*count
  pts.push(random()*.54-.27,.87+random()*.14,random()*.54-.27)
  for(let i=0;i<sides;i++){
    const a=1+i,b=1+(i+1)%sides,k=sides*(count-1)
    idx.push(0,a,b,top,b+k,a+k)
    for(let n=0;n<count-1;n++){
      const p=a+n*sides,q=b+n*sides
      idx.push(p,p+sides,q,q,p+sides,q+sides)
    }
  }
  const g=form(pts,idx)
  const normal=g.attributes.normal
  const n=new T.Vector3(),p=new T.Vector3()
  for(let i=0;i<normal.count;i++){
    p.fromBufferAttribute(g.attributes.position,i).normalize()
    n.fromBufferAttribute(normal,i).lerp(p,.48).normalize()
    normal.setXYZ(i,n.x,n.y,n.z)
  }
  return g
}

function trunk(sides,pointed=false) {
  const pts=[],idx=[]
  for(let i=0;i<sides;i++){
    const x=Math.cos(i*tau/sides),z=Math.sin(i*tau/sides)
    pts.push(x,0,z)
    if(!pointed)pts.push(.46*x+.3,1,.46*z-.28)
    if(pointed)idx.push(i,sides,(i+1)%sides)
    else {
      const a=i*2,b=((i+1)%sides)*2
      idx.push(a,a+1,b,b,a+1,b+1)
    }
  }
  if(pointed)pts.push(0,1,0)
  return form(pts,idx)
}

function shade(hex,k) {
  return (Math.round((hex>>16)*k)<<16)|
    (Math.round(((hex>>8)&255)*k)<<8)|
    Math.round((hex&255)*k)
}

export function foliage(api,cloud) {
  let state=9286
  const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
  const pick=a=>a[Math.floor(random()*a.length)]
  const templates=[4,5,6].map(n=>Array.from({length:16},()=>crown(random,n)))
  const tufts=Array.from({length:12},()=>crown(random,4,1))
  const volume=Array.from({length:16},()=>crown(random,6,3))
  const twig=trunk(3,true), stem=trunk(3),bole=trunk(5)
  const p=new T.Vector3(),scale=new T.Vector3(),q=new T.Quaternion(),m=new T.Matrix4()
  const up=new T.Vector3(0,1,0),v=new T.Vector3()
  const leafy=[0,27]
  function leaves(g,x,y,z,rx,ry,rz,a,color,bias){
    leafy[0]=color
    const mat=m.compose(p.set(x,y,z),q.setFromAxisAngle(up,a),scale.set(rx,ry,rz))
    api.mesh(g,leafy,mat,bias)
  }
  // Keep the bounding volumes of the renderer's batches compact for culling.
  const order=cloud.map(([x,z,h])=>[x,z,h,Math.floor(x/960)*16+Math.floor(z/960)])
  order.sort((a,b)=>a[3]-b[3])
  let tile
  for(const [x,z,h,t] of order){
    if(tile!==undefined&&tile!==t)api.flush()
    tile=t
    const lod=quality(x,z)
    const tint=shade(pick(palette),.865), wood=pick(bark), angle=tau*random()
    const species=random(), columnar=species<.19, spreading=species>.76
    const r=h*((columnar?.222:spreading?.365:.294)+.075*random())
    const y=h*(.627+.055*random()+(spreading?.025:0))
    const trunkRadius=.074+h*(.013+.011*random())
    const x0=x+r*.15*Math.sin(angle),z0=z+r*.15*Math.cos(angle)
    const trunkMat=m.compose(p.set(x,-.38,z),q.setFromAxisAngle(up,angle),
      scale.set(trunkRadius,.38+h*.59,trunkRadius))
    api.mesh(lod===3?bole:stem,wood,trunkMat)
    const width=lod<2?1:lod===2?.86:.73
    const height=h*(spreading?.295:columnar?.416:.359)
    const seed=random()
    leaves(pick(lod===3?volume:templates[lod]),x0,y,z0,r*width,height,r*width*(.79+.2*random()),
      angle,shade(tint,1.03),seed)
    if(lod<2)continue
    const number=lod===3?4:2
    for(let j=0;j<number;j++){
      const a=angle+j*tau/number+.53*random()
      const s=.45+.21*random(), d=r*(.5+.18*random())
      const dx=d*Math.cos(a),dz=d*Math.sin(a)
      const cy=y+h*(random()*.231-.174)
      const ry=height*(.45+.254*random())
      const color=shade(tint,.81+.13*random()+.21*(cy-y+.174*h)/(.231*h))
      leaves(pick(lod===3?templates[1]:tufts),x+dx,cy,z+dz,r*s,ry,r*s*.96,a,color,random())
      if(lod===3){
        const base=h*(.19+.108*random())
        v.set(dx,cy-base,dz)
        const length=v.length()
        const mat=m.compose(p.set(x,base,z),q.setFromUnitVectors(up,v.normalize()),
          scale.set(trunkRadius*.73,length,trunkRadius*.73))
        api.mesh(twig,wood,mat)
      }
    }
  }
  api.flush()
}
