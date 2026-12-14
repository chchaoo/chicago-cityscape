import * as esbuild from 'esbuild'
import {readFileSync as file,writeFileSync as write} from 'node:fs'
import {gzipSync} from 'node:zlib'
const text=name=>file(name,'utf8')
const data={}
for(const key of ['buildings','outer','trees','geo'])data[key]=JSON.parse(text('data/'+key+'.json'))
const blob=gzipSync(JSON.stringify(data),{level:6}).toString('base64')
const skies=['day','evening','dusk','night'].map(k=>'data:image/jpeg;base64,'+file('assets/'+k+'.jpg').toString('base64'))
const fonts=[
 ['DM Sans','@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2','100 1000'],
 ['Instrument','@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2','400'],
 ['Plex Mono','@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2','400']
].map(([name,url,weight])=>'@font-face{font-family:"'+name+'";font-weight:'+weight+';src:url(data:font/woff2;base64,'+file('node_modules/'+url).toString('base64')+') format("woff2");font-display:swap;}').join('')
const bundle=await esbuild.build({
 entryPoints:['src/main.js'],bundle:true,format:'iife',target:'es2022',write:false,minify:true,loader:{'.glsl':'text'},legalComments:'inline'
})
const html=text('src/index.html')
const css=text('src/style.css')
const thumbs=Array.from({length:9},(_,i)=>'data:image/jpeg;base64,'+file('assets/view'+(i+1)+'.jpg').toString('base64'))
const notices=['three','fflate','@fontsource-variable/dm-sans','@fontsource/instrument-serif','@fontsource/ibm-plex-mono'].map(pkg=>pkg+'\n'+text('node_modules/'+pkg+'/LICENSE')).join('\n\n')
const credits=text('CREDITS.md')+'\n\n'+notices
const script='window.payload="'+blob+'";window.skies='+JSON.stringify(skies)+';window.thumbs='+JSON.stringify(thumbs)+';window.notices='+JSON.stringify(credits)+';'+bundle.outputFiles[0].text
const river='data:image/jpeg;base64,'+file('assets/river.jpg').toString('base64')
const all=html.replace('/*fonts*/',()=>fonts+css)+'<script>window.riverThumb="'+river+'";'+script.replace(/<\/script/gi,'<\\/script')+'</script></body></html>'
write('Chicago.html',all)
console.log((all.length/1e6).toFixed(2)+' MB')
