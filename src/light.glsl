uniform float age;
uniform vec4 weights;
uniform vec3 sun, horizon, sunlight, ambient;
uniform float lamps;
uniform sampler2D clouds, skyD, skyB, skyN;
uniform sampler2D shadowDay, shadowEve, heights;
uniform mat4 dayMatrix, eveMatrix;
uniform float mist;
uniform vec3 weather;
float hash(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float luma(vec3 x){return dot(x,vec3(.24,.63,.13));}
float sat(float v){return clamp(v,0.,1.);}
vec3 sat3(vec3 v){return clamp(v,0.,1.);}
vec3 skyColor(vec3 d, bool reflected){
 float z=max(0.,d.y);
 float a=atan(-d.z,-d.x)*.15915494;
 float y=asin(min(z,1.))*.612;
 vec2 p=vec2(.556+a+.003*sin(age*.016),.038+y);
 float nearSun=max(dot(sun,d),0.);
 float glow=pow(nearSun,6.);
 vec3 sky=vec3(0);
 if(weights.x>.001){
   vec3 tex=texture(skyD,p+vec2(-.18,0)).rgb;
   sky+=weights.x*(tex*vec3(.88,1.02,1.14)+vec3(.01,.015,.025)+pow(nearSun,520.)*.3);
 }
 if(weights.y>.001){
   vec3 tex=texture(clouds,p).rgb;
   float t=luma(tex);
   vec3 dusk=tex*vec3(.74,.82,1.05)+vec3(-.028,-.02,.04);
   vec3 tint=mix(vec3(.64,.31,.43),vec3(1.13,.53,.27),glow);
   float gold=exp(-z*5.2)*(.32+.68*glow);
   dusk=mix(dusk,tint*(.42+.85*t),gold*.88);
   dusk+=vec3(.18,.063,-.056)*glow*t;
   dusk+=vec3(.164,.065,.028)*pow(nearSun,98.);
   dusk*=vec3(.997,.955,.933);
   if(!reflected)dusk+=vec3(1.65,1.33,.68)*(1.-smoothstep(.011,.0127,length(d-sun)));
   sky+=weights.y*dusk;
 }
 if(weights.z>.001){
   vec3 tex=texture(skyB,p).rgb;
   vec3 light=vec3(.92,.37,.24)*exp(-z*10.)*(.35+.65*glow);
   sky+=weights.z*(tex*vec3(.51,.58,.87)+vec3(-.042,.002,.095)+light);
 }
 if(weights.w>.001){
   vec3 tex=texture(skyN,p).rgb;
   vec3 stars=max(vec3(0),tex-.48)*.9*smoothstep(.03,.38,z);
   sky+=weights.w*(tex*vec3(.076,.124,.244)+vec3(.011,.022,.075)+vec3(.18,.115,.084)*exp(-z*8.)+stars);
 }
 if(weather.y+weather.z>.001){
   vec3 layer=texture(skyB,p+vec2(age*.00032,.08*z)).rgb;
   vec3 ceiling=horizon*(.28+layer*vec3(.69,.77,.93)+.19*weather.z);
   sky=mix(sky,ceiling,(weather.y+weather.z)*.92);
 }
 return max(vec3(.0),mix(horizon,sky,smoothstep(-.006,.052,z)));
}
float shadeMap(sampler2D map, mat4 proj, vec3 point){
 vec3 sc=(proj*vec4(point,1.)).xyz*.5+.5;
 if(max(abs(sc.x-.5),abs(sc.y-.5))>.498)return .86;
 vec2 d=vec2(.42,-.42)/4096.;
 float t=sc.z-.000022;
 vec4 b=vec4(texture(map,sc.xy+d.xx).x,texture(map,sc.xy+d.xy).x,texture(map,sc.xy+d.yx).x,texture(map,sc.xy+d.yy).x);
 return dot(smoothstep(vec4(t-.000028),vec4(t+.000028),b),vec4(.25));
}
float shadow(vec3 p,vec3 n){
 float a=0.;
 if(weights.x>.001)a+=weights.x*shadeMap(shadowDay,dayMatrix,p+n*1.35);
 if(weights.x<.999)a+=(1.-weights.x)*shadeMap(shadowEve,eveMatrix,p+n*1.35);
 return .1+.90*a;
}
float field(vec2 p,float m){
 return 600.*textureLod(heights,p*vec2(1.,-1.)/8192.+.5,m).r;
}
float aoAt(vec3 p,vec3 n){
 float front=field(p.xz+n.xz*4.,1.);
 float mid=field(p.xz+n.xz*13.,3.);
 float far=field(p.xz+n.xz*35.,5.);
 return 1.-.32*sat((front-p.y-.5)/8.)-.22*sat((mid-p.y)/19.)-.18*sat((far-p.y)/49.);
}
vec3 fogColor(vec3 rgb,vec3 d,float distanceToEye,float altitude){
 float t=max(0.,distanceToEye-100.)*.000103*mist;
 float haze=1.-exp(-t*(.8+1.6*max(0.,t))*exp(-max(0.,altitude)*.00165));
 float sunFog=pow(max(0.,dot(d,sun)),7.)*weights.y;
 sunFog*=1.-.86*(weather.y+weather.z);
 vec3 air=mix(horizon*vec3(.77,.85,1.01),vec3(1.12,.64,.38),sunFog*.84);
 air=mix(air,horizon,smoothstep(3800.,10300.,distanceToEye));
 if(weather.x>.001){
   float line=145.+27.*sin(d.x*12.+age*.057)+12.*cos(d.z*31.+d.x*13.-age*.08);
   float bank=1.-smoothstep(line-90.,line+85.,altitude);
   float veil=weather.x*bank*(1.-exp(-distanceToEye*.00083));
   vec3 vapor=mix(vec3(.73,.803,.864),vec3(.094,.16,.265),weights.w);
   rgb=mix(rgb,mix(vapor,air,.38),veil*.93);
 }
 return mix(rgb,air,max(haze,smoothstep(6900.,12200.,distanceToEye)));
}
