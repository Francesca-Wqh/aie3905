import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {normalizeVase,VASE_PRESETS,vaseProfile,radiusAt,silhouettePath,sculptVase,PROFILE_HEIGHTS} from '../vase-shape.js';

test('profiles validate stored data, deep-copy, and migrate original two-control shapes',()=>{
 const s=normalizeVase(null);assert.equal(s.preset,'spring');assert.equal(s.radii.length,PROFILE_HEIGHTS.length);
 assert.deepEqual(normalizeVase({preset:'bad',radii:[NaN]}),s);
 assert.deepEqual(normalizeVase({...s,radii:s.radii.map(()=>NaN)}),s);
 const copy=normalizeVase(s);copy.radii[20]=.8;assert.notEqual(s.radii[20],copy.radii[20]);
 assert.ok(radiusAt(.53,normalizeVase({belly:1}))>radiusAt(.53,s));
 assert.ok(radiusAt(.86,normalizeVase({shoulder:-1}))<radiusAt(.86,s));
});
test('any body height including lower body and neck can be sculpted independently',()=>{
 for(const y of [.16,.32,.61,.93,1.19,1.38]){
  const original=normalizeVase(),wider=sculptVase(original,y,.15,.12),narrower=sculptVase(original,y,-.1,.12);
  assert.ok(radiusAt(y,wider)>radiusAt(y,original)+.05,`widen ${y}`);
  assert.ok(radiusAt(y,narrower)<radiusAt(y,original)-.04,`narrow ${y}`);
  assert.equal(radiusAt(y<.8?1.3:.3,wider),radiusAt(y<.8?1.3:.3,original));
 }
 const s=sculptVase(sculptVase({},.3,.15,.15),1.2,.15,.15);
 assert.ok(radiusAt(.3,s)>radiusAt(.3));assert.ok(radiusAt(1.2,s)>radiusAt(1.2));
 assert.equal(new Set(VASE_PRESETS.map(p=>silhouettePath({preset:p.id}))).size,4);
});
test('repeated extreme strokes preserve mouth, foot, bounds and finite geometry',()=>{
 for(const preset of VASE_PRESETS){
  let s=normalizeVase({preset:preset.id});
  for(let i=0;i<200;i++)s=sculptVase(s,.07+(i%31)/30*1.43,i%3===0?-1.5:1.5,.12+(i%7)*.06);
  const profile=vaseProfile(s);
  for(const [i,[r,y]] of profile.entries()){
   assert.ok(Number.isFinite(r)&&r>=.099999&&r<=.850001);
   if(i)assert.ok(y>profile[i-1][1]);
   if(y<=.045||y>=1.53)assert.ok(Math.abs(r-radiusAt(y,{preset:preset.id}))<.001);
  }
  assert.deepEqual(profile.at(-1),[.24,1.61]);
  const geo=new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),64);
  for(const attr of ['position','normal'])assert.ok([...geo.attributes[attr].array].every(Number.isFinite));geo.dispose();
 }
});
test('brush size controls locality; invalid inputs cannot corrupt profile',()=>{
 const narrow=sculptVase({},.7,.2,.12),wide=sculptVase({},.7,.2,.48);
 assert.ok(radiusAt(.9,wide)>radiusAt(.9,narrow));
 assert.deepEqual(sculptVase({},NaN,Infinity,NaN),normalizeVase());
});
