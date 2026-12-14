import * as T from 'three'
import {Earcut} from 'three/src/extras/Earcut.js'
let state = 388139
export function random() {
  state = (Math.imul(state,1664525) + 1013904223) >>> 0
  return state / 4294967296
}
export const pick = arr => arr[Math.floor(random()*arr.length)]
export function inside(x,z,p) {
  let yes=false
  for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
    if((p[i+1]>z)!=(p[j+1]>z) && x<(p[j]-p[i])*(z-p[i+1])/(p[j+1]-p[i+1])+p[i])yes=!yes
  }
  return yes
}
export function bounds(p){
  let x=Infinity,z=x,X=-x,Z=X
  for(let i=0;i<p.length;i+=2){
    x=Math.min(x,p[i]); X=Math.max(X,p[i]); z=Math.min(z,p[i+1]); Z=Math.max(Z,p[i+1])
  }
  return [x,z,X,Z]
}
const styles = {
  black:[0x272c36,1],blue:[0x6487a6,2],silver:[0x96a6b0,3],warm:[0xbc9876,4],
  white:[0xd6d2c9,5], dark:[0x464d5c,6],teal:[0x538488,7],stone:[0xc3b39f,8],
  light:[0xffefd7,20],beacon:[0xff3520,21],gold:[0xffac49,22],ice:[0x8be4ff,23],
  red:[0xd14831,24],grass:[0x739866,30],asphalt:[0x484753,31]
}
export const style=(s)=>Array.isArray(s)?s:styles[s]||[s,0]
const unit=new T.BoxGeometry(), up=new T.Vector3(0,1,0), qt=new T.Quaternion(), pos=new T.Vector3(), scl=new T.Vector3(), mat=new T.Matrix4(), norm=new T.Matrix3(), v=new T.Vector3(), n=new T.Vector3()
const cylinderCache=new Map()
export function batch(scene, material, layer=0) {
  let points=[], normals=[], styleData=[], params=[], indices=[], group=new T.Group()
  scene.add(group)
  let rgb=0, kind=0, noise=.5
  const set=(s,k=.5)=>{[rgb,kind]=style(s); noise=k}
  function vert(x,y,z,nx,ny,nz,u=0){
    points.push(x,y,z)
    normals.push(Math.round(127*nx),Math.round(127*ny),Math.round(127*nz))
    styleData.push(rgb>>16&255,rgb>>8&255,rgb&255,kind)
    params.push(u,noise)
  }
  function flush(){
    if(!points.length)return
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(points,3))
    g.setAttribute('normal',new T.Int8BufferAttribute(normals,3,true))
    g.setAttribute('paint',new T.Uint8BufferAttribute(styleData,4,true))
    g.setAttribute('detail',new T.Float32BufferAttribute(params,2))
    g.setIndex(indices)
    const m=new T.Mesh(g,material)
    m.layers.set(layer)
    group.add(m)
    points=[]; normals=[]; styleData=[]; params=[]; indices=[]
  }
  function check(){ if(points.length>230000)flush() }
  function mesh(g,s,transform=null,k=.47){
    check()
    set(s,k)
    if(!g.attributes.normal)g.computeVertexNormals()
    const offset=points.length/3, a=g.attributes
    if(transform)norm.getNormalMatrix(transform)
    for(let i=0;i<a.position.count;i++){
      v.fromBufferAttribute(a.position,i); n.fromBufferAttribute(a.normal,i)
      if(transform){v.applyMatrix4(transform); n.applyNormalMatrix(norm)}
      vert(v.x,v.y,v.z,n.x,n.y,n.z,v.x*n.z-v.z*n.x)
    }
    if(!g.index){for(let i=0;i<a.position.count;i++)indices.push(offset+i)}
    else {for(let i=0;i<g.index.count;i++)indices.push(offset+g.index.array[i])}
  }
  function box(x,y,z,w,h,d,s,yaw=0) {
    qt.setFromAxisAngle(up,yaw)
    mesh(unit,s,mat.compose(pos.set(x,y,z),qt,scl.set(w,h,d)))
  }
  function beam(a,b,w,s,depth=w) {
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2]
    const len=Math.hypot(dx,dy,dz)
    if(len<.001)return
    qt.setFromUnitVectors(up,n.set(dx/len,dy/len,dz/len))
    mesh(unit,s,mat.compose(pos.set(a[0]+dx/2,a[1]+dy/2,a[2]+dz/2),qt,scl.set(w,len,depth)))
  }
  function cylinder(x,y,z,rt,rb,h,segments,s,yaw=0){
    const key=rt+'/'+rb+'/'+segments
    if(!cylinderCache.has(key))cylinderCache.set(key,new T.CylinderGeometry(rt,rb,1,segments))
    qt.setFromAxisAngle(up,yaw)
    mesh(cylinderCache.get(key),s,mat.compose(pos.set(x,y,z),qt,scl.set(1,h,1)))
  }
  function roof(rings,y,s,k=.47){
    check()
    set(s,k)
    const start=points.length/3
    let flat=[],holes=[]
    for(const ring of rings){
      if(flat.length)holes.push(flat.length/2)
      for(let i=0;i<ring.length;i+=2){
        flat.push(ring[i],ring[i+1])
        vert(ring[i],y,ring[i+1],0,1,0,ring[i])
      }
    }
    const idx=Earcut.triangulate(flat,holes)
    for(let i=0;i<idx.length;i+=3)indices.push(start+idx[i+2],start+idx[i+1],start+idx[i])
  }
  function sides(rings,bottom,h,s,k=.47) {
    check()
    set(s,k)
    for(let r=0;r<rings.length;r++){
      const p=rings[r]
      let area=0
      for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)area+=p[j]*p[i+1]-p[i]*p[j+1]
      const sign=(area<0?-1:1)*(r?-1:1)
      let u=0
      for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
        const x=p[j],z=p[j+1],X=p[i],Z=p[i+1],d=Math.hypot(X-x,Z-z)
        if(d<.05)continue
        const nx=sign*(Z-z)/d,nz=sign*(x-X)/d, a=points.length/3
        vert(x,bottom,z,nx,0,nz,u)
        vert(x,h,z,nx,0,nz,u)
        vert(X,h,Z,nx,0,nz,u+d)
        vert(X,bottom,Z,nx,0,nz,u+d)
        if(sign>0)indices.push(a,a+1,a+2,a,a+2,a+3)
        else indices.push(a,a+2,a+1,a,a+3,a+2)
        u+=d
      }
    }
  }
  return {box,beam,mesh,cylinder,sides,roof,flush,group}
}
export function surface(polys,mat,y=0){
  const vs=[],is=[]
  for(const rings of polys){
    let off=vs.length/3,f=[],holes=[]
    for(const ring of rings){
      if(f.length)holes.push(f.length/2)
      for(let i=0;i<ring.length;i+=2){vs.push(ring[i],y,ring[i+1]);f.push(ring[i],ring[i+1])}
    }
    const ids=Earcut.triangulate(f,holes)
    for(let i=0;i<ids.length;i+=3)is.push(off+ids[i],off+ids[i+2],off+ids[i+1])
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vs,3));geo.setIndex(is)
  const m=new T.Mesh(geo,mat)
  m.layers.set(1)
  return m
}
export function pathLength(p){
  let len=0
  for(let i=2;i<p.length;i+=2)len+=Math.hypot(p[i]-p[i-2],p[i+1]-p[i-1])
  return len
}
export function sample(p,dist,side=0){
  for(let i=2;i<p.length;i+=2){
    const x=p[i-2],z=p[i-1],dx=p[i]-x,dz=p[i+1]-z,d=Math.hypot(dx,dz)
    if(d<.01)continue
    if(dist<=d||i+2===p.length)return [x+(dist*dx-side*dz)/d,z+(dist*dz+side*dx)/d,Math.atan2(dx,dz)]
    dist-=d
  }
  return [p[0],p[1],0]
}
