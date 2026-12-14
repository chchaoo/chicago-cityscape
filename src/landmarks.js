// Chicago skyline. Dimensions and coordinates are in meters, with south along +Z.
// The profiles are authored here, including the setbacks, crowns and facade relief.
import * as THREE from 'three'

const pi = Math.PI, tau = 2*pi, cos = Math.cos, sin = Math.sin
const grid = 0.02
function site(name, x, z, h, year, w, d, yaw=grid, tip=h) {
  return { name, x, z, h, year, w, d, yaw, tip, r: Math.hypot(w,d)*0.5 }
}
export const landmarks = [
  site('Willis Tower', -672.2, 868, 442, 1974, 69, 69, grid, 527),
  site('875 North Michigan Avenue', 390.7, -1345.8, 344, 1969, 81, 50, grid, 457),
  site('Trump International Hotel & Tower', 105, -234.5, 423, 2009, 64, 82, 0),
  site('St. Regis Chicago', 875, -58, 363, 2020, 107, 42),
  site('Aon Center', 519, 157.5, 346, 1973, 59, 59),
  site('Marina City', -84, -153.5, 179, 1964, 104, 74, 0),
  site('Two Prudential Plaza', 421.6, 142.4, 303, 1990, 42, 57),
  site('Wrigley Building', 247, -311, 134, 1921, 67, 82, 0),
  site('Tribune Tower', 340.5, -409.1, 141, 1925, 31, 31),
  site('Crain Communications Building', 235, 208, 177, 1983, 39, 46),
  site('150 North Riverside', -884.3, 157.7, 229, 2017, 39, 75),
  site('Merchandise Mart', -637.8, -203.6, 104, 1930, 222, 102),
  site('NEMA Chicago', 397, 2190, 273, 2019, 36, 72),
  site('Aqua', 634.8, 20.7, 262, 2009, 56, 32),
  site('311 South Wacker', -647.1, 1025.8, 293, 1990, 42, 69),
  site('Franklin Center', -575.5, 702.8, 307, 1989, 67, 44),
  site('Chase Tower', -194.1, 564.5, 265, 1969, 97, 61),
  site('Chicago Board of Trade', -371.6, 1006.6, 184, 1930, 64, 122),
  site('Salesforce Tower', -818.4, -76.2, 255, 2023, 37, 64),
  site('One Chicago', -70, -1041, 296, 2022, 35, 44),
  site('333 South Wabash', 178.3, 1033.1, 183, 1972, 40, 71),
  site('333 West Wacker', -679.2, 61.9, 149, 1983, 66, 67, 0),
  site('One Prudential Plaza', 378.4, 197.2, 183, 1955, 74, 38, grid, 278),
  site('900 North Michigan', 242, -1433.4, 266, 1989, 37, 66),
  site('Water Tower Place', 451.9, -1238.4, 262, 1976, 67, 29),
  site('330 North Wabash', 17.1, -217.1, 212, 1972, 38, 84, 0.034)
]

// Roof lights use the actual antenna and crown locations, which can be
// dozens of meters away from the centroid used for map labels.
export const landmarkLights=landmarks.flatMap((l,i)=>{
  const lights=[
    [[0,-1,527],[-22.86,-1,520]], [[-12.7,0,457],[12.7,0,454]],
    [[5.4,-12,423]], [[-39.8,-6,365],[-13.25,-1.75,267],[13.3,2.5,186]],
    [[-13,-13,347],[13,13,347]], [[27,-13.85,179],[-27,13.85,179]],
    [[0,0,303]], [[0,0,134]], [[0,0,136]], [[-19,-22,177]],
    [[0,-31,230],[0,31,230]], [[19.6,28,105]], [[0,-15,274]],
    [[0,0,264]], [[0,0,293]], [[-11,9,307],[11,-9,307]],
    [[-32,0,266],[32,0,266]], [[0,0,184]], [[0,0,257]],
    [[-8,-10.5,297]], [[0,0,184]], [[8,7,151]], [[18.3,3.8,278]],
    [[-13,-26,266],[13,26,266]], [[-21,0,262],[21,0,262]], [[0,0,213]]
  ][i] || [[0,0,l.tip]]
  return lights.map(([x,z,y])=>[l.x+cos(l.yaw)*x+sin(l.yaw)*z,y+0.65,l.z+cos(l.yaw)*z-sin(l.yaw)*x,2])
})

// Exclude the volume replaced by each individually modeled tower. Site tests use
// the footprint bounding box because asymmetric, heavily digitized facades bias
// vertex averages toward the most detailed side of the block.
export function isLandmark(height, p) {
  let minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity
  for (let k=0;k<p.length;k+=2) {
    minX=Math.min(minX,p[k]); maxX=Math.max(maxX,p[k])
    minZ=Math.min(minZ,p[k+1]); maxZ=Math.max(maxZ,p[k+1])
  }
  const x=(minX+maxX)/2, z=(minZ+maxZ)/2
  for (const l of landmarks) {
    if (Math.abs(x-l.x)>l.r+8 || Math.abs(z-l.z)>l.r+8) continue
    // At One Prudential Plaza the adjacent buildings share a low podium.
    if (l===landmarks[22] && height<60) continue
    const u=(x-l.x)*cos(l.yaw)-(z-l.z)*sin(l.yaw)
    const v=(z-l.z)*cos(l.yaw)+(x-l.x)*sin(l.yaw)
    if (Math.abs(u)<l.w*0.52 && Math.abs(v)<l.d*0.52) return true
  }
  return false
}

const ash=0x5b6066, steel=0x929eab, nickel=0xbcc6ca, cream=0xe7dcca,
      stone=0xc9bdaa, chalk=0xe6e6e1, granite=0xa98c7d, slate=0x434b54,
      bronze=0x544d4d, coal=0x1e252d, onyx=0x121921, brass=0xb4935b
const sides=[-1,1]

// Clockwise on a city map. The winding faces outward in the Three.js Y-up frame.
function rectangle(w,d,cx=0,cz=0) {
  return [[cx-w/2,cz-d/2],[cx+w/2,cz-d/2],[cx+w/2,cz+d/2],[cx-w/2,cz+d/2]]
}
function rounded(w,d,r,cx=0,cz=0,n=4) {
  const loop=[]
  for(let i=0;i<4;i++) {
    const dx=(i===0||i===3?-1:1)*(w/2-r), dz=(i<2?-1:1)*(d/2-r)
    for(let j=0;j<=n;j++) {
      const t=pi+(i+j/n)*pi/2
      loop.push([cx+dx+r*cos(t),cz+dz+r*sin(t)])
    }
  }
  return loop
}
function radial(n, fn, offset=0) {
  return Array.from({length:n}, (_,i)=>{
    const a=offset+i/n*tau, r=fn(a,i)
    return [cos(a)*r,sin(a)*r]
  })
}

export function addLandmarks(api) {
  let siteX,siteZ,yaw,c,s
  const orient=(i)=>{
    const l=landmarks[i]
    siteX=l.x; siteZ=l.z; yaw=l.yaw; c=cos(yaw); s=sin(yaw)
    return l
  }
  const world=(x,y,z)=>[siteX+x*c+z*s,y,siteZ+z*c-x*s]
  const box=(x,y,z,w,h,d,m,a=0)=>api.box(...world(x,y,z),w,h,d,m,yaw+a)
  const cyl=(x,y,z,r,h,m,n=12,r1=r,a=0)=>api.cylinder(...world(x,y,z),r1,r,h,n,m,yaw+a)
  const beam=(a,b,w,m)=>api.beam(world(...a),world(...b),w,m)
  const mesh=(v,m)=>{
    const g=new THREE.BufferGeometry()
    g.setAttribute('position',new THREE.Float32BufferAttribute(v,3))
    g.rotateY(yaw).translate(siteX,0,siteZ)
    g.computeVertexNormals()
    api.mesh(g,m)
  }
  // Loft two corresponding rings. Used for tapered shafts, curved walls,
  // exposed balcony slabs, rooftop bevels and sloping rooflines.
  function shell(v,lo,hi,a,b=a,cap=3,cx=0,cz=0) {
    const ring=(p,y)=>p.map(([x,z],i)=>[x,typeof y==='function'?y(x,z,i):y,z])
    const bottom=ring(a,lo),top=ring(b,hi)
    const cb=[cx,typeof lo==='function'?lo(cx,cz):lo,cz]
    const ct=[cx,typeof hi==='function'?hi(cx,cz):hi,cz]
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length
      v.push(...bottom[i],...top[i],...bottom[j],...bottom[j],...top[i],...top[j])
      if(cap&1) v.push(...ct,...top[j],...top[i])
      if(cap&2) v.push(...cb,...bottom[i],...bottom[j])
    }
    return v
  }
  const loft=(m,...args)=>mesh(shell([],...args),m)
  function parapet(x,y,z,w,d,m,thick=0.36,h=1.1) {
    for(const a of sides){
      box(x+a*w/2,y,z,thick,h,d+thick,m)
      box(x,y,z+a*d/2,w,h,thick,m)
    }
  }
  function equipment(x,y,z,w,d,m=steel) {
    box(x,y+0.33,z,w+0.4,0.66,d+0.4,slate)
    box(x,y+1.5,z,w,1.9,d,m)
    const n=Math.max(1,Math.floor(w/d))
    for(let i=0;i<n;i++){
      const xx=x+w*((i+0.5)/n-0.5), r=Math.min(w/n,d)*0.4
      cyl(xx,y+2.52,z,r,0.18,slate,8)
      cyl(xx,y+2.65,z,r*0.22,0.26,m,6)
    }
  }
  function mast(x,z,y,top,r=2) {
    const h=top-y
    cyl(x,y+h*0.21,z,r,h*0.42,steel,8,r*0.74)
    cyl(x,y+h*0.545,z,r*0.76,h*0.25,cream,8,r*0.56)
    cyl(x,y+h*0.835,z,r*0.42,h*0.33,chalk,8,r*0.23)
    for(const t of [0.07,0.2,0.34,0.42,0.52,0.67,0.75,0.88]){
      cyl(x,y+t*h,z,r*(1.3-t),0.7,t===0.67?'light':ash,8)
    }
    for(const a of sides) for(const b of sides)
      beam([x+a*r*1.65,y,z+b*r*1.65],[x+a*r*0.48,y+h*0.32,z+b*r*0.48],r*0.23,steel)
    cyl(x,top,z,0.58,1,'beacon',6)
  }
  function flutes(w,d,h0,h1,nx,nz,r,m,x=0,z=0) {
    for(const a of sides){
      for(let i=0;i<=nx;i++) box(x+w*(i/nx-0.5),(h0+h1)/2,z+a*d/2,r,h1-h0,r,m)
      for(let i=1;i<nz;i++) box(x+a*w/2,(h0+h1)/2,z+d*(i/nz-0.5),r,h1-h0,r,m)
    }
  }

  // Willis Tower. The nine 75-foot tubes terminate in four successive groups.
  {
    orient(0)
    const pitch=22.86
    for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++){
      const x=i*pitch,z=j*pitch
      const h=i*j===1?200:i*j===-1?260:(j!==0||i>0)?355:442
      box(x,h/2,z,pitch-0.05,h,pitch-0.05,'black')
      flutes(pitch,pitch,0,h,5,5,0.5,coal,x,z)
      for(const y of [125,256,351,436]){
        if(y+3>h) continue
        box(x,y,z,pitch+0.28,7.2,pitch+0.28,onyx)
        for(const a of sides) parapet(x,y+a*3.1,z,pitch+0.4,pitch+0.4,slate,0.19,0.3)
      }
      box(x,h+0.12,z,pitch-0.1,0.25,pitch-0.1,ash)
      parapet(x,h+0.36,z,pitch-0.44,pitch-0.44,coal,0.45,0.78)
      equipment(x,h+0.24,z+6,10,3.8,slate)
      if(h===442) mast(x,z-1,442,i===0?527:520,2.38)
      else if(h===355) {
        for(const a of sides) cyl(x+8*a,369,z-8,0.32,12,steel,6,0.16)
      }
    }
    for(let i=-1;i<=2;i++) box(-35.25,412,i*4.4-2.2,2.2,3.3,3.2,'silver')
    for(const z of [-8,8]) {
      cyl(-11.4,449,z,0.52,14,steel,8,0.36)
      cyl(-11.4,456,z,0.46,0.9,'beacon',6)
    }
  }
  // Hancock Center. Five X-braced bays on each face, from the tapered
  // perimeter columns to the narrow mechanical crown.
  {
    orient(1)
    const w=y=>80.77-32*y/338,d=y=>50.29-19.81*y/338
    loft('black',0,338,rectangle(w(0),d(0)),rectangle(w(338),d(338)))
    for(const a of sides) {
      for(let i=0;i<=10;i++) {
        const k=i/10-0.5
        beam([k*w(0),0,a*d(0)/2],[k*w(338),338,a*d(338)/2],i===0||i===10?1.6:0.46,coal)
      }
      for(let i=1;i<6;i++) {
        const k=i/6-0.5
        beam([a*w(0)/2,0,k*d(0)],[a*w(338)/2,338,k*d(338)],0.46,coal)
      }
      for(let i=0;i<5;i++){
        const y0=4+i*65.6,y1=y0+65.6
        for(const b of sides){
          beam([b*w(y0)/2,y0,a*(d(y0)/2+0.3)],[-b*w(y1)/2,y1,a*(d(y1)/2+0.3)],1.75,onyx)
          beam([a*(w(y0)/2+0.3),y0,b*d(y0)/2],[a*(w(y1)/2+0.3),y1,-b*d(y1)/2],1.68,onyx)
        }
      }
    }
    for(let i=0;i<=5;i++){
      const y=4+i*65.6
      parapet(0,y,0,w(y),d(y),onyx,1.38,2.55)
    }
    box(0,340.8,0,w(338)+0.4,5.6,d(338)+0.4,coal)
    parapet(0,338.7,0,w(338)+0.6,d(338)+0.6,'light',0.32,1.2)
    for(const a of sides) {
      mast(a*12.7,0,343,a<0?457:454,2.05)
      equipment(a*13,343.6,9,13,4)
    }
    equipment(0,343.6,-7.2,9,5,slate)
  }
  // The river bend. Round-ended curtain walls step back from east to west.
  {
    orient(2)
    const tiers=[
      [0,64,[[84,-194],[79,-197],[74,-205],[72,-235],[104,-265],[124,-276],[157,-290],[165,-290],[171,-288],[175,-282],[174,-275],[163,-264],[96,-198],[89,-194]]],
      [64,120,[[94,-195],[89,-193],[83,-194],[79,-197],[75,-204],[73,-235],[103,-263],[116,-273],[124,-275],[130,-274],[134,-269],[136,-237],[125,-227]]],
      [120,200,[[101,-208],[97,-208],[92,-210],[89,-215],[87,-243],[100,-255],[101,-260],[116,-273],[122,-275],[127,-274],[131,-272],[134,-269],[136,-237],[123,-225],[120,-225],[105,-209]]],
      [200,345,[[101,-208],[97,-208],[92,-210],[89,-215],[87,-243],[105,-260],[108,-261],[111,-261],[114,-260],[119,-257],[122,-251],[123,-227],[105,-209]]],
      [345,356,[[120,-250],[118,-243],[107,-234],[104,-233],[102,-235],[101,-237],[101,-252],[105,-258],[109,-260],[114,-259],[118,-255]]]
    ]
    // Riverwalk terraces below the angled glass frontage.
    for(let i=0;i<3;i++){
      const shift=i*1.12
      box(22.5-shift,0.3+i*0.57,-1.3-shift,107,1.3+i*1.14,1.7,i===2?stone:nickel,0.752)
    }
    for(let i=0;i<11;i++){
      const x=-14.8+i*7.33,z=32.4-i*6.86
      cyl(x,3.8,z,0.075,4,ash,6)
      cyl(x,5.9,z,0.19,0.63,'light',8)
    }
    for (const [lo,hi,loop] of tiers){
      const p=loop.map(([x,z])=>[x-siteX,z-siteZ])
      const cx=p.reduce((a,b)=>a+b[0],0)/p.length, cz=p.reduce((a,b)=>a+b[1],0)/p.length
      const edge=p.map(([x,z])=>[x+(x-cx)*0.012,z+(z-cz)*0.012])
      loft([0x789db5,2],lo,hi,p,p,1,cx,cz)
      const bands=[]
      for(let y=lo+3;y<hi-2;y+=3.8) shell(bands,y,y+0.38,edge,edge,0)
      mesh(bands,nickel)
      loft(steel,hi-1.6,hi+0.28,edge,edge,1,cx,cz)
      loft('light',hi-1.95,hi-1.6,edge,edge,0)
    }
    cyl(5.4,363,-12,2.4,15,nickel,16,1.9)
    cyl(5.4,396,-12,1.94,54,chalk,16,0.35)
    for(let i=0;i<9;i++) cyl(5.4,372+i*5.7,-12,2.1-i*0.17,0.65,'light',10)
    cyl(5.4,423,-12,0.48,1,'beacon',6)
  }
  // St. Regis. Each stem alternately expands and contracts in eight
  // approximately twelve-story sections. The highest stem has a wind floor.
  {
    orient(3)
    for(let i=0;i<4;i++){
      const cx=-39.8+26.55*i,cz=-6+4.25*i
      const h=[363,265,185,59][i], span=45.4
      const ring=(y,margin=0)=>{
        const k=y/span
        const wave=1-2*Math.abs(k-2*Math.round(k/2))
        const off=(i%2===0?1:-1)*wave
        return rectangle(26.55+off*3+margin,29+off*6.8+margin,cx,cz)
      }
      const intervals=[0,span,span*2,span*3,span*4,span*5,span*6,span*7,322,330,h]
        .filter((y,n)=>y<h || n===10)
      for(let j=1;j<intervals.length;j++){
        const lo=intervals[j-1],hi=intervals[j]
        if(lo===322){
          box(cx,326,cz,10,8,11,slate)
          for(const [x,z] of ring(326,-1.3)) box(x,326,z,1.4,8,1.4,nickel)
        }else{
          const shade=j%2===i%2?0x599a9c:0x43888e
          loft([shade,7],lo,hi,ring(lo),ring(hi),3,cx,cz)
          for(const y of [lo,hi-0.8]){
            loft(steel,y,y+0.58,ring(y,0.12),ring(y+0.58,0.12),0)
          }
          const a=ring(lo),b=ring(hi)
          for(let k=0;k<4;k++) beam([a[k][0],lo,a[k][1]],[b[k][0],hi,b[k][1]],0.48,nickel)
        }
      }
      const bands=[]
      for(let y=4;y<h-1;y+=3.75) if(y<322||y>330) shell(bands,y,y+0.23,ring(y,0.33),ring(y+0.23,0.33),0)
      mesh(bands,0x84b9b8)
      loft('ice',h-1,h-0.5,ring(h-1,0.3),ring(h,0.3),0)
      equipment(cx,h,cz,12,5)
    }
  }
  // Aon Center. Fifteen slits of dark glazing are recessed behind V piers.
  {
    orient(4)
    const core=rounded(54,54,4,0,0,1)
    loft('dark',0,340,core)
    for(let i=-7.5;i<=7.5;i++){
      for(const a of sides){
        const p=3*i
        box(p,170,a*27.34,1.15,340,1.15,chalk,pi/4)
        box(a*27.34,170,p,1.15,340,1.15,chalk,pi/4)
        box(p,336.8,a*27.5,1.16,4.2,1.16,'gold',pi/4)
        box(a*27.5,336.8,p,1.16,4.2,1.16,'gold',pi/4)
      }
    }
    for(const a of sides) for(const b of sides){
      box(a*24.4,170,b*24.4,3.8,340,3.8,cream,pi/4)
      box(a*23.35,170,b*23.35,2.85,340,2.85,chalk)
    }
    loft(nickel,337,340.2,rounded(57,57,6,0,0,1))
    loft('gold',339,340.24,rounded(57.34,57.34,6,0,0,1))
    box(0,343,0,31.2,6,31.8,steel)
    parapet(0,345.4,0,31.4,32,'gold',0.43,1.05)
    for(const a of sides) {
      equipment(0,346,a*7,23,5)
      equipment(a*20,340,2,6,8,slate)
    }
  }
  // Marina City. The parking ramps rise continuously, and each concrete
  // residential deck is a rosette of sixteen semicircular balcony bays.
  {
    orient(5)
    // The parking structure is built above a small working marina.
    box(0,4.68,6.3,97,1.31,55,stone)
    box(0,5.38,6.3,97.3,0.26,55.3,cream)
    for(let i=0;i<9;i++){
      const x=-45+i*11
      box(x,2,31.5,1.25,4.75,2.1,ash)
      box(x,4.48,33.96,2.67,0.36,0.1,'light')
    }
    const petals=radial(16*6,(a,i)=>16.8+3.18*Math.sqrt(Math.max(0,1-((i%6-3)/3)**2)))
    for(const a of sides){
      const cx=27*a,cz=-13.85*a
      const ring=petals.map(([x,z])=>[cx+x,cz+z])
      const concrete=[],rails=[]
      cyl(cx,91.5,cz,5.25,175,stone,24)
      cyl(cx,30.5,cz,10.5,53,0x4c4947,24)
      cyl(cx,113.1,cz,16.3,112.2,'dark',32)
      for(let i=0;i<16;i++){
        const t=tau*i/16, x=cx+cos(t)*16.22, z=cz+sin(t)*16.22
        box(x,86.4,z,1.27,164.8,0.7,stone,-t)
      }
      for(let f=0;f<=19;f++){
        for(let i=0;i<ring.length;i++){
          const j=(i+1)%ring.length, a0=i/ring.length*tau,b0=(i+1)/ring.length*tau
          const y0=5.5+2.58*(f+i/ring.length), y1=5.5+2.58*(f+(i+1)/ring.length)
          const [x0,z0]=ring[i],[x1,z1]=ring[j]
          const p=[x0,y0,z0],q=[x1,y1,z1],r=[cx+10*cos(a0),y0,cz+10*sin(a0)],s=[cx+10*cos(b0),y1,cz+10*sin(b0)]
          concrete.push(...p,...r,...q,...q,...r,...s,...p,x0,y0+0.46,z0,...q,...q,x0,y0+0.46,z0,x1,y1+0.46,z1)
        }
      }
      for(let f=0;f<=40;f++){
        const y=57.3+2.792*f
        shell(concrete,y,y+0.32,ring,ring,3,cx,cz)
        shell(rails,y+1.12,y+1.29,ring,ring,0)
      }
      mesh(concrete,cream)
      mesh(rails,nickel)
      cyl(cx,169.6,cz,15.9,0.5,stone,32)
      cyl(cx,170.1,cz,10.3,0.73,ash,24)
      cyl(cx,178.5,cz,5.6,1.1,cream,24)
      for(const k of sides) equipment(cx+9*k,170,cz,3.6,4)
    }
  }
  // Two Prudential Plaza. Nested chevron-shaped shoulders, a rotated
  // pyramidal cap, and a slender illuminated spire.
  {
    orient(6)
    const trim=0xb6b8bf
    for(let i=0;i<5;i++){
      const y0=i===0?0:172+(i-1)*17, y1=172+i*17
      const w=41.4-i*2.35,d=56-i*5.2
      const p=rounded(w,d,3.9+i*0.85,0,0,1)
      loft('blue',y0,y1,p)
      const bands=[]
      for(let y=y0+3.1;y<y1;y+=4.05) shell(bands,y,y+0.74,rounded(w+0.33,d+0.33,3.95+i*0.85,0,0,1),undefined,0)
      mesh(bands,trim)
      for(const a of sides){
        for(const b of sides){
          beam([a*w/2,y1-17,b*(d/2-2)],[0,y1+5,b*d/2],1.3,nickel)
          beam([a*w/2,y1-16,b*(d/2-2)],[0,y1+6,b*d/2],0.44,'light')
        }
      }
    }
    const diamond=r=>[[0,-r],[r,0],[0,r],[-r,0]]
    loft([0x6a8eac,2],239,258,diamond(19.2))
    loft(steel,258,279,diamond(19.2),diamond(0.9))
    for(const [x,z] of diamond(19.2)){
      beam([x,258,z],[0,279.4,0],0.65,'light')
      beam([x,258,z],[x,239,z],1,steel)
    }
    mast(0,0,279,303,0.91)
  }
  // Terra cotta wings, the pedestrian bridges and Wrigley's four clock faces.
  {
    orient(7)
    const wings=[
      [[[-32,-57],[36,-59],[37,-57],[28,-34],[-31,-20]],90],
      [[[-30,-3],[17,-14],[-7,17.2],[-29,20.2]],66]
    ]
    for (const [loop,h] of wings){
      const mx=loop.reduce((a,b)=>a+b[0],0)/loop.length,mz=loop.reduce((a,b)=>a+b[1],0)/loop.length
      const outer=loop.map(([x,z])=>[x+(x-mx)*0.035,z+(z-mz)*0.035])
      loft([0xe5ddd0,8],0,h,loop,loop,1,mx,mz)
      for(const y of [8,11,h-11,h-3,h]) loft(cream,y-0.8,y+0.38,outer,outer,3,mx,mz)
      for(let j=0;j<loop.length;j++){
        const [x,z]=loop[j], [u,v]=loop[(j+1)%loop.length]
        const n=Math.ceil(Math.hypot(u-x,v-z)/4.3)
        for(let i=0;i<n;i++) box(x+(u-x)*i/n,h/2,z+(v-z)*i/n,0.46,h,0.46,cream)
      }
      equipment(mx-4,h,mz,12,4,stone)
    }
    for(const y of [12,54]){
      box(-15,y,-14,5.5,4.2,21,'white',0.04)
      box(-15,y+2.25,-14,5.9,0.54,21,cream,0.04)
    }
    yaw=-0.606; c=cos(yaw); s=sin(yaw)
    box(0,50.5,0,12.6,101,12.6,[0xeee7d8,8])
    flutes(12.64,12.64,5,106,4,4,0.42,cream)
    for(const y of [64,72,99.5,101,111.2,113]) box(0,y,0,14.4,0.82,14.4,cream)
    box(0,106,0,12.5,10,12.5,stone)
    for(let i=0;i<4;i++){
      const a=i*pi/2
      const polar=(x,y,r)=>[x*cos(a)+r*sin(a),106+y,r*cos(a)-x*sin(a)]
      const disc=(r,z,m)=>{
        const shape=new THREE.CylinderGeometry(r,r,0.21,32)
        shape.rotateX(pi/2).translate(0,106,z).rotateY(a+yaw).translate(siteX,0,siteZ)
        api.mesh(shape,m)
      }
      disc(3.43,6.43,bronze)
      disc(3.11,6.61,'light')
      for(let k=0;k<12;k++){
        const v=sin(k*pi/6),u=cos(k*pi/6)
        beam(polar(v*2.52,u*2.52,6.78),polar(v*2.96,u*2.96,6.78),0.17,bronze)
      }
      beam(polar(0,0,6.89),polar(2.17,1.52,6.89),0.19,coal)
      beam(polar(0,0,6.91),polar(-1.48,1.12,6.91),0.23,coal)
    }
    for(const a of sides) for(const b of sides) {
      cyl(a*5.7,115,b*5.7,0.55,5,cream,6,0.04)
    }
    for(const [y,r,h,k] of [[115,5.9,4,5.9],[118,6.2,1.3,6.2],[121,4.6,5.5,4.6],[124,5,1.3,5],[126,4.8,3,2.2],[129,1.4,4,0.72],[132,0.5,4,0.1]]){
      cyl(0,y,0,r,h,y===121?'white':cream,8,k,pi/8)
    }
    for(let i=0;i<8;i++) cyl(4.5*sin(i*pi/4),121,4.5*cos(i*pi/4),0.31,5.8,cream,6)
  }
  // Tribune Tower. Recessed Gothic lantern, eight radial flying buttresses,
  // stepped pinnacles and vertical mullions.
  {
    orient(8)
    const shaft=rounded(30.2,30.4,3.8,0,0,1)
    loft([0xc3b19a,8],0,102,shaft)
    for(const [x,z] of shaft){
      box(x,50,z,1.35,100,1.35,stone)
      box(x,103,z,1.15,10,1.15,cream)
      cyl(x,110,z,1,6,stone,4,0.07,pi/4)
    }
    for(const a of sides) for(let j=-3;j<=3;j++){
      const h=104-Math.abs(j)*1.3
      box(a*15.25,h/2,j*2.8,0.63,h,0.63,stone)
      box(j*2.8,h/2,a*15.25,0.63,h,0.63,stone)
    }
    for(const y of [12,14,91,97,101]) loft(cream,y,y+0.8,rounded(31,31,4,0,0,1))
    cyl(0,114,0,11.3,24,'stone',8,11.3,pi/8)
    cyl(0,127.5,0,8.4,16,0x645d54,16)
    cyl(0,135.2,0,9.12,1,stone,16)
    for(let i=0;i<8;i++){
      const t=pi/8+i*pi/4
      const at=(r,y)=>[sin(t)*r,y,cos(t)*r]
      const x=sin(t)*14.5,z=cos(t)*14.5
      box(x,109,z,2.15,16,2.15,stone,t)
      box(x,118,z,1.45,8,1.45,cream,t)
      cyl(x,125,z,1.1,7,stone,4,0.03,t+pi/4)
      for(const b of [0,5]){
        beam(at(14.5,108+b),at(12.8,114+b),1.25,cream)
        beam(at(12.8,114+b),at(8.35,118+b),1.15,cream)
      }
      const xx=sin(t)*8.55,zz=cos(t)*8.55
      box(xx,130,zz,1.42,14,1.42,cream,t)
      cyl(xx,139,zz,0.91,4,stone,4,0.04,t+pi/4)
      for(const b of [-1,1]) {
        const u=t+b*0.17
        cyl(8.4*sin(u),130,8.4*cos(u),0.38,10,cream,6)
      }
    }
  }
  // The Crain Communications Building's split diamond slopes toward the park.
  {
    orient(9)
    for(const [i,p] of [
      [[-19.3,-22.7],[19.3,-22.7],[19.3,15.2]],
      [[-19.3,-15.2],[19.3,22.7],[-19.3,22.7]]
    ].entries()){
      const top=(x,z)=>148.7-0.66*(x+z)-(i?1.8:0)
      const cx=i?-6:6,cz=i?9:-9
      loft([0x7991a2,3],0,top,p,p,1,cx,cz)
      loft(0x98b2bd,top,(x,z)=>top(x,z)+0.4,p,p,1,cx,cz)
      for(let k=0;k<3;k++){
        const [x,z]=p[k],[u,v]=p[(k+1)%3]
        beam([x,top(x,z)+0.65,z],[u,top(u,v)+0.65,v],0.61,'light')
        beam([x,0,z],[x,top(x,z),z],0.88,nickel)
        const a=p[(k+2)%3]
        for(let j=1;j<12;j++){
          const t=j/12,xx=x+(u-x)*t,zz=z+(v-z)*t
          const xx2=x+(a[0]-x)*t,zz2=z+(a[1]-z)*t
          beam([xx,top(xx,zz)+0.44,zz],[xx2,top(xx2,zz2)+0.44,zz2],0.2,slate)
        }
      }
    }
    loft('dark',0,(x,z)=>143-0.66*(x+z),[[-19.3,-22.7],[19.3,15.2],[19.3,22.7],[-19.3,-15.2]])
  }
  // 150 North Riverside. A narrow central spine expands above the tracks.
  {
    orient(10)
    box(0,6,0,12,12,70,'dark')
    loft('blue',12,34,rectangle(12,70),rectangle(37.8,73))
    box(0,131.5,0,37.8,195,73,[0x547899,2])
    for(const a of sides){
      for(let i=-6;i<=6;i++){
        const z=5.56*i
        beam([a*6,12,z*0.959],[a*18.96,34,z],0.71,steel)
        box(a*18.96,131.5,z,0.58,195,0.38,steel)
      }
      box(a*19.12,131,0,0.51,194,10.5,'silver')
      box(0,131.5,a*36.8,12,195,1,'silver')
    }
    box(0,228.8,0,38.4,0.48,74,slate)
    parapet(0,228.6,0,38.6,74,'ice',0.51,0.4)
    for(let z=-20;z<=20;z+=10) equipment(0,229,z,18,6)
  }
  // Merchandise Mart. The diagonal west wall follows the bend in the river.
  {
    orient(11)
    const p=[[-110,-44],[-105,-49],[105,-49],[110,-44],[110,44],[105,49],[-64,49]]
    loft('stone',0,66,p)
    for(const y of [7,11,54,60,65]){
      const q=p.map(([x,z])=>[x*1.013,z*1.018])
      loft(stone,y,y+1.23,q)
    }
    for(let j=0;j<p.length;j++){
      const [x,z]=p[j], [u,v]=p[(j+1)%p.length]
      const n=Math.ceil(Math.hypot(u-x,v-z)/4.6)
      for(let i=0;i<n;i++){
        const k=i/n
        box(x+k*(u-x),33,z+k*(v-z),0.91,66,0.91,i%4===0?cream:stone)
      }
    }
    for(const [x,z] of [[-101,-40],[101,-40],[101,40],[-59,40]]){
      loft('stone',0,70,rounded(15.1,15.1,4,x,z,1),undefined,1,x,z)
      loft(cream,69,70.5,rounded(15.7,15.7,4,x,z,1),undefined,1,x,z)
    }
    for(const x of [-64,91]){
      loft('stone',66,81,rounded(14.7,14.7,4,x,14,1),undefined,1,x,14)
      loft(cream,79,81,rounded(15.5,15.5,4,x,14,1),undefined,1,x,14)
    }
    for(const [h,w,d,y] of [[91,31.7,43.5,65],[100,25.9,35,91],[104,21.6,27.8,100]]){
      box(19.6,(y+h)/2,28,w,h-y,d,'stone')
      flutes(w,d,y,h,8,10,0.81,cream,19.6,28)
      box(19.6,h,28,w+1,0.74,d+1,cream)
    }
    for(let i=0;i<9;i++){
      const x=-85+i*21
      equipment(x,66,-23,14,7,stone)
      if(i!==5) equipment(x,66,-4,10,5,steel)
    }
  }
  // NEMA. Modular bays step up from the southern podium to the park.
  {
    orient(12)
    const stacks=[[271,242],[253,273,268],[227,202,154,121,88]]
    for(let i=0;i<3;i++){
      const x=(i-1)*11.77
      let z=-35
      for(let j=0;j<stacks[i].length;j++){
        const h=stacks[i][j],d=i===1?(j<2?12.68:11.86):j===0?25.36:11.86
        box(x,h/2,z+d/2,11.7,h,d-0.08,[0x5c758a,2])
        flutes(11.77,d,0,h,1,Math.round(d/12),0.8,nickel,x,z+d/2)
        box(x,h,z+d/2,11.82,0.52,d,steel)
        parapet(x,h-1,z+d/2,11.97,d,'light',0.26,0.44)
        z+=d
      }
    }
  }
  // Aqua. Varying cantilever depths describe overlapping eddies on each
  // elevation. Every deck has a continuous but different outer edge.
  {
    orient(13)
    const shaft=rounded(49.8,25.9,1.7)
    loft([0x4a748d,2],0,257,shaft)
    const decks=[], rails=[]
    for(let i=0;i<80;i++){
      const y=8.4+i*3.13
      const loop=[]
      for(let f=0;f<4;f++){
        const n=f%2===0?24:13
        const a=f*pi/2
        const width=f%2===0?49.6:25.8,depth=f%2===0?25.8:49.6
        for(let j=0;j<=n;j++){
          const x=(j/n-0.5)*width
          const wave=0.36*sin(0.22*x+0.29*i+f*2.7)+0.4*cos(0.27*i-0.13*x+f*3.4)+0.32*cos(0.37*x-0.23*i)
          const out=0.14+3.4*Math.max(0,Math.min(1,0.5+wave))
          const z=-(depth/2+out)
          loop.push([x*cos(a)-z*sin(a),x*sin(a)+z*cos(a)])
        }
      }
      shell(decks,y,y+0.35,loop)
      shell(rails,y+1.23,y+1.32,loop,loop,0)
    }
    mesh(decks,chalk)
    mesh(rails,steel)
    box(0,259.4,0,31,5.2,17,'dark')
    parapet(0,261.8,0,31.2,17.2,nickel,0.5,0.62)
    equipment(0,262,0,16,5)
  }
  // 311 South Wacker. The luminous cluster of cylinders on the southwest
  // skyline is held by a fine metal lattice.
  {
    orient(14)
    const p=[[-21,-9],[2,-34],[20,-34],[20,34],[2,34],[-21,9]]
    const q=rounded(41,49,10,0,0,1)
    loft([0x9b7368,4],0,157,p)
    loft([0x946d65,4],157,229,q)
    loft([0xa17a70,4],229,261,rounded(37,37,8,0,0,1))
    for(const [x,z] of p) box(x,78.5,z,1.36,157,1.36,granite)
    for(const [x,z] of q) box(x,193,z,1.18,72,1.18,granite)
    for(const y of [15,70,113,154]) loft(granite,y,y+1.6,p.map(([x,z])=>[x*1.03,z*1.02]))
    for(const y of [182,227]) loft(granite,y,y+1.6,rounded(42,50,10,0,0,1))
    const drum=(x,z,r,lo,hi,n)=>{
      cyl(x,(lo+hi)/2,z,r,hi-lo,[0xffebce,20],n)
      for(let i=0;i<n;i++){
        const a=tau*i/n
        box(x+sin(a)*r,(lo+hi)/2,z+cos(a)*r,0.24,hi-lo,0.24,steel,a)
      }
      for(let y=lo;y<hi;y+=3.8) cyl(x,y,z,r+0.15,0.33,steel,n)
      cyl(x,hi,z,r+0.35,0.9,nickel,n)
    }
    drum(0,0,10.8,261,293,28)
    for(let i=0;i<4;i++){
      const a=i*pi/2
      drum(16*cos(a),16*sin(a),3.12,253,284,12)
    }
  }
  // The Franklin Center's rose granite terraces and corner pinnacles.
  {
    orient(15)
    const steps=[[67,42,0,147],[59,40,147,189],[51,36,189,226],[42,33,226,250],[33,27,250,268],[24,21,268,277]]
    for(const [w,d,y,h] of steps){
      box(0,(h+y)/2,0,w,h-y,d,[0xa48b82,8])
      flutes(w,d,y,h,Math.round(w/3.5),Math.round(d/3.5),0.73,granite)
      parapet(0,h-2,0,w+0.64,d+0.64,granite,1.1,2.4)
      parapet(0,h,0,w+0.94,d+0.94,h>189?'gold':stone,0.38,0.44)
      for(const a of sides) for(const b of sides) {
        const x=a*(w/2-1),z=b*(d/2-1)
        const rise=h===277?30:h>225?13:5
        box(x,(h+y)/2,z,3.8,h-y,3.8,granite)
        cyl(x,h+rise*0.19,z,2.5,rise*0.38,stone,4,1.15,pi/4)
        cyl(x,h+rise*0.69,z,1.15,rise*0.62,nickel,4,0.06,pi/4)
      }
    }
    loft(steel,277,286,rectangle(18,14),rectangle(12,9))
    equipment(0,286,0,8,3,granite)
  }
  // Chase Tower. The widening foot of the shaft is sampled at closer
  // spacing near street level, where the curvature changes fastest.
  {
    orient(16)
    const d=y=>23.2+37*Math.pow(Math.max(0,1-y/240),3.5)
    const face=[]
    for(let i=0;i<20;i++) {
      const a=i*12,b=a+12
      shell(face,a,b,rectangle(86.7,d(a)),rectangle(86.7,d(b)),0)
    }
    mesh(face,'dark')
    for(const a of sides) {
      box(a*45.45,129.5,0,5.12,259,21.8,0x89796f)
      box(a*45.45,259,0,5.3,1.14,22,cream)
      for(let i=-9;i<=9;i++){
        const x=i*4.68
        for(let j=0;j<10;j++){
          const y=j*24
          beam([x,y,a*(d(y)/2+0.25)],[x,y+24,a*(d(y+24)/2+0.25)],1.27,cream)
        }
      }
    }
    for(let y=4;y<240;y+=4.04) parapet(0,y,0,86.8,d(y)+0.4,stone,0.72,0.82)
    box(0,249.6,0,86.6,19.2,23.2,steel)
    for(let y=240;y<259;y+=2) parapet(0,y,0,86.9,23.5,slate,0.46,0.77)
    box(0,261.8,0,71,5.8,17,stone)
    for(const a of sides) equipment(17*a,264.7,0,24,7)
  }
  // Chicago Board of Trade. The silver pyramid and Ceres terminate the
  // LaSalle Street canyon. The trading floor extends south behind it.
  {
    orient(17)
    box(0,38.5,32,63,77,65,'stone')
    box(0,41,-21.5,52,82,47,'stone')
    for(const a of sides){
      box(a*16.5,41,-31.2,18.3,82,28.5,'stone')
      flutes(18.3,28.5,0,82,6,9,0.57,cream,a*16.5,-31.2)
    }
    for(const [w,d,lo,hi] of [[48,31,77,92],[43,24,92,122],[40,19,122,151],[34,15,151,162]]){
      box(0,(lo+hi)/2,0,w,hi-lo,d,[0xd3c5ad,8])
      flutes(w,d,lo,hi,Math.floor(w/3),Math.floor(d/3),0.58,cream)
      box(0,hi,0,w+0.74,0.74,d+0.74,stone)
    }
    loft(nickel,162,174,rectangle(34,15),rectangle(3.2,3.2))
    for(const [x,z] of rectangle(34,15)) beam([x,162,z],[0,175,0],0.5,chalk)
    cyl(0,175.3,0,1.6,2.6,nickel,12,1.25)
    cyl(0,179.6,0,1.17,6,chalk,8,0.56)
    cyl(0,183.3,0,0.55,1.4,chalk,8,0.31)
    beam([-0.58,181,0],[-1.2,178.5,0],0.55,nickel)
    beam([0.58,181,0],[1.3,179.3,0],0.53,nickel)
  }
  // Wolf Point's stepped glass riverfront facade.
  {
    orient(18)
    box(0,127.5,-1,36.8,255,57,[0x598396,2])
    for(let i=0;i<3;i++){
      const w=30-9.2*i
      box(0,126.5,28.2+1.5*i,w,253,2.2,'blue')
      box(0,126.5,-29.4-0.89*i,w,253,1.73,'blue')
      for(const a of sides) box(a*w/2,126.5,29.3+1.5*i,0.38,253,0.38,steel)
    }
    for(const a of sides) for(let j=-5;j<=5;j++) box(a*18.55,126.5,j*5,0.43,253,0.35,steel)
    parapet(0,252.5,0,37.4,58.4,'light',0.46,0.56)
    box(0,253,0,32.5,4,48,slate)
    for(let j=-2;j<=2;j++) equipment(0,255,j*8,18,4,ash)
  }
  // One Chicago. The two towers share a terraced podium on State Street.
  {
    orient(19)
    box(-29.5,15,-11,104,30,72,'stone')
    box(-29.5,30,-11,105,1.2,73,steel)
    box(-62,102,-24,31,144,31,'blue')
    flutes(31,31,30,174,9,9,0.45,steel,-62,-24)
    for(const [lo,hi,w,d,x,z] of [[30,125,35,45,0,0],[125,182,32,38,-1.5,-3.5],[182,234,28,32,-3.5,-6.5],[234,279,24,28,-5.5,-8.5],[279,296,19,24,-8,-10.5]]){
      box(x,(hi+lo)/2,z,w,hi-lo,d,[0x617b8d,2])
      flutes(w,d,lo,hi,Math.round(w/3),Math.round(d/3),0.39,nickel,x,z)
      box(x,hi,z,w+0.49,0.63,d+0.49,steel)
      parapet(x,hi-0.75,z,w+0.55,d+0.55,'light',0.23,0.29)
    }
  }
  // The vermilion steel grid at 333 South Wabash.
  {
    orient(20)
    const red=0xb44032
    box(0,91,0,39.6,182,69.9,[0xb7362b,6])
    flutes(39.9,70.2,0,182,8,14,0.72,red)
    for(let i=0;i<44;i++) parapet(0,i*4.12+0.7,0,40,70.3,red,0.69,1.57)
    parapet(0,181,0,40.2,70.5,red,0.88,4.1)
    for(let i=-2;i<=2;i++) equipment(0,182,10*i,17,6,ash)
  }
  // 333 West Wacker. The bowed curtain wall is tangent to the river bend.
  {
    orient(21)
    const loop=[]
    for(let i=0;i<=24;i++){
      const t=i/24,u=1-t
      loop.push([-33*u*u-2*16*u*t+33*t*t,33*u*u-2*16*u*t-33*t*t])
    }
    loop.push([33,6],[6,33])
    const at=k=>loop.map(([x,z])=>[x*k,z*k])
    loft('stone',0,13,loop,loop,1,7,7)
    loft([0x3e797a,7],13,147,loop,loop,1,7,7)
    const shelves=[]
    for(let y=16;y<147;y+=3.99) shell(shelves,y,y+0.45,at(1.012),undefined,0)
    mesh(shelves,0x366865)
    loft(steel,146.6,149,at(1.016),undefined,1,7,7)
    for(let i=0;i<=24;i+=2) cyl(loop[i][0],6.5,loop[i][1],0.91,13,stone,8)
    equipment(10,149,7,18,6)
  }
  // One Prudential Plaza. Keep the broadcasting antenna distinct from the
  // limestone slab, with tapered sections and a lattice below the tip.
  {
    orient(22)
    box(1.3,88,7.5,72.3,176,22.2,[0xcacbc6,5])
    box(-5.4,87,-11,28.5,174,16.3,'white')
    flutes(72.5,22.5,0,176,24,7,0.64,nickel,1.3,7.5)
    box(1.3,177,7.5,72.8,2,22.7,nickel)
    box(1.3,180.5,7.5,62,5,17,steel)
    parapet(1.3,176,7.5,73,23,'light',0.42,0.59)
    for(let i=0;i<3;i++) equipment(-20+i*11,183,8,8,4.7)
    for(const a of sides) for(const b of sides){
      beam([18.3+4*a,183,3.8+3*b],[18.3+a,215,3.8+b],0.48,slate)
      for(let j=0;j<5;j++){
        const k=4-j*0.6
        beam([18.3+k*a,183+j*6.4,3.8+k*b],[18.3-(k-0.6)*a,189.4+j*6.4,3.8+(k-0.6)*b],0.23,ash)
      }
    }
    mast(18.3,3.8,183,278,1.3)
  }
  // The four corner lanterns of 900 North Michigan.
  {
    orient(23)
    box(0,63,0,36.8,126,65.3,'stone')
    box(0,183.5,0,34.9,115,61.4,[0x548183,7])
    flutes(35,61.7,126,242,10,16,1.08,cream)
    for(const a of sides){
      box(a*17.4,185,0,1.12,117,6.8,'stone')
      box(0,185,a*30.7,7.8,117,1.12,'stone')
    }
    for(const y of [124,152,214,238,241]) parapet(0,y,0,35.9,62.1,stone,1.3,1.54)
    box(0,244.4,0,32.4,7,58.4,'stone')
    box(0,249.4,0,28.2,3.4,45,stone)
    for(const a of sides) for(const b of sides){
      const x=a*13,z=b*26
      box(x,244,z,9.3,12,10.6,'stone')
      box(x,255.7,z,7.8,11.4,9.2,[0xffd791,20])
      flutes(8.2,9.3,250,261,4,4,0.55,cream,x,z)
      box(x,261.4,z,9.2,1.1,10.4,stone)
      loft(0x788786,262,266,rectangle(9.3,10.5,x,z),rectangle(5.4,6.3,x,z),1,x,z)
    }
    equipment(0,251,0,17,7,stone)
  }
  // The marble-clad slab and broad mechanical floor at Water Tower Place.
  {
    orient(24)
    box(0,128.6,0,67,257.2,28.6,[0xd2d0cb,5])
    for(const y of [85,113,184,255]) parapet(0,y,0,67.1,28.7,cream,0.62,3.9)
    for(const a of sides){
      for(let i=-1;i<=1;i++) box(i*21.3,144,a*14.36,1.4,223,0.53,cream)
      box(a*33.54,143,0,0.41,229,4.87,cream)
    }
    box(0,259.2,0,58,5.6,22,steel)
    for(let i=-1;i<=1;i++) equipment(i*14.4,262,0,11,6)
  }
  // Mies van der Rohe's black steel grid above an inset glass lobby.
  {
    orient(25)
    box(0,5.5,0,28,11,74,'silver')
    box(0,108.5,0,36.9,195,82.8,'black')
    flutes(37,82.8,11,206,21,48,0.33,onyx)
    flutes(35.9,81.7,0,206,4,9,0.76,coal)
    for(const y of [11,60,107,199]) parapet(0,y,0,37.4,83.2,onyx,0.51,2.4)
    box(0,209,0,37.4,6,83.4,coal)
    parapet(0,212,0,37.1,83.2,slate,0.62,1.21)
    for(let j=-2;j<=2;j++) equipment(0,212,j*13,14,7,slate)
  }
}
