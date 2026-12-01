import * as THREE from 'three';
import {OrbitControls} from '../vendor/OrbitControls.js';
import {createVaseLeafSprig,vaseLeafSpecies} from './vase-leaf.js?v=slender4';
import {createWoodyBranch} from './branch.js?v=slender4';
import {createVaseFlower,flowerSpecies,isSharedFlowerGeometry} from '../flowers.js?v=slender4';
const $=s=>document.querySelector(s),params=new URLSearchParams(location.search);
const renderer=new THREE.WebGLRenderer({canvas:$('#viewer'),antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,Math.max(320,innerHeight-170));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;
const scene=new THREE.Scene();scene.background=new THREE.Color('#eeeae0');scene.add(new THREE.HemisphereLight('#fff9ee','#9aa58b',2.1));const light=new THREE.DirectionalLight('#fff8ef',2.5);light.position.set(-3,6,5);scene.add(light);const fill=new THREE.DirectionalLight('#e4edf1',.8);fill.position.set(4,2,-3);scene.add(fill);
const camera=new THREE.PerspectiveCamera(33,innerWidth/Math.max(320,innerHeight-170),.01,50);camera.position.set(1.1,2.3,6.5);const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;
const vase=new THREE.Group();const outline=[[.25,0],[.32,.06],[.49,.25],[.58,.53],[.54,.77],[.37,.98],[.20,1.15],[.17,1.45],[.23,1.58],[.24,1.61]].map(([r,y])=>new THREE.Vector2(r,y));vase.add(new THREE.Mesh(new THREE.LatheGeometry(outline,80),new THREE.MeshPhysicalMaterial({color:'#e4ecdf',roughness:.24,clearcoat:.75,side:THREE.DoubleSide})));const rim=new THREE.Mesh(new THREE.TorusGeometry(.233,.012,10,80),new THREE.MeshStandardMaterial({color:'#b5c5b2'}));rim.rotation.x=-Math.PI/2;rim.position.y=1.603;vase.add(rim);scene.add(vase);
let kind=['leaf','flower','branch'].includes(params.get('kind'))?params.get('kind'):'leaf',species=params.get('species')||'willow',variation=1,current;
const flowerDescriptions={magnolia:'白玉花瓣 · 杯状半开',peach:'五瓣浅粉 · 花苞错落',narcissus:'六瓣星形 · 金色副冠',camellia:'层叠重瓣 · 深绿厚叶',azalea:'舒展漏斗 · 细长花蕊'};
function release(root){const geometries=new Set(),materials=new Set();root.traverse(o=>{if(o.geometry&&!isSharedFlowerGeometry(o.geometry))geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])if(m&&(m.userData.botanicalMaterial||m.userData.flowerColorRole))materials.add(m)});root.removeFromParent();geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose())}
function frame(){const bounds=new THREE.Box3().setFromObject(current);if(vase.visible)bounds.union(new THREE.Box3().setFromObject(vase));const sphere=bounds.getBoundingSphere(new THREE.Sphere()),angle=Math.min(THREE.MathUtils.degToRad(camera.fov)/2,Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov)/2)*camera.aspect));const d=sphere.radius/Math.sin(angle)*1.17;controls.target.copy(sphere.center);camera.position.copy(sphere.center).add(new THREE.Vector3(.12,.08,1).normalize().multiplyScalar(d));controls.minDistance=sphere.radius*.8;controls.maxDistance=d*2;controls.update()}
function show(){
 if(current)release(current);vase.visible=$('#vase').checked;
 const end=new THREE.Vector3(.30,2.95,.03);
 if(kind==='leaf'){if(!vaseLeafSpecies[species])species='willow';current=createVaseLeafSprig(end.clone().sub(new THREE.Vector3(0,1.54,0)),variation,species);current.position.y=1.54;$('#name').textContent=vaseLeafSpecies[species].label;$('#description').textContent=vaseLeafSpecies[species].description;}
 else if(kind==='flower'){if(!flowerSpecies[species])species='peach';current=createVaseFlower(species,end,variation,3);$('#name').textContent=flowerSpecies[species].label;$('#description').textContent=flowerDescriptions[species];}
 else{current=createWoodyBranch(new THREE.Vector3(-.7,1.35,.04),variation);current.position.y=1.54;$('#name').textContent='疏枝';$('#description').textContent='渐细枝梢 · 自然分叉 · 节点与冬芽';}
 scene.add(current);frame();$('#species').replaceChildren();const catalog=kind==='leaf'?vaseLeafSpecies:kind==='flower'?flowerSpecies:{};
 for(const [id,spec] of Object.entries(catalog)){const button=document.createElement('button');button.type='button';button.textContent=spec.label;button.dataset.species=id;button.setAttribute('aria-pressed',String(id===species));button.addEventListener('click',()=>{species=id;show()});$('#species').append(button)}
 document.querySelectorAll('[data-kind]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.kind===kind)));
 history.replaceState(null,'',`?kind=${kind}&species=${species}`);
}
document.querySelectorAll('[data-kind]').forEach(b=>b.addEventListener('click',()=>{kind=b.dataset.kind;show()}));$('#vase').addEventListener('change',show);$('#pose').addEventListener('click',()=>{variation++;show()});addEventListener('resize',()=>{renderer.setSize(innerWidth,Math.max(320,innerHeight-170));camera.aspect=innerWidth/Math.max(320,innerHeight-170);camera.updateProjectionMatrix();frame()});show();renderer.setAnimationLoop(()=>{controls.update();renderer.render(scene,camera)});
