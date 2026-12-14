import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'

const root='work/look'
mkdirSync(root,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--force-high-performance-gpu','--mute-audio']})
try {
  const page=await browser.newPage({viewport:{width:640,height:360},offline:true})
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  // Skip the flight between stops only. App and landmark poses are unchanged.
  await page.addInitScript(()=>{
    const min=Math.min
    Math.min=(...items)=>{
      if(window.jump&&items.length===2&&items[0]===.079){
        window.jump=false
        return 4.1
      }
      return min(...items)
    }
  })
  await page.goto(pathToFileURL('Chicago.html').href)
  await page.waitForFunction(()=>window.ready)
  await page.waitForTimeout(780)
  await page.addStyleTag({content:'#hud,#toast,#hover{visibility:hidden!important}'})
  const names=await page.locator('#results button span').allTextContents()
  const shots=[]
  for(let i=0;i<names.length;i++){
    await page.evaluate(i=>{
      document.querySelector('#explore').click()
      document.querySelectorAll('.tabs button')[1].click()
      document.querySelectorAll('#results button')[i].click()
      window.jump=true
    },i)
    await page.waitForFunction(()=>window.jump===false,{},{timeout:4200})
    await page.waitForTimeout(132)
    const label=await page.locator('#title').textContent()
    if(label!==names[i])throw Error('Incorrect selection '+label+' for '+i)
    const file=String(i).padStart(2,'0')+'.jpg'
    const bytes=await page.screenshot({path:root+'/'+file,type:'jpeg',quality:94})
    shots.push([names[i],bytes.toString('base64')])
    console.log(i,names[i])
  }
  const sheet=await page.evaluate(async rows=>{
    const out=document.createElement('canvas'), ctx=out.getContext('2d')
    const w=256,h=144,caption=24
    out.width=w*5;out.height=Math.ceil(rows.length/5)*(h+caption)
    ctx.fillStyle='#18202a'
    ctx.fillRect(0,0,out.width,out.height)
    ctx.font='600 13px Segoe UI'
    ctx.fillStyle='white'
    ctx.imageSmoothingQuality='high'
    for(let i=0;i<rows.length;i++){
      const [name,file]=rows[i],img=new Image()
      img.src='data:image/jpeg;base64,'+file
      await img.decode()
      const x=w*(i%5),y=(h+caption)*Math.floor(i/5)
      ctx.drawImage(img,x,y,w,h)
      ctx.fillText(String(i).padStart(2,'0')+'  '+name,x+6,y+h+16,w-10)
    }
    return out.toDataURL('image/jpeg',.955).split(',')[1]
  },shots)
  writeFileSync(root+'/landmarks.jpg',Buffer.from(sheet,'base64'))
  if(errors.length)throw Error(errors.join('\n'))
} finally {
  await browser.close()
}
