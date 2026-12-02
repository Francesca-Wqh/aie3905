import test from 'node:test';
import assert from 'node:assert/strict';
import {HandGesture,handFeatures} from '../hand-gesture.js';
function hand(y=.7,pinch=.5,scale=.2){const p=Array.from({length:21},()=>({x:.5,y}));p[0]={x:.5,y:y+scale/2};p[9]={x:.5,y:y-scale/2};p[4]={x:.4,y};p[8]={x:.4+pinch*scale,y};return p;}
test('normalized pinch is scale-independent and invalid detections rejected',()=>{
 assert.ok(Math.abs(handFeatures(hand(.7,.8,.2)).pinch-handFeatures(hand(.7,.8,.3)).pinch)<1e-8);
 assert.equal(handFeatures(null),null);assert.equal(handFeatures(hand(.7,.5,.001)),null);
 const p=hand();p[4].x=NaN;assert.equal(handFeatures(p),null);
});
test('held pose never accumulates change and changed pinch settles to a fixed amount',()=>{
 const g=new HandGesture();let r;
 for(let t=0;t<=2400;t+=60){r=g.update(hand(),t);if(t>=240){assert.equal(r.stable,true);assert.equal(r.amount,0);}}
 for(let t=2460;t<=6000;t+=60)r=g.update(hand(.7,1.2),t);
 const amount=r.amount;assert.ok(amount>.2);assert.ok(Math.abs(g.update(hand(.7,1.2),6060).amount-amount)<1e-8);
});
test('continuous height replaces zones; moving or losing a hand reanchors without a jump',()=>{
 const heights=[];
 for(const y of [.25,.36,.48,.60,.71]){
  const g=new HandGesture();let r;for(let t=0;t<=300;t+=60)r=g.update(hand(y),t);heights.push(r.height);assert.equal(r.amount,0);
 }
 assert.equal(new Set(heights).size,5);assert.ok(heights.every((h,i)=>i===0||h<heights[i-1]));
 const g=new HandGesture();for(let t=0;t<=300;t+=60)g.update(hand(),t);
 const initial=g.update(hand(.7,2),360);assert.ok(initial.amount>0);
 assert.equal(g.update(hand(.3,2),420).stable,false);
 assert.equal(g.update(null,480),null);assert.equal(g.update(hand(.3,2),540).stable,false);
 let r;for(let t=600;t<=900;t+=60)r=g.update(hand(.3,2),t);assert.equal(r.amount,0);
 assert.equal(g.update(hand(),2000).stable,false);
});
