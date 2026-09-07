import * as THREE from '../vendor/three.module.js';

// Post pass: MSAA HDR scene target, quarter-resolution bloom, tone curve, ACES, sRGB.
// The `exposure` uniform is the per-mode control. The other uniforms have defaults
// and may be driven by the modes table if wanted:
//   bloomStrength, bloomThreshold, contrast, saturation, shadowLift, hazeTint.
// Public API is unchanged: {uniforms, target, resize(), render(world)}.

const QUAD_VERTEX=`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}`;

const BRIGHT_FRAGMENT=`
  precision highp float;
  uniform sampler2D tColor;uniform float exposure;uniform float threshold;
  varying vec2 vUv;
  void main(){
    vec3 c=texture2D(tColor,vUv).rgb*exposure;
    float l=dot(c,vec3(.2126,.7152,.0722));
    // Soft knee so bright leaves glow gently while the sun and sky glow strongly.
    float knee=threshold*.5;
    float w=smoothstep(threshold-knee,threshold+knee,l);
    gl_FragColor=vec4(c*w,1.);
  }`;

const BLUR_FRAGMENT=`
  precision highp float;
  uniform sampler2D tInput;uniform vec2 direction;
  varying vec2 vUv;
  void main(){
    vec3 c=texture2D(tInput,vUv).rgb*.2270;
    vec2 o1=direction*1.3846,o2=direction*3.2308;
    c+=(texture2D(tInput,vUv+o1).rgb+texture2D(tInput,vUv-o1).rgb)*.3162;
    c+=(texture2D(tInput,vUv+o2).rgb+texture2D(tInput,vUv-o2).rgb)*.0703;
    gl_FragColor=vec4(c,1.);
  }`;

const COMPOSITE_FRAGMENT=`
  precision highp float;
  uniform sampler2D tColor;uniform sampler2D tBloom;
  uniform float exposure;uniform float bloomStrength;uniform float contrast;uniform float saturation;uniform float shadowLift;uniform vec3 hazeTint;
  varying vec2 vUv;
  vec3 film(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
  void main(){
    vec3 c=texture2D(tColor,vUv).rgb*exposure;
    #ifdef BLOOM
      c+=texture2D(tBloom,vUv).rgb*bloomStrength;
    #endif
    c=film(c);
    // Haze diffusion lifts the deepest shadows toward the ambient tint.
    c=c*(1.-shadowLift)+hazeTint*shadowLift*(1.-c);
    // Mid-tone contrast pivoting on scene grey, then a small saturation lift.
    c=pow(max(c,vec3(0.))/.18,vec3(contrast))*.18;
    float l=dot(c,vec3(.2126,.7152,.0722));
    c=mix(vec3(l),c,saturation);
    c=clamp(c,0.,1.);
    c*=1.-.06*smoothstep(.3,.82,distance(vUv,vec2(.5)));
    c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(vec3(.0031308),c));
    gl_FragColor=vec4(c,1.);
  }`;

export function createPost(renderer,camera,mobile){
  const size=new THREE.Vector2();
  renderer.getDrawingBufferSize(size);
  const hdr=!!(renderer.extensions&&renderer.extensions.has&&renderer.extensions.has('EXT_color_buffer_float'));
  const type=hdr?THREE.HalfFloatType:THREE.UnsignedByteType;
  const maxSamples=renderer.capabilities&&Number.isFinite(renderer.capabilities.maxSamples)?renderer.capabilities.maxSamples:0;
  const target=new THREE.WebGLRenderTarget(size.x,size.y,{type,depthBuffer:true,samples:Math.min(maxSamples,mobile?2:4)});
  const bloomEnabled=!mobile;
  const bloomScale=.25;
  const bloomSize=new THREE.Vector2(Math.max(1,Math.round(size.x*bloomScale)),Math.max(1,Math.round(size.y*bloomScale)));
  const bloomOptions={type,depthBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter};
  const bloomA=bloomEnabled?new THREE.WebGLRenderTarget(bloomSize.x,bloomSize.y,bloomOptions):null;
  const bloomB=bloomEnabled?new THREE.WebGLRenderTarget(bloomSize.x,bloomSize.y,bloomOptions):null;

  const ortho=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  const quad=new THREE.PlaneGeometry(2,2);
  const pass=(material)=>{const s=new THREE.Scene();s.add(new THREE.Mesh(quad,material));return s;};

  const uniforms={
    tColor:{value:target.texture},
    tBloom:{value:bloomA?bloomA.texture:null},
    exposure:{value:1.05},
    bloomStrength:{value:bloomEnabled?.22:0},
    bloomThreshold:{value:.9},
    contrast:{value:1.1},
    saturation:{value:1.14},
    shadowLift:{value:.035},
    hazeTint:{value:new THREE.Color('#9fb4a6')}
  };
  const brightUniforms={tColor:{value:target.texture},exposure:uniforms.exposure,threshold:uniforms.bloomThreshold};
  const blurUniforms=[{tInput:{value:bloomA?bloomA.texture:null},direction:{value:new THREE.Vector2(1/bloomSize.x,0)}},{tInput:{value:bloomB?bloomB.texture:null},direction:{value:new THREE.Vector2(0,1/bloomSize.y)}}];
  const flat={depthTest:false,depthWrite:false,toneMapped:false,vertexShader:QUAD_VERTEX};
  const brightScene=pass(new THREE.ShaderMaterial({...flat,uniforms:brightUniforms,fragmentShader:BRIGHT_FRAGMENT}));
  const blurScenes=blurUniforms.map(u=>pass(new THREE.ShaderMaterial({...flat,uniforms:u,fragmentShader:BLUR_FRAGMENT})));
  const composite=pass(new THREE.ShaderMaterial({...flat,uniforms,defines:bloomEnabled?{BLOOM:1}:{},fragmentShader:COMPOSITE_FRAGMENT}));
  renderer.info.autoReset=false;

  return {
    uniforms,target,
    resize(){
      renderer.getDrawingBufferSize(size);target.setSize(size.x,size.y);
      if(bloomEnabled){
        bloomSize.set(Math.max(1,Math.round(size.x*bloomScale)),Math.max(1,Math.round(size.y*bloomScale)));
        bloomA.setSize(bloomSize.x,bloomSize.y);bloomB.setSize(bloomSize.x,bloomSize.y);
        blurUniforms[0].direction.value.set(1/bloomSize.x,0);blurUniforms[1].direction.value.set(0,1/bloomSize.y);
      }
    },
    render(world){
      renderer.info.reset();
      renderer.setRenderTarget(target);
      renderer.render(world,camera);
      if(bloomEnabled&&uniforms.bloomStrength.value>0){
        renderer.setRenderTarget(bloomA);renderer.render(brightScene,ortho);
        renderer.setRenderTarget(bloomB);renderer.render(blurScenes[0],ortho);
        renderer.setRenderTarget(bloomA);renderer.render(blurScenes[1],ortho);
      }
      renderer.setRenderTarget(null);
      renderer.render(composite,ortho);
    }
  };
}
