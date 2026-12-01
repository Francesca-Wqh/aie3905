import * as THREE from 'three';

// Closed, cupped surfaces: visible thickness, central fold and rolled edges.
export function bladeGeometry(kind='willow',petal=false){
 const along=18,across=8,positions=[],colors=[],indices=[];
 const profiles={willow:[.82,.18,.13],flowering:[.65,.22,.055],magnolia:[.55,.85,.13],peach:[.58,.44,.09],narcissus:[.94,.24,.04],camellia:[.48,.67,.16],azalea:[.61,1.12,.14]};
 const [power,cup,twist]=profiles[kind]||profiles.willow;
 for(let face=0;face<2;face++)for(let i=0;i<=along;i++)for(let j=0;j<=across;j++){
  const t=i/along,s=j/across*2-1,edge=Math.abs(s),sine=Math.sin(Math.PI*t);
  let w=Math.pow(Math.max(0,sine),power)*(petal?.8+.2*t:1-.2*t);
  if(kind==='flowering')w*=1+.035*Math.sin(t*Math.PI*24)*Math.pow(edge,5);
  const y=petal?t*2-1:t;
  const notch=petal&&kind==='peach'?.13*Math.exp(-Math.pow((t-.94)/.1,2))*(1-edge):0;
  const z=petal?cup*(t*t+.32*s*s*sine)+twist*s*sine:cup*sine*(1-s*s*.72)+twist*s*t*t-.12*Math.pow(t,5);
  positions.push(s*w,y-notch,z+(face?-.012:.012));
  const tone=petal?.76+.24*t:.76+.24*(1-edge*.6);colors.push(tone,tone,tone);
 }
 const stride=across+1,sheet=(along+1)*stride;
 for(let face=0;face<2;face++)for(let i=0;i<along;i++)for(let j=0;j<across;j++){
  const a=face*sheet+i*stride+j,b=a+stride;
  if(face)indices.push(a,b,a+1,a+1,b,b+1);else indices.push(a,a+1,b,a+1,b+1,b);
 }
 for(let i=0;i<along;i++)for(const j of [0,across]){const a=i*stride+j,b=a+stride;indices.push(a,b,a+sheet,b,b+sheet,a+sheet);}
 for(const i of [0,along])for(let j=0;j<across;j++){const a=i*stride+j;indices.push(a,a+sheet,a+1,a+1,a+sheet,a+sheet+1);}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingSphere();geo.userData.botanicalKind=kind;geo.userData.botanicalPetal=petal;return geo;
}

export function mapleLeafGeometry(){
 const outline=[[0,0],[-.18,.18],[-.40,.25],[-.36,.37],[-1,.49],[-.53,.58],[-.66,.90],[-.28,.74],[0,1.16],[.28,.74],[.66,.90],[.53,.58],[1,.49],[.36,.37],[.40,.25],[.18,.18]];
 const positions=[],colors=[],indices=[],n=outline.length,rings=5;
 for(let face=0;face<2;face++)for(let r=0;r<=rings;r++)for(const [x,y] of outline){const f=r/rings,px=x*f,py=.48+(y-.48)*f;positions.push(px,py,.12*(1-f*f)+.04*px*py+(face?-.012:.012));const v=.78+.22*f;colors.push(v,v,v);}
 const sheet=(rings+1)*n;
 for(let face=0;face<2;face++)for(let r=0;r<rings;r++)for(let i=0;i<n;i++){const a=face*sheet+r*n+i,b=face*sheet+r*n+(i+1)%n,c=a+n,d=b+n;if(face)indices.push(a,c,b,b,c,d);else indices.push(a,b,c,b,d,c);}
 for(let i=0;i<n;i++){const a=rings*n+i,b=rings*n+(i+1)%n;indices.push(a,b,a+sheet,b,b+sheet,a+sheet);}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();geo.userData.botanicalKind='maple';return geo;
}

export function curvedStem(points,baseRadius,tipRadius,material,name='botanical-stem',segments=32){
 const curve=new THREE.CatmullRomCurve3(points,false,'centripetal'),radial=10;
 const geometry=new THREE.TubeGeometry(curve,segments,1,radial,false),p=geometry.attributes.position,frames=curve.computeFrenetFrames(segments,false);
 for(let i=0;i<=segments;i++){const t=i/segments,c=curve.getPointAt(t),radius=tipRadius+(baseRadius-tipRadius)*Math.pow(1-t,1.25);for(let j=0;j<=radial;j++){const a=j/radial*Math.PI*2,v=c.clone().addScaledVector(frames.normals[i],-Math.cos(a)*radius).addScaledVector(frames.binormals[i],Math.sin(a)*radius);p.setXYZ(i*(radial+1)+j,v.x,v.y,v.z);}}
 geometry.computeVertexNormals();geometry.computeBoundingSphere();const mesh=new THREE.Mesh(geometry,material);mesh.name=name;mesh.castShadow=mesh.receiveShadow=true;return {mesh,curve};
}
