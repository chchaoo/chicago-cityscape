import * as T from 'three'
import light from './light.glsl'
import city from './city.glsl'
import water from './water.glsl'
import ground from './ground.glsl'
import {random} from './geometry.js'
import {precipitation} from './weather.js'
const uniform=value=>({value})
const vertexShader=`
varying vec3 world, norm;
attribute vec4 paint;
attribute vec2 detail;
varying vec4 albedo;
varying vec2 id;
void main(){
 world=(modelMatrix*vec4(position,1.)).xyz;
 norm=normalize(mat3(modelMatrix)*normal);
 #ifdef USE_INSTANCING
 world=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
 norm=normalize(mat3(modelMatrix*instanceMatrix)*normal);
 #endif
 albedo=paint;
 id=detail;
 gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`
const plain=`
varying vec3 world;
void main(){
 world=(modelMatrix*vec4(position,1.)).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`
const screen=`varying vec2 coord;
void main(){coord=uv; gl_Position=vec4(position.xy,0.,1.);}`
const glowFrag=`
uniform sampler2D screenMap;
uniform vec2 pixel;
uniform float threshold;
varying vec2 coord;
vec3 gather(vec2 p){
 vec3 color=texture2D(screenMap,p).rgb;
 return threshold>.0?color*smoothstep(threshold,1.14,max(color.r,max(color.g,color.b))):color;
}
void main(){
 vec2 d=pixel;
 vec3 c=gather(coord)*.22;
 c+=.195*(gather(coord+d)+gather(coord-d));
 c+=.12*(gather(coord+d*2.)+gather(coord-d*2.));
 c+=.075*(gather(coord+d*3.)+gather(coord-d*3.));
 gl_FragColor=vec4(c,1.);
}`
const finalFrag=`
uniform sampler2D frame,glow1,glow2;
varying vec2 coord;
uniform vec2 pixel;
uniform float lamps;
void main(){
 vec3 c=texture2D(frame,coord).rgb;
 vec3 blur=.25*(texture2D(frame,coord+pixel.xy).rgb+texture2D(frame,coord-pixel.xy).rgb+texture2D(frame,coord+pixel*vec2(1.,-1.)).rgb+texture2D(frame,coord+pixel*vec2(-1.,1.)).rgb);
 c+=clamp((c-blur)*.22,-.035,.035);
 vec3 b=texture2D(glow1,coord).rgb*.25+texture2D(glow2,coord).rgb*.43;
 c+=b*(.33+.65*lamps);
 c=(c-.32)*1.12+.32;
 c+=vec3(.009,.021,.046)*(1.-smoothstep(.0,.48,c.g));
 float lum=dot(c,vec3(.22,.67,.11));
 c=mix(vec3(lum),c,1.115);
 c=min(c,.84)+.16*(1.-exp(-max(vec3(0.),c-.84)*6.25));
 c*=1.-.26*dot(coord-.5,coord-.5);
 c+=(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5)*.009;
 gl_FragColor=vec4(c,1.);
}`
export async function makeView(canvas,assets){
 const renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:false})
 const scene=new T.Scene(), camera=new T.PerspectiveCamera(33,1,.9,29000)
 camera.layers.enable(1)
 const skies=await Promise.all(assets.map(url=>new T.TextureLoader().loadAsync(url)))
 skies.forEach(tex=>{tex.wrapS=T.RepeatWrapping;tex.minFilter=T.LinearFilter;tex.generateMipmaps=false})
 const data=new Uint8Array(256*256*2)
 for(let i=0;i<data.length;i++)data[i]=random()*256
 const waves=new T.DataTexture(data,256,256,T.RGFormat)
 waves.magFilter=T.LinearFilter;waves.minFilter=T.LinearMipmapLinearFilter;waves.generateMipmaps=true
 waves.wrapS=waves.wrapT=T.RepeatWrapping;waves.needsUpdate=true
 const u={age:uniform(0),skyD:uniform(skies[0]),clouds:uniform(skies[1]),skyB:uniform(skies[2]),skyN:uniform(skies[3]),
  weights:uniform(new T.Vector4()),sun:uniform(new T.Vector3()),ambient:uniform(new T.Vector3()),
  sunlight:uniform(new T.Vector3()),horizon:uniform(new T.Vector3()),mist:uniform(1),lamps:uniform(0),
  shadowDay:uniform(null),shadowEve:uniform(null),dayMatrix:uniform(new T.Matrix4()),eveMatrix:uniform(new T.Matrix4()),
  heights:uniform(null),mirrorMap:uniform(null),waves:uniform(waves),mirrorVP:uniform(new T.Matrix4()),
  roads:uniform(null),outerRoads:uniform(null),localSky:uniform(null),probe:uniform(0),
  weather:uniform(new T.Vector3()),viewport:uniform(900)}
 function lighting(value){
   const f=[0,1,2,3].map(i=>Math.max(0,1-Math.abs(value-i)))
   u.weights.value.fromArray(f)
   const mix=(el,arr)=>{el.value.set(0,0,0);for(let i=0;i<4;i++) el.value.addScaledVector(new T.Vector3(...arr[i]),f[i])}
   mix(u.sun,[[-.26,.954,-.17],[-.937,.098,-.335],[-.943,.04,-.33],[-.37,.59,-.68]])
   u.sun.value.normalize()
   mix(u.sunlight,[[.68,.64,.54],[.96,.507,.233],[.22,.149,.174],[.046,.058,.108]])
   mix(u.ambient,[[.635,.736,.86],[.459,.518,.697],[.318,.367,.56],[.166,.212,.353]])
   mix(u.horizon,[[.786,.875,.965],[.897,.621,.494],[.651,.436,.466],[.158,.156,.247]])
   u.lamps.value=f[0]*.045+f[1]*.70+f[2]*.94+f[3]*1.02
   u.mist.value=1.04*f[0]+1.11*f[1]+1.14*f[2]+.83*f[3]
   const {x:mist,y:rain,z:snow}=u.weather.value
   const gray=rain+snow
   u.mist.value*=1+rain*.49+snow*.5
   u.sunlight.value.multiplyScalar(1-gray*.86-mist*.21)
   u.ambient.value.lerp(new T.Vector3(.48,.58,.712).multiplyScalar(1.-f[3]*.54+snow*.11),gray*.59)
   u.horizon.value.lerp(new T.Vector3(.55,.628,.723).multiplyScalar(1.-f[3]*.76+snow*.19),gray*.9)
   u.lamps.value=Math.max(u.lamps.value,.36*gray)
 }
 function material(fragment,vertex=plain){
   return new T.ShaderMaterial({vertexShader:vertex,fragmentShader:light+fragment,uniforms:u,side:T.DoubleSide})
 }
 const cityMaterial=material(city,vertexShader)
 const groundMaterial=material(ground)
 const waterMaterial=material(water)
 const sky=new T.Mesh(new T.SphereGeometry(19500,32,20),material(`
 varying vec3 world;
 void main(){gl_FragColor=vec4(skyColor(normalize(world-cameraPosition),false),1.);}`))
 sky.material.side=T.BackSide;sky.material.depthWrite=false;sky.renderOrder=10
 function bake(){
   const cam=new T.OrthographicCamera(-4096,4096,4096,-4096,2,23000)
   function capture(x,y,z,vertical=false){
     const rt=new T.WebGLRenderTarget(4096,4096,{type:vertical||!floatOK?T.UnsignedByteType:T.FloatType,format:T.RedFormat,generateMipmaps:vertical,minFilter:vertical?T.LinearMipmapLinearFilter:T.NearestFilter,magFilter:vertical?T.LinearFilter:T.NearestFilter})
     cam.position.set(x,y,z).setLength(11000)
     cam.up.set(0,vertical?0:1,vertical?-1:0)
     cam.lookAt(0,0,0); cam.updateMatrixWorld()
     const matrix=new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
     const mat=new T.ShaderMaterial({vertexShader:plain,side:T.DoubleSide,fragmentShader:vertical?
       'varying vec3 world;void main(){gl_FragColor=vec4(world.y/600.,0.,0.,1.);}':
       'void main(){gl_FragColor=vec4(gl_FragCoord.z,0.,0.,1.);}'})
     scene.overrideMaterial=mat
     renderer.setClearColor(vertical?0x000000:0xffffff)
     renderer.setRenderTarget(rt); renderer.render(scene,cam)
     scene.overrideMaterial=null;mat.dispose()
     return [rt.texture,matrix]
   }
   ;[u.shadowDay.value,u.dayMatrix.value]=capture(-.26,.954,-.17)
   ;[u.shadowEve.value,u.eveMatrix.value]=capture(-.937,.29,-.335)
   ;[u.heights.value]=capture(0,1,0,true)
   renderer.setRenderTarget(null)
   scene.add(sky)
 }
 const floatOK=renderer.extensions.has('EXT_color_buffer_float')
 const target=(depthBuffer=false,samples=0)=>new T.WebGLRenderTarget(1,1,{depthBuffer,samples,type:floatOK?T.HalfFloatType:T.UnsignedByteType})
 const reflected=new T.PerspectiveCamera(), mirror=target(true)
 u.mirrorMap.value=mirror.texture
 const frame=target(true,4), half=target(),near=target(),coarse=target(),far=target()
 const screenCam=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const blurUniforms={screenMap:uniform(null),pixel:uniform(new T.Vector2()),threshold:uniform(.76)}
 const blur=new T.ShaderMaterial({vertexShader:screen,fragmentShader:glowFrag,uniforms:blurUniforms,depthTest:false,depthWrite:false})
 const combine=new T.ShaderMaterial({vertexShader:screen,fragmentShader:finalFrag,uniforms:{frame:uniform(frame.texture),glow1:uniform(near.texture),glow2:uniform(far.texture),pixel:uniform(new T.Vector2()),lamps:u.lamps},depthTest:false,depthWrite:false})
 const screenQuad=new T.Mesh(new T.PlaneGeometry(2,2),blur)
 function resize(scale=1,w=innerWidth,h=innerHeight){
   const ratio=Math.min(2,devicePixelRatio)*scale
   w=Math.max(16,Math.round(w*ratio));h=Math.max(16,Math.round(h*ratio))
   renderer.setSize(w,h,false)
   u.viewport.value=h
   camera.aspect=w/h;camera.updateProjectionMatrix()
   frame.setSize(w,h)
   mirror.setSize(Math.ceil(w*.52),Math.ceil(h*.52))
   for(const a of [half,near])a.setSize(Math.ceil(w/3),Math.ceil(h/3))
   for(const a of [coarse,far])a.setSize(Math.ceil(w/10),Math.ceil(h/10))
   combine.uniforms.pixel.value.set(.82/w,.82/h)
 }
 const look=new T.Vector3()
 const local=new T.WebGLCubeRenderTarget(384,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
 const probe=new T.CubeCamera(.35,26000,local)
 probe.position.set(370.36,5.1,445.81)
 probe.layers.enable(1)
 let probeValue=-10,prevValue=-1
 const particles=precipitation(scene,u)
 let weatherValue=-1
 function render(time,value,reflect=true){
   lighting(value);u.age.value=time
   const w=u.weather.value,phase=w.x+2*w.y+3*w.z
   const refresh=Math.abs(phase-weatherValue)>.15
   if(refresh)weatherValue=phase
   particles.visible=w.y+w.z>.001
   camera.updateMatrixWorld()
   if(reflect){
     reflected.copy(camera)
     reflected.layers.set(0)
     reflected.position.y=-camera.position.y
     camera.getWorldDirection(look);look.y=-look.y
     reflected.up.set(0,-1,0)
     reflected.lookAt(look.add(reflected.position));reflected.updateMatrixWorld()
     u.mirrorVP.value.multiplyMatrices(reflected.projectionMatrix,reflected.matrixWorldInverse)
     sky.position.copy(reflected.position)
     renderer.setRenderTarget(mirror);renderer.render(scene,reflected)
   }
   if(camera.position.distanceTo(probe.position)<330&&(Math.abs(probeValue-value)>.01||refresh)&&(probeValue<0||Math.abs(value-prevValue)<.001)){
      u.localSky.value=null;u.probe.value=-1
      particles.visible=false
      sky.position.copy(probe.position)
      probe.update(renderer,scene)
      u.localSky.value=local.texture;u.probe.value=1;probeValue=value
      particles.visible=w.y+w.z>.001
   }
   prevValue=value
   sky.position.copy(camera.position)
   renderer.setRenderTarget(frame);renderer.render(scene,camera)
   function pass(input,output,x,y,t){
     screenQuad.material=blur
     blurUniforms.screenMap.value=input.texture
     blurUniforms.pixel.value.set(x/output.width,y/output.height)
     blurUniforms.threshold.value=t
     renderer.setRenderTarget(output);renderer.render(screenQuad,screenCam)
   }
   pass(frame,half,.72,0,.72);pass(half,near,0,.72,0)
   pass(near,coarse,.94,0,0);pass(coarse,far,0,.94,0)
   screenQuad.material=combine;renderer.setRenderTarget(null)
   renderer.render(screenQuad,screenCam)
 }
 return {renderer,scene,camera,cityMaterial,groundMaterial,waterMaterial,bake,resize,render,u}
}
