import * as THREE from './vendor/three.module.js';
import {pathX,height} from './lib/geometry.js';
import {createMaterials} from './lib/materials.js';
import {createWorld} from './lib/world.js';
import {createPost} from './lib/post.js';
import {atmosphere} from './lib/atmosphere.js';
import {installHeightFog} from './lib/fog.js';
import {createLightShafts} from './lib/lightshafts.js';

const $=id=>document.getElementById(id),clamp=THREE.MathUtils.clamp,TAU=Math.PI*2;
const mobile=matchMedia('(pointer:coarse)').matches;
const reducedMotion=matchMedia('(prefers-reduced-motion:reduce)').matches;
installHeightFog();
const scene=new THREE.Scene();
scene.fog=new THREE.FogExp2('#b3bfa9',.011);
const camera=new THREE.PerspectiveCamera(mobile?68:63,innerWidth/innerHeight,.08,280);
camera.rotation.order='YXZ';
let renderer;
try{renderer=new THREE.WebGLRenderer({antialias:false,powerPreference:'high-performance'});}
catch(e){$('loading').hidden=true;$('error').hidden=false;throw e;}
renderer.setSize(innerWidth,innerHeight);
let pixelRatio=Math.min(devicePixelRatio,mobile?1:1.5);
renderer.setPixelRatio(pixelRatio);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.NoToneMapping;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
$('forest').appendChild(renderer.domElement);
renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();$('error').hidden=false;$('error-detail').textContent='The graphics connection paused. Close other graphics-heavy tabs, then reload the forest.';});
const clockUniform={value:0},windUniform={value:1};
const sun=new THREE.DirectionalLight('#fff0cc',2.6);
sun.position.set(-33,46,-45);sun.target.position.set(0,0,0);sun.castShadow=true;
sun.shadow.mapSize.set(mobile?2048:4096,mobile?2048:4096);
Object.assign(sun.shadow.camera,{left:-44,right:44,top:48,bottom:-48,near:1,far:150});
sun.shadow.bias=-.0002;sun.shadow.normalBias=.05;sun.shadow.radius=2.5;
scene.add(sun,sun.target);
const hemi=new THREE.HemisphereLight('#b9cdb0','#2f3a24',1.15);scene.add(hemi);
const bounce=new THREE.DirectionalLight('#9fb287',.22);bounce.position.set(12,6,22);scene.add(bounce);
const sky=atmosphere(scene,clockUniform,mobile);
const shafts=createLightShafts(scene,sky,clockUniform,mobile);
const materials=await createMaterials(renderer,clockUniform,windUniform,(n,total)=>$('load-detail').textContent=`Loading forest textures · ${n} / ${total}`,mobile);
const world=await createWorld(scene,materials,mobile,message=>$('load-detail').textContent=message);
const trees=world.trees;
const post=createPost(renderer,camera,mobile);
const modes={
 morning:{fog:'#b3bfa9',density:.011,sun:'#fff0cc',power:2.6,sky:'#b9cdb0',ambient:1.15,exposure:1.05,wind:1,pos:[-33,46,-45],skyTop:'#9db7c2',shafts:1},
 mist:{fog:'#b7c1b4',density:.03,sun:'#dbe4dc',power:1.1,sky:'#c3d1c4',ambient:1.25,exposure:1.02,wind:.55,pos:[-30,51,-42],skyTop:'#b2c0bd',shafts:.25},
 evening:{fog:'#b6ad8e',density:.013,sun:'#ffc98a',power:3.0,sky:'#b3b9a2',ambient:.95,exposure:1.06,wind:.85,pos:[-43,30,-45],skyTop:'#c2b9a4',shafts:1.3}
};
let chosenMode=modes.morning;
let qualityChoice=mobile?'balanced':'high';
let qualityRevision=0,manualQuality=false;
$('quality').value=qualityChoice;
function applyQuality(){
 const revision=++qualityRevision,requested=qualityChoice;
 const balanced=requested==='balanced';pixelRatio=Math.min(devicePixelRatio,balanced?(mobile?.9:1.05):(mobile?1.25:2));
 renderer.setPixelRatio(pixelRatio);post.resize();world.setQuality(balanced?.8:1);world.update(camera,true);renderer.shadowMap.needsUpdate=true;
 return materials.setDetail(requested).then(()=>{
  if(revision!==qualityRevision)return;
  renderer.shadowMap.needsUpdate=true;
  world.stats.quality=requested;
 }).catch(()=>{
  if(revision===qualityRevision)toast('Some detail textures could not load. Current textures are still available.');
 });
}
$('quality').addEventListener('change',()=>{manualQuality=true;qualityChoice=$('quality').value;applyQuality();});
$('atmosphere').addEventListener('change',()=>{chosenMode=modes[$('atmosphere').value];shadowCenter.set(1e6,0,1e6);interact();});
let yaw=0,pitch=.045,targetYaw=0,targetPitch=.045,autoWalk=false,travelDirection=-1;
let guidedZ=31,lookOffset=0,dragging=false,hasInteracted=false;
let keys=new Set(),moveStick={x:0,y:0},lastDrag=0;
function reset(){
  autoWalk=false;updateWalkButton();guidedZ=31;travelDirection=-1;
  camera.position.set(pathX(31)+.12,height(pathX(31),31)+1.7,31);
  targetYaw=yaw=-.18;targetPitch=pitch=.12;lookOffset=0;
}
function updateWalkButton(){
  $('walk').setAttribute('aria-pressed',String(autoWalk));$('walk-label').textContent=autoWalk?'Pause walk':'Follow the trail';
  $('play-icon').innerHTML=autoWalk?'<path d="M7 5h4v14H7zm7 0h4v14h-4z"/>':'<path d="m9 5 11 7-11 7z"/>';
}
function stopWalking(){if(autoWalk){autoWalk=false;updateWalkButton();}}
function interact(){hasInteracted=true;$('hint').style.opacity='.55';}
function toast(message){$('toast').textContent=message;$('toast').style.opacity='1';clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('toast').style.opacity='0',3200);}
$('walk').addEventListener('click',()=>{
  autoWalk=!autoWalk;guidedZ=clamp(camera.position.z,-100,100);lookOffset=0;updateWalkButton();interact();
});
$('reset').addEventListener('click',()=>{reset();world.update(camera,true);renderer.shadowMap.needsUpdate=true;toast('Back at the trail entrance');});
function toggleUI(){document.body.classList.toggle('clean');}
$('hide-ui').addEventListener('click',toggleUI);$('show-ui').addEventListener('click',toggleUI);
$('fullscreen').addEventListener('click',async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else toast('Use landscape orientation for a wider view');}catch{toast('Fullscreen is unavailable in this browser');}
});
document.addEventListener('fullscreenchange',()=>{$('fullscreen').setAttribute('aria-label',document.fullscreenElement?'Exit fullscreen':'Enter fullscreen');});

const canvas=renderer.domElement;
let dragPointer=null,previousX=0,previousY=0;
canvas.addEventListener('pointerdown',e=>{
  if(dragPointer!==null)return;
  dragPointer=e.pointerId;dragging=true;previousX=e.clientX;previousY=e.clientY;canvas.setPointerCapture(e.pointerId);$('forest').focus({preventScroll:true});interact();
});
canvas.addEventListener('pointermove',e=>{
  if(e.pointerId!==dragPointer)return;
  const dx=e.clientX-previousX,dy=e.clientY-previousY;previousX=e.clientX;previousY=e.clientY;
  const sensitivity=mobile?.004:.0032;
  targetYaw-=dx*sensitivity;targetPitch=clamp(targetPitch-dy*sensitivity,-1.24,1.18);
  if(autoWalk)lookOffset-=dx*sensitivity;
  lastDrag=performance.now();
});
function endDrag(e){if(e.pointerId===dragPointer){dragging=false;dragPointer=null;}}
canvas.addEventListener('pointerup',endDrag);canvas.addEventListener('pointercancel',endDrag);canvas.addEventListener('lostpointercapture',endDrag);
canvas.addEventListener('contextmenu',e=>e.preventDefault());
window.addEventListener('keydown',e=>{
  if(['SELECT','INPUT','TEXTAREA'].includes(document.activeElement?.tagName))return;
  if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight'].includes(e.code)){e.preventDefault();keys.add(e.code);stopWalking();interact();}
  if(e.code==='KeyH'&&!e.repeat)toggleUI();
  if(e.code==='Escape')document.body.classList.remove('clean');
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>{keys.clear();moveStick.x=moveStick.y=0;});
let joyPointer=null;
const joystick=$('joystick');
function updateStick(e){const b=joystick.getBoundingClientRect();let x=(e.clientX-b.left-b.width/2)/33,y=(e.clientY-b.top-b.height/2)/33;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l;}moveStick={x,y};$('stick').style.transform=`translate(${x*26}px,${y*26}px)`;}
joystick.addEventListener('pointerdown',e=>{e.preventDefault();joyPointer=e.pointerId;joystick.setPointerCapture(e.pointerId);stopWalking();interact();updateStick(e);});
joystick.addEventListener('pointermove',e=>{if(e.pointerId===joyPointer)updateStick(e);});
function releaseStick(e){if(e.pointerId===joyPointer){joyPointer=null;moveStick={x:0,y:0};$('stick').style.transform='';}}
joystick.addEventListener('pointerup',releaseStick);joystick.addEventListener('pointercancel',releaseStick);joystick.addEventListener('lostpointercapture',releaseStick);
if(mobile)$('hint').textContent='Drag to look · Use the circle to walk';

// Quiet synthesized ambience. It is opt-in and no audio leaves the device.
let audioContext=null,master=null,soundOn=false,birdTimer=null;
function makeAmbience(){
  const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)throw new Error('Audio unsupported');
  audioContext=new Audio();master=audioContext.createGain();master.gain.value=0;master.connect(audioContext.destination);
  const len=audioContext.sampleRate*5,buffer=audioContext.createBuffer(1,len,audioContext.sampleRate),data=buffer.getChannelData(0);let brown=0;
  for(let i=0;i<len;i++){brown=(brown+(Math.random()*2-1)*.019)/1.019;data[i]=brown*3;}
  const source=audioContext.createBufferSource();source.buffer=buffer;source.loop=true;
  const filter=audioContext.createBiquadFilter();filter.type='lowpass';filter.frequency.value=1250;
  const gain=audioContext.createGain();gain.gain.value=.38;source.connect(filter).connect(gain).connect(master);source.start();
  const insect=audioContext.createOscillator(),ig=audioContext.createGain();insect.type='sine';insect.frequency.value=4100;ig.gain.value=.006;
  const lfo=audioContext.createOscillator(),lg=audioContext.createGain();lfo.frequency.value=17;lg.gain.value=.004;lfo.connect(lg).connect(ig.gain);insect.connect(ig).connect(master);insect.start();lfo.start();
}
function birdCall(){
  if(!soundOn||!audioContext)return;
  const now=audioContext.currentTime,base=1500+Math.random()*1300;
  for(let j=0;j<3;j++){
    const o=audioContext.createOscillator(),g=audioContext.createGain(),p=audioContext.createStereoPanner();const at=now+j*.23;
    o.type='sine';o.frequency.setValueAtTime(base,at);o.frequency.exponentialRampToValueAtTime(base*1.38,at+.06);o.frequency.exponentialRampToValueAtTime(base*.88,at+.15);
    g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(.013,at+.018);g.gain.exponentialRampToValueAtTime(.0001,at+.19);p.pan.value=Math.random()*1.6-.8;
    o.connect(g).connect(p).connect(master);o.start(at);o.stop(at+.21);o.onended=()=>{o.disconnect();g.disconnect();p.disconnect();};
  }
  birdTimer=setTimeout(birdCall,4200+Math.random()*7500);
}
$('sound').addEventListener('click',async()=>{
  try{
    if(!audioContext)makeAmbience();await audioContext.resume();soundOn=!soundOn;
    master.gain.setTargetAtTime(soundOn?.7:0,audioContext.currentTime,.35);
    $('sound').setAttribute('aria-pressed',String(soundOn));$('sound').setAttribute('aria-label',soundOn?'Mute forest sounds':'Enable forest sounds');
    $('sound-waves').setAttribute('d',soundOn?'M15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14':'m16 9 6 6m0-6-6 6');
    clearTimeout(birdTimer);if(soundOn)birdTimer=setTimeout(birdCall,1000);
  }catch{toast('Sound is unavailable in this browser');}
});
document.addEventListener('visibilitychange',()=>{
  keys.clear();moveStick={x:0,y:0};
  if(audioContext){if(document.hidden)audioContext.suspend();else if(soundOn)audioContext.resume().catch(()=>{});}
});


function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);post.resize();world.update(camera,true);renderer.shadowMap.needsUpdate=true;}
window.addEventListener('resize',resize);
reset();camera.rotation.set(pitch,yaw,0,'YXZ');
await applyQuality();
$('scene-count').textContent=world.stats.trees.toLocaleString()+' trees';
const shadowCenter=new THREE.Vector3(1e6,0,1e6);
function shadowUpdate(){
 if(shadowCenter.distanceToSquared(camera.position)>36){
  shadowCenter.set(camera.position.x,0,camera.position.z);sun.target.position.copy(shadowCenter);sun.position.copy(shadowCenter).add(new THREE.Vector3(...chosenMode.pos));
  sun.target.updateMatrixWorld();sun.shadow.needsUpdate=true;renderer.shadowMap.needsUpdate=true;
 }
}
shadowUpdate();
$('load-detail').textContent='Preparing light and shadow…';
await renderer.compileAsync(scene,camera);
post.render(scene);
$('loading').style.opacity='0';setTimeout(()=>$('loading').hidden=true,800);
const fogColor=new THREE.Color(),sunColor=new THREE.Color(),hemiColor=new THREE.Color();
let previous=performance.now(),elapsed=0,frames=0,frameTotal=0,qualitySettled=false,lastPopulationUpdate=0;
function animate(now){
 requestAnimationFrame(animate);const raw=(now-previous)/1000;previous=now;if(document.hidden)return;
 const dt=Math.min(raw,.05);elapsed+=dt;clockUniform.value=reducedMotion?0:elapsed;
 const blend=1-Math.exp(-dt*2.6);
 scene.fog.color.lerp(fogColor.set(chosenMode.fog),blend);scene.fog.density=THREE.MathUtils.lerp(scene.fog.density,chosenMode.density,blend);
 sun.color.lerp(sunColor.set(chosenMode.sun),blend);sun.intensity=THREE.MathUtils.lerp(sun.intensity,chosenMode.power,blend);
 hemi.color.lerp(hemiColor.set(chosenMode.sky),blend);hemi.intensity=THREE.MathUtils.lerp(hemi.intensity,chosenMode.ambient,blend);
 sky.uniforms.horizon.value.copy(scene.fog.color);sky.uniforms.top.value.lerp(fogColor.set(chosenMode.skyTop),blend);sky.uniforms.sunDirection.value.set(...chosenMode.pos).normalize();
 post.uniforms.exposure.value=THREE.MathUtils.lerp(post.uniforms.exposure.value,chosenMode.exposure,blend);
 windUniform.value=reducedMotion?0:chosenMode.wind;
 let moving=false;
 if(autoWalk){
  guidedZ+=travelDirection*dt*1.02;if(guidedZ<-100||guidedZ>100){travelDirection*=-1;guidedZ=clamp(guidedZ,-100,100);}
  const nextX=pathX(guidedZ);camera.position.x=THREE.MathUtils.lerp(camera.position.x,nextX,1-Math.exp(-dt*1.7));camera.position.z=THREE.MathUtils.lerp(camera.position.z,guidedZ,1-Math.exp(-dt*1.7));
  const lookZ=guidedZ+travelDirection*3.5,dx=pathX(lookZ)-nextX,dz=lookZ-guidedZ;
  if(!dragging&&now-lastDrag>3000){lookOffset=THREE.MathUtils.lerp(lookOffset,0,dt*.25);targetPitch=THREE.MathUtils.lerp(targetPitch,.07,dt*.24);}
  let routeYaw=Math.atan2(-dx,-dz)+lookOffset;while(routeYaw-targetYaw>Math.PI)routeYaw-=TAU;while(routeYaw-targetYaw<-Math.PI)routeYaw+=TAU;
  targetYaw=THREE.MathUtils.lerp(targetYaw,routeYaw,1-Math.exp(-dt*1.4));moving=true;
 }else{
  const f=(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-moveStick.y;
  const s=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)+moveStick.x;
  const magnitude=Math.max(1,Math.hypot(f,s)),speed=(keys.has('ShiftLeft')||keys.has('ShiftRight')?3.6:1.8)*dt;
  const dx=(-Math.sin(yaw)*f+Math.cos(yaw)*s)/magnitude*speed,dz=(-Math.cos(yaw)*f-Math.sin(yaw)*s)/magnitude*speed;
  if(Math.abs(dx)+Math.abs(dz)>.0001){
   let nx=clamp(camera.position.x+dx,-124,124),nz=clamp(camera.position.z+dz,-124,124);
   for(const t of trees.concat(world.obstacles)){const d=Math.hypot(nx-t.x,nz-t.z),min=t.r+.34;if(d<min&&d>.001){nx=t.x+(nx-t.x)/d*min;nz=t.z+(nz-t.z)/d*min;}}
   if(Math.hypot(nx,nz)<132){camera.position.x=nx;camera.position.z=nz;}moving=true;
  }
 }
 const desiredY=height(camera.position.x,camera.position.z)+1.7+(!reducedMotion&&moving?Math.sin(elapsed*5.8)*.016:0);
 camera.position.y=THREE.MathUtils.lerp(camera.position.y,desiredY,1-Math.exp(-dt*10));yaw=THREE.MathUtils.lerp(yaw,targetYaw,1-Math.exp(-dt*12));pitch=THREE.MathUtils.lerp(pitch,targetPitch,1-Math.exp(-dt*12));camera.rotation.set(pitch,yaw,0,'YXZ');
 if(now-lastPopulationUpdate>450){if(world.update(camera))renderer.shadowMap.needsUpdate=true;lastPopulationUpdate=now;}
 shadowUpdate();sky.sky.position.copy(camera.position);
 shafts.update(camera,sun.color,chosenMode,$('atmosphere').value,elapsed);
 camera.updateMatrixWorld();
 post.render(scene);
 if(!qualitySettled&&elapsed>8){frames++;frameTotal+=raw;if(frames>=100){
  if(frameTotal/frames>.045&&qualityChoice==='high'&&!manualQuality){qualityChoice='balanced';$('quality').value=qualityChoice;applyQuality();toast('Balanced detail enabled for smoother movement');}
  qualitySettled=true;
 }}
 world.stats.triangles=renderer.info.render.triangles;
}
requestAnimationFrame(animate);
window.__forestInfo=world.stats;
// Debug hook for automated screenshots. Renders one frame even when the tab is hidden.
window.__forestDebug={
 view(x,z,yawValue,pitchValue){stopWalking();if(x!==undefined){camera.position.x=x;camera.position.z=z;camera.position.y=height(x,z)+1.7;}if(yawValue!==undefined)targetYaw=yaw=yawValue;if(pitchValue!==undefined)targetPitch=pitch=pitchValue;camera.rotation.set(pitch,yaw,0,'YXZ');world.update(camera,true);shadowCenter.set(1e6,0,1e6);shadowUpdate();},
 mode(name){chosenMode=modes[name];$('atmosphere').value=name;scene.fog.color.set(chosenMode.fog);scene.fog.density=chosenMode.density;sun.color.set(chosenMode.sun);sun.intensity=chosenMode.power;hemi.color.set(chosenMode.sky);hemi.intensity=chosenMode.ambient;sky.uniforms.top.value.set(chosenMode.skyTop);post.uniforms.exposure.value=chosenMode.exposure;shadowCenter.set(1e6,0,1e6);shadowUpdate();},
 frame(){const t=performance.now();const wasHidden=document.hidden;camera.updateMatrixWorld();sky.sky.position.copy(camera.position);renderer.shadowMap.needsUpdate=true;post.render(scene);world.stats.triangles=renderer.info.render.triangles;return {ms:performance.now()-t,triangles:world.stats.triangles,calls:renderer.info.render.calls,hidden:wasHidden};},
 camera(){return {x:camera.position.x,y:camera.position.y,z:camera.position.z,yaw,pitch};},
 renderer,scene,materials
};
