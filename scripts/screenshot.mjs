// Headless screenshot tool. Renders named camera views with the debug hook in a headless Chrome. Usage:
//   npm run shots -- <outDir> [--url http://localhost:8080/] [--views entrance,mid,up,evening,mist] [--width 1600 --height 900] [--quality high|balanced]
// Each view sets camera and atmosphere through window.__forestDebug, renders one frame, and saves <outDir>/<view>.jpg.
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import path from 'node:path';
const args=process.argv.slice(2);const outDir=args[0]||'shots';const opt=(k,d)=>{const i=args.indexOf('--'+k);return i>=0?args[i+1]:d;};
const url=opt('url','http://localhost:8080/'),width=+opt('width',1600),height=+opt('height',900),quality=opt('quality','high');
const VIEWS={
  entrance:{x:null,z:31,yaw:-.18,pitch:.12,mode:'morning'},
  mid:{x:null,z:0,yaw:.35,pitch:.06,mode:'morning'},
  up:{x:null,z:12,yaw:.6,pitch:.95,mode:'morning'},
  side:{x:4.5,z:-20,yaw:1.4,pitch:.02,mode:'morning'},
  evening:{x:null,z:-8,yaw:-.5,pitch:.1,mode:'evening'},
  mist:{x:null,z:20,yaw:.1,pitch:.05,mode:'mist'},
  far:{x:null,z:60,yaw:0,pitch:.2,mode:'morning'}
};
const names=opt('views',Object.keys(VIEWS).join(',')).split(',');
fs.mkdirSync(outDir,{recursive:true});
const browser=await puppeteer.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,
  args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=metal','--enable-unsafe-swiftshader','--disable-frame-rate-limit','--disable-gpu-vsync','--no-sandbox','--hide-scrollbars',`--window-size=${width},${height}`]});
const page=await browser.newPage();await page.setViewport({width,height,deviceScaleFactor:1});
const errors=[];page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error'||m.type()==='warning'||args.includes('--console'))errors.push(m.type()+': '+m.text());});
const t0=Date.now();await page.goto(url+(url.includes('?')?'&':'?')+'shot='+Date.now(),{waitUntil:'load',timeout:60000});
await page.waitForFunction('window.__forestDebug',{timeout:120000,polling:250});
await page.waitForFunction('document.getElementById("loading").hidden',{timeout:30000,polling:250}).catch(()=>{});
const glInfo=await page.evaluate(()=>{const c=document.querySelector('canvas');const gl=c.getContext('webgl2');const d=gl.getExtension('WEBGL_debug_renderer_info');return d?gl.getParameter(d.UNMASKED_RENDERER_WEBGL):'unknown';});
console.log(`loaded in ${((Date.now()-t0)/1000).toFixed(1)}s  gpu: ${glInfo}`);
if(quality!=='high'){await page.select('#quality',quality);await new Promise(r=>setTimeout(r,4000));}
await page.evaluate(()=>document.body.classList.add('clean'));
for(const name of names){
  const v=VIEWS[name];if(!v){console.log('unknown view',name);continue;}
  const stats=await page.evaluate(async v=>{const d=window.__forestDebug;d.mode(v.mode);const x=v.x==null?undefined:v.x;if(x===undefined&&v.z!=null){const px=(await import(new URL('lib/geometry.js',location.href).href)).pathX(v.z);d.view(px+.12,v.z,v.yaw,v.pitch);}else d.view(x,v.z,v.yaw,v.pitch);d.frame();await new Promise(r=>setTimeout(r,120));const a=d.frame();const b=d.frame();return {...b,ms:Math.min(a.ms,b.ms)};},v);
  const file=path.join(outDir,name+'.jpg');await page.screenshot({path:file,type:'jpeg',quality:88});
  console.log(`${name.padEnd(9)} ${file}  ${stats.ms.toFixed(1)}ms/frame  ${stats.triangles.toLocaleString()} tris  ${stats.calls} calls`);
}
if(args.includes('--bench')){
  const bench=await page.evaluate(async()=>{const d=window.__forestDebug;const out={};for(const [name,v] of Object.entries({entrance:{z:31,yaw:-.18,pitch:.12},mid:{z:0,yaw:.35,pitch:.06},up:{z:12,yaw:.6,pitch:.95}})){const px=(await import(new URL('lib/geometry.js',location.href).href)).pathX(v.z);d.view(px+.12,v.z,v.yaw,v.pitch);await new Promise(r=>setTimeout(r,600));const times=[];let last=performance.now();await new Promise(res=>{let n=0;const tick=t=>{times.push(t-last);last=t;if(++n<90)requestAnimationFrame(tick);else res();};requestAnimationFrame(tick);});times.sort((a,b)=>a-b);out[name]={median:+times[45].toFixed(1),p90:+times[81].toFixed(1)};}return out;});
  console.log('bench ms/frame (rAF, headless GPU):',JSON.stringify(bench));
}
const info=await page.evaluate(()=>window.__forestInfo);console.log('stats',JSON.stringify(info));
if(errors.length)console.log('console:',errors.slice(0,12).map(e=>e.slice(0,1500)).join('\n'));
await browser.close();
