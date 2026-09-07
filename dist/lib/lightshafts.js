import * as THREE from '../vendor/three.module.js';

// World-space sun shafts. Each beam is one elongated quad whose long axis follows
// the light direction; the vertex shader turns it to face the camera around that axis.
// Beams sit in the crown height band and follow the camera by cell, so the seeded
// pattern is stable while walking. They are additive, write no depth, and are
// depth-tested against trunks and foliage. No screen-space sampling is involved.

const CELL=40;               // metres per seed cell; the 3x3 cells around the camera are active
const DEFAULT_STRENGTH={morning:1,evening:1.05,mist:.28};

const VERTEX=`
  attribute vec3 aCenter;attribute vec2 aSize;attribute float aSeed;
  uniform vec3 axis;uniform float time;uniform float fogDensity;
  varying vec2 vUv;varying float vSeed;varying float vFade;
  void main(){
    vUv=uv;vSeed=aSeed;
    vec3 toCam=cameraPosition-aCenter;
    float dist=length(toCam);
    vec3 tc=toCam/max(dist,.001);
    float side=1.-abs(dot(tc,axis));
    vec3 right=normalize(cross(axis,tc)+vec3(1e-4,0.,0.));
    float sway=sin(time*.11+aSeed*6.2832)*.6*(uv.y-.5);
    vec3 world=aCenter+axis*((uv.y-.5)*aSize.y)+right*((uv.x-.5)*aSize.x+sway);
    // Fade when seen edge-on, when very close and beyond the active radius.
    float fade=smoothstep(.04,.3,side)*smoothstep(2.5,7.,dist)*(1.-smoothstep(42.,68.,dist));
    // Height fog transmittance, matching the analytic fog in fog.js in spirit.
    float airDensity=exp(-.055*max(0.,(cameraPosition.y+aCenter.y)*.5));
    float transmit=exp(-fogDensity*max(0.,dist-7.)*airDensity*1.2);
    vFade=fade*mix(1.,transmit,.85);
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  }`;

const FRAGMENT=`
  precision highp float;
  uniform vec3 color;uniform float strength;uniform float time;
  varying vec2 vUv;varying float vSeed;varying float vFade;
  float hash(vec2 p){p=fract(p*vec2(127.1,311.7));p+=dot(p,p+19.19);return fract(p.x*p.y);}
  float vnoise(vec2 p){
    vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);
  }
  void main(){
    float x=abs(vUv.x-.5)*2.;
    float across=pow(max(0.,1.-x*x),1.3);
    // uv.y=0 is the sun end of the beam (crown gap); light thins toward the ground.
    float along=smoothstep(0.,.1,vUv.y)*(1.-smoothstep(.55,1.,vUv.y));
    float n1=vnoise(vec2(vUv.x*3.5+vSeed*17.,vUv.y*2.2-time*.05+vSeed*9.));
    float n2=vnoise(vec2(vUv.x*8.+vSeed*5.,vUv.y*6.-time*.03));
    float streak=mix(.3,1.,n1)*mix(.65,1.,n2);
    float a=across*along*streak*vFade*strength;
    gl_FragColor=vec4(color*a,1.);
  }`;

export function createLightShafts(scene,sky,time,mobile){
  const perCell=mobile?3:6,count=perCell*9;
  const geometry=new THREE.InstancedBufferGeometry();
  const plane=new THREE.PlaneGeometry(1,1);
  geometry.index=plane.index;
  geometry.setAttribute('position',plane.attributes.position);
  geometry.setAttribute('uv',plane.attributes.uv);
  const centers=new Float32Array(count*3),sizes=new Float32Array(count*2),seeds=new Float32Array(count);
  const aCenter=new THREE.InstancedBufferAttribute(centers,3),aSize=new THREE.InstancedBufferAttribute(sizes,2),aSeed=new THREE.InstancedBufferAttribute(seeds,1);
  geometry.setAttribute('aCenter',aCenter);geometry.setAttribute('aSize',aSize);geometry.setAttribute('aSeed',aSeed);
  geometry.instanceCount=count;
  geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(),1e6);
  const uniforms={
    axis:{value:new THREE.Vector3(0,-1,0)},
    time,
    fogDensity:{value:.009},
    color:{value:new THREE.Color('#fff2d3')},
    strength:{value:1}
  };
  const material=new THREE.ShaderMaterial({
    uniforms,vertexShader:VERTEX,fragmentShader:FRAGMENT,
    transparent:true,depthWrite:false,depthTest:true,side:THREE.DoubleSide,
    blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,blendEquation:THREE.AddEquation
  });
  const mesh=new THREE.Mesh(geometry,material);mesh.frustumCulled=false;mesh.renderOrder=5;scene.add(mesh);

  // Deterministic per-cell placement so beams never swim while walking.
  function rand(seed){let s=seed>>>0;return()=>{s=(s+0x6d2b79f5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};}
  let cellX=1e9,cellZ=1e9;
  function populate(cx,cz){
    let i=0;
    for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){
      const x0=(cx+dx)*CELL,z0=(cz+dz)*CELL;
      const r=rand(((cx+dx)*73856093)^((cz+dz)*19349663)^0x5bd1e995);
      for(let k=0;k<perCell;k++,i++){
        const length=26+r()*14,width=2.2+r()*3.6,top=19+r()*9;
        centers[i*3]=x0+r()*CELL;
        centers[i*3+1]=top-length*.5*.63;
        centers[i*3+2]=z0+r()*CELL;
        sizes[i*2]=width;sizes[i*2+1]=length;
        seeds[i]=r();
      }
    }
    aCenter.needsUpdate=true;aSize.needsUpdate=true;aSeed.needsUpdate=true;
  }

  return {
    mesh,uniforms,
    // Per-frame update. `mode` may carry an optional `shafts` strength; otherwise a
    // default by mode name is used (strong in morning and evening, faint in mist).
    update(camera,sunColor,mode,modeName,elapsed){
      const cx=Math.floor(camera.position.x/CELL),cz=Math.floor(camera.position.z/CELL);
      if(cx!==cellX||cz!==cellZ){cellX=cx;cellZ=cz;populate(cx,cz);}
      const strength=mode&&typeof mode.shafts==='number'?mode.shafts:(DEFAULT_STRENGTH[modeName]??1);
      uniforms.strength.value=strength*1.4;
      uniforms.axis.value.copy(sky.uniforms.sunDirection.value).negate().normalize();
      if(sunColor)uniforms.color.value.copy(sunColor);
      if(scene.fog)uniforms.fogDensity.value=scene.fog.density;
      mesh.visible=strength>.001;
      if(sky.setSun)sky.setSun(uniforms.color.value,strength);
      void elapsed;
    }
  };
}
