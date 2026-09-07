import * as THREE from '../dist/vendor/three.module.js';
import {createWorld} from '../dist/lib/world.js';
import {TREE_VARIANTS,treeGeometry,pathX,height} from '../dist/lib/geometry.js';

for(let v=0;v<TREE_VARIANTS;v++)for(let lod=0;lod<3;lod++){
  const tree=treeGeometry(v,lod);
  const detailed=treeGeometry(v,0);
  if(JSON.stringify(tree.anchors)!==JSON.stringify(detailed.anchors))throw Error('Tree crown moves between detail levels');
  for(const geometry of [tree.wood,tree.leaves]){
    for(const [key,attribute] of Object.entries(geometry.attributes))for(const value of attribute.array)if(!Number.isFinite(value))throw Error(`Non-finite ${key}`);
    for(const index of geometry.index.array)if(index>=geometry.attributes.position.count)throw Error('Invalid geometry index');
  }
}
const scene=new THREE.Scene(),material=new THREE.MeshStandardMaterial({vertexColors:true});
const world=await createWorld(scene,Object.fromEntries(['wood','leaves','fern','grass','litter','stone','ground'].map(k=>[k,material])),false,()=>{});
for(const tree of world.trees){
  if(!tree.bounds.containsPoint(new THREE.Vector3(tree.x,tree.y,tree.z)))throw Error('Tree visibility bounds omit its base');
}
const camera=new THREE.PerspectiveCamera(63,16/9,.08,280);
for(const [x,z] of [[pathX(31),31],[0,0],[25,-25],[-80,45],[0,-100]]){
  camera.position.set(x,height(x,z)+1.7,z);camera.rotation.set(.12,camera.rotation.y+.6,0,'YXZ');world.update(camera,true);
  scene.traverse(object=>{
    if(!object.isInstancedMesh)return;
    if(object.count>object.instanceMatrix.count)throw Error('Instance capacity exceeded');
    for(let i=0;i<object.count*16;i++)if(!Number.isFinite(object.instanceMatrix.array[i]))throw Error('Non-finite instance transform');
  });
}
for(const pitch of [.8,-.5,.12]){
  camera.rotation.x=pitch;
  if(!world.update(camera))throw Error('Camera tilt did not refresh visible trees');
  const active=world.stats.activeTrees;
  world.update(camera,true);
  if(world.stats.activeTrees!==active)throw Error('Camera tilt left stale visible trees');
  if(world.update(camera))throw Error('An unchanged camera rebuilt visible trees');
}
console.log(JSON.stringify(world.stats,null,2));
console.log('Geometry, indices, population updates, and instance capacities passed. This does not test browser rendering.');
