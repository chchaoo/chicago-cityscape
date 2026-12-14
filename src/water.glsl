uniform sampler2D mirrorMap, waves;
uniform mat4 mirrorVP;
varying vec3 world;
vec2 ripple(vec2 p,float r){
 return texture(waves,p*r).xy-.5;
}
void main(){
 vec3 delta=world-cameraPosition;
 float dist=length(delta);
 vec3 d=normalize(delta);
 float scale=1.+.001*dist;
 float wind=age*(1.35+weather.y*.87);
 vec2 p=world.xz*mat2(.84,-.54,.54,.84);
 vec2 slope=ripple(p*vec2(.8,2.)+vec2(wind*.23,wind),.0105)*.49+
            ripple(p.yx*vec2(1.9,1.)-wind*.64,.0046)*.57+
            ripple(p+vec2(wind*1.7,-wind),.0014)*.50;
 slope+=ripple(p*vec2(.5,1.3)+wind*.88,.00055)*.32;
 slope+=weather.y*ripple(p*2.+age*3.4,.052)*.58;
 vec4 pr=mirrorVP*vec4(world,1.);
 vec2 uv=pr.xy/pr.w*.5+.5;
 uv+=vec2(.022,.18)*slope*(.61+min(.65,-d.y));
 vec3 r=texture(mirrorMap,clamp(uv,.002,.998)).rgb;
 vec3 n=normalize(vec3(slope.x*.235,1.,slope.y*.235));
 float fresnel=pow(1.-sat(dot(n,-d)),3.);
 float day=weights.x;
 vec3 deep=vec3(.017,.046,.091)+vec3(.021,.162,.196)*day+vec3(.044,.088,.109)*weights.y;
 vec3 color=mix(deep,r*vec3(.86,.95,1.02),.28+.58*fresnel);
 vec3 halfVec=normalize(sun-d);
 float sparkle=pow(max(0.,dot(halfVec,n)),1550.);
 float halo=pow(max(0.,dot(halfVec,n)),116.);
 float lit=shadow(world,vec3(0,1,0));
 color+=sunlight*lit*(sparkle*1.9+halo*.15);
 color+=vec3(.022,.048,.067)*slope.x;
 color+=lamps*max(vec3(0.),r-.34)*.6;
 gl_FragColor=vec4(fogColor(color,d,dist,0.),1.);
}
