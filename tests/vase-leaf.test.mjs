import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createVaseLeafSprig} from '../plants/vase-leaf.js';

test('vase foliage is a full three-dimensional sprig with sculpted leaves',()=>{
 const sprig=createVaseLeafSprig(new THREE.Vector3(.75,1.25,.1),2);
 assert.equal(sprig.userData.vaseLeafSprig,true);
 assert.equal(sprig.userData.leafCount,23);
 let meshCount=0,depthfulLeaves=0;
 sprig.traverse(object=>{
  if(!object.isMesh)return;
  meshCount++;
  object.geometry.computeBoundingBox();
  const size=new THREE.Vector3();object.geometry.boundingBox.getSize(size);
  if(size.x>1.5&&size.y>.8&&size.z>.08)depthfulLeaves++;
 });
 assert.ok(meshCount>=20,'stem, twigs, leaves and veins should all be modeled');
 assert.ok(depthfulLeaves>=sprig.userData.leafCount,'every leaf should have a curved, thick 3D surface');
});

test('vase foliage follows the chosen endpoint with deterministic geometry',()=>{
 const endpoint=new THREE.Vector3(-.62,1.08,.14),first=createVaseLeafSprig(endpoint,4),second=createVaseLeafSprig(endpoint,4);
 assert.equal(first.children.length,second.children.length);
 const stems=first.children.filter(child=>child.name==='leaf-main-stem');
 assert.equal(stems.length,1);
 const position=stems[0].geometry.attributes.position;
 assert.ok(position.count>100);
});

test('vase leaves use a slender lanceolate silhouette',()=>{
 const sprig=createVaseLeafSprig(new THREE.Vector3(.75,1.25,.1),2);
 const leaves=[];
 sprig.traverse(object=>{
  if(!object.isMesh||object.geometry.type!=='BufferGeometry')return;
  object.geometry.computeBoundingBox();
  const size=new THREE.Vector3();object.geometry.boundingBox.getSize(size);
  if(size.x>1.5&&size.y>.8)leaves.push({width:size.x*object.scale.x,length:size.y*object.scale.y});
 });
 assert.equal(leaves.length,sprig.userData.leafCount);
 assert.ok(leaves.every(leaf=>leaf.width/leaf.length<.48),'each leaf should remain visibly narrow and elongated');
});

test('four tree species produce distinct botanical foliage and finite low poses',()=>{
 const end=new THREE.Vector3(-.35,-.18,.08),signatures=[];
 for(const species of ['pine','maple','willow','flowering']){
  const model=createVaseLeafSprig(end,3,species);assert.equal(model.userData.treeSpecies,species);assert.deepEqual(model.userData.endpoint,end.toArray());
  let vertices=0;model.traverse(o=>{if(o.isMesh){const a=o.geometry.attributes.position;vertices+=a.count;assert.ok([...a.array].every(Number.isFinite))}});
  signatures.push(vertices);
  if(species==='pine')assert.ok(model.getObjectByName('pine-needle'));
  else assert.ok(model.getObjectByName(`${species}-leaf-blade`));
 }
 assert.ok(new Set(signatures).size>=3);
 const maple=createVaseLeafSprig(new THREE.Vector3(.3,1.4,0),1,'maple').getObjectByName('maple-leaf-blade');
 const willow=createVaseLeafSprig(new THREE.Vector3(.3,1.4,0),1,'willow').getObjectByName('willow-leaf-blade');
 assert.notDeepEqual(maple.geometry.attributes.position.array,willow.geometry.attributes.position.array);
});

test('small vase foliage keeps each blade delicate relative to its branch',()=>{
 for(const species of ['maple','willow','flowering']){
  const model=createVaseLeafSprig(new THREE.Vector3(.3,1.4,.02),2,species);
  model.traverse(o=>{
   if(o.name!==`${species}-leaf-blade`)return;
   o.geometry.computeBoundingBox();
   const size=o.geometry.boundingBox.getSize(new THREE.Vector3()).multiply(o.scale);
   assert.ok(size.x<.12,`${species} blade should not fill the vase mouth`);
   assert.ok(size.y<.18,`${species} blade should stay small relative to a 1.4-unit sprig`);
  });
 }
});
