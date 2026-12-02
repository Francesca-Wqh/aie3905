// Axisymmetric free-form profile shared by pointer controls and hand tracking.
export const VASE_HEIGHT = 1.61;
export const HEIGHTS = Object.freeze([0, .06, .12, .25, .53, .77, .98, 1.15, 1.45, 1.58, 1.61]);
export const VASE_PRESETS = Object.freeze([
  {id:'spring', name:'春山瓶', note:'圆腹收肩 · 盛一瓶春色', radii:[.25,.32,.38,.49,.58,.54,.37,.20,.17,.23,.24]},
  {id:'bamboo', name:'竹影瓶', note:'清瘦舒展 · 留几分疏影', radii:[.25,.32,.38,.39,.40,.39,.32,.20,.17,.23,.24]},
  {id:'cloud', name:'云腹瓶', note:'丰盈圆润 · 容满枝繁花', radii:[.25,.32,.38,.51,.59,.57,.41,.20,.17,.23,.24]},
  {id:'quiet', name:'清直瓶', note:'素净平直 · 自有从容意', radii:[.25,.32,.38,.40,.42,.42,.35,.20,.17,.23,.24]},
].map(p=>Object.freeze({...p,radii:Object.freeze(p.radii)})));
export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
export const PROFILE_HEIGHTS = Object.freeze([...new Set([...HEIGHTS, .045, 1.53,
  ...Array.from({length:81},(_,i)=>i*VASE_HEIGHT/80)])].sort((a,b)=>a-b));
export const SCULPT_MIN = .07, SCULPT_MAX = 1.50;
export const MIN_RADIUS = .10, MAX_RADIUS = .85;
const finite = (n, fallback) => Number.isFinite(n) ? n : fallback;

// A narrow foot and mouth remain attached to the existing insertion/stand geometry.
function edgeWeight(y) {
  const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
  return smooth((y-.045)/.105)*smooth((1.53-y)/.12);
}
function baseRadius(y, preset, legacy = {}) {
  const range=y<=.12?[0,3]:y>=1.15?[7,11]:[2,8];
  const xs=HEIGHTS.slice(...range),rs=preset.radii.slice(...range),tangents=slopes(xs,rs);
  if(y>.12&&y<1.15){tangents[0]=1;tangents[tangents.length-1]=-.1;}
  const base=interpolate(xs,rs,tangents,y);
  if(y<=.12 || y>=1.15)return base;
  return clamp(base*(1+.18*clamp(finite(legacy.belly,0),-1,1)*influence(y,.53,.41)
    +.12*clamp(finite(legacy.shoulder,0),-1,1)*influence(y,.86,.29)),.17,.70);
}
export function normalizeVase(value = {}) {
  const p=VASE_PRESETS.find(p=>p.id===value?.preset)||VASE_PRESETS[0];
  const supplied=Array.isArray(value?.radii)&&value.radii.length===PROFILE_HEIGHTS.length;
  const radii=PROFILE_HEIGHTS.map((y,i)=>{
    const base=baseRadius(y,p),weight=edgeWeight(y);
    const r=supplied?finite(value.radii[i],base):baseRadius(y,p,value||{});
    return clamp(r,base+(MIN_RADIUS-base)*weight,base+(MAX_RADIUS-base)*weight);
  });
  return {preset:p.id,radii};
}

// Shape-preserving cubic interpolation: no Catmull-Rom overshoot at a narrow neck.
function slopes(x, y) {
  const d=y.slice(1).map((v,i)=>(v-y[i])/(x[i+1]-x[i]));
  return y.map((_,i)=>{
    if(i===0)return d[0]; if(i===y.length-1)return d.at(-1);
    if(d[i-1]*d[i]<=0)return 0;
    const a=x[i]-x[i-1], b=x[i+1]-x[i], w1=2*b+a,w2=b+2*a;
    return (w1+w2)/(w1/d[i-1]+w2/d[i]);
  });
}
function interpolate(x,y,m,t) {
  let i=0; while(i<x.length-2 && t>x[i+1])i++;
  const h=x[i+1]-x[i], u=clamp((t-x[i])/h,0,1);
  return (2*u**3-3*u*u+1)*y[i]+(u**3-2*u*u+u)*h*m[i]+(-2*u**3+3*u*u)*y[i+1]+(u**3-u*u)*h*m[i+1];
}
function influence(y,center,width) {
  const u=Math.abs(y-center)/width;
  return u>=1?0:((1+Math.cos(Math.PI*u))/2)**2;
}
export function radiusAt(height, value = {}) {
  const {radii}=normalizeVase(value);
  return interpolate(PROFILE_HEIGHTS,radii,slopes(PROFILE_HEIGHTS,radii),clamp(finite(height,0),0,VASE_HEIGHT));
}
export function sculptVase(value, height, amount, width=.27) {
  const state=normalizeVase(value),center=clamp(finite(height,.8),SCULPT_MIN,SCULPT_MAX);
  const size=clamp(finite(width,.27),.12,.48),delta=clamp(finite(amount,0),-1.5,1.5);
  return normalizeVase({...state,radii:state.radii.map((r,i)=>
    r+delta*influence(PROFILE_HEIGHTS[i],center,size)*edgeWeight(PROFILE_HEIGHTS[i]))});
}
export function vaseProfile(value = {}) {
  const {radii}=normalizeVase(value),m=slopes(PROFILE_HEIGHTS,radii);
  // Interpolate between control samples as well, for a smooth lathed silhouette.
  const ys=[...new Set([...PROFILE_HEIGHTS,...PROFILE_HEIGHTS.slice(1).map((y,i)=>(y+PROFILE_HEIGHTS[i])/2)])].sort((a,b)=>a-b);
  return ys.map(y=>[interpolate(PROFILE_HEIGHTS,radii,m,y),y]);
}
export function silhouettePath(value = {}) {
  const points=vaseProfile(value), right=points.map(([r,y])=>`${50+r*55},${102-y*57}`);
  const left=points.slice().reverse().map(([r,y])=>`${50-r*55},${102-y*57}`);
  return `M${[...right,...left].join('L')}Z`;
}
