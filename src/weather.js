import * as T from 'three'
export function precipitation(scene,uniforms){
 const total=32000
 const xyz=new Float32Array(total*3)
 let state=456219
 for(let i=0;i<xyz.length;i++){
   state=(Math.imul(state,1664525)+1013904223)>>>0
   xyz[i]=state/4294967296
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(xyz,3))
 const m=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
   vertexShader:`
    uniform vec3 weather;
    uniform float age,viewport;
    varying float alpha;
    varying vec2 direction;
    void main(){
      float seed=position.y;
      float rain=step(.51,fract(seed*484.73));
      float size=mix(.041,.122,rain);
      float rate=mix(1.09,21.5,rain);
      vec3 velocity=vec3(1.7,-rate,.5)*(.66+seed*.68);
      vec3 offset=age*velocity;
      offset.x+=sin(age*1.12+position.z*63.)*(.92-rain*.8);
      offset.z+=cos(age*1.5+position.y*14.)*(.53-rain*.44);
      vec3 p=mod(position*82.+offset-cameraPosition+41.,82.)-41.;
      vec3 v=mat3(viewMatrix)*p;
      vec3 e=mat3(viewMatrix)*normalize(velocity);
      direction=normalize(e.xy+vec2(.0001));
      float d=max(.1,-v.z);
      float s=size*viewport*projectionMatrix[1][1]*.5/d;
      gl_PointSize=clamp(s,1.3,25.);
      gl_Position=projectionMatrix*vec4(v,1.);
      alpha=mix(weather.z*.81,weather.y*.46,rain)*(.49+.51*seed)*min(1.,s*.9);
      alpha*=smoothstep(1.4,6.,d)*(1.-smoothstep(29.,41.,length(p)))*step(.15,p.y+cameraPosition.y);
      if(rain<.5)direction=vec2(0.);
    }`,
   fragmentShader:`
    uniform vec3 ambient;
    varying float alpha;
    varying vec2 direction;
    void main(){
      vec2 uv=gl_PointCoord*2.-1.;
      uv.y=-uv.y;
      float r=length(uv);
      if(dot(direction,direction)>.001)r=length(vec2(dot(uv,direction),dot(uv,vec2(direction.y,-direction.x))*7.));
      gl_FragColor=vec4(vec3(.58,.68,.79)+.57*ambient,alpha*(1.-smoothstep(.085,1.,r)));
    }`})
 const layer=new T.Points(g,m)
 layer.layers.set(1);layer.renderOrder=42;layer.frustumCulled=false;layer.visible=false
 scene.add(layer)
 return layer
}
