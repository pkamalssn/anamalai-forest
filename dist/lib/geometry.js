import * as THREE from '../vendor/three.module.js';

export function random(seed=120987) {
  return () => {seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
}
export const pathX=z=>Math.sin(z*.046)*4.2+Math.sin(z*.126)*1.3;
export function height(x,z) {
  const off=Math.abs(x-pathX(z));
  const rise=THREE.MathUtils.smoothstep(off,1,17);
  return .7*Math.sin(z*.042)+.22*Math.cos(z*.13)+rise*(1.1*Math.sin(x*.085+z*.032)+.65*Math.cos(x*.18-z*.062)+1.2)+.065*Math.sin(x*1.8+z*.7)*rise;
}

class GeometryBuilder {
  constructor(){this.p=[];this.n=[];this.u=[];this.c=[];this.i=[];}
  vertex(p,n,u,c=[1,1,1]){const i=this.p.length/3;this.p.push(...p);this.n.push(...n);this.u.push(...u);this.c.push(...c);return i;}
  tri(a,b,c){this.i.push(a,b,c);}
  geometry(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(this.u,2));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));g.setIndex(this.i);g.computeBoundingSphere();return g;}
  tube(points,radii,sides=8,segments=12,moss=0){
    const curve=new THREE.CatmullRomCurve3(points);const frames=curve.computeFrenetFrames(segments,false);const base=this.p.length/3;
    let distance=0,previous=null;
    for(let j=0;j<=segments;j++){
      const t=j/segments,p=curve.getPointAt(t);if(previous)distance+=p.distanceTo(previous);previous=p;
      const ri=t*(radii.length-1),a=Math.min(radii.length-2,Math.floor(ri)),radius=THREE.MathUtils.lerp(radii[a],radii[a+1],ri-a);
      for(let k=0;k<=sides;k++){
        const theta=k/sides*Math.PI*2;
        const normal=frames.normals[j].clone().multiplyScalar(Math.cos(theta)).addScaledVector(frames.binormals[j],Math.sin(theta));
        const wobble=1+.09*Math.sin(theta*5+t*9)+.035*Math.cos(theta*9-t*5);
        const v=p.clone().addScaledVector(normal,radius*wobble);
        const shade=1-THREE.MathUtils.clamp((1-p.y/3)*moss,0,.25);
        this.vertex(v.toArray(),normal.toArray(),[k/sides*Math.max(.6,radii[0]*5.3),distance/2.5],[shade*.96,shade,shade*.9]);
        if(j<segments&&k<sides){const b=base+j*(sides+1)+k;this.tri(b,b+sides+1,b+1);this.tri(b+1,b+sides+1,b+sides+2);}
      }
    }
  }
  leaf(position,rotation,length,width,detail=2,tint=[1,1,1]){
    const segments=detail===2?3:2;
    const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation));
    const b=this.p.length/3;
    const normal=new THREE.Vector3(0,1,0).applyQuaternion(q);
    const leafUV=(side,t)=>[(286-78*t+side*54)/1024,1-(370-321*t-side*13)/1024];
    if(detail===0){
      for(const [side,t] of [[0,0],[-1,.53],[1,.53],[0,1]]){
        const p=new THREE.Vector3(side*width*.5,0,t*length-length*.44).applyQuaternion(q).add(position);
        this.vertex(p.toArray(),normal.toArray(),leafUV(side,t),tint);
      }
      this.tri(b,b+1,b+2);this.tri(b+1,b+3,b+2);return;
    }
    // Curved, folded lamina. UVs run lengthwise through the leaf photograph.
    for(let j=0;j<=segments;j++){
      const t=j/segments;
      const breadth=Math.pow(Math.sin(t*Math.PI),.72)*(.94+.06*Math.cos(t*19));
      for(let k=0;k<3;k++){
        const side=k-1;
        const p=new THREE.Vector3(side*width*breadth*.5,Math.sin(t*Math.PI)*length*.11-Math.abs(side)*width*.08,t*length-length*.44).applyQuaternion(q).add(position);
        const n=new THREE.Vector3(side*.15,1,-Math.cos(t*Math.PI)*.14).normalize().applyQuaternion(q);
        this.vertex(p.toArray(),n.toArray(),leafUV(side,t),tint);
      }
      if(j<segments){const o=b+j*3;this.tri(o,o+3,o+1);this.tri(o+1,o+3,o+4);this.tri(o+1,o+4,o+2);this.tri(o+2,o+4,o+5);}
    }
  }
}
const V=(x,y,z)=>new THREE.Vector3(x,y,z);

export function treeGeometry(variant,lod=0){
  const rng=random(7851+variant*397);const r=(a,b)=>a+rng()*(b-a);
  const wood=new GeometryBuilder(),foliage=new GeometryBuilder();
  const h=r(20,29),radius=r(.38,.68),bend=r(-1.7,1.7),bendZ=r(-1.2,1.2);
  const sides=lod===0?12:lod===1?8:5,segments=lod===0?14:lod===1?9:5;
  const trunk=[V(0,0,0),V(bend*.1,h*.2,bendZ*.08),V(bend*.5,h*.57,bendZ*.5),V(bend,h,bendZ)];
  wood.tube(trunk,[radius*1.45,radius,radius*.6,.075],sides,segments,.16);
  if(lod<2){
    for(let j=0;j<7;j++){
      const a=j/7*Math.PI*2+r(-.2,.2),length=r(1.7,3.4);
      const pts=[V(Math.cos(a)*radius*.4,r(1.6,2.8),Math.sin(a)*radius*.4),V(Math.cos(a)*radius*.9,.55,Math.sin(a)*radius*.9),V(Math.cos(a)*length*.6,.17,Math.sin(a)*length*.6),V(Math.cos(a)*length,.02,Math.sin(a)*length)];
      wood.tube(pts,[radius*.3,radius*.37,radius*.15,.015],lod===0?7:5,lod===0?9:5,.22);
    }
  }
  const leafTargets=[];
  for(let b=0;b<9;b++){
    const a=b*2.399+r(-.3,.3),level=.44+b*.05,reach=r(3.4,6.1)*(b>6?.8:1);
    const start=V(bend*level,h*level,bendZ*level);
    const mid=V(start.x+Math.cos(a)*reach*.42,start.y+r(1.1,2.9),start.z+Math.sin(a)*reach*.42);
    const tip=V(start.x+Math.cos(a)*reach,start.y+r(3.2,5.3),start.z+Math.sin(a)*reach);
    if(lod<2||b%2===0)wood.tube([start,mid,tip],[radius*(.34-(b/9)*.12),radius*.14,.022],lod===0?7:5,lod===0?9:4,.08);
    for(let t=0;t<5;t++){
      const angle=a+r(-1.4,1.4),length=r(1.2,2.8),end=tip.clone().add(V(Math.cos(angle)*length,r(-.7,1.35),Math.sin(angle)*length));
      if(lod===0)wood.tube([tip,tip.clone().lerp(end,.55).add(V(0,.14,0)),end],[.045,.026,.005],4,4);
      leafTargets.push({p:end,a:angle});
    }
  }
  for(const target of leafTargets){
    const count=lod===0?28:lod===1?13:5;
    for(let i=0;i<count;i++){
      const a=r(0,Math.PI*2),distance=Math.sqrt(rng())*(lod===0?1.35:1.55);
      const p=target.p.clone().add(V(Math.cos(a)*distance,r(-.7,.8),Math.sin(a)*distance));
      const s=lod===0?r(.27,.52):lod===1?r(.38,.72):r(.7,1.05);
      const brightness=r(.68,1.15);
      foliage.leaf(p,[r(-.7,.7),r(0,Math.PI*2),r(-.8,.8)],s,s*r(.35,.58),lod===0?2:lod===1?1:0,[brightness*.84,brightness,brightness*.72]);
    }
  }
  return {wood:wood.geometry(),leaves:foliage.geometry(),height:h,radius,leafCount:leafTargets.length*(lod===0?28:lod===1?13:5)};
}

export function fernGeometry(detail=1){
  const g=new GeometryBuilder(),rng=random(117);const fronds=detail?9:6;
  for(let f=0;f<fronds;f++){
    const a=f/fronds*Math.PI*2+rng()*.35,length=.65+rng()*.5;
    const point=t=>V(Math.cos(a)*t*length,.08+Math.sin(t*Math.PI*.79)*(.58+rng()*.025),Math.sin(a)*t*length);
    if(detail)g.tube([point(0),point(.4),point(.7),point(1)],[.009,.008,.004,.001],3,7);
    const pairs=detail?17:10;
    for(let j=1;j<=pairs;j++){
      const t=j/(pairs+1),p=point(t),leafLength=(.035+.19*Math.sin(t*Math.PI))*(1-t*.32);
      for(const side of [-1,1])g.leaf(p,[.07,a+side*1.04,side*.18],leafLength,leafLength*.21,0,[.7+rng()*.25,.85+rng()*.15,.52+rng()*.15]);
    }
  }
  return g.geometry();
}

export function grassGeometry(blades=9){
  const rng=random(818),g=new GeometryBuilder();
  for(let i=0;i<blades;i++){
    const a=rng()*Math.PI*2,len=.24+rng()*.53,bend=.1+rng()*.28,wide=.009+rng()*.018;
    const x=(rng()-.5)*.17,z=(rng()-.5)*.17,base=g.p.length/3;
    for(let j=0;j<=3;j++){
      const t=j/3,cx=x+Math.cos(a)*bend*t*t,cz=z+Math.sin(a)*bend*t*t,y=len*t;
      const w=wide*(1-t);
      for(const s of [-1,1])g.vertex([cx+Math.sin(a)*w*s,y,cz-Math.cos(a)*w*s],[Math.cos(a)*.45,.45,Math.sin(a)*.45],[(s+1)/2,t],[.44+t*.2,.52+t*.28,.28+t*.11]);
      if(j<3){const b=base+j*2;g.tri(b,b+2,b+1);g.tri(b+1,b+2,b+3);}
    }
  }
  return g.geometry();
}

export function shrubGeometry(variant=0){
  const rng=random(923+variant),g=new GeometryBuilder(),stem=new GeometryBuilder();
  const h=.6+rng()*1.4;
  stem.tube([V(0,0,0),V(.08,h*.5,.03),V(.04,h,.12)],[.019,.012,.004],4,5);
  for(let i=0;i<19;i++){
    const y=.15+i/19*h,a=i*2.39,l=.2+rng()*.32;
    const p=V(Math.cos(a)*l*.55,y,Math.sin(a)*l*.55);
    g.leaf(p,[-.2,a,.05],l*1.5,l*.6,2,[.68+rng()*.2,.85+rng()*.15,.52+rng()*.2]);
  }
  return {wood:stem.geometry(),leaves:g.geometry()};
}

export function litterGeometry(){
  const g=new GeometryBuilder(),rng=random(712);
  for(let i=0;i<5;i++)g.leaf(V((rng()-.5)*.45,.02+rng()*.02,(rng()-.5)*.45),[rng()*.25,rng()*Math.PI*2,rng()*.2],.09+rng()*.12,.055+rng()*.04,1,[.9,.83,.59]);
  return g.geometry();
}

export function generateTreePlacements(count=3808){
  const rng=random(487253),trees=[],grid=new Map();const cell=2.8;
  const add=(x,z,scale,variant,angle)=>{
    const tree={x,z,y:height(x,z)-.06,scale,variant,angle,r:.6*scale};
    const m=new THREE.Matrix4().compose(V(x,tree.y,z),new THREE.Quaternion().setFromAxisAngle(V(0,1,0),angle),V(scale,scale*(.92+rng()*.16),scale));tree.matrix=m;trees.push(tree);
    const key=`${Math.floor(x/cell)},${Math.floor(z/cell)}`;if(!grid.has(key))grid.set(key,[]);grid.get(key).push(tree);
  };
  for(const [x,z,s,v] of [[-3.5,23,1.2,2],[5.9,15,1.18,1],[-4.7,7,1.25,4],[5,-5,1.06,0],[-6,-19,1.3,3],[5.8,-32,1.15,5]])add(x,z,s,v,rng()*6.28);
  for(let i=0;trees.length<count&&i<count*80;i++){
    const x=(rng()-.5)*320,z=(rng()-.5)*320;
    if(Math.hypot(x,z)>158||Math.abs(x-pathX(z))<2.15)continue;
    const gx=Math.floor(x/cell),gz=Math.floor(z/cell);let clear=true;
    for(let a=-1;a<=1&&clear;a++)for(let b=-1;b<=1&&clear;b++)for(const t of grid.get(`${gx+a},${gz+b}`)||[])if((x-t.x)**2+(z-t.z)**2<7.5){clear=false;break;}
    if(clear)add(x,z,.66+rng()*.48,Math.floor(rng()*6),rng()*Math.PI*2);
  }
  return trees;
}
