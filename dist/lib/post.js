import * as THREE from '../vendor/three.module.js';

export function createPost(renderer,camera,mobile){
  const size=new THREE.Vector2();renderer.getDrawingBufferSize(size);
  const hdr=renderer.extensions.has('EXT_color_buffer_float');
  const target=new THREE.WebGLRenderTarget(size.x,size.y,{type:hdr?THREE.HalfFloatType:THREE.UnsignedByteType,depthBuffer:true,samples:mobile?0:2});
  target.depthTexture=new THREE.DepthTexture(size.x,size.y,THREE.UnsignedIntType);
  const scene=new THREE.Scene(),ortho=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  const uniforms={tColor:{value:target.texture},tDepth:{value:target.depthTexture},resolution:{value:size},nearPlane:{value:camera.near},farPlane:{value:camera.far},exposure:{value:1.13},sunUV:{value:new THREE.Vector2(.24,.9)},shafts:{value:.03},sunTint:{value:new THREE.Color('#f1e7cd')},aoPower:{value:mobile?.33:.47}};
  const mat=new THREE.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,toneMapped:false,vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}`,fragmentShader:`
    precision highp float;
    uniform sampler2D tColor;uniform sampler2D tDepth;uniform vec2 resolution;uniform float nearPlane;uniform float farPlane;uniform float exposure;uniform vec2 sunUV;uniform float shafts;uniform vec3 sunTint;uniform float aoPower;varying vec2 vUv;
    float viewDepth(float d){return nearPlane*farPlane/(farPlane-d*(farPlane-nearPlane));}
    vec3 film(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
    void main(){
      vec3 c=texture2D(tColor,vUv).rgb;float rawDepth=texture2D(tDepth,vUv).r;float depth=viewDepth(rawDepth);
      // Short-range depth comparisons add contact around bark, roots, and leaf litter.
      float occlusion=0.;float radius=clamp(90./max(depth,1.),2.,18.);
      for(int i=0;i<8;i++){
        float a=float(i)*2.39996;vec2 delta=vec2(cos(a),sin(a))*radius*(.4+float(i)*.08)/resolution;
        float neighbor=viewDepth(texture2D(tDepth,clamp(vUv+delta,vec2(0.),vec2(1.))).r);
        float difference=depth-neighbor;
        occlusion+=smoothstep(.06,.45,difference)*(1.-smoothstep(.65,2.4,difference));
      }
      c*=1.-occlusion/8.*aoPower*(1.-smoothstep(35.,90.,depth));
      // Depth-occluded radial scattering: leaves interrupt the incoming light.
      vec2 ray=(sunUV-vUv)*.045;vec2 p=vUv;float illumination=0.;float weight=1.;
      for(int i=0;i<${mobile?14:22};i++){
        p+=ray;float mask=step(.9998,texture2D(tDepth,clamp(p,vec2(.001),vec2(.999))).r);
        illumination+=mask*weight;weight*=.965;
      }
      float sunVisible=1.-smoothstep(.25,1.3,distance(sunUV,vec2(.5)));
      c+=sunTint*illumination*shafts*sunVisible;
      c=film(c*exposure);
      float vignette=1.-.14*smoothstep(.28,.8,distance(vUv,vec2(.5)));
      c*=vignette;
      c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(vec3(.0031308),c));
      gl_FragColor=vec4(c,1.);
    }
  `});
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat));
  renderer.info.autoReset=false;
  return {uniforms,resize(){renderer.getDrawingBufferSize(size);target.setSize(size.x,size.y);},render(world){renderer.info.reset();renderer.setRenderTarget(target);renderer.render(world,camera);renderer.setRenderTarget(null);renderer.render(scene,ortho);},target};
}
