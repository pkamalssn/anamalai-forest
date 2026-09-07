import * as THREE from '../vendor/three.module.js';

// Shared GLSL helpers. Instance hash gives every tree its own bark and leaf tint.
const hashVertex=`
  varying float vInstanceHash;varying vec3 vForestWorld;varying vec3 vForestWorldNormal;varying float vLocalHeight;
`;
const hashVertexBody=`
  {
    vec3 anchor=vec3(0.0);
    #ifdef USE_INSTANCING
      anchor=instanceMatrix[3].xyz;
    #else
      anchor=modelMatrix[3].xyz;
    #endif
    vInstanceHash=fract(sin(dot(anchor.xz,vec2(12.9898,78.233))+anchor.y*.37)*43758.5453);
    vec4 forestPos=vec4(transformed,1.0);
    #ifdef USE_INSTANCING
      forestPos=instanceMatrix*forestPos;
    #endif
    vForestWorld=(modelMatrix*forestPos).xyz;
    vec3 forestNormal=normal;
    #ifdef USE_INSTANCING
      forestNormal=mat3(instanceMatrix)*forestNormal;
    #endif
    vForestWorldNormal=normalize(mat3(modelMatrix)*forestNormal);
    vLocalHeight=position.y;
  }`;
const hashFragment=`
  varying float vInstanceHash;varying vec3 vForestWorld;varying vec3 vForestWorldNormal;varying float vLocalHeight;
  float forestNoise(vec2 p){
    vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
    float a=fract(sin(dot(i,vec2(127.1,311.7)))*43758.5453),b=fract(sin(dot(i+vec2(1.0,0.0),vec2(127.1,311.7)))*43758.5453);
    float c=fract(sin(dot(i+vec2(0.0,1.0),vec2(127.1,311.7)))*43758.5453),d=fract(sin(dot(i+vec2(1.0,1.0),vec2(127.1,311.7)))*43758.5453);
    return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);
  }
`;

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
    pbr('tree_bark_03',size,size),pbr('forest_leaves_04',size),pbr('brown_mud_leaves_01'),pbr('mossy_rock'),
    pbr('pachira_aquatica_01_leaves',size,leafSize),map(`pachira_aquatica_01_leaves_alpha_${leafSize}.png`)
  ]);
  initial=false;
  const mossUniforms={mossMap:{value:rock.map},mossNormal:{value:rock.normalMap}};

  const wood=new THREE.MeshStandardMaterial({...bark,color:'#8a8073',normalScale:new THREE.Vector2(.9,.9),roughness:1,vertexColors:true});
  const leaves=new THREE.MeshStandardMaterial({...leaf,alphaMap:alpha,alphaTest:.34,alphaToCoverage:true,side:THREE.DoubleSide,shadowSide:THREE.DoubleSide,color:'#d9dfc4',normalScale:new THREE.Vector2(.25,.25),roughness:.9,metalness:0,vertexColors:true});
  const fern=new THREE.MeshStandardMaterial({...leaf,alphaMap:alpha,alphaTest:.3,alphaToCoverage:true,color:'#aebf8c',normalScale:new THREE.Vector2(.15,.15),roughness:.95,side:THREE.DoubleSide,vertexColors:true});
  const grass=new THREE.MeshStandardMaterial({color:'#93a068',roughness:.95,side:THREE.DoubleSide,vertexColors:true});
  const litter=new THREE.MeshStandardMaterial({...leaf,alphaMap:alpha,alphaTest:.3,alphaToCoverage:true,color:'#8f7b55',normalScale:new THREE.Vector2(.3,.3),roughness:1,side:THREE.DoubleSide,vertexColors:true});
  const stone=new THREE.MeshStandardMaterial({...rock,color:'#b9bcae',normalScale:new THREE.Vector2(.8,.8),roughness:1});
  const ground=new THREE.MeshStandardMaterial({...floor,color:'#b8b09c',normalScale:new THREE.Vector2(.8,.8),roughness:1});
  const leafDepth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,alphaMap:alpha,alphaTest:.34,side:THREE.DoubleSide});
  for(const texture of [...Object.values(floor),...Object.values(mud)])texture.repeat.set(142,142);

  // Forest floor: damp soil on the trail, moss and litter elsewhere, darker under the canopy.
  ground.onBeforeCompile=shader=>{
    shader.uniforms.mudMap={value:mud.map};shader.uniforms.mudNormal={value:mud.normalMap};shader.uniforms.mudRough={value:mud.roughnessMap};
    shader.vertexShader='varying vec3 floorWorld;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloorWorld=(modelMatrix*vec4(position,1.0)).xyz;');
    shader.fragmentShader='varying vec3 floorWorld;uniform sampler2D mudMap;uniform sampler2D mudNormal;uniform sampler2D mudRough;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      float trailX=sin(floorWorld.z*.046)*4.2+sin(floorWorld.z*.126)*1.3;
      float variation=sin(floorWorld.x*3.1+sin(floorWorld.z*2.3))*sin(floorWorld.z*3.2);
      float trailMask=1.0-smoothstep(.7,1.9,abs(floorWorld.x-trailX)+variation*.16);
      vec4 dampSoil=texture2D(mudMap,vMapUv);
      diffuseColor.rgb=mix(diffuseColor.rgb,dampSoil.rgb*vec3(.62,.56,.46),trailMask*.9);
      // Large scale patches of moss and shade keep the floor from tiling visibly.
      float mossField=sin(floorWorld.x*.23+sin(floorWorld.z*.17)*2.0)*sin(floorWorld.z*.31+cos(floorWorld.x*.11)*1.5);
      float mossPatch=smoothstep(.15,.7,mossField)*(1.0-trailMask);
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.72,.95,.5),mossPatch*.55);
      float shade=.86+.14*sin(floorWorld.x*.41+sin(floorWorld.z*.3))*cos(floorWorld.z*.6);
      diffuseColor.rgb*=shade;`);
    const normalChunk=THREE.ShaderChunk.normal_fragment_maps.replace('texture2D( normalMap, vNormalMapUv ).xyz',
      'mix(texture2D(normalMap,vNormalMapUv).xyz,texture2D(mudNormal,vNormalMapUv).xyz,trailMask*.9)');
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',normalChunk);
    shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',
      THREE.ShaderChunk.roughnessmap_fragment.replace('texture2D( roughnessMap, vRoughnessMapUv )',
        'mix(texture2D(roughnessMap,vRoughnessMapUv),texture2D(mudRough,vRoughnessMapUv),trailMask*.9)'));
  };
  ground.customProgramCacheKey=()=> 'anamalai-ground-v4';

  // Bark: per tree tint, moss creeping up the lower trunk and along the top of boughs.
  wood.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,mossUniforms);
    shader.vertexShader=hashVertex+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>'+hashVertexBody);
    shader.fragmentShader=hashFragment+'uniform sampler2D mossMap;uniform sampler2D mossNormal;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      float treeTone=vInstanceHash;
      diffuseColor.rgb*=mix(vec3(.62,.6,.58),vec3(1.12,1.06,.98),treeTone);
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.9,.86,.78),smoothstep(.3,.9,fract(treeTone*7.31)));
      vec3 mossTex=texture2D(mossMap,vMapUv*.9).rgb;
      float mossHeight=1.0-smoothstep(1.6,7.5,vLocalHeight);
      float mossUp=clamp(vForestWorldNormal.y,0.0,1.0);
      float mossNoise=forestNoise(vMapUv*5.0+treeTone*13.0)*.7+forestNoise(vMapUv*23.0)*.3;
      float mossAmount=clamp(mossHeight*.95+mossUp*.55,0.0,1.0)*smoothstep(.28,.7,mossNoise)*(.5+.6*fract(treeTone*3.7));
      diffuseColor.rgb=mix(diffuseColor.rgb,mossTex*vec3(.78,1.0,.56)*1.15,mossAmount*.9);
      // Damp lower bark is darker.
      diffuseColor.rgb*=1.0-.28*(1.0-smoothstep(0.0,3.0,vLocalHeight));`);
  };
  wood.customProgramCacheKey=()=>'anamalai-bark-v4';

  // Foliage: wind sway, per plant tint, two sided lighting with light transmitted through thin leaves.
  function foliage(material,amount,options){
    const {isLeaf=false,depth=false,translucency=.55,tintA=[.72,.86,.62],tintB=[1.08,1.02,.9],interior=0}=options;
    material.onBeforeCompile=shader=>{
      shader.uniforms.forestTime=time;shader.uniforms.forestWind=wind;
      shader.vertexShader='uniform float forestTime;uniform float forestWind;varying float foliageHeight;'+hashVertex+shader.vertexShader;
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>`+hashVertexBody+`
        {
          float phase=vForestWorld.x*.19+vForestWorld.z*.24;
          float flexible=smoothstep(0.0,${isLeaf?'18.0':'1.1'},position.y);
          float gust=sin(forestTime*.65+phase)+.3*sin(forestTime*1.7+phase*2.2);
          transformed.x+=gust*flexible*${amount.toFixed(4)}*forestWind;
          transformed.z+=sin(forestTime*.49+phase+1.8)*flexible*${(amount*.42).toFixed(4)}*forestWind;
          foliageHeight=position.y;
        }`);
      shader.fragmentShader='varying float foliageHeight;'+hashFragment+shader.fragmentShader;
      if(depth)return;
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
        vec3 plantTint=mix(vec3(${tintA.join(',')}),vec3(${tintB.join(',')}),vInstanceHash);
        plantTint=mix(plantTint,plantTint.gbr*vec3(.95,1.0,.9),smoothstep(.55,.95,fract(vInstanceHash*5.17))*.35);
        diffuseColor.rgb*=plantTint;
        ${interior?`diffuseColor.rgb*=1.0-${interior.toFixed(2)}*(1.0-smoothstep(3.0,14.0,foliageHeight));`:''}`);
      shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_begin>',`#include <lights_fragment_begin>
        {
          // Light passing through the leaf. Strong when the sun is behind it, soft from the bright sky above.
          float leafShadow=1.0;
          #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
            leafShadow=getShadow(directionalShadowMap[0],directionalLightShadows[0].shadowMapSize,directionalLightShadows[0].shadowIntensity,directionalLightShadows[0].shadowBias,directionalLightShadows[0].shadowRadius,vDirectionalShadowCoord[0]);
          #endif
          #if NUM_DIR_LIGHTS > 0
            vec3 sunDir=directionalLights[0].direction;
            vec3 sunCol=directionalLights[0].color*leafShadow;
            float behind=clamp(dot(-geometryNormal,sunDir),0.0,1.0);
            float towardSun=pow(clamp(dot(-geometryViewDir,sunDir),0.0,1.0),3.0);
            vec3 transmitted=diffuseColor.rgb*vec3(1.0,1.08,.62)*sunCol*(behind*.5+behind*towardSun*1.6)*${translucency.toFixed(2)};
            reflectedLight.directDiffuse+=transmitted;
          #endif
          #if NUM_HEMI_LIGHTS > 0
            vec3 upView=normalize((viewMatrix*vec4(0.0,1.0,0.0,0.0)).xyz);
            float underside=clamp(-dot(geometryNormal,upView),0.0,1.0);
            reflectedLight.indirectDiffuse+=diffuseColor.rgb*hemisphereLights[0].skyColor*underside*${(translucency*.7).toFixed(2)};
          #endif
        }`);
    };
    material.customProgramCacheKey=()=>`anamalai-foliage-v4-${amount}-${isLeaf}-${depth}-${translucency}-${interior}`;
  }
  foliage(leaves,.10,{isLeaf:true,translucency:.6,tintA:[.7,.84,.58],tintB:[1.06,1.0,.86],interior:.35});
  foliage(leafDepth,.10,{isLeaf:true,depth:true});
  foliage(fern,.045,{translucency:.5,tintA:[.78,.9,.68],tintB:[1.0,1.0,.9]});
  foliage(grass,.075,{translucency:.35,tintA:[.8,.86,.66],tintB:[1.0,.98,.88]});
  foliage(litter,0,{translucency:.1,tintA:[.85,.8,.7],tintB:[1.1,1.0,.85]});

  let request=0,currentDetail=mobile?'balanced':'high';
  async function setDetail(detail){
    const revision=++request;
    if(detail===currentDetail)return;
    if(!['balanced','high'].includes(detail))throw new Error('Unknown forest detail');
    const small=detail==='balanced',dataSize=small?'1k':'2k',colorSize=small?'1k':'4k';
    const [newBark,newFloor,newLeaf,newAlpha]=await Promise.all([
      pbr('tree_bark_03',dataSize,dataSize),pbr('forest_leaves_04',dataSize),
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
  return {wood,leaves,fern,grass,litter,stone,ground,leafDepth,mossUniforms,setDetail};
}
