import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import {FloatType} from 'three'
import {readFileSync, readdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const names = process.argv[2] ? [process.argv[2]] : readdirSync('work').filter(f=>f.endsWith('.hdr'))
let stack=[], w,h;
for(const name of names){
  const {data,width,height}=new HDRLoader().setDataType(FloatType).parse(new Uint8Array(readFileSync('work/'+name)).buffer);
  w=width; h=Math.round(height*.52)
  let avg=0, peak=0,p=0
  for(let i=0;i<width*height*.50;i++){
    const b=.3*data[i*4]+.55*data[i*4+1]+.15*data[i*4+2]
    avg+=Math.log(Math.max(1e-8,b))
    if(b>peak){peak=b; p=i}
  }
  avg=Math.exp(avg/(width*height*.50))
  const expo=(+process.argv[4]||.23)/avg
  console.log(name,avg,peak,p%w/w,Math.floor(p/w)/height)
  const out=Buffer.alloc(w*h*3)
  for(let i=0;i<w*h;i++){
    for(let k=0;k<3;k++){
      const v=data[i*4+k]*expo
      let a=v*(2.51*v+.03)/(v*(2.43*v+.59)+.14)
      out[i*3+k]=Math.min(255,255*Math.pow(a,.47))
    }
  }
  stack.push(out)
}
execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',w+'x'+(h*stack.length),'-i','pipe:0','-q:v','2','-frames:v','1',process.argv[3]||'work/previews.jpg'],{input:Buffer.concat(stack)})
