import * as THREE from '../vendor/three.module.js';

export function atmosphere(scene,time,mobile){
  const uniforms={top:{value:new THREE.Color('#aabbb8')},horizon:{value:new THREE.Color('#d0d0b3')},sunDirection:{value:new THREE.Vector3(-.47,.68,-.66).normalize()},sunColor:{value:new THREE.Color('#fff3d1')}};
  const skyMat=new THREE.ShaderMaterial({uniforms,side:THREE.BackSide,depthWrite:false,vertexShader:`varying vec3 direction;void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,fragmentShader:`uniform vec3 top;uniform vec3 horizon;uniform vec3 sunDirection;uniform vec3 sunColor;varying vec3 direction;void main(){vec3 d=normalize(direction);float t=pow(max(0.,d.y),.6);vec3 color=mix(horizon,top,t);float angle=max(0.,dot(d,sunDirection));color+=sunColor*pow(angle,90.)*.6;gl_FragColor=vec4(color,1.);}`});
  const sky=new THREE.Mesh(new THREE.SphereGeometry(230,24,12),skyMat);sky.frustumCulled=false;scene.add(sky);
  const count=mobile?250:650,positions=new Float32Array(count*3);
  for(let i=0;i<count;i++){positions[i*3]=(Math.random()-.5)*75;positions[i*3+1]=1+Math.random()*14;positions[i*3+2]=(Math.random()-.5)*110;}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(positions,3));
  const dust=new THREE.ShaderMaterial({uniforms:{time,color:{value:new THREE.Color('#c9c092')}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:`uniform float time;varying float alpha;void main(){vec3 p=position;p.x+=sin(time*.16+p.z)*.8;p.y+=sin(time*.22+p.x)*.5;vec4 mv=modelViewMatrix*vec4(p,1.);alpha=(1.-smoothstep(7.,42.,-mv.z))*.19;gl_PointSize=clamp(20./max(1.,-mv.z),1.,2.5);gl_Position=projectionMatrix*mv;}`,fragmentShader:`uniform vec3 color;varying float alpha;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(color,(1.-d*2.)*alpha);}`});
  scene.add(new THREE.Points(geo,dust));
  return {sky,uniforms};
}
