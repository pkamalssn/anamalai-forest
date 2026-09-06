import * as THREE from '../vendor/three.module.js';

export async function createMaterials(renderer,time,wind,onProgress){
  const loader=new THREE.TextureLoader();const anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  let done=0;
  async function map(name,color=false){
    const t=await loader.loadAsync(new URL('../assets/'+name,import.meta.url).href);
    t.colorSpace=color?THREE.SRGBColorSpace:THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=anisotropy;
    onProgress?.(++done,16);return t;
  }
  async function pbr(prefix){
    const [diff,normal,rough]=await Promise.all([map(prefix+'_diff_1k.jpg',true),map(prefix+'_nor_gl_1k.jpg'),map(prefix+'_rough_1k.jpg')]);
    return {map:diff,normalMap:normal,roughnessMap:rough};
  }
  const [bark,floor,mud,rock,leaf,alpha]=await Promise.all([
    pbr('tree_bark_03'),pbr('forest_leaves_04'),pbr('brown_mud_leaves_01'),pbr('mossy_rock'),pbr('pachira_aquatica_01_leaves'),map('pachira_aquatica_01_leaves_alpha_1k.png')
  ]);
  const wood=new THREE.MeshStandardMaterial({...bark,color:'#d4cfb9',normalScale:new THREE.Vector2(.85,.85),roughness:.97,vertexColors:true});
  const leaves=new THREE.MeshStandardMaterial({...leaf,alphaMap:alpha,alphaTest:.38,side:THREE.DoubleSide,color:'#e2e7c7',normalScale:new THREE.Vector2(.38,.38),roughness:.73,vertexColors:true});
  const fern=new THREE.MeshStandardMaterial({...leaf,color:'#b7cd99',normalScale:new THREE.Vector2(.18,.18),roughness:.88,side:THREE.DoubleSide,vertexColors:true});
  const grass=new THREE.MeshStandardMaterial({color:'#bdcda1',roughness:.88,side:THREE.DoubleSide,vertexColors:true});
  const litter=new THREE.MeshStandardMaterial({...leaf,color:'#b18c50',normalScale:new THREE.Vector2(.18,.18),roughness:1,side:THREE.DoubleSide,vertexColors:true});
  const stone=new THREE.MeshStandardMaterial({...rock,color:'#b4b5a9',normalScale:new THREE.Vector2(.9,.9),roughness:1});
  const ground=new THREE.MeshStandardMaterial({...floor,color:'#cac6b4',normalScale:new THREE.Vector2(.85,.85),roughness:1});
  for(const texture of Object.values(floor))texture.repeat.set(142,142);
  for(const texture of Object.values(mud))texture.repeat.set(142,142);
  // Break the repeated ground up with a winding damp trail and patches of shade.
  ground.onBeforeCompile=shader=>{
    shader.uniforms.mudMap={value:mud.map};shader.uniforms.mudNormal={value:mud.normalMap};shader.uniforms.mudRough={value:mud.roughnessMap};
    shader.vertexShader='varying vec3 floorWorld;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloorWorld=(modelMatrix*vec4(position,1.0)).xyz;');
    shader.fragmentShader='varying vec3 floorWorld;uniform sampler2D mudMap;uniform sampler2D mudNormal;uniform sampler2D mudRough;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      float trailX=sin(floorWorld.z*.046)*4.2+sin(floorWorld.z*.126)*1.3;
      float variation=sin(floorWorld.x*3.1+sin(floorWorld.z*2.3))*sin(floorWorld.z*3.2);
      float trailMask=1.0-smoothstep(.7,1.8,abs(floorWorld.x-trailX)+variation*.16);
      vec4 dampSoil=texture2D(mudMap,vMapUv);
      diffuseColor.rgb=mix(diffuseColor.rgb,dampSoil.rgb*vec3(.68,.63,.51),trailMask*.85);
      float shade=.89+.11*sin(floorWorld.x*.41+sin(floorWorld.z*.3))*cos(floorWorld.z*.6);
      diffuseColor.rgb*=shade;`);
  };
  ground.customProgramCacheKey=()=> 'anamalai-ground-v2';
  function sway(material,amount,isLeaf=false){
    material.onBeforeCompile=shader=>{
      shader.uniforms.forestTime=time;shader.uniforms.forestWind=wind;
      shader.vertexShader='uniform float forestTime;uniform float forestWind;varying float foliageHeight;\n'+shader.vertexShader;
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        vec3 root=vec3(0.0);
        #ifdef USE_INSTANCING
          root=instanceMatrix[3].xyz;
        #endif
        float phase=root.x*.19+root.z*.24;
        float flexible=smoothstep(0.0,${isLeaf?'22.0':'1.1'},position.y);
        float gust=sin(forestTime*.65+phase)+.3*sin(forestTime*1.7+phase*2.2);
        transformed.x+=gust*flexible*${amount.toFixed(4)}*forestWind;
        transformed.z+=sin(forestTime*.49+phase+1.8)*flexible*${(amount*.42).toFixed(4)}*forestWind;
        foliageHeight=position.y;`);
      shader.fragmentShader='varying float foliageHeight;\n'+shader.fragmentShader;
      if(isLeaf)shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        float transmission=pow(max(0.0,dot(normalize(vViewPosition),-normal)),2.0);
        totalEmissiveRadiance+=diffuseColor.rgb*(.08+transmission*.13)*smoothstep(3.0,19.0,foliageHeight);`);
    };
    material.customProgramCacheKey=()=>`anamalai-sway-v2-${amount}-${isLeaf}`;
  }
  sway(leaves,.18,true);sway(fern,.06);sway(grass,.12);
  return {wood,leaves,fern,grass,litter,stone,ground};
}
