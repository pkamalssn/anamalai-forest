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
  tube(points,radii,sides=8,segments=12,moss=0,uvScale=1){
    const curve=new THREE.CatmullRomCurve3(points);const frames=curve.computeFrenetFrames(segments,false);const base=this.p.length/3;
    // Bark tiles once per metre around and along the tube so the texture never shears.
    const around=Math.max(1,Math.round(Math.PI*2*radii[0]*uvScale));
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
        this.vertex(v.toArray(),normal.toArray(),[k/sides*around,distance*uvScale],[shade*.96,shade,shade*.9]);
        if(j<segments&&k<sides){const b=base+j*(sides+1)+k;this.tri(b,b+sides+1,b+1);this.tri(b+1,b+sides+1,b+sides+2);}
      }
    }
  }
  leaf(position,rotation,length,width,detail=2,tint=[1,1,1],leaflet=0){
    const segments=detail===2?3:2;
    const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation));
    const b=this.p.length/3;
    const normal=new THREE.Vector3(0,1,0).applyQuaternion(q);
    const L=LEAFLETS[leaflet%LEAFLETS.length];
    // UVs run from the leaflet base to its tip through the leaf photograph, with a perpendicular half width.
    const leafUV=(side,t)=>[(L.base[0]+(L.tip[0]-L.base[0])*t+L.perp[0]*side)/1024,1-(L.base[1]+(L.tip[1]-L.base[1])*t+L.perp[1]*side)/1024];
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
  // A whole compound leaf from the atlas on a slightly folded card. Cheap foliage for distant detail levels.
  card(position,rotation,size,tint=[1,1,1],cluster=0){
    const C=CLUSTERS[cluster%CLUSTERS.length];
    const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation));
    const b=this.p.length/3;
    const w=size,hh=size*(C.rect[3]-C.rect[1])/(C.rect[2]-C.rect[0]);
    for(let j=0;j<3;j++){
      const t=j/2;
      for(let k=0;k<3;k++){
        const sdx=k-1;
        const p=new THREE.Vector3(sdx*w*.5,Math.abs(sdx)*-.06*w-Math.abs(t-.5)*.08*w,(t-.5)*hh).applyQuaternion(q).add(position);
        const n=new THREE.Vector3(sdx*.2,1,(t-.5)*.2).normalize().applyQuaternion(q);
        this.vertex(p.toArray(),n.toArray(),[(C.rect[0]+(k/2)*(C.rect[2]-C.rect[0]))/1024,1-(C.rect[1]+t*(C.rect[3]-C.rect[1]))/1024],tint);
      }
      if(j<2){const o=b+j*3;this.tri(o,o+3,o+1);this.tri(o+1,o+3,o+4);this.tri(o+1,o+4,o+2);this.tri(o+2,o+4,o+5);}
    }
  }
}
// Leaflet cut-outs in the 1024 px leaf atlas: base and tip along the midrib, perp is the half width direction.
const leafletDef=(bx,by,tx,ty,hw)=>{const dx=tx-bx,dy=ty-by,l=Math.hypot(dx,dy);return {base:[bx,by],tip:[tx,ty],perp:[-dy/l*hw,dx/l*hw]};};
export const LEAFLETS=[
  leafletDef(294,391,205,48,59),leafletDef(305,385,465,160,55),leafletDef(290,392,50,400,45),leafletDef(310,395,465,430,40),leafletDef(300,400,335,545,36),
  leafletDef(755,318,625,45,52),leafletDef(765,318,890,95,50),leafletDef(750,325,505,350,45),leafletDef(770,325,910,380,40),leafletDef(762,330,745,470,34),
  leafletDef(295,830,195,470,55),leafletDef(305,830,470,590,55),leafletDef(290,838,25,855,45),leafletDef(310,840,470,880,40),leafletDef(300,845,330,1000,36)
];
// Whole compound leaves as axis aligned atlas rectangles [x0,y0,x1,y1]. The bottom right cluster overlaps a white artifact and is not used.
export const CLUSTERS=[{rect:[45,40,475,555]},{rect:[500,40,915,475]},{rect:[20,465,480,1005]}];
const V=(x,y,z)=>new THREE.Vector3(x,y,z);

export const TREE_VARIANTS=12;
// Three archetypes of a wet evergreen forest. Variants 0 to 3 are emergents, 4 to 7 canopy trees, 8 to 11 understory trees.
export const ARCHETYPES=[
  {name:'emergent',height:34,radius:.85,lean:1.1,crownStart:.58,boughs:11,reach:7.8,rise:3.4,boughRadius:.3,subs:3,twigs:4,leaves:24,leafLength:.5,leafDetail:1,fins:6,finHeight:1.9,finLength:3.4,share:.2,scale:[.85,1.15]},
  {name:'canopy',height:22,radius:.46,lean:2.3,crownStart:.4,boughs:10,reach:6.4,rise:2.4,boughRadius:.34,subs:3,twigs:4,leaves:24,leafLength:.5,leafDetail:1,fins:5,finHeight:.9,finLength:1.9,share:.6,scale:[.8,1.2]},
  {name:'understory',height:8.5,radius:.13,lean:1.3,crownStart:.3,boughs:8,reach:2.7,rise:1.1,boughRadius:.3,subs:2,twigs:3,leaves:14,leafLength:.7,leafDetail:2,fins:0,finHeight:0,finLength:0,share:.2,scale:[.7,1.3]}
];
export const archetypeOf=variant=>ARCHETYPES[variant<4?0:variant<8?1:2];

export function treeGeometry(variant,lod=0){
  const arch=archetypeOf(variant);
  const rng=random(7851+variant*397),roots=random(933+variant);
  const r=(a,b)=>a+rng()*(b-a);
  const wood=new GeometryBuilder(),foliage=new GeometryBuilder();
  const h=arch.height*r(.92,1.08),radius=arch.radius*r(.9,1.1);
  const bend=r(-1,1)*arch.lean,bendZ=r(-1,1)*arch.lean;
  const sides=lod===0?18:lod===1?9:6,segments=lod===0?20:lod===1?10:6;
  const trunkCurve=new THREE.CatmullRomCurve3([V(0,0,0),V(bend*.15,h*.25,bendZ*.2),V(bend*.6,h*.6,bendZ*.55),V(bend,h,bendZ)]);
  wood.tube(trunkCurve.points,[radius*1.4,radius*.95,radius*.55,radius*.1],sides,segments,.16);
  // Root randomness is separate so every detail level keeps the same crown.
  const rootCount=arch.fins||7;
  for(let j=0;j<rootCount;j++){
    const a=j/rootCount*Math.PI*2+(roots()-.5)*.5,length=(1.1+roots()*1.6)*(1+radius);
    const pts=[V(Math.cos(a)*radius*.4,.9+roots()*radius*2,Math.sin(a)*radius*.4),V(Math.cos(a)*radius*1.1,.35,Math.sin(a)*radius*1.1),V(Math.cos(a)*length*.6,.12,Math.sin(a)*length*.6),V(Math.cos(a)*length,.005,Math.sin(a)*length)];
    if(lod<2)wood.tube(pts,[radius*.3,radius*.36,radius*.12,.01],lod===0?8:5,lod===0?9:5,.2);
    if(arch.fins&&lod<2){
      const fa=a+Math.PI/rootCount,fh=arch.finHeight*(.7+roots()*.6),fl=arch.finLength*(.75+roots()*.6);
      fin(wood,fa,radius*1.25,fh,fl,lod===0?7:4);
    }
  }
  const anchors=[];
  const crownPoint=t=>trunkCurve.getPoint(Math.min(1,t));
  for(let b=0;b<arch.boughs;b++){
    const f=b/arch.boughs;
    const level=arch.crownStart+(1-arch.crownStart)*Math.pow(f,.85)*.96;
    const a=b*2.399+r(-.45,.45);
    // Dome crowns: the highest boughs are shorter and steeper.
    const reach=arch.reach*r(.72,1.12)*(1-.5*f*f),rise=arch.rise*r(.6,1.3)*(1+.9*f);
    const start=crownPoint(level);
    const elbow=start.clone().add(V(Math.cos(a)*reach*.45,rise*.4,Math.sin(a)*reach*.45));
    const tip=start.clone().add(V(Math.cos(a)*reach,rise,Math.sin(a)*reach));
    const boughRadius=radius*arch.boughRadius*(1.05-level*.35);
    wood.tube([start,elbow,tip],[boughRadius,boughRadius*.62,boughRadius*.22],lod===0?9:5,lod===0?10:5,.05);
    for(let sIndex=0;sIndex<arch.subs;sIndex++){
      const along=r(.42,.95),origin=elbow.clone().lerp(tip,along).lerp(start,along<.5?.2:0);
      const sa=a+r(-1.15,1.15),sl=reach*r(.35,.55);
      const subEnd=origin.clone().add(V(Math.cos(sa)*sl,r(.4,1.6)+rise*.25,Math.sin(sa)*sl));
      if(lod<2)wood.tube([origin,origin.clone().lerp(subEnd,.5).add(V(0,.25,0)),subEnd],[boughRadius*.45,boughRadius*.3,.015],lod===0?6:4,lod===0?6:4);
      // Leaves also sprout along the branch itself, not only at twig ends.
      for(let i=0;i<8;i++){
        const p=origin.clone().lerp(subEnd,.25+rng()*.75).add(V(r(-.25,.25),r(-.1,.3),r(-.25,.25)));
        const rotation=[r(-.9,.3),r(0,Math.PI*2),r(-.6,.6)],leafLength=arch.leafLength*r(.8,1.2),width=leafLength*r(.4,.56),brightness=r(.8,1.1),leaflet=Math.floor(rng()*LEAFLETS.length);
        if(lod===0)foliage.leaf(p,rotation,leafLength,width,arch.leafDetail,[brightness*.92,brightness,brightness*.82],leaflet);
      }
      for(let t=0;t<arch.twigs;t++){
        const ta=sa+r(-1.35,1.35),tl=r(.7,1.5)*(1+reach*.04);
        const twigStart=origin.clone().lerp(subEnd,r(.35,1));
        const twigEnd=twigStart.clone().add(V(Math.cos(ta)*tl,r(-.15,.9),Math.sin(ta)*tl));
        anchors.push(twigEnd.toArray());
        if(lod===0)wood.tube([twigStart,twigStart.clone().lerp(twigEnd,.55).add(V(0,.12,0)),twigEnd],[.022,.013,.003],4,4);
        // Every detail level consumes the same random sequence so crowns match between levels.
        const cluster=Math.floor(rng()*3),spray=r(.2,.34)*(1+arch.leafLength);
        for(let i=0;i<arch.leaves;i++){
          const u=rng()*Math.PI*2,d=Math.sqrt(rng())*spray,y=r(-.12,.28);
          const p=twigEnd.clone().add(V(Math.cos(u)*d,y,Math.sin(u)*d)).lerp(twigStart,rng()*.25);
          const rotation=[r(-.9,.35),Math.PI/2-u+r(-.5,.5),r(-.6,.6)];
          const leafLength=arch.leafLength*r(.75,1.25),width=leafLength*r(.4,.56),brightness=r(.8,1.12),leaflet=Math.floor(rng()*LEAFLETS.length);
          const tint=[brightness*.92,brightness,brightness*.82];
          if(lod===0)foliage.leaf(p,rotation,leafLength,width,arch.leafDetail,tint,leaflet);
          else if(lod===1&&i%3===0)foliage.leaf(p,rotation,leafLength*1.5,width*1.5,1,tint,leaflet);
        }
        const cardRotation=[r(-1.1,.2),r(0,Math.PI*2),r(-.5,.5)],cardSize=spray*r(2.1,2.7),cardTint=r(.82,1.05);
        if(lod===1)foliage.card(twigEnd.clone().add(V(0,.12,0)),cardRotation,cardSize,[cardTint*.92,cardTint,cardTint*.82],cluster);
        if(lod===2){
          foliage.card(twigEnd.clone().add(V(0,.1,0)),cardRotation,cardSize*1.35,[cardTint*.92,cardTint,cardTint*.82],cluster);
          foliage.card(twigEnd.clone().add(V(.2,.5,-.1)),[cardRotation[0]-.5,cardRotation[1]+1.7,cardRotation[2]],cardSize*1.2,[cardTint*.9,cardTint*.97,cardTint*.8],(cluster+1)%3);
        }
      }
    }
  }
  return {wood:wood.geometry(),leaves:foliage.geometry(),height:h,radius,anchors,archetype:arch.name};
}

// A buttress fin: a thin curved wedge from the trunk down to the ground, typical of large wet forest trees.
function fin(builder,angle,innerRadius,finHeight,finLength,steps){
  const dirX=Math.cos(angle),dirZ=Math.sin(angle),px=-dirZ,pz=dirX;
  const base=builder.p.length/3;
  for(let i=0;i<=steps;i++){
    const t=i/steps,d=innerRadius*.8+(finLength-innerRadius*.8)*t,y=finHeight*Math.pow(1-t,2.1)+.02;
    const thick=.06*(1-t)+.012,x=dirX*d,z=dirZ*d;
    const moss=1-.22*(1-t)*.6;
    for(const side of [-1,1]){
      builder.vertex([x+px*thick*side,y,z+pz*thick*side],[px*side,.25,pz*side],[d+side*thick,y],[moss*.95,moss,moss*.88]);
      builder.vertex([x+px*thick*side,-.05,z+pz*thick*side],[px*side,0,pz*side],[d,0],[moss*.9,moss*.96,moss*.84]);
    }
    if(i<steps){
      const o=base+i*4;
      builder.tri(o,o+4,o+1);builder.tri(o+1,o+4,o+5);
      builder.tri(o+2,o+3,o+6);builder.tri(o+3,o+7,o+6);
      builder.tri(o,o+2,o+4);builder.tri(o+2,o+6,o+4);
    }
  }
}

export function fernGeometry(detail=1){
  const g=new GeometryBuilder(),rng=random(117);const fronds=detail?9:6;
  for(let f=0;f<fronds;f++){
    const a=f/fronds*Math.PI*2+rng()*.35,length=.65+rng()*.5;
    const arch=.43+rng()*.19;
    const point=t=>V(Math.cos(a)*t*length,.08+Math.sin(t*Math.PI*.83)*arch,Math.sin(a)*t*length);
    if(detail)g.tube([point(0),point(.4),point(.7),point(1)],[.009,.008,.004,.001],3,7);
    const pairs=detail?17:10;
    for(let j=1;j<=pairs;j++){
      const t=j/(pairs+1),p=point(t),leafLength=(.035+.19*Math.sin(t*Math.PI))*(1-t*.32);
      for(const side of [-1,1])g.leaf(p,[.07,a+side*1.04,side*.18],leafLength,leafLength*.29,1,[.84+rng()*.12,.9+rng()*.1,.72+rng()*.12]);
    }
  }
  return g.geometry();
}

export function grassGeometry(blades=9){
  const rng=random(818),g=new GeometryBuilder();
  for(let i=0;i<blades;i++){
    const a=rng()*Math.PI*2,len=.12+rng()*.36,bend=.08+rng()*.2,wide=.009+rng()*.016;
    const x=(rng()-.5)*.17,z=(rng()-.5)*.17,base=g.p.length/3;
    for(let j=0;j<=3;j++){
      const t=j/3,cx=x+Math.cos(a)*bend*t*t,cz=z+Math.sin(a)*bend*t*t,y=len*t;
      const w=wide*(1-t);
      for(const s of [-1,1])g.vertex([cx+Math.sin(a)*w*s,y,cz-Math.cos(a)*w*s],[Math.cos(a)*.24,.94,Math.sin(a)*.24],[(s+1)/2,t],[.53+t*.2,.65+t*.25,.35+t*.15]);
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
    const arch=archetypeOf(variant);
    const tree={x,z,y:height(x,z)-.06,scale,variant,angle,r:Math.max(.3,arch.radius*scale*1.5+(arch.fins?.35:0)),archetype:arch.name};
    const m=new THREE.Matrix4().compose(V(x,tree.y,z),new THREE.Quaternion().setFromAxisAngle(V(0,1,0),angle),V(scale,scale*(.92+rng()*.16),scale));tree.matrix=m;trees.push(tree);
    const key=`${Math.floor(x/cell)},${Math.floor(z/cell)}`;if(!grid.has(key))grid.set(key,[]);grid.get(key).push(tree);
  };
  for(const [x,z,s,v] of [[-3.9,23,.94,3],[6.4,15,.96,7],[-4.7,7,1.04,6],[5,-5,.9,4],[-6,-19,1.06,11],[5.8,-32,.95,9]])add(x,z,s,v,rng()*6.28);
  for(let i=0;trees.length<count&&i<count*80;i++){
    const x=(rng()-.5)*320,z=(rng()-.5)*320;
    if(Math.hypot(x,z)>158||Math.abs(x-pathX(z))<2.15)continue;
    const pick=rng(),archIndex=pick<ARCHETYPES[0].share?0:pick<ARCHETYPES[0].share+ARCHETYPES[1].share?1:2,arch=ARCHETYPES[archIndex];
    const variant=archIndex*4+Math.floor(rng()*4),scale=arch.scale[0]+rng()*(arch.scale[1]-arch.scale[0]);
    // Big trunks need more room than saplings.
    const minDistance=2.5+arch.radius*scale*3.2;
    const gx=Math.floor(x/cell),gz=Math.floor(z/cell);let clear=true;
    for(let a=-2;a<=2&&clear;a++)for(let b=-2;b<=2&&clear;b++)for(const t of grid.get(`${gx+a},${gz+b}`)||[]){
      const need=Math.max(minDistance,2.5+archetypeOf(t.variant).radius*t.scale*3.2);
      if((x-t.x)**2+(z-t.z)**2<need*need){clear=false;break;}
    }
    if(clear)add(x,z,scale,variant,rng()*Math.PI*2);
  }
  return trees;
}
