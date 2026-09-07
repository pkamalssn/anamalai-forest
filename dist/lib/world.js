import * as THREE from '../vendor/three.module.js';
import {random,pathX,height,TREE_VARIANTS,treeGeometry,fernGeometry,grassGeometry,shrubGeometry,litterGeometry,lianaGeometry,generateTreePlacements} from './geometry.js';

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

  // Understory populations are fixed for the whole world. Only nearby groundcover is drawn.
  function population(total,spread,scaleMin,scaleMax,pathClear,patchy=false,edgeBias=0){
    const out=[];
    for(let i=0;i<total*5&&out.length/4<total;i++){
      const x=range(-spread,spread),z=range(-spread,spread);
      const fromTrail=Math.abs(x-pathX(z));
      if(x*x+z*z>spread*spread||fromTrail<pathClear)continue;
      if(patchy&&rng()>(.18+.78*Math.pow(.5+.5*Math.sin(x*.16+Math.cos(z*.11)*2)*Math.sin(z*.18),2)))continue;
      // Plants crowd the trail edges where light reaches the floor.
      if(edgeBias&&fromTrail>7&&rng()<edgeBias)continue;
      out.push(x,z,range(scaleMin,scaleMax),range(0,Math.PI*2));
    }
    return new Float32Array(out);
  }
  const ferns=population(26000,156,.55,1.3,1.6,true,.45);
  const grass=population(60000,156,.5,1.1,1.3,true);
  const shrubSets=[population(4200,151,.7,1.5,2.0,true,.4),population(3600,151,.7,1.4,2.2,true,.35),population(3200,151,.7,1.5,2.1,true,.35)];
  const litter=population(90000,153,.8,1.8,.1);
  stats.fernPlacements=ferns.length/4;stats.grassClumps=grass.length/4;stats.grassBlades=stats.grassClumps*9;stats.shrubs=shrubSets.reduce((n,d)=>n+d.length/4,0);
  const covers=[];
  function cover(data,geometry,material,distance,capacity,scaleY=1,shadow=false){
    const mesh=new THREE.InstancedMesh(geometry,material,capacity);mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.frustumCulled=false;mesh.count=0;mesh.receiveShadow=true;mesh.castShadow=shadow;scene.add(mesh);
    if(material===materials.leaves&&materials.leafDepth)mesh.customDepthMaterial=materials.leafDepth;
    covers.push({data,mesh,distance,capacity,scaleY});return mesh;
  }
  cover(ferns,fernGeometry(mobile?0:1),materials.fern,mobile?24:32,2600);
  cover(grass,grassGeometry(9),materials.grass,mobile?22:30,7000);
  shrubSets.forEach((data,variant)=>{
    const shrub=shrubGeometry(variant);
    cover(data,shrub.leaves,materials.leaves,mobile?42:58,1500,1,true);
    cover(data,shrub.wood,materials.wood,mobile?42:58,1500);
  });
  cover(litter,litterGeometry(),materials.litter,mobile?20:28,7000);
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

  // Placed plants carry a full transform: epiphytic ferns on trunks and logs.
  const placed=[];
  function place(list,x,y,z,rotation,scale){dummy.position.set(x,y,z);dummy.rotation.set(...rotation);dummy.scale.set(scale,scale,scale);dummy.updateMatrix();list.push({x,z,matrix:dummy.matrix.clone()});}
  const epiphytes=[];
  for(const t of trees){
    if(Math.abs(t.x)>80||Math.abs(t.z)>150||t.archetype==='understory'||rng()<.45)continue;
    const trunkRadius=t.r*.62,count=1+Math.floor(rng()*3);
    for(let i=0;i<count;i++){
      const a=range(0,Math.PI*2),h=range(1.8,9)*t.scale;
      place(epiphytes,t.x+Math.cos(a)*trunkRadius*.92,t.y+h,t.z+Math.sin(a)*trunkRadius*.92,[Math.sin(a)*.9,-a,Math.cos(a)*-.9],range(.35,.75));
    }
    // Moss cushions and a fern at the foot of big trees.
    if(t.archetype!=='understory'&&rng()<.6){const a=range(0,Math.PI*2);place(epiphytes,t.x+Math.cos(a)*(t.r*.9),t.y+.05,t.z+Math.sin(a)*(t.r*.9),[0,a,0],range(.6,1.1));}
  }

  // Fallen trunks use the same bark texel scale as standing wood.
  for(const [x,z,a,len,r] of [[-5,14,.35,8,.38],[6,-18,-.58,9,.47],[-7,-42,.7,6,.32],[8,43,-.4,7,.4],[-9,58,1.1,7.5,.42],[7,-66,.2,6.5,.36],[-6,84,-.9,8,.44],[9,-92,.5,5.5,.3],[-5,-8,-1.2,5,.28]]){
    const y=height(x,z);const geo=new THREE.CylinderGeometry(r*.68,r,len,14,8);const uv=geo.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*Math.max(1,Math.round(r*6.28)),uv.getY(i)*len);
    // Vertex colour darkens the mossy upper side. The bark shader adds moss by height too.
    const pos=geo.attributes.position,colors=new Float32Array(pos.count*3);
    for(let i=0;i<pos.count;i++){const up=Math.max(0,Math.cos(a)*pos.getX(i)/r);const m=1-.25*up;colors[i*3]=m*.92;colors[i*3+1]=m;colors[i*3+2]=m*.85;}
    geo.setAttribute('color',new THREE.BufferAttribute(colors,3));
    const log=new THREE.Mesh(geo,materials.wood);log.position.set(x,y+r*.64,z);log.rotation.set(Math.PI/2,0,a);log.castShadow=true;log.receiveShadow=true;scene.add(log);
    const tip=new THREE.Mesh(new THREE.CircleGeometry(r*.69,18),new THREE.MeshStandardMaterial({color:'#4d4331',roughness:1}));tip.position.copy(V(0,len*.5+.008,0).applyQuaternion(log.quaternion).add(log.position));tip.quaternion.setFromUnitVectors(V(0,0,1),V(0,1,0).applyQuaternion(log.quaternion));scene.add(tip);
    obstacles.push({x,z,r:len*.35});
    for(let i=0;i<3;i++){const t=range(-.4,.4);const px=x+Math.sin(a)*len*t,pz=z+Math.cos(a)*len*t;place(epiphytes,px,y+r*1.55,pz,[0,range(0,6.28),0],range(.35,.6));}
  }
  const epiphyteMesh=new THREE.InstancedMesh(fernGeometry(mobile?0:1,1),materials.fern,700);
  epiphyteMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);epiphyteMesh.frustumCulled=false;epiphyteMesh.count=0;epiphyteMesh.receiveShadow=true;scene.add(epiphyteMesh);
  placed.push({list:epiphytes,mesh:epiphyteMesh,distance:mobile?26:36,capacity:700});

  // Lianas: thick twisted ropes between crowns, dropping to the ground, or wound around trunks.
  const lianaLists=[[],[],[]],lianaMeshes=[];
  const bigTrees=trees.filter(t=>t.archetype!=='understory'&&Math.abs(t.x)<75&&Math.abs(t.z)<150);
  for(let i=0;i<150;i++){
    const t=bigTrees[Math.floor(range(0,bigTrees.length))],kind=Math.floor(range(0,3));
    if(kind===0){
      let best=null,bestD=1e9;
      for(const o of bigTrees){if(o===t)continue;const d=Math.hypot(o.x-t.x,o.z-t.z);if(d>4&&d<14&&d<bestD){best=o;bestD=d;}}
      if(!best)continue;
      const h=range(7,15)*Math.min(t.scale,best.scale);
      dummy.position.set(t.x,t.y+h,t.z);dummy.rotation.set(0,Math.atan2(-(best.z-t.z),best.x-t.x),0);dummy.scale.set(bestD,range(.7,1.4)*bestD*.5,1);dummy.updateMatrix();
      lianaLists[0].push({x:(t.x+best.x)/2,z:(t.z+best.z)/2,matrix:dummy.matrix.clone()});
    }else if(kind===1){
      const a=range(0,Math.PI*2),d=t.r*range(1.2,3),h=range(6,16)*t.scale;
      dummy.position.set(t.x+Math.cos(a)*d,t.y,t.z+Math.sin(a)*d);dummy.rotation.set(0,a,0);dummy.scale.set(range(.8,1.5),h,range(.8,1.5));dummy.updateMatrix();
      lianaLists[1].push({x:t.x,z:t.z,matrix:dummy.matrix.clone()});
    }else{
      const trunk=t.r*.66,h=range(5,12)*t.scale;
      dummy.position.set(t.x,t.y+.2,t.z);dummy.rotation.set(0,range(0,6.28),0);dummy.scale.set(trunk*1.08,h,trunk*1.08);dummy.updateMatrix();
      lianaLists[2].push({x:t.x,z:t.z,matrix:dummy.matrix.clone()});
    }
  }
  const lianaMat=materials.wood.clone();lianaMat.color.set('#5a5041');lianaMat.onBeforeCompile=materials.wood.onBeforeCompile;lianaMat.customProgramCacheKey=materials.wood.customProgramCacheKey;
  lianaLists.forEach((list,kind)=>{
    const mesh=new THREE.InstancedMesh(lianaGeometry(kind,kind*3),lianaMat,120);mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.frustumCulled=false;mesh.count=0;mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);
    placed.push({list,mesh,distance:mobile?50:70,capacity:120});lianaMeshes.push(mesh);
  });
  stats.lianas=lianaLists.reduce((n,l)=>n+l.length,0);stats.epiphytes=epiphytes.length;

  // Small contacts keep rooted objects from looking as if they float over the soil.
  const shadowGeo=new THREE.PlaneGeometry(1,1,5,5);shadowGeo.rotateX(-Math.PI/2);
  const shadowMat=new THREE.ShaderMaterial({vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.0);}`,fragmentShader:`varying vec2 vUv;void main(){float a=pow(max(0.0,1.0-length(vUv-.5)*2.0),3.0)*.22;gl_FragColor=vec4(.025,.035,.018,a);}`,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
  const contacts=new THREE.InstancedMesh(shadowGeo,shadowMat,trees.length);
  trees.forEach((t,i)=>{dummy.position.set(t.x,t.y+.11,t.z);dummy.rotation.set(0,t.angle,0);dummy.scale.set(t.r*6,1,t.r*6);dummy.updateMatrix();contacts.setMatrixAt(i,dummy.matrix);});scene.add(contacts);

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
    for(const p of placed){
      let n=0;const r2=(p.distance*quality)**2;
      for(const item of p.list){
        const dx=item.x-lastX,dz=item.z-lastZ;if(dx*dx+dz*dz>r2)continue;
        p.mesh.setMatrixAt(n++,item.matrix);if(n>=p.capacity)break;
      }
      p.mesh.count=n;p.mesh.visible=n>0;p.mesh.instanceMatrix.needsUpdate=true;
    }
    stats.activeTrees=active;return true;
  }
  return {trees,obstacles,stats,update,setQuality(v){quality=v;lastX=1e6;}};
}
