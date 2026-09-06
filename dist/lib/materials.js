import * as THREE from '../vendor/three.module.js';

export async function createMaterials(renderer,time,wind,onProgress,mobile=false){
  const loader=new THREE.TextureLoader();
  const anisotropy=Math.min(16,renderer.capabilities.getMaxAnisotropy());
  const cache=new Map();let done=0,initial=true;
  async function map(name,color=false){
    if(!cache.has(name))cache.set(name,loader.loadAsync(new URL('../assets/'+name,import.meta.url).href).then(t=>{
      t.colorSpace=color?THREE.SRGBColorSpace:THREE.NoColorSpace;
      t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=anisotropy;
      if(initial)onProgress?.(++done,16);return t;
    }).catch(error=>{cache.delete(name);throw error;}));
    return cache.get(name);
  }
  async function pbr(prefix,size='1k',diffSize=size){
    const [diff,normal,rough]=await Promise.all([map(`${prefix}_diff_${diffSize}.jpg`,true),map(`${prefix}_nor_gl_${size}.jpg`),map(`${prefix}_rough_${size}.jpg`)]);
    return {map:diff,normalMap:normal,roughnessMap:rough};
  }
  const size=mobile?'1k':'2k',leafSize=mobile?'1k':'4k';
  const [bark,floor,mud,rock,leaf,alpha]=await Promise.all([
    pbr('tree_bark_03',size,leafSize),pbr('forest_leaves_04',size),pbr('brown_mud_leaves_01'),pbr('mossy_rock'),
    pbr('pachira_aquatica_01_leaves',size,leafSize),map(`pachira_aquatica_01_leaves_alpha_${leafSize}.png`)
  ]);
  initial=false;
  const wood=new THREE.MeshStandardMaterial({...bark,color:'#f0ede0',normalScale:new THREE.Vector2(.65,.65),roughness:1,vertexColors:true});
  const leaves=new THREE.MeshStandardMaterial({...leaf,alphaMap:alpha,alphaTest:.32,alphaToCoverage:true,side:THREE.DoubleSide,shadowSide:THREE.DoubleSide,color:'#f3f3df',normalScale:new THREE.Vector2(.23,.23),roughness:.82,vertexColors:true});
  const fern=new THREE.MeshStandardMaterial({...leaf,alphaMap:alpha,alphaTest:.25,alphaToCoverage:true,color:'#e7eed2',normalScale:new THREE.Vector2(.15,.15),roughness:.94,side:THREE.DoubleSide,vertexColors:true});
  const grass=new THREE.MeshStandardMaterial({color:'#d8deba',roughness:.94,side:THREE.DoubleSide,vertexColors:true});
  const litter=new THREE.MeshStandardMaterial({...leaf,alphaMap:alpha,alphaTest:.3,alphaToCoverage:true,color:'#bda270',normalScale:new THREE.Vector2(.3,.3),roughness:1,side:THREE.DoubleSide,vertexColors:true});
  const stone=new THREE.MeshStandardMaterial({...rock,color:'#d2d2c5',normalScale:new THREE.Vector2(.7,.7),roughness:1});
  const ground=new THREE.MeshStandardMaterial({...floor,color:'#ebe7d8',normalScale:new THREE.Vector2(.7,.7),roughness:1});
  const leafDepth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,alphaMap:alpha,alphaTest:.32,side:THREE.DoubleSide});
  for(const texture of [...Object.values(floor),...Object.values(mud)])texture.repeat.set(142,142);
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
      diffuseColor.rgb=mix(diffuseColor.rgb,dampSoil.rgb*vec3(.82,.78,.67),trailMask*.88);
      float shade=.93+.07*sin(floorWorld.x*.41+sin(floorWorld.z*.3))*cos(floorWorld.z*.6);
      diffuseColor.rgb*=shade;`);
    const normalChunk=THREE.ShaderChunk.normal_fragment_maps.replace('texture2D( normalMap, vNormalMapUv ).xyz',
      'mix(texture2D(normalMap,vNormalMapUv).xyz,texture2D(mudNormal,vNormalMapUv).xyz,trailMask*.88)');
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',normalChunk);
    shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',
      THREE.ShaderChunk.roughnessmap_fragment.replace('texture2D( roughnessMap, vRoughnessMapUv )',
        'mix(texture2D(roughnessMap,vRoughnessMapUv),texture2D(mudRough,vRoughnessMapUv),trailMask*.88)'));
  };
  ground.customProgramCacheKey=()=> 'anamalai-ground-v3';
  function sway(material,amount,isLeaf=false,depth=false){
    material.onBeforeCompile=shader=>{
      shader.uniforms.forestTime=time;shader.uniforms.forestWind=wind;
      shader.vertexShader='uniform float forestTime;uniform float forestWind;varying float foliageHeight;\n'+shader.vertexShader;
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        vec3 root=vec3(0.0);
        #ifdef USE_INSTANCING
          root=instanceMatrix[3].xyz;
        #endif
        float phase=root.x*.19+root.z*.24;
        float flexible=smoothstep(0.0,${isLeaf?'18.0':'1.1'},position.y);
        float gust=sin(forestTime*.65+phase)+.3*sin(forestTime*1.7+phase*2.2);
        transformed.x+=gust*flexible*${amount.toFixed(4)}*forestWind;
        transformed.z+=sin(forestTime*.49+phase+1.8)*flexible*${(amount*.42).toFixed(4)}*forestWind;
        foliageHeight=position.y;`);
      shader.fragmentShader='varying float foliageHeight;\n'+shader.fragmentShader;
      if(!depth)shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        // A restrained fill approximates light passing through thin foliage.
        float thinFill=${isLeaf?'.13':'.055'};
        totalEmissiveRadiance+=diffuseColor.rgb*thinFill;`);
    };
    material.customProgramCacheKey=()=>`anamalai-sway-v3-${amount}-${isLeaf}-${depth}`;
  }
  sway(leaves,.10,true);sway(leafDepth,.10,true,true);sway(fern,.045);sway(grass,.075);
  let request=0,currentDetail=mobile?'balanced':'high';
  async function setDetail(detail){
    const revision=++request;
    if(detail===currentDetail)return;
    if(!['balanced','high'].includes(detail))throw new Error('Unknown forest detail');
    const small=detail==='balanced',dataSize=small?'1k':'2k',colorSize=small?'1k':'4k';
    const [newBark,newFloor,newLeaf,newAlpha]=await Promise.all([
      pbr('tree_bark_03',dataSize,colorSize),pbr('forest_leaves_04',dataSize),
      pbr('pachira_aquatica_01_leaves',dataSize,colorSize),map(`pachira_aquatica_01_leaves_alpha_${colorSize}.png`)
    ]);
    if(revision!==request)return;
    for(const texture of Object.values(newFloor))texture.repeat.set(142,142);
    Object.assign(wood,newBark);Object.assign(ground,newFloor);
    for(const material of [leaves,fern,litter])Object.assign(material,newLeaf,{alphaMap:newAlpha});
    leafDepth.alphaMap=newAlpha;
    for(const material of [wood,ground,leaves,fern,litter,leafDepth])material.needsUpdate=true;
    currentDetail=detail;
  }
  return {wood,leaves,fern,grass,litter,stone,ground,leafDepth,setDetail};
}
