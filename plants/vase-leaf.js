import * as THREE from 'three';
import {bladeGeometry,mapleLeafGeometry,curvedStem} from './botanical-geometry.js?v=botanical1';

export const vaseLeafSpecies={pine:{label:'松针',description:'针束成簇，细枝疏朗'},maple:{label:'枫叶',description:'五裂掌形，叶脉放射'},willow:{label:'柳叶',description:'细长披针，柔梢舒展'},flowering:{label:'花树叶',description:'卵形尖端，细齿叶缘'}};
const up=new THREE.Vector3(0,1,0),random=n=>{const v=Math.sin(n*127.1+37.8)*43758.5453;return v-Math.floor(v)};
function material(color,role='leaf'){const m=new THREE.MeshStandardMaterial({color,roughness:.72,side:THREE.DoubleSide,vertexColors:role==='leaf'});m.userData.botanicalMaterial=true;m.userData.flowerColorRole=role;m.userData.flowerBaseColor=m.color.getHexString();return m;}
function leafAt(root,geometry,m,veinMat,base,direction,width,length,roll,species){
 const holder=new THREE.Group();holder.name=`${species}-leaf`;holder.position.copy(base);holder.quaternion.setFromUnitVectors(up,direction.clone().normalize());holder.rotateY(roll);
 const leaf=new THREE.Mesh(geometry,m);leaf.name=`${species}-leaf-blade`;leaf.scale.set(width,length,width);leaf.castShadow=leaf.receiveShadow=true;holder.add(leaf);
 // Veins share the blade's local frame; no floating straight lines above the tip.
 const endY=species==='maple'?1.1:.96;
 holder.add(curvedStem([new THREE.Vector3(0,.025*length,.015*width),new THREE.Vector3(0,.5*length,.20*width),new THREE.Vector3(0,endY*length,-.03*width)],.00055,.00014,veinMat,'leaf-midrib',12).mesh);
 const veinEnds=species==='maple'?[[-.86,.48],[-.52,.80],[.52,.80],[.86,.48]]:[[-.7,.36],[.7,.36],[-.76,.55],[.76,.55],[-.55,.73],[.55,.73]];
 for(const [x,y] of veinEnds){const start=new THREE.Vector3(0,(species==='maple'?.18:y-.13)*length,.16*width),end=new THREE.Vector3(x*width,y*length,.15*width);holder.add(curvedStem([start,start.clone().lerp(end,.55).add(new THREE.Vector3(0,.02*length,.02*width)),end],.00028,.00008,veinMat,'leaf-side-vein',6).mesh);}
 root.add(holder);
}
export function createVaseLeafSprig(endpoint,variation=0,species='willow'){
 const key=Object.hasOwn(vaseLeafSpecies,species)?species:'willow',root=new THREE.Group(),end=endpoint.clone();
 const sign=end.x<0?-1:1,phase=random(variation+3),wood=material(key==='pine'?'#77634b':'#687752','stem'),veins=material('#73825b','stem');
 const palette=key==='maple'?['#6f8852','#81945e','#587347']:key==='willow'?['#718c59','#8a9f70','#59754f']:['#637e4d','#7c945a','#4f6c47'];
 const leaves=palette.map(color=>material(color));
 const sway=(.07+phase*.065)*sign*Math.min(1,end.length());
 const stem=curvedStem([new THREE.Vector3(0,-.1,0),new THREE.Vector3(end.x*.10+sign*.035+sway,end.y*.28,.035),new THREE.Vector3(end.x*.66-sway*.8,end.y*.75,.065*(phase-.5)),end],key==='pine'?.008:.0055,key==='pine'?.0014:.0008,wood,'leaf-main-stem',48);root.add(stem.mesh);
 let leafCount=0;
 // Keep bare lower wood and small foliage: each species has its own node rhythm.
 const addLeaf=(base,dir,w,l,roll,index)=>{leafAt(root,geometry,leaves[index%3],veins,base,dir,w,l,roll,key);leafCount++;};
 const geometry=key==='pine'?null:key==='maple'?mapleLeafGeometry():bladeGeometry(key);
 if(key==='pine'){
  const needleMat=material('#506345','stem');
  for(let i=0;i<10;i++){
   const t=[.38,.58,.72,.80,.84,.88,.91,.94,.97,.99][i],p=stem.curve.getPoint(t),a=i*2.399+phase,tip=p.clone().add(new THREE.Vector3(Math.cos(a)*.055,.045,Math.sin(a)*.045));
   root.add(curvedStem([p,p.clone().lerp(tip,.55),tip],.0022,.0007,wood,'pine-short-shoot',10).mesh);
   // Paired needles spring from separate sheaths instead of a seven-spoke pompom.
   for(let j=0;j<3;j++){
    const angle=a+j*1.9,base=p.clone().lerp(tip,.48+j*.22),len=.13+random(variation*13+i*5+j)*.055;
    for(let pair=0;pair<2;pair++){
     const theta=angle+(pair?1:-1)*.095,dir=new THREE.Vector3(Math.cos(theta)*.55,.9,Math.sin(theta)*.55).normalize(),endNeedle=base.clone().addScaledVector(dir,len);
     root.add(curvedStem([base,base.clone().lerp(endNeedle,.5).add(new THREE.Vector3(Math.cos(theta)*.015,.009,Math.sin(theta)*.015)),endNeedle],.00155,.00016,needleMat,'pine-needle',12).mesh);leafCount++;
    }
   }
  }
 }else if(key==='willow'){
  // Two light, hanging side shoots; alternate blades follow each shoot's tangent.
  for(let shoot=0;shoot<2;shoot++){
   const base=stem.curve.getPoint(.50+shoot*.28),side=shoot?-1:1;
   const twig=curvedStem([base,base.clone().add(new THREE.Vector3(side*.105,.045,.025)),base.clone().add(new THREE.Vector3(side*.19,-.12,.045)),base.clone().add(new THREE.Vector3(side*.23,-.28,.055))],.0023,.00045,wood,'willow-drooping-shoot',28);root.add(twig.mesh);
   for(let i=0;i<5;i++){
    const t=.16+i*.17,p=twig.curve.getPoint(t),tangent=twig.curve.getTangent(t),a=i%2?1:-1,tip=p.clone().add(new THREE.Vector3(a*.014,-.006,.008));
    root.add(curvedStem([p,tip],.0008,.00035,wood,'leaf-petiole',6).mesh);
    const dir=tangent.clone().multiplyScalar(.38).add(new THREE.Vector3(a*.30,-.68,.10+random(i+shoot)*.18));
    addLeaf(tip,dir,.012+random(i+variation)*.003,.12+random(i+variation*3)*.045,a*.55,i+shoot);
   }
  }
  addLeaf(stem.curve.getPoint(.97),new THREE.Vector3(.10,.7,.18),.009,.095,.2,10);
 }else if(key==='maple'){
  // Three opposite pairs, with long fine petioles and a smaller terminal pair.
  for(let node=0;node<4;node++)for(let pair=0;pair<2;pair++){
   const t=.39+node*.19,p=stem.curve.getPoint(t),side=pair?1:-1,angle=node*.85+phase;
   const dir=new THREE.Vector3(side*Math.cos(angle),.15+random(node+pair+variation)*.26,side*Math.sin(angle)*.65+.30).normalize();
   const tip=p.clone().addScaledVector(dir,.065+random(node+variation)*.025);
   root.add(curvedStem([p,p.clone().lerp(tip,.55).add(new THREE.Vector3(0,.008,0)),tip],.0012,.00045,wood,'leaf-petiole',10).mesh);
   const size=(node===3?.72:1)*(.86+random(node*7+pair+variation)*.25);
   addLeaf(tip,dir.clone().add(new THREE.Vector3(0,-.14,.10)),.043*size,.084*size,(pair?-.6:.6)+node*.13,node+pair);
  }
 }else{
  for(let i=0;i<7;i++){
   const t=.37+i*.092,p=stem.curve.getPoint(t),a=i*2.399+phase,dir=new THREE.Vector3(Math.cos(a)*.7,.25+random(i+variation)*.3,Math.sin(a)*.48+.18).normalize(),tip=p.clone().addScaledVector(dir,.025);
   root.add(curvedStem([p,tip],.0012,.0004,wood,'leaf-petiole',8).mesh);
   const size=.78+random(i+variation*3)*.30;
   addLeaf(tip,dir,.027*size,.105*size,(random(i+variation)-.5)*1.25,i);
  }
  addLeaf(stem.curve.getPoint(.97),new THREE.Vector3(.12,.9,.1),.018,.075,.25,7);
 }
 // Short leafy laterals at the terminal third: density without enlarging blades.
 if(key!=='pine')for(let shoot=0;shoot<3;shoot++){
  const t=.80+shoot*.075,base=stem.curve.getPoint(t),angle=phase+shoot*2.399;
  const radial=new THREE.Vector3(Math.cos(angle),0,Math.sin(angle));
  const tip=base.clone().addScaledVector(radial,.10+shoot*.012).add(new THREE.Vector3(0,key==='willow'?-.12:.08,0));
  const twig=curvedStem([base,base.clone().lerp(tip,.5).add(new THREE.Vector3(0,.025,0)),tip],.0018,.0004,wood,'terminal-leafy-shoot',18);root.add(twig.mesh);
  for(let i=0;i<4;i++){
   const p=twig.curve.getPoint(.36+i*.19),side=i%2?1:-1,dir=radial.clone().multiplyScalar(.45).add(new THREE.Vector3(side*.35,key==='willow'?-.7:.35,(i-1.5)*.19)).normalize();
   const size=.78+random(variation*13+shoot*5+i)*.2;
   const w=key==='maple'?.043:key==='willow'?.013:.027,l=key==='maple'?.084:key==='willow'?.135:.105;
   const petioleTip=p.clone().addScaledVector(dir,key==='maple'?.04:.013);
   root.add(curvedStem([p,petioleTip],.0009,.0003,wood,'leaf-petiole',6).mesh);
   addLeaf(petioleTip,dir,w*size,l*size,side*.45+shoot*.2,i+shoot);
  }
 }
 root.name=vaseLeafSpecies[key].label;root.userData.vaseLeafSprig=true;root.userData.leafCount=leafCount;root.userData.treeSpecies=key;root.userData.endpoint=end.toArray();root.userData.variation=variation;return root;
}
