varying vec3 world, norm;
varying vec4 albedo;
varying vec2 id;
uniform samplerCube localSky;
uniform float probe;
void main(){
 vec3 n=normalize(norm);
 vec3 delta=world-cameraPosition;
 float dist=length(delta);
 vec3 eye=delta/dist;
 float kind=floor(albedo.a*255.+.5);
 float seed=id.y;
 float light=dot(n,sun);
 float a=aoAt(world,n);
 float lit=shadow(world,n)*max(0.,light);
 float upward=max(0.,n.y);
 float h=max(0.,world.y);
 float ground=exp(-h*.027);
 vec3 base=albedo.rgb;
 vec3 amb=ambient*(.84+.19*n.y-.08*n.z+.05*n.x)*mix(.53,1.,smoothstep(0.,140.,h));
 vec3 illumination=amb*a+sunlight*lit*(.73+.27*a);
 vec3 col=base*illumination;
 float street=hash(floor(world.xz*.011));
 col+=vec3(1.,.51,.18)*ground*lamps*(.036+.14*street)*a*(1.-upward);
 if(kind>=20. && kind<=24.){
    vec3 shine=base*(.68+1.15*lamps);
    if(kind==21.)shine=base*(1.9+1.1*sin(age*4.+world.x*.05));
    col=mix(col,shine,max(.2,lamps));
 }else if(kind==27.){
    float fine=hash(floor(world.xz*4.3+world.y*vec2(2.1,-3.3)));
    float clump=hash(floor(world.xz*1.6+world.y*vec2(.73,1.3)));
    float leaves=mix((fine*.77+clump*.43),.6,smoothstep(130.,535.,dist));
    col=base*(illumination+.24*ambient)*(.53+.5*leaves+.44*upward);
    col+=vec3(.33,.226,.083)*smoothstep(.15,.95,n.y)*lamps*(.12+.23*leaves);
    col+=sunlight*vec3(.39,.42,.09)*max(0.,dot(eye,sun))*pow(1.-abs(dot(n,eye)),2.)*a*leaves;
 }else if(kind==26.){
    col+=.14+.09*sin(1.7*world.y-4.*age+world.x)+vec3(.11,.38,.53)*lamps;
 }else if(kind==25.){
    if(probe<0.)discard;
    vec3 r=reflect(eye,n);
    vec3 env=probe>0.?textureCube(localSky,r).rgb:skyColor(vec3(r.x,abs(r.y),r.z),false);
    col=env*vec3(.92,.96,1.02)+.08*ambient;
 }else if(kind>0. && kind<17. && abs(n.y)<.8){
    float stone=float(kind==8.||kind==4.||kind==5.||kind>=9.);
    float glass=1.-stone;
    float black=float(kind==1.||kind==6.);
    float width=mix(1.55+seed*.56,2.42+seed*.92,stone);
    float height=mix(3.12+seed*.67,3.8,stone);
    if(kind==1.) {width=1.55; height=3.92;}
    if(kind==5.) width=3.04;
    vec2 grid=vec2(id.x/width,(h-.8)/height);
    vec2 cell=floor(grid);
    vec2 g=fract(grid);
    vec2 aa=clamp(fwidth(grid)*.5,vec2(.006),vec2(.65));
    float wh=stone>.5?.34:.401;
    float ww=stone>.5?.293:.459;
    if(kind==5.){ww=.257;wh=.452;}
    if(kind==6.)wh=.293;
    if(kind==1.)ww=.386;
    vec2 win=1.-smoothstep(vec2(ww,wh)-aa,vec2(ww,wh)+aa,abs(g-.5));
    float pane=win.x*win.y;
    float row=hash(vec2(cell.y,seed+floor(world.x*.0001)*.025));
    float room=hash(cell+floor(seed*421.));
    float grouping=hash(floor(cell/vec2(3.1,1.))+seed*27.);
    float strip=hash(vec2(cell.x,seed*799.));
    float bulk=smoothstep(.35,1.2,max(aa.x,aa.y));
    vec3 reflection=reflect(eye,n);
    reflection.y+=.04*strip+.014*room-.026;
    float mirrorY=reflection.y;
    reflection.y=max(.023,abs(mirrorY)*.63+.055);
    vec3 env=skyColor(normalize(reflection),true);
    float facing=pow(1.-abs(dot(eye,n)),3.);
    vec3 wall=col*(.66+.23*glass+.25*win.y);
    float canyon=field(world.xz+reflection.xz*78.,3.);
    float occlusion=smoothstep(-20.,26.,world.y+mirrorY*78.-canyon);
    float glint=pow(max(0.,dot(normalize(reflection),sun)),90.);
    vec3 reflectance=env*vec3(.77,.88,1.)*(.22+.25*glass+.3*facing)
      *(.54+.46*occlusion)*(.62+.38*a)*(.55+.45*smoothstep(-.65,.18,mirrorY));
    reflectance+=sunlight*glint*(.22+.39*lit)*occlusion;
    reflectance*=1.-.43*black;
    vec3 windowColor=reflectance+illumination*base*(.095+glass*.12);
    windowColor*=.77+.22*strip+.095*row+room*.144;
    windowColor+=base*(.03+.043*lamps)*occlusion;
    float curtain=step(.73,room)*step(g.y,fract(14.*room))*.135;
    windowColor+=curtain*illumination;
    float recess=1.-.31*step(g.x,.5-ww+.043)-.32*step(.5+wh-.065,g.y);
    windowColor*=mix(recess,1.,bulk);
    float occupied=grouping*.37+room*.39+row*.24;
    float threshold=mix(.855,.608,lamps)+.15*(seed-.5);
    float intensity=smoothstep(threshold-.022,threshold+.016,occupied);
    vec3 bulb=mix(vec3(1.16,.60,.205),vec3(1.,.906,.756),row*.56+seed*.44);
    if(grouping<.24||row<.22||seed>.84)bulb=vec3(.49,.75,1.);
    float interior=.51+.29*room+.16*row;
    float ceiling=smoothstep(.62,.73,g.y)*.45;
    float divider=1.-.36*float(fract(g.x*2.)<.08);
    float blinds=mix(.81+.19*sin(grid.y*50.),1.,smoothstep(.0,.066,aa.y));
    float emission=lamps*(intensity*(interior+ceiling*room)*mix(divider*blinds,.94,bulk));
    vec3 litPane=windowColor+bulb*emission*(.65+.27*grouping);
    litPane+=bulb*pow(ground,3.)*lamps*(.18+.32*grouping);
    float mask=mix(pane,4.*ww*wh,bulk);
    col=mix(wall,litPane,mask);
    float rib=1.-smoothstep(.02,.07+aa.x,abs(g.x-.02));
    col+=.065*rib*(1.-bulk)*illumination;
 } else if(upward>.7 && kind<20.){
    float grain=hash(floor(world.xz*1.4));
    float tile=hash(floor(world.xz*.117));
    col*=.83+grain*.14+tile*.12;
    col+=.031*lamps;
 }
 if(weather.z>.001&&(kind<20.||kind==27.)){
    float snow=weather.z*smoothstep(.03,.91,upward+hash(floor(world.xz*1.7))*.28);
    if(kind==27.)col*=1.-weather.z*.23;
    col=mix(col,vec3(.89,.94,1.)*(ambient+sunlight*lit)*a,snow*.89);
 }
 col=fogColor(col,eye,dist,h);
 gl_FragColor=vec4(col,1.);
}
