import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {mkdirSync,readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
mkdirSync('Postcards',{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--force-high-performance-gpu']})
try{
 const page=await browser.newPage({viewport:{width:1600,height:900},offline:true,acceptDownloads:true})
 page.on('pageerror',m=>{console.error(m);process.exitCode=1})
 const wait=ms=>page.waitForTimeout(ms)
 const click=async selector=>{await page.locator(selector).click({timeout:5000})}
 await page.goto(pathToFileURL('Chicago.html').href)
 await page.waitForFunction(()=>window.ready,{},{timeout:32000})
 async function capture(name,delay=3700){
   await wait(delay)
   const download=page.waitForEvent('download',{timeout:14000})
   await click('#capture')
   const png=await (await download).path()
   const b=readFileSync(png)
   assert.equal(b.readUInt32BE(16),3840)
   assert.equal(b.readUInt32BE(20),2160)
   execFileSync('ffmpeg',['-v','error','-y','-i',png,'-q:v','2','-pix_fmt','yuvj444p','-metadata','comment=City geometry based on OpenStreetMap contributors (ODbL), OpenMapTiles, OpenFreeMap. See CREDITS.md.','Postcards/'+name+'.jpg'])
   console.log(name)
 }
 await capture('01 - Evening on Lake Michigan',1400)
 await page.keyboard.press('2')
 await click('#lighting button:nth-child(3)')
 await capture('02 - Navy Pier')
 await page.keyboard.press('5')
 await capture('03 - Willis Tower',4300)
 await page.keyboard.press('3')
 await capture('04 - Blue Hour')
 await page.keyboard.press('0')
 await page.locator('#riverSeek').fill('620')
 await click('#sky');await click('#weather button:nth-child(4)')
 await capture('05 - Snow on the River')
 await page.keyboard.press('9')
 await click('#sky');await click('#weather button:nth-child(1)')
 await click('#lighting button:nth-child(4)')
 await capture('06 - The Loop at Night',4200)
}finally{await browser.close()}
