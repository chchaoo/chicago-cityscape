// Chicago River. Shoreline control points follow the simplified OSM extract.
// Both banks run with dry land to the right, so a positive offset always
// means walking inland, including at the confluence and on the South Branch.
import * as T from 'three'
import {bounds} from './geometry.js'

const south=[
  [-836,520],[-835.7,465.3],[-826.8,397],[-826.8,376],[-809.9,261.7],
  [-811,236],[-800.6,159.7],[-792.1,118],[-792.1,92],[-783.2,91.4],
  [-780.1,84.7],[-792.1,78],[-780.5,58.6],[-775.6,53.2],[-671,-36.2],
  [-636.8,-51.4],[-538.3,-50.5],[-532.5,-54.5],[-501,-55],[-490,-50.5],
  [-415.4,-50.5],[-408,-55.9],[-371,-56.3],[-365.6,-50.5],[-285,-50.5],
  [-280,-54.1],[-248,-54.5],[-243.6,-50.5],[-166,-51],[-160,-58.5],
  [-123,-59],[-117,-51],[-41,-51],[-35,-59],[-0.5,-60.7],[26,-63.4],
  [54.7,-76.7],[128.6,-149],[222.1,-205.8],[261.7,-214.2],[295.1,-208.4],
  [325.8,-208],[332.5,-201.8],[421.6,-203.1],[619.2,-178.7],[683.8,-168.5],
  [798.2,-150.8],[999,-137.5],[1048,-135.3],[1084.5,-135.7],[1112.5,-153.4],
  [1120,-157.9],[1161,-158.8],[1182,-137.5],[1248.8,-137.9]
]
const north=[
  [1266.6,-265.7],[1177.1,-245.7],[1159.3,-224.9],[1117.4,-224.4],
  [1082.3,-250.6],[1047.1,-253.7],[1018.2,-253.7],[999.5,-252.4],[942.5,-239.9],
  [887.3,-226.6],[841.4,-218.2],[632.2,-239],[626.8,-235.1],[580.1,-240.8],
  [576.1,-245.7],[513.3,-252.8],[422.9,-275],[376.2,-285.6],[351.2,-287.8],
  [329.8,-282.5],[304,-269.2],[274.6,-274.5],[240.4,-290.5],[217.7,-287.4],
  [200.3,-279.9],[170.5,-263],[75.6,-174.3],[51.6,-157],[-2.3,-127.3],
  [-42.8,-124.2],[-43.2,-137.9],[-126.1,-136.6],[-125.2,-120.2],
  [-131.8,-119.7],[-256.5,-122],[-285.4,-123.7],[-317.9,-124.2],[-372.7,-126.4],
  [-410.1,-129],[-501.8,-131.3],[-525.9,-129],[-685.3,-126.4],[-676.3,-110],
  [-693.7,-98.9],[-704.8,-111.3],[-777,-55.4],[-794,-43],[-810.4,-35],
  [-823.7,-34.6],[-832.2,-36.3],[-844.2,-41.7],[-860.2,-52.8],[-878.9,-69.6],
  [-896.3,-136.6],[-910.5,-189.4]
]
const west=[
  [-973,-196.5],[-965.3,-144.6],[-959.5,-112.2],[-951,-52.3],[-946.2,-28.4],
  [-941.3,-13.3],[-898.1,48.4],[-869.1,91.4],[-855.3,91.4],[-855.3,120.2],
  [-861.6,120.7],[-861.1,160.1],[-868.7,229.8],[-870,260.4],[-884.3,362.4],
  [-890.9,376.6],[-894.1,399.7],[-891.8,416.5],[-897.2,463.1],[-899.4,517.2]
]
const crossings=[
  // Abutment centers, deck width and number of road lanes.
  [-894,533,-837,532,21,4], [-887,389,-827,388,18,3],
  [-870,248,-814,248,23,4], [-855,108,-792,108,20,3],
  [-685,-105,-645,-45,19.5,2], [-514,-129,-513,-55,22,2],
  [-391,-123,-390.5,-53.5,25,4],[-269,-122,-267.5,-52,22,2],
  [-145,-121.5,-145,-57,26,3],[-18.5,-128,-16.5,-59.5,32,4],
  [62,-166,93,-97,26,4],[289,-272,277,-204,27,4],
  [604,-244,595,-170,33,5],[1138,-225,1140,-157,35,6]
]

const ivory=0xd6c6ab, stone=0x9a8b7b, plaster=0xbeb39f, paving=0xb4a38d
const rust=0x7d4234, iron=0x4c3a34, black=0x302d2e, bronze=0x736448
const oak=0xa26948, asphalt=0x52505a
const signs=[-1,1]

export function river(api, geo, lights) {
  const {box,beam,mesh,roof,sides,cylinder}=api
  const tree=new T.IcosahedronGeometry(1,1)
  const matrix=new T.Matrix4(),pos=new T.Vector3(),scale=new T.Vector3(),rot=new T.Quaternion()
  const up=new T.Vector3(0,1,0)
  let state=5243
  const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
  const bridgeBounds=geo.bridges.map(b=>bounds(b[0])).filter(([a,b,c,d])=>a>-1010&&b>-300&&a<1200&&b<545&&
    (a<-750&&c-a>30||a>-740&&d-b>30))
  const bridgeAt=(x,z,m=3)=>bridgeBounds.some(([a,b,c,d])=>x>a-m&&z>b-m&&x<c+m&&z<d+m)
  function local(x,z,tx,tz) {
    const yaw=-Math.atan2(tz,tx)
    const at=(u,h,v)=>[x+tx*u-tz*v,h,z+tz*u+tx*v]
    const slab=(u,h,v,w,t,d,m)=>box(...at(u,h,v),w,t,d,m,yaw)
    const lamp=(u,v)=>{
      const p=at(u,5.55,v)
      slab(u,3.38,v,0.115,4.26,0.115,black)
      slab(u,1.63,v,0.24,0.74,0.24,iron)
      slab(u,5.54,v,0.29,0.56,0.29,'light')
      slab(u,5.89,v,0.48,0.14,0.48,black)
      lights.push([...p,0])
    }
    return {at,slab,lamp,yaw}
  }
  // Bascule bridge abutments and the transverse seam at the meeting of leaves.
  for(const [x,z,X,Z,width,lanes] of crossings){
    const len=Math.hypot(X-x,Z-z), tx=(X-x)/len,tz=(Z-z)/len
    const {at,slab}=local(x,z,tx,tz)
    slab(len/2,6.63,0,0.35,0.076,width,black)
    for(const a of signs){
      slab(len/2,6.74,a*(width/2-2.1),len,0.28,3.15,stone)
      slab(len/2,6.9,a*(width/2-3.63),len,0.14,0.19,ivory)
      slab(len/2,5.32,a*(width/2-1.6),len,0.55,0.81,rust)
      // Short transition spans descend to the lower street network.
      const end=a<0?0:len
      const v1=end+0.12*a, v2=end+17*a
      const half=width*0.43
      const points=[at(v1,6.61,-half),at(v1,6.61,half),at(v2,-0.23,half),at(v2,-0.23,-half)]
      const g=new T.BufferGeometry().setFromPoints(points.map(p=>new T.Vector3(...p)))
      g.setIndex(a>0?[0,1,2,2,3,0]:[0,2,1,2,0,3])
      mesh(g,asphalt)
      const cheek=new T.BufferGeometry().setFromPoints([...points,at(v1,-0.25,-half),at(v1,-0.25,half)].map(p=>new T.Vector3(...p)))
      cheek.setIndex(a>0?[0,3,4,1,5,2]:[0,4,3,1,2,5])
      mesh(cheek,stone)
      slab(end,2.4,0,4.1,5.97,width-1.25,stone)
      slab(end,4.9,0,4.29,0.66,width-0.7,ivory)
      slab(end,0.55,0,4.67,1.68,width-0.22,iron)
      for(const b of signs){
        const v=b*(width/2-1.16)
        slab(end,2.9,v,5.16,6.65,2.16,plaster)
        slab(end,4.5,v,5.56,0.56,2.47,ivory)
        slab(end,1.2,v,5.58,2.64,2.52,stone)
        slab(end-a*2.85,3.75,v,0.11,0.55,0.36,'gold')
        lights.push([...at(end-a*3,3.75,v),0])
        beam(at(v1,6.78,half*b),at(v2,0,half*b),0.32,stone)
      }
    }
    for(let i=1;i<lanes;i++){
      const q=(i/lanes-0.5)*(width-7.5)
      if(i*2===lanes)slab(len/2,6.64,q,len-1,0.069,0.21,0xc9a468)
      else for(let j=3;j<len-2;j+=8)slab(j,6.65,q,3.75,0.078,0.16,ivory)
    }
  }

  // A limestone arch framing the shaded Wacker Drive undercroft.
  function arcade(at,slab,u,w){
    const v=8.5
    slab(u,3.86,v+0.85,w+0.08,5.27,1.73,0x443f3d)
    slab(u,5.95,v-0.05,w+0.09,0.76,1.18,stone)
    slab(u,6.49,v-0.31,w+0.15,0.3,1.69,ivory)
    slab(u-w/2,3.68,v-0.14,0.82,4.94,1.04,plaster)
    slab(u-w/2,4.39,v-0.17,1.02,0.25,1.26,ivory)
    const p=[]
    for(let i=0;i<=10;i++){
      const a=i/10*Math.PI
      const x=u+Math.cos(a)*(w/2-0.38)
      p.push(...at(x,4.39+Math.sin(a)*1.24,v-0.42),...at(x,5.96,v-0.42))
    }
    const geom=new T.BufferGeometry()
    geom.setAttribute('position',new T.Float32BufferAttribute(p,3))
    const faces=[]
    for(let i=0;i<20;i+=2) faces.push(i,i+1,i+2,i+1,i+3,i+2)
    geom.setIndex(faces);mesh(geom,plaster)
    slab(u,4.16,v-0.09,1.9,0.13,0.16,'gold')
    lights.push([...at(u,4.05,v-0.31),5])
  }
  function planting(at,slab,u,v){
    slab(u,1.59,v,4.31,0.73,1.57,stone)
    slab(u,2.01,v,4.58,0.2,1.78,ivory)
    slab(u,2.28,v,4.19,0.45,1.39,0x475637)
    const h=4.1+rand()*2.2,r=1.33+rand()*0.8
    slab(u,2.32+h*0.32,v,0.19,h*0.66,0.21,0x5c4737)
    pos.set(...at(u,2.32+h*0.78,v))
    rot.setFromAxisAngle(up,rand()*6.28)
    scale.set(r,r*1.23,r)
    mesh(tree,[[0x536e38,0x7c913f,0x4f6331,0x78914a][Math.floor(rand()*4)],27],matrix.compose(pos,rot,scale))
  }
  function terrace(at,slab,u,w,side){
    const rise=0.36
    for(let i=0;i<12;i++){
      const h=(i+1)*rise
      slab(u,1.25+h/2,5.25+i*0.68,w,h,0.69,i%3===0?ivory:paving)
      if(i%3===0){
        slab(u,h+1.29,5.25+i*0.68,w-2.3,0.1,0.59,oak)
        slab(u,h+1.11,4.89+i*0.68,w*0.55,0.048,0.082,'gold')
      }
    }
    for(const a of signs){
      const x=u+a*(w*0.5-0.22)
      beam(at(x,2.59,5.1),at(x,6.58,12.85),0.11,iron)
      for(let j=0;j<4;j++) slab(x,2.08+j*1.27,5.1+j*2.57,0.094,1.13,0.094,iron)
    }
    if(side)planting(at,slab,u,14)
  }
  function cafe(at,slab,u,tone){
    slab(u,2.81,4.25,0.09,3.13,0.09,iron)
    cylinder(...at(u,4.37,4.25),0.13,1.98,0.69,8,tone)
    cylinder(...at(u,4.01,4.25),1.98,1.98,0.15,8,ivory)
    slab(u,2.08,4.25,1.74,0.13,0.86,oak)
    for(const a of signs)slab(u,1.63,4.25+a*0.87,1.74,0.39,0.38,oak)
  }
  for(const bank of [south,north,west]){
    const frames=[]
    for(let i=1;i<bank.length;i++){
      const [x,z]=bank[i-1],[X,Z]=bank[i]
      const len=Math.hypot(X-x,Z-z),tx=(X-x)/len,tz=(Z-z)/len
      frames.push({x,z,len,tx,tz})
    }
    // Intersect offset edges at every bend so the coping and path join.
    const corner=(i,v,h)=>{
      const [x,z]=bank[i],a=frames[i-1]||frames[0],b=frames[i]||frames.at(-1)
      const k=v/Math.max(0.55,1+a.tx*b.tx+a.tz*b.tz)
      return [x-k*(a.tz+b.tz),h,z+k*(a.tx+b.tx)]
    }
    for(const [i,{x,z,len,tx,tz}] of frames.entries()){
      const {at,slab,lamp}=local(x,z,tx,tz)
      const mid=x+len*tx/2
      const main=bank===south&&mid>-750
      const marina=bank===north&&mid>-129&&mid<-42
      const westEnd=bank===west||mid<-779
      const width=main?6.6:westEnd?2.45:3.74
      const strip=(a,b,y0,y1,color,cap=true)=>{
        const ring=[corner(i,a,0),corner(i+1,a,0),corner(i+1,b,0),corner(i,b,0)].flatMap(([x,y,z])=>[x,z])
        sides([ring],y0,y1,color)
        if(cap)roof([ring],y1,color)
      }
      if(marina)continue
      strip(-0.15,width,-0.52,1.25,main?paving:stone)
      strip(-0.47,0.08,-0.21,0.68,0x595049)
      strip(-0.58,0.44,0.98,1.36,ivory)
      if(len<5)continue
      for(const y of [1.71,2.36]){
        beam(corner(i,-0.04,y),corner(i+1,-0.04,y),y>2?0.098:0.065,y>2?bronze:iron)
      }
      const n=Math.max(1,Math.ceil(len/(westEnd?4.7:3.25)))
      for(let j=0;j<n;j++){
        const u=(j+0.5)*len/n
        // The post ends are hidden by the cap rail and coping.
        const [px,,pz]=at(u,0,-0.04)
        sides([[px-0.052,pz-0.052,px+0.052,pz-0.052,px+0.052,pz+0.052,px-0.052,pz+0.052]],1.35,2.38,iron)
        if(j%4===0){
          slab(u,0.67,-0.58,0.36,1.47,0.47,black)
          slab(u,1.49,-0.58,0.44,0.22,0.51,bronze)
        }
      }
      if(len<12)continue
      if(main){
        beam(corner(i,1.12,1.26),corner(i+1,1.12,1.26),0.1,ivory)
        beam(corner(i,4.8,1.26),corner(i+1,4.8,1.26),0.11,stone)
      }
      const amphitheater=main&&((mid>-247&&mid<-164)||(mid>-375&&mid<-280)||(mid>330&&mid<420))
      const market=main&&((mid>-122&&mid<-35)||(mid>-492&&mid<-414)||(mid>420&&mid<615))
      if(amphitheater){
        for(const a of signs)terrace(at,slab,len*(0.5+0.225*a),len*0.43,true)
      }else if(main&&len>45&&mid<785){
        const count=Math.floor(len/8.2),w=len/count
        for(let j=0;j<count;j++){
          const u=(j+0.5)*w
          const [ax,,az]=at(u,0,8.5)
          if(!bridgeAt(ax,az,w/2)) arcade(at,slab,u,w)
        }
      }
      const stations=Math.max(1,Math.round(len/(westEnd?34:22)))
      for(let j=0;j<stations;j++){
        const u=(j+0.5)*len/stations
        const [ax,,az]=at(u,0,2.4)
        if(bridgeAt(ax,az,3))continue
        lamp(u,0.89)
        if(!westEnd&&len>23){
          if(market){
            for(const a of signs)cafe(at,slab,u+a*3.13,a===1?0xae4934:0xd9bfa1)
          }else if(!amphitheater&&(!main||j%2===0)){
            planting(at,slab,u,main?5.4:3.3)
          }else if(!amphitheater){
            slab(u,1.57,4.7,2.85,0.57,0.63,oak)
            slab(u,1.97,5,2.85,0.59,0.11,oak)
          }
          if(j%2===1){
            slab(u+1,0.98,-0.64,1.43,0.12,0.12,'gold')
            lights.push([...at(u+1,0.87,-0.78),5])
          }
        }
      }
    }
  }
}
