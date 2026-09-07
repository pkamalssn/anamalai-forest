import * as THREE from '../vendor/three.module.js';
import {random,pathX,height,TREE_VARIANTS,treeGeometry,fernGeometry,grassGeometry,shrubGeometry,litterGeometry,generateTreePlacements} from './geometry.js';

const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const dummy=new THREE.Object3D(),tint=new THREE.Color();
export async function createWorld(scene,materials,mobile,progress){
  const rng=random(38947),range=(a,b)=>a+rng()*(b-a),trees=generateTreePlacements(3808);
  const stats={trees:trees.length,treeVariants:TREE_VARIANTS,fernPlacements:0,grassClumps:0,grassBlades:0,shrubs:0,activeTrees:0,triangles:0,version:3};
  const batchTrees=[],treeBounds=[];
  for(let variant=0;variant<TREE_VARIANTS;variant++){
    for(let lod=0;lod<3;lod++){
      const g=treeGeometry(variant,lod),capacity=800;
      if(lod===0)treeBounds[variant]=g.wood.boundingSphere.clone().union(g.leaves.boundingSphere);
      const wood=new THREE.InstancedMesh(g.wood,materials.wood,capacity);
      const leaves=new THREE.InstancedMesh(g.leaves,materials.leaves,capacity);
      for(const mesh of [wood,leaves]){mesh.count=0;mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.receiveShadow=true;scene.add(mesh);}
      wood.castShadow=lod<2;leaves.castShadow=lod===0;
      if(materials.leafDepth)leaves.customDepthMaterial=materials.leafDepth;
      batchTrees.push({variant,lod,wood,leaves,count:0});
    }
    progress(`Branching the trees · ${variant+1} / ${TREE_VARIANTS}`);await new Promise(r=>setTimeout(r,0));
  }
  for(const tree of trees)tree.bounds=treeBounds[tree.variant].clone().applyMatrix4(tree.matrix);

  const terrain=new THREE.PlaneGeometry(350,350,300,300);terrain.rotateX(-Math.PI/2);
  const pos=terrain.attributes.position;
  for(let i=0;i<pos.count;i++)pos.setY(i,height(pos.getX(i),pos.getZ(i)));
  terrain.computeVertexNormals();const ground=new THREE.Mesh(terrain,materials.ground);ground.receiveShadow=true;scene.add(ground);

  function population(total,spread,scaleMin,scaleMax,pathClear,patchy=false){
    const out=[];
    for(let i=0;i<total*4&&out.length/4<total;i++){
      const x=range(-spread,spread),z=range(-spread,spread);
      if(x*x+z*z>spread*spread||Math.abs(x-pathX(z))<pathClear)continue;
      if(patchy&&rng()>(.18+.78*Math.pow(.5+.5*Math.sin(x*.16+Math.cos(z*.11)*2)*Math.sin(z*.18),2)))continue;
      out.push(x,z,range(scaleMin,scaleMax),range(0,Math.PI*2));
    }
    return new Float32Array(out);
  }
  // Distribution is fixed for the whole world. Only nearby groundcover is drawn.
  const ferns=population(18000,156,.45,1.25,1.65,true);
  const grass=population(140000,156,.38,1,1.35,true);
  const shrubs=population(6200,151,.65,1.7,2.1);
  const litter=population(44000,153,.75,1.7,.1);
  stats.fernPlacements=ferns.length/4;stats.grassClumps=grass.length/4;stats.grassBlades=stats.grassClumps*9;stats.shrubs=shrubs.length/4;
  const covers=[];
  function cover(data,geometry,material,distance,capacity,scaleY=1,shadow=false){
    const mesh=new THREE.InstancedMesh(geometry,material,capacity);mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.frustumCulled=false;mesh.count=0;mesh.receiveShadow=true;mesh.castShadow=shadow;scene.add(mesh);
    if(material===materials.leaves&&materials.leafDepth)mesh.customDepthMaterial=materials.leafDepth;
    covers.push({data,mesh,distance,capacity,scaleY});return mesh;
  }
  cover(ferns,fernGeometry(mobile?0:1),materials.fern,mobile?25:34,2400);
  cover(grass,grassGeometry(9),materials.grass,mobile?23:32,19000);
  const shrub=shrubGeometry();
  cover(shrubs,shrub.leaves,materials.leaves,mobile?46:62,1800,1,true);
  cover(shrubs,shrub.wood,materials.wood,mobile?46:62,1800);
  cover(litter,litterGeometry(),materials.litter,mobile?22:30,4000);
  progress('Growing the understorey…');await new Promise(r=>setTimeout(r,0));

  const rockGeo=new THREE.IcosahedronGeometry(1,3),rp=rockGeo.attributes.position;
  for(let i=0;i<rp.count;i++){
    const x=rp.getX(i),y=rp.getY(i),z=rp.getZ(i),s=1+.16*Math.sin(x*6+z*4)*Math.cos(y*5)+.05*Math.sin(x*15+y*7);
    rp.setXYZ(i,x*s,y*s,z*s);
  }rockGeo.computeVertexNormals();
  const rocks=new THREE.InstancedMesh(rockGeo,materials.stone,650);const obstacles=[];
  for(let i=0;i<650;i++){
    const z=range(-138,138),x=pathX(z)+(rng()<.5?-1:1)*range(2.3,104),s=range(.23,1.35),y=height(x,z)-s*.27;
    dummy.position.set(x,y,z);dummy.rotation.set(range(-.3,.3),range(0,Math.PI*2),range(-.3,.3));dummy.scale.set(s*range(1,1.8),s*.7,s);dummy.updateMatrix();rocks.setMatrixAt(i,dummy.matrix);
    rocks.setColorAt(i,tint.setHSL(range(.11,.15),range(.03,.09),range(.76,.95)));
    if(s>.6)obstacles.push({x,z,r:s*.78});
  }rocks.castShadow=true;rocks.receiveShadow=true;scene.add(rocks);

  // Fallen trunks use the same bark texel scale as standing wood.
  for(const [x,z,a,len,r] of [[-5,14,.35,8,.38],[6,-18,-.58,9,.47],[-7,-42,.7,6,.32],[8,43,-.4,7,.4]]){
    const y=height(x,z);const geo=new THREE.CylinderGeometry(r*.68,r,len,14,6);const uv=geo.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*r*5,uv.getY(i)*len/2.5);
    // Supply neutral vertex color because the same material serves tree buffers.
    const colors=new Float32Array(geo.attributes.position.count*3).fill(1);geo.setAttribute('color',new THREE.BufferAttribute(colors,3));
    const log=new THREE.Mesh(geo,materials.wood);log.position.set(x,y+r*.64,z);log.rotation.set(Math.PI/2,0,a);log.castShadow=true;log.receiveShadow=true;scene.add(log);
    const tip=new THREE.Mesh(new THREE.CircleGeometry(r*.69,18),new THREE.MeshStandardMaterial({color:'#706447',roughness:1}));tip.position.copy(V(0,len*.5+.008,0).applyQuaternion(log.quaternion).add(log.position));tip.quaternion.setFromUnitVectors(V(0,0,1),V(0,1,0).applyQuaternion(log.quaternion));scene.add(tip);
  }
  const vineMat=new THREE.MeshStandardMaterial({color:'#5b6043',roughness:1});
  for(let i=0;i<44;i++){
    const t=trees[i<6?i:Math.floor(range(0,trees.length))],y=t.y,h=range(9,18);
    if(Math.abs(t.x)>55)continue;
    const points=[V(t.x+.6,y+h,t.z),V(t.x+1.2,y+h*.55,t.z+.6),V(t.x+1.4,y+2.1,t.z+.8),V(t.x+2.4,y+2.9,t.z+1.6),V(t.x+3.2,y+h*.72,t.z+2)];
    const vine=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),30,.035,5,false),vineMat);scene.add(vine);
  }
  // Small contacts keep rooted objects from looking as if they float over the soil.
  const shadowGeo=new THREE.PlaneGeometry(1,1,5,5);shadowGeo.rotateX(-Math.PI/2);
  const shadowMat=new THREE.ShaderMaterial({vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.0);}`,fragmentShader:`varying vec2 vUv;void main(){float a=pow(max(0.0,1.0-length(vUv-.5)*2.0),3.0)*.22;gl_FragColor=vec4(.025,.035,.018,a);}`,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
  const contacts=new THREE.InstancedMesh(shadowGeo,shadowMat,trees.length);
  trees.forEach((t,i)=>{dummy.position.set(t.x,t.y+.11,t.z);dummy.rotation.set(0,t.angle,0);dummy.scale.set(t.scale*4,1,t.scale*4);dummy.updateMatrix();contacts.setMatrixAt(i,dummy.matrix);});scene.add(contacts);

  let lastX=1e6,lastZ=1e6,lastYaw=1e6,lastPitch=1e6,quality=1;
  const frustum=new THREE.Frustum(),viewProjection=new THREE.Matrix4();
  function update(camera,force=false){
    if(!force&&(camera.position.x-lastX)**2+(camera.position.z-lastZ)**2<2.25&&Math.abs(camera.rotation.y-lastYaw)<.15&&Math.abs(camera.rotation.x-lastPitch)<.15)return false;
    lastX=camera.position.x;lastZ=camera.position.z;lastYaw=camera.rotation.y;lastPitch=camera.rotation.x;
    camera.updateMatrixWorld();frustum.setFromProjectionMatrix(viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    for(const b of batchTrees)b.count=0;
    let active=0;
    for(const t of trees){
      const distance=Math.hypot(t.x-lastX,t.z-lastZ);
      if(distance>(mobile?132:162))continue;
      if(distance>65&&!frustum.intersectsSphere(t.bounds))continue;
      const lod=distance<(mobile?18:24)*quality?0:distance<(mobile?48:60)*quality?1:2;
      const b=batchTrees[t.variant*3+lod];if(b.count>=800)continue;
      b.wood.setMatrixAt(b.count,t.matrix);b.leaves.setMatrixAt(b.count,t.matrix);b.count++;active++;
    }
    for(const b of batchTrees){for(const m of [b.wood,b.leaves]){m.count=b.count;m.visible=b.count>0;m.instanceMatrix.needsUpdate=true;}}
    for(const c of covers){
      let n=0;const radius=c.distance*quality,r2=radius*radius;
      for(let i=0;i<c.data.length;i+=4){
        const x=c.data[i],z=c.data[i+1],dx=x-lastX,dz=z-lastZ,d2=dx*dx+dz*dz;
        if(d2>r2)continue;
        const fade=1-THREE.MathUtils.smoothstep(Math.sqrt(d2),radius*.8,radius);
        const s=c.data[i+2]*fade;
        dummy.position.set(x,height(x,z),z);dummy.rotation.set(0,c.data[i+3],0);dummy.scale.set(s,s*c.scaleY,s);dummy.updateMatrix();c.mesh.setMatrixAt(n++,dummy.matrix);
        if(n>=c.capacity)break;
      }
      c.mesh.count=n;c.mesh.instanceMatrix.needsUpdate=true;
    }
    stats.activeTrees=active;return true;
  }
  return {trees,obstacles,stats,update,setQuality(v){quality=v;lastX=1e6;}};
}
