varying vec3 world;
uniform sampler2D roads, outerRoads;
uniform sampler2D mirrorMap;
uniform mat4 mirrorVP;
void main(){
 vec3 delta=world-cameraPosition;
 float dist=length(delta);
 vec3 v=delta/dist;
 vec2 p=world.xz*vec2(1.,-1.);
 vec3 base=texture(roads,p/6500.+.5).rgb;
 if(max(abs(p.x),abs(p.y))>=3249.)base=texture(outerRoads,p/25000.+.5).rgb;
 float road=step(.02,base.b-base.r)*step(.025,base.b-base.g);
 float park=step(.035,base.g-base.r);
 float a=aoAt(world,vec3(0.,1.,0.));
 float l=shadow(world,vec3(0.,1.,0.));
 float noise=hash(floor(world.xz*1.1));
 float block=hash(floor(world.xz*.011));
 vec3 color=base*(ambient*.66+sunlight*l*(.32+.54*weights.x))*a*(.79+.18*noise+.14*block);
 float spot=pow(max(0.,.48+.25*sin(p.x*.174+p.y*.193)+.23*sin(p.y*.271-p.x*.036)),1.85);
 color+=vec3(.85,.435,.148)*lamps*(.028+.07*block+.23*road*(.29+spot))*(1.-.72*park);
 if(weather.y>.001){
   vec4 pr=mirrorVP*vec4(world,1.);
   vec3 mirrored=texture(mirrorMap,pr.xy/pr.w*.5+.5+vec2(.004,.036)*(noise-.5),1.2).rgb;
   color=mix(color,mirrored,weather.y*(1.-park)*(.21+.41*road)*(.65+.35*noise));
 }
 if(weather.z>.001){
   vec3 snow=vec3(.86,.913,1.)*(ambient+sunlight*l)*a*(.88+.12*noise);
   color=mix(color,snow,weather.z*(.81+.14*park-.48*road));
 }
 gl_FragColor=vec4(fogColor(color,v,dist,0.),1.);
}
