import * as THREE from '../vendor/three.module.js';

// Sky sphere and suspended dust for a humid tropical canopy.
// The sky is rendered in linear HDR. Values above 1 are expected: the post pass
// applies exposure, bloom and tone mapping, so gaps in the crown read as luminous
// haze and leaves in front of them become back-lit silhouettes.
// Contract kept for forest.js: `horizon` follows the fog colour every frame,
// `top` follows the mode sky colour, `sunDirection` and `sunColor` stay as before.

const SKY_VERTEX=`
  varying vec3 vDirection;
  void main(){
    vDirection=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
  }`;

const SKY_FRAGMENT=`
  precision highp float;
  uniform vec3 top;uniform vec3 horizon;uniform vec3 sunDirection;uniform vec3 sunColor;
  uniform float time;uniform float cloudCover;uniform float haze;uniform float skyGain;
  varying vec3 vDirection;
  float hash(vec2 p){p=fract(p*vec2(127.1,311.7));p+=dot(p,p+19.19);return fract(p.x*p.y);}
  float vnoise(vec2 p){
    vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);
  }
  float fbm(vec2 p){
    float v=0.,a=.5;mat2 r=mat2(.8,.6,-.6,.8);
    for(int i=0;i<5;i++){v+=a*vnoise(p);p=r*p*2.07+vec2(1.7,9.2);a*=.5;}
    return v;
  }
  void main(){
    vec3 d=normalize(vDirection);
    float up=max(d.y,0.);
    float mu=dot(d,sunDirection);
    // Base gradient. The horizon is the fog colour so distant trees dissolve into it.
    // The zenith leans blue while the mode colour keeps the overall humidity.
    vec3 zenith=top*vec3(.78,.9,1.12);
    vec3 sky=mix(horizon,zenith,pow(up,.5));
    // Humid daylight: the visible sky through gaps is much brighter than the fog band.
    sky*=mix(1.,skyGain,smoothstep(.02,.4,up));
    // Forward scattering (Henyey-Greenstein), strongest low in the sky where air is thick.
    float g=.72;float hg=(1.-g*g)/pow(1.+g*g-2.*g*mu,1.5);
    sky+=sunColor*hg*haze*(.35+.65*(1.-up));
    // Cloud plane projected onto the sphere, drifting slowly.
    vec2 uv=d.xz/(up+.14);
    vec2 drift=vec2(time*.0045,time*.0018);
    float base=fbm(uv*1.5+drift);
    float detail=fbm(uv*4.2-drift*1.6+base*.9);
    float mass=base*.72+detail*.4;
    float cumulus=smoothstep(.56-cloudCover*.22,.84,mass);
    float thin=smoothstep(.34,.6,base)*.35*(1.-cumulus);
    float lit=.45+.55*smoothstep(-.2,1.,mu);
    float rim=smoothstep(.6,.95,mass)*max(mu,0.)*.5;
    vec3 cloudBright=(sunColor*.8+top*.6)*skyGain;
    vec3 cloudDark=mix(horizon,top,.5)*skyGain*.46;
    vec3 cloud=mix(cloudDark,cloudBright,lit)+sunColor*rim;
    float horizonFade=smoothstep(.03,.28,up);
    sky=mix(sky,cloud,cumulus*horizonFade);
    sky=mix(sky,cloudBright*.9,thin*horizonFade*.6);
    // Sun disc and glow.
    float m=max(mu,0.);
    sky+=sunColor*(smoothstep(.9989,.9996,mu)*9.+pow(m,90.)*1.8+pow(m,12.)*.55);
    // Below the horizon only the ground is visible; keep it at fog level.
    sky=mix(horizon,sky,smoothstep(-.08,.0,d.y));
    gl_FragColor=vec4(sky,1.);
  }`;

const DUST_VERTEX=`
  uniform float time;uniform float glow;uniform vec3 extent;
  varying float vAlpha;
  void main(){
    // Wrap the particle field around the camera so dust exists wherever the walk goes.
    vec3 p=position;
    p.x+=sin(time*.16+p.z)*.8;p.y+=sin(time*.22+p.x)*.5;p.z+=cos(time*.11+p.y)*.6;
    vec3 rel=p-cameraPosition+extent*.5;
    p=cameraPosition-extent*.5+mod(rel,extent);
    p.y=max(p.y,.4);
    vec4 mv=viewMatrix*vec4(p,1.);
    float dist=-mv.z;
    float shaft=smoothstep(3.,8.,p.y)*(1.-smoothstep(22.,34.,p.y));
    vAlpha=(1.-smoothstep(6.,40.,dist))*smoothstep(.6,2.5,dist)*(.16+glow*.55*shaft);
    gl_PointSize=clamp(24./max(1.,dist),1.,3.);
    gl_Position=projectionMatrix*mv;
  }`;

const DUST_FRAGMENT=`
  uniform vec3 color;varying float vAlpha;
  void main(){
    float d=length(gl_PointCoord-.5);if(d>.5)discard;
    gl_FragColor=vec4(color*vAlpha*(1.-d*2.),1.);
  }`;

export function atmosphere(scene,time,mobile){
  const uniforms={
    top:{value:new THREE.Color('#aabbb8')},
    horizon:{value:new THREE.Color('#d0d0b3')},
    sunDirection:{value:new THREE.Vector3(-.47,.68,-.66).normalize()},
    sunColor:{value:new THREE.Color('#fff3d1')},
    time,
    cloudCover:{value:.55},
    haze:{value:.09},
    skyGain:{value:1.5}
  };
  const skyMat=new THREE.ShaderMaterial({uniforms,side:THREE.BackSide,depthWrite:false,vertexShader:SKY_VERTEX,fragmentShader:SKY_FRAGMENT});
  const sky=new THREE.Mesh(new THREE.SphereGeometry(230,32,16),skyMat);sky.frustumCulled=false;scene.add(sky);

  // Dust motes. The field is a box that wraps around the camera in the vertex shader.
  const count=mobile?220:600,extent=new THREE.Vector3(60,30,60),positions=new Float32Array(count*3);
  for(let i=0;i<count;i++){positions[i*3]=Math.random()*extent.x;positions[i*3+1]=Math.random()*extent.y;positions[i*3+2]=Math.random()*extent.z;}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(positions,3));
  geo.boundingSphere=new THREE.Sphere(new THREE.Vector3(),1e6);
  const dustUniforms={time,color:{value:new THREE.Color('#d8cf9c')},glow:{value:1},extent:{value:extent}};
  const dust=new THREE.ShaderMaterial({uniforms:dustUniforms,transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,vertexShader:DUST_VERTEX,fragmentShader:DUST_FRAGMENT});
  const points=new THREE.Points(geo,dust);points.frustumCulled=false;scene.add(points);

  return {
    sky,uniforms,dust:dustUniforms,
    // Called once per frame by the light shaft update. `shafts` is the current beam strength.
    setSun(color,shafts){uniforms.sunColor.value.copy(color);dustUniforms.glow.value=shafts;}
  };
}
