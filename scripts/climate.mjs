import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--force-high-performance-gpu','--mute-audio']})
try{
 const page=await browser.newPage({viewport:{width:1366,height:768},offline:true})
 page.on('pageerror',m=>console.log(m))
 page.on('console',m=>console.log(m.text().slice(0,480)))
 const wait=ms=>page.waitForTimeout(ms)
 async function snap(name,delay=380){await wait(delay);await page.screenshot({path:'work/'+name+'.jpg',quality:94})}
 await page.goto(pathToFileURL('Chicago.html').href)
 await page.waitForFunction(()=>window.ready,{},{timeout:20000})
 await snap('normal',900)
 async function conditions(i){
    await page.locator('#sky').click()
    await page.locator('#weather button:nth-child('+i+')').click()
    await page.mouse.move(60,300)
 }
 await conditions(2)
 await snap('fog',2000)
 await conditions(3)
 await snap('rainfall',2000)
 await page.keyboard.press('0')
 await wait(3400)
 await page.evaluate(()=>{let range=document.getElementById('riverSeek');range.value=360;range.dispatchEvent(new Event('input'))})
 await snap('wet')
 await conditions(4)
 await snap('ice',2050)
 await page.keyboard.press('6')
 await snap('snow',3300)
 await page.locator('#lighting button:nth-child(1)').click()
 await snap('snowday',1600)
}finally{await browser.close()}
