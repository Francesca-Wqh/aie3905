import {clamp,SCULPT_MIN,SCULPT_MAX} from './vase-shape.js';
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function handFeatures(points) {
  if(!Array.isArray(points)||points.length!==21||points.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)))return null;
  const scale=distance(points[0],points[9]);
  if(scale<.035)return null;
  return {pinch:clamp(distance(points[4],points[8])/scale,0,3), y:[0,5,9,13,17].reduce((n,i)=>n+points[i].y,0)/5};
}

// Relative to a stable pose, never frame-by-frame accumulation. Moving vertically
// starts a new stroke; re-acquisition cannot apply the previous pinch delta.
export class HandGesture {
  constructor(){this.stroke=0;this.reset();}
  reset(){this.since=null;this.anchor=null;this.filtered=null;this.last=null;this.focus=null;}
  update(points, now) {
    const f=handFeatures(points);
    if(!f || !Number.isFinite(now)){this.reset();return null;}
    if(this.last!==null && (now-this.last>250 || now<this.last))this.reset();
    this.last=now;
    const height=SCULPT_MIN+clamp((.80-f.y)/.60,0,1)*(SCULPT_MAX-SCULPT_MIN);
    this.filtered=this.filtered===null?f.pinch:this.filtered*.65+f.pinch*.35;
    this.focus=this.focus===null?height:this.focus*.55+height*.45;
    if(!this.anchor || Math.abs(this.focus-this.anchor.height)>.055){
      this.anchor={height:this.focus,pinch:this.filtered};this.since=now;this.stroke++;
    }
    if(now-this.since<200){this.anchor.pinch=this.filtered;return {height:this.focus,stable:false,stroke:this.stroke,amount:0};}
    const delta=this.filtered-this.anchor.pinch;
    const amount=Math.abs(delta)<.045?0:Math.sign(delta)*(Math.abs(delta)-.045)*.42;
    return {height:this.anchor.height,stable:true,stroke:this.stroke,amount:clamp(amount,-.75,.75)};
  }
}
