import * as THREE from 'three';
import {vaseProfile,radiusAt} from './vase-shape.js';
import {initVaseIntro} from './vase-intro.js';
import {createWoodyBranch} from './plants/branch.js?v=slender4';
import {createVaseLeafSprig} from './plants/vase-leaf.js?v=slender4';
import {landscape as world} from './landscape.js?v=photo3';
import {resolveSite,createBuilding,fitFoundation,styles,disposeBuildingMaterials} from './architecture/buildings.js?v=row13';
import {createVaseFlower,createSceneFlower,flowerSpecies,vaseFlowerSpecies,canPlantFlower,chooseFlowerSpecies,flowerClusterSize,isSharedFlowerGeometry,applyFlowerTheme} from './flowers.js?v=slender4';
import {applyBuildingTheme} from './model-theme.js?v=modeltheme1';
import {applyTreeTheme,prepareTreeModel} from './tree-theme.js?v=1';
import {GLTFLoader} from './vendor/loaders/GLTFLoader.js';
import {treeSpeciesFor,treeClusterLayout,terrainLocalY} from './tree-layout.js?v=local-ai1';
import {connectCoDraw} from './co-draw.js?v=photo1';
import {connectSouvenirPhoto} from './souvenir-photo.js?v=3';
const $=s=>document.querySelector(s),rng=n=>{const a=Math.sin(n*127.1+93.7)*43758.5453;return a-Math.floor(a)},clamp=THREE.MathUtils.clamp,mix=THREE.MathUtils.lerp;
const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
let vaseRenderer;try{vaseRenderer=new THREE.WebGLRenderer({canvas:$('#vaseCanvas'),antialias:true,alpha:true})}catch(e){$('#err').hidden=false;throw e}
vaseRenderer.setPixelRatio(Math.min(devicePixelRatio,2));vaseRenderer.outputColorSpace=THREE.SRGBColorSpace;vaseRenderer.toneMapping=THREE.ACESFilmicToneMapping;vaseRenderer.toneMappingExposure=1.35;
function lineBetween(a,b,r,mat){const delta=b.clone().sub(a),mesh=new THREE.Mesh(new THREE.CylinderGeometry(r*.5,r,delta.length(),6),mat);mesh.position.copy(a).add(b).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());return mesh}
const barkMat=new THREE.MeshStandardMaterial({color:'#625c43',roughness:1}),leafMat=new THREE.MeshStandardMaterial({color:'#657c51',roughness:1}),pinkMat=new THREE.MeshStandardMaterial({color:'#d2a1a2',roughness:1}),whiteMat=new THREE.MeshStandardMaterial({color:'#f1d9ca',roughness:1});const leafGeo=new THREE.SphereGeometry(1,6,4),petalGeo=new THREE.SphereGeometry(1,7,5),budGeo=new THREE.SphereGeometry(1,6,5);
leafMat.userData.modelThemeRole = 'foliage';
function smallTree(seed){const g=new THREE.Group();const h=.35+rng(seed)*.45;g.add(lineBetween(new THREE.Vector3(),new THREE.Vector3(.03,h,0),.013,barkMat));for(let j=0;j<5;j++){const a=j*2.4+seed,y=h*(.35+j*.12),r=.11+(4-j)*.022,end=new THREE.Vector3(Math.cos(a)*r,y+.12,Math.sin(a)*r);g.add(lineBetween(new THREE.Vector3(0,y,0),end,.006,barkMat));for(let k=0;k<4;k++){const m=new THREE.Mesh(leafGeo,leafMat);m.scale.set(.12,.055,.1);m.position.copy(end).add(new THREE.Vector3((rng(seed+j*9+k)-.5)*.16,(rng(seed+j+k+61)-.5)*.08,(rng(seed+j+k+33)-.5)*.14));g.add(m)}}applyTreeTheme(g);return g}

const TREE_SPECIES={pine:{label:'松树',file:'pine.glb',scale:.72},maple:{label:'枫树',file:'maple.glb',scale:.68},willow:{label:'垂柳',file:'willow.glb',scale:.66},flowering:{label:'花树',file:'flowering.glb',scale:.68}};
const TREE_MODEL_VERSION='detailed-2026-10-26-v10',treeTemplates=new Map(),treeLoader=new GLTFLoader();
for (const [id, spec] of Object.entries(TREE_SPECIES)) {
  treeLoader.load(`./assets/trees/${spec.file}?v=${TREE_MODEL_VERSION}`, gltf => {
    prepareTreeModel(gltf.scene, id);
    treeTemplates.set(id, gltf.scene);
  }, undefined, error => console.warn(`树木模型 ${id} 加载失败，使用备用树。`, error));
}
function selectedTree(seed,species){const template=treeTemplates.get(species);if(!template){const tree=smallTree(seed);tree.userData.species=species;return tree}const tree=template.clone(true);tree.userData.detailedTree=true;tree.userData.species=species;tree.userData.modelScale=TREE_SPECIES[species].scale;tree.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});applyTreeTheme(tree);return tree}
function createTreeCluster(seed,species,habitat,p,elevation,coDraw=false){const detailed=treeTemplates.has(species),modelScale=detailed?TREE_SPECIES[species].scale:3.5,cluster=new THREE.Group(),layout=treeClusterLayout(habitat,seed,offset=>habitatAt({x:p.x+offset.x,z:p.z+offset.z})===habitat,coDraw?3:1);for(const [index,item] of layout.entries()){const tree=selectedTree(seed+index*19,species),surface=world.placementAt(p.x+item.x,p.z+item.z);tree.position.set(item.x/modelScale,terrainLocalY(surface,elevation,modelScale),item.z/modelScale);tree.rotation.y=item.rotation;const scale=item.scale*(coDraw?1.22:1);tree.scale.setScalar(scale);tree.userData.clusterOffset={x:item.x,z:item.z};tree.userData.clusterScale=scale;cluster.add(tree)}cluster.userData.detailedTree=detailed;cluster.userData.treeCluster=true;cluster.userData.species=species;cluster.userData.treeCount=layout.length;cluster.userData.modelScale=modelScale;return cluster}
function fitTreeCluster(entry,grow=1){const group=entry.group,base=Math.max(.08,world.placementAt(entry.x,entry.z));group.position.y=base;group.scale.setScalar(entry.size);for(const tree of group.children){const offset=tree.userData.clusterOffset;if(!offset)continue;tree.position.y=terrainLocalY(world.placementAt(entry.x+offset.x,entry.z+offset.z),base,entry.size);tree.scale.setScalar(Math.max(.001,tree.userData.clusterScale*grow))}}

const vaseScene=new THREE.Scene(),vaseCamera=new THREE.PerspectiveCamera(32,1,.1,40);vaseCamera.position.set(0,2.8,7.3);vaseCamera.lookAt(0,1.9,0);vaseScene.add(new THREE.HemisphereLight('#fffdf0','#8e9b80',3));const vaseLight=new THREE.DirectionalLight('#fff8eb',4);vaseLight.position.set(-4,5,4);vaseScene.add(vaseLight);const vaseRoot=new THREE.Group();vaseScene.add(vaseRoot);const outline=vaseProfile().map(([r,y])=>new THREE.Vector2(r,y));const vaseMesh=new THREE.Mesh(new THREE.LatheGeometry(outline,64),new THREE.MeshPhysicalMaterial({color:'#e4ecdf',roughness:.2,metalness:0,clearcoat:.85,clearcoatRoughness:.15,side:THREE.DoubleSide}));vaseRoot.add(vaseMesh);const rim=new THREE.Mesh(new THREE.TorusGeometry(.233,.012,8,64),new THREE.MeshStandardMaterial({color:'#b5c5b2',roughness:.3}));rim.rotation.x=Math.PI/2;rim.position.y=1.603;vaseRoot.add(rim);const inside=new THREE.Mesh(new THREE.CircleGeometry(.217,32),new THREE.MeshStandardMaterial({color:'#6d8975',roughness:.7}));inside.rotation.x=-Math.PI/2;inside.position.y=1.53;vaseRoot.add(inside);const foot=new THREE.Mesh(new THREE.CylinderGeometry(.29,.30,.04,48),new THREE.MeshStandardMaterial({color:'#bac7ad'}));foot.position.y=.025;vaseRoot.add(foot);
// A restrained selection ring replaces the old fixed-radius painted lines.
let currentVaseShape={},sculptHeight=.65,sculpting=false;
const sculptRing=new THREE.Mesh(new THREE.TorusGeometry(.58,.008,6,64),new THREE.MeshBasicMaterial({color:'#a17a47',transparent:true,opacity:.7,depthTest:true}));
sculptRing.rotation.x=Math.PI/2;sculptRing.visible=false;vaseRoot.add(sculptRing);
function updateSculptRing(){const y=sculptHeight,radius=radiusAt(y,currentVaseShape)+.009;if(sculptRing.userData.radius!==radius){sculptRing.geometry.dispose();sculptRing.geometry=new THREE.TorusGeometry(radius,.008,6,64);sculptRing.userData.radius=radius;}sculptRing.position.y=y;sculptRing.visible=sculpting;}
function updateVaseShape(shape){currentVaseShape=shape;const old=vaseMesh.geometry;vaseMesh.geometry=new THREE.LatheGeometry(vaseProfile(shape).map(([r,y])=>new THREE.Vector2(r,y)),64);old.dispose();updateSculptRing();}
const tray=new THREE.Mesh(new THREE.CylinderGeometry(1.3,1.28,.035,64),new THREE.MeshStandardMaterial({color:'#dcd9c8',roughness:.9}));tray.position.y=-.035;vaseScene.add(tray);const plantRoot=new THREE.Group();vaseScene.add(plantRoot);
// Place each stem's endpoint on the plane under the actual pointer in the vase view.
const vaseRay=new THREE.Raycaster(),ndc=new THREE.Vector2(),vasePlane=new THREE.Plane(new THREE.Vector3(0,0,1),0);
function endpointAt(clientX,clientY){const r=$('#placementPad').getBoundingClientRect();ndc.set((clientX-r.left)/r.width*2-1,-((clientY-r.top)/r.height)*2+1);vaseCamera.updateMatrixWorld();vaseRay.setFromCamera(ndc,vaseCamera);const hit=new THREE.Vector3();vaseRay.ray.intersectPlane(vasePlane,hit);return hit}
function flowerOffsets(count,seed,habitat='ground'){const groundPatterns={1:[[0,0]],2:[[-.18,.03],[.18,-.03]],3:[[-.24,-.06],[.01,.16],[.25,-.02]],4:[[-.3,-.08],[-.1,.18],[.17,.1],[.34,-.12]],5:[[-.34,-.1],[-.18,.18],[0,0],[.2,.16],[.35,-.08]],6:[[-.38,-.13],[-.25,.14],[-.08,-.02],[.1,.18],[.27,-.01],[.4,-.15]]};const mountainPatterns={1:[[0,0]],2:[[-.36,.08],[.36,-.08]],3:[[-.55,-.28],[.02,.42],[.58,-.16]],4:[[-.68,-.34],[-.18,.48],[.36,.16],[.7,-.38]],5:[[-.8,-.4],[-.4,.44],[0,-.02],[.44,.48],[.82,-.32]],6:[[-.92,-.48],[-.58,.38],[-.2,-.08],[.2,.5],[.6,.08],[.94,-.42]]};const patterns=habitat==='mountain'?mountainPatterns:groundPatterns,angle=(rng(seed+47)-.5)*.8,cos=Math.cos(angle),sin=Math.sin(angle);return patterns[count].map(([x,z])=>({x:x*cos-z*sin,z:x*sin+z*cos}))}
function flowerNearby(p){return entries.filter(entry=>entry.kind==='flower'&&Math.hypot(entry.x-p.x,entry.z-p.z)<1.15).length}
function flowerSeed(p){return 12+counts.flower*17+Math.round((p.x+50)*3)+Math.round((p.z+50)*5)}
function flowerPlanAt(p){const habitat=flowerHabitatAt(p),seed=flowerSeed(p),species=chooseFlowerSpecies(habitat,seed),requested=flowerClusterSize(habitat,seed,flowerNearby(p)),offsets=flowerOffsets(requested,seed,habitat).filter(offset=>canPlantFlower(species,flowerHabitatAt({x:p.x+offset.x,z:p.z+offset.z})));return {x:p.x,z:p.z,habitat,seed,species,offsets:offsets.length?offsets:[{x:0,z:0}],count:offsets.length||1}}
function createSceneFlowerCluster(plan,elevation){const group=new THREE.Group();group.name=`${flowerSpecies[plan.species].sceneLabel}花簇`;plan.offsets.forEach((offset,index)=>{const x=plan.x+offset.x,z=plan.z+offset.z,habitat=flowerHabitatAt({x,z}),flower=createSceneFlower(plan.species,plan.seed+index*17,habitat);flower.position.set(offset.x,world.placementAt(x,z)-elevation,offset.z);group.add(flower)});group.userData.flowerSpecies=plan.species;group.userData.flowerContext='scene-cluster';group.userData.flowerHabitat=plan.habitat;group.userData.habitatLabel=plan.habitat==='mountain'?'山地型':'平地型';group.userData.recommendedScale=flowerSpecies[plan.species].sceneScale*(plan.habitat==='mountain'?.92:1);return group}
function makeDirectedPlant(kind,endpoint,species,variation=0,flowerCount=1){if(kind==='flower'){const plant=createVaseFlower(species||vaseFlowerSpecies,endpoint,variation,flowerCount);plantRoot.add(plant);return plant}if(kind==='branch'){const g=createWoodyBranch(endpoint.clone().sub(new THREE.Vector3(0,1.54,0)),nextBranchId);g.position.y=1.54;plantRoot.add(g);return g}const g=createVaseLeafSprig(endpoint.clone().sub(new THREE.Vector3(0,1.54,0)),variation,species);g.position.y=1.54;plantRoot.add(g);return g}
const marker=new THREE.Group(),ring=new THREE.Mesh(new THREE.TorusGeometry(.7,.035,8,48),new THREE.MeshBasicMaterial({color:'#9e5c46',transparent:true,opacity:.9,depthTest:false}));ring.rotation.x=-Math.PI/2;marker.add(ring);const dot=new THREE.Mesh(new THREE.SphereGeometry(.08,8,6),new THREE.MeshBasicMaterial({color:'#9e5c46',depthTest:false}));dot.position.y=.12;marker.add(dot);marker.visible=false;marker.renderOrder=100;world.scene.add(marker);
const footprint=new THREE.Group();marker.add(footprint);footprint.visible=false;
const footprintMat=new THREE.LineBasicMaterial({color:'#4e7560',depthTest:false,transparent:true,opacity:.8});
footprint.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([[-.5,0,-.5],[.5,0,-.5],[.5,0,.5],[-.5,0,.5]].map(p=>new THREE.Vector3(...p))),footprintMat));
footprint.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints([[0,0,0],[0,0,.7],[0,0,.7],[-.1,0,.57],[0,0,.7],[.1,0,.57]].map(p=>new THREE.Vector3(...p))),footprintMat));
world.markGuide(marker);
let selected=null,lastPreview=null,entries=[],counts={branch:0,leaf:0,flower:0},mode='draw',pendingEndpoint=null,activeBranch=null,nextBranchId=1;
const sceneryGrowthDuration = 1.6;
connectSouvenirPhoto(world, () => entries, capture => {
  const time = world.time();
  try {
    updateScenery(time + sceneryGrowthDuration);
    return capture();
  } finally {
    updateScenery(time);
  }
});
const coDrawEndpoint = new THREE.Vector3(.42, 2.44, 0);
const coDraw = connectCoDraw({
  world,
  getEntries: () => entries,
  setNeutralMode: () => modeSet('draw'),
  pavilionAt: (point, ignored) => resolveSite(world.placementAt, point, stemLength(coDrawEndpoint),
    entries.filter(entry => entry !== ignored), {cameraPosition:world.camera.position,focus:world.controls.target,scale:2.3,pavilionScale:.9}),
  addEntry: ({point, kind, species}) => place(point, coDrawEndpoint, {kind, plan:kind === 'branch' ? point : null, species}),
  removeEntry
});
tray.visible=false;vaseCamera.position.set(0,2.6,6.8);vaseCamera.lookAt(0,1.65,0);vaseCamera.zoom=1.1;vaseCamera.updateProjectionMatrix();
function resizeVase(){const r=$('#vaseView').getBoundingClientRect();if(!r.width||!r.height)return;vaseRenderer.setSize(r.width,r.height,false);vaseCamera.aspect=r.width/r.height;if(document.body.dataset.vaseStage!=='creating')vaseCamera.zoom=Math.min(1,vaseCamera.aspect/.78);vaseCamera.updateProjectionMatrix()}new ResizeObserver(resizeVase).observe($('#vaseView'));resizeVase();
// Follow the existing opening/creation stage, including demo entry and clear/reset.
function syncCreationStage(){
 const creating=document.body.dataset.vaseStage==='creating',dock=$('#vaseDock');
 dock.hidden=!creating;dock.inert=!creating;$('#connection').hidden=!creating;$('#coDraw').hidden=!creating;$('#takePhoto').hidden=!creating;
 if(creating)resizeVase();
}
new MutationObserver(syncCreationStage).observe($('#lead'),{attributes:true,attributeFilter:['class']});
syncCreationStage();


function modeSet(next){coDraw.finishInteraction();mode=next;selected=null;updateBranchControls();marker.visible=false;$('#padPoint').hidden=true;$('#cancel').hidden=true;document.body.classList.remove('placing');document.querySelectorAll('.material,[data-species]').forEach(b=>{b.classList.remove('selected');b.setAttribute('aria-pressed','false')});$('#connectionPath').setAttribute('d','');world.setMode(next);$('#drawMode').classList.toggle('active',next==='draw');$('#viewMode').classList.toggle('active',next==='view');$('#drawMode').setAttribute('aria-pressed',String(next==='draw'));$('#viewMode').setAttribute('aria-pressed',String(next==='view'));$('#selection').textContent='选梅枝 → 在水雾平面点击 → 安放房屋';$('#placementHint').textContent='水雾平面就是地面，可以直接安屋。';$('#tips').textContent=next==='draw'?'左键画山 · 右键旋转 · 滚轮缩放':'左键或右键旋转 · 滚轮缩放';}
function select(kind){if(document.body.dataset.vaseStage!=='creating')return;coDraw.finishInteraction();selected=kind;updateBranchControls();world.setMode('place');document.body.classList.add('placing');document.querySelectorAll('.material').forEach(b=>{b.classList.toggle('selected',b.dataset.kind===kind);b.setAttribute('aria-pressed',String(b.dataset.kind===kind))});$('#cancel').hidden=false;$('#selection').textContent='移动到瓶边看落点，也可直接点击画中平面。';$('#placementHint').textContent=kind==='branch'?'水雾平面可建房 · 绿色圆圈表示可放置':`${kind==='flower'?'春花':'青叶'}将自动搭配并同时出现在瓶中与画中`;$('#status').textContent=`已拾${kind==='flower'?'春花：按地形自动搭配，近处成簇生长':{branch:'梅枝：高处生亭，低处生屋；枝长决定尺寸',leaf:'青叶：落点生林木'}[kind]}`;$('#drawMode').classList.remove('active');$('#viewMode').classList.remove('active');}
function pointFromPad(e){const r=$('#placementPad').getBoundingClientRect(),nx=clamp((e.clientX-r.left)/r.width*2-1,-1,1),ny=clamp((e.clientY-r.top)/r.height*2-1,-1,1);const p=world.pickSurface(innerWidth*(.43+nx*.30),innerHeight*(.55+ny*.27));return p}
function stemLength(endpoint){return endpoint.distanceTo(new THREE.Vector3(0,1.54,0));}
function previewPlan(p,endpoint){if(stemLength(endpoint)<.3)return {valid:false,reason:'请点瓶口外侧，让枝条有足够长度。'};return resolveSite(world.placementAt,p,stemLength(endpoint),entries,{cameraPosition:world.camera.position,focus:world.controls.target,scale:2.3,pavilionScale:.9});}
function habitatAt(p){return world.placementAt(p.x,p.z)>.7?'mountain':'ground'}
function flowerHabitatAt(p){return habitatAt(p)}
function showPreview(p){if(!p){marker.visible=false;footprint.visible=false;lastPreview=null;$('#connectionPath').setAttribute('d','');return;}lastPreview=p;marker.position.set(p.x,Math.max(.12,world.placementAt(p.x,p.z)+.1),p.z);marker.visible=true;let color='#9e5c46';footprint.visible=false;if(selected==='branch'&&pendingEndpoint){const plan=previewPlan(p,pendingEndpoint);color=plan.valid?'#4e7560':'#b55242';if(plan.valid){lastPreview={x:plan.x,z:plan.z,base:plan.base};marker.position.set(plan.x,plan.base+.12,plan.z);footprint.visible=true;footprint.rotation.y=plan.yaw;footprint.scale.set(plan.w+(plan.type==='house'?.06:.18),1,plan.d+(plan.type==='house'?.06:.18));}$('#placementHint').textContent=plan.valid?`${styles[plan.type][plan.defaultStyle]} · ${['小','中','大'][plan.tier]}${plan.shrunk?'（顺应山势缩小）':''}${plan.snapped?' · 微调至邻近山地':''} · 点击插入`:plan.reason;}else if(selected==='flower'){const plan=flowerPlanAt(p);$('#placementHint').textContent=`${flowerSpecies[plan.species].label} · ${plan.count}朵${plan.habitat==='mountain'?' · 山地低矮疏朗':' · 平地舒展成簇'} · 点击栽种`;}else if(selected==='leaf'){$('#placementHint').textContent=habitatAt(p)==='mountain'?'山地 · 将随机生成松树、枫树或花树':'平地 · 将生成垂柳';}ring.material.color.set(color);dot.material.color.set(color);updateConnector();}
function updateConnector(){if(!selected||!lastPreview){$('#connectionPath').setAttribute('d','');return}const q=marker.position.clone().project(world.camera),x=(q.x*.5+.5)*innerWidth,y=(-q.y*.5+.5)*innerHeight;const r=$('#placementPad').getBoundingClientRect();const sx=r.left+r.width*.5,sy=r.top+r.height*.64;$('#connectionPath').setAttribute('d',`M${sx},${sy} Q${sx-65},${sy+45} ${x},${y}`)}
$('#placementPad').addEventListener('pointermove',e=>{if(!selected)return;const r=e.currentTarget.getBoundingClientRect();$('#padPoint').hidden=false;$('#padPoint').style.left=(e.clientX-r.left)+'px';$('#padPoint').style.top=(e.clientY-r.top)+'px';pendingEndpoint=endpointAt(e.clientX,e.clientY);showPreview(pointFromPad(e))});$('#placementPad').addEventListener('click',e=>{if(!selected){$('#status').textContent='先选择梅枝、青叶或春花，再在瓶边定落点。';return}const r=e.currentTarget.getBoundingClientRect();const x=e.detail===0?r.left+r.width*.25:e.clientX,y=e.detail===0?r.top+r.height*.30:e.clientY;const p=pointFromPad({clientX:x,clientY:y});place(p,endpointAt(x,y));});
world.canvas.addEventListener('pointermove',e=>{if(selected){const r=$('#placementPad').getBoundingClientRect();pendingEndpoint=endpointAt(r.left+r.width*(.25+(e.clientX/innerWidth)*.5),r.top+r.height*(.18+(e.clientY/innerHeight)*.4));showPreview(world.pickSurface(e.clientX,e.clientY))}});world.canvas.addEventListener('pointerdown',e=>{if(selected&&e.button===0){const p=world.pickSurface(e.clientX,e.clientY),r=$('#placementPad').getBoundingClientRect();place(p,endpointAt(r.left+r.width*(.25+(e.clientX/innerWidth)*.5),r.top+r.height*(.18+(e.clientY/innerHeight)*.4)));e.preventDefault()}},{capture:true});
function place(p,endpoint,coDrawOptions){
 if(document.body.dataset.vaseStage!=='creating')return;
 const kind=coDrawOptions?.kind ?? selected;
 if(!p||!kind){$('#status').textContent='这里没有可用落点，请移动到画面内。';return;}
 let plan=null;
 if(kind==='branch'){plan=coDrawOptions?.plan ?? previewPlan(p,endpoint);if(!plan.valid){$('#status').textContent=plan.reason;return;}p={x:plan.x,z:plan.z};if(stemLength(endpoint)<.3){$('#status').textContent='枝条太短，请在离瓶口稍远的位置点击。';return;}}

 const seed=12+entries.length*17,flowerPlan=kind==='flower'?flowerPlanAt(p):null,species=flowerPlan?.species||null,elevation=world.placementAt(p.x,p.z),habitat=flowerPlan?.habitat||null,treeSpecies=kind==='leaf'?(coDrawOptions?.species ?? treeSpeciesFor(habitatAt(p),seed)):null;
 const group=kind==='branch'?createBuilding(plan):kind==='flower'?createSceneFlowerCluster(flowerPlan,elevation):createTreeCluster(seed,treeSpecies,habitatAt(p),p,elevation,Boolean(coDrawOptions)),size=kind==='branch'?1:kind==='leaf'?(group.userData.detailedTree?group.userData.modelScale:3.5):group.userData.recommendedScale;
 group.position.set(p.x,Math.max(.12,elevation),p.z);if(kind==='leaf'&&!coDrawOptions)group.rotation.y=rng(entries.length+47)*Math.PI*2;group.scale.setScalar(.001);world.scene.add(group);
 const amount=kind==='flower'?flowerPlan.count:1,entry={kind,species:kind==='leaf'?group.userData.species||treeSpecies:species,habitat,x:p.x,z:p.z,group,size,plan,style:plan?.defaultStyle,amount,branchId:kind==='branch'?nextBranchId++:null,plant:makeDirectedPlant(kind,endpoint,treeSpecies||species,counts[kind],amount),start:world.time()};
 entries.push(entry);if(kind==='branch')activeBranch=entry;counts[kind]+=amount;$('#lead').classList.add('fade-out');updateCounts();
 $('#status').textContent=`${kind==='branch'?group.name:kind==='leaf'?`${habitatAt(p)==='mountain'?'山地':'平地'}${TREE_SPECIES[treeSpecies].label}`:`${group.userData.habitatLabel}${flowerSpecies[species].sceneLabel} ${amount}朵`}正在你指定的位置生长 · 共 ${entries.length} 枝`;
 marker.visible=false;lastPreview=null;$('#connectionPath').setAttribute('d','');$('#padPoint').hidden=true;
 if(!coDrawOptions){
  $('#selection').textContent='已落定。继续点击，可再插一枝。';
  $('#placementHint').textContent='当前花材仍选中 · 点击另一个位置继续';
 }
 return entry;
}
function updateBranchControls(){const branches=entries.filter(e=>e.kind==='branch');$('#branchTools').hidden=selected!=='branch'||!branches.length;if(!branches.includes(activeBranch))activeBranch=branches.at(-1)||null;$('#branchSelect').innerHTML=branches.map(e=>`<option value="${e.branchId}">第 ${e.branchId} 枝 · ${e.group.name} · ${['小','中','大'][e.plan.tier]}</option>`).join('');if(activeBranch){$('#branchSelect').value=activeBranch.branchId;$('#branchInfo').textContent=`${activeBranch.plan.type==='pavilion'?'山上平台':'地面'} · ${styles[activeBranch.plan.type].length} 款可切换`;}}
function removeEntry(e){if(!e)return;entries.splice(entries.indexOf(e),1);dispose(e.group);dispose(e.plant);counts[e.kind]-=e.amount||1;updateCounts();$('#status').textContent='已撤去枝条及其对应建筑或花木。';}
$('#branchSelect').addEventListener('change',e=>{activeBranch=entries.find(t=>String(t.branchId)===e.target.value);updateBranchControls();$('#status').textContent=`已选中第 ${activeBranch.branchId} 枝，对应${activeBranch.group.name}。`;});
$('#swapStyle').addEventListener('click',()=>{if(!activeBranch)return;const e=activeBranch;e.style=(e.style+1)%styles[e.plan.type].length;dispose(e.group);e.group=createBuilding(e.plan,e.style);world.scene.add(e.group);e.start=world.time();updateBranchControls();$('#status').textContent=`第 ${e.branchId} 枝已换为${e.group.name}，位置和尺寸保持不变。`;});
$('#removeBranch').addEventListener('click',()=>removeEntry(activeBranch));
addEventListener('model-theme-change',event=>{
 const themeId=event.detail?.themeId;
 for(const entry of entries){
  if(entry.kind==='branch')applyBuildingTheme(entry.group,themeId);
  if(entry.kind==='leaf')applyTreeTheme(entry.group,themeId);
  if(entry.kind==='flower')applyFlowerTheme(entry.group,themeId);
  applyFlowerTheme(entry.plant,themeId);
 }
});
function updateCounts(){for(const k of Object.keys(counts))$(`#count-${k}`).textContent=String(counts[k]).padStart(2,'0');$('#total').textContent=entries.length?`${entries.length} 枝 · 成境`:'零枝 · 待春';$('#undo').disabled=!entries.length;updateBranchControls();coDraw.sync()}
function dispose(g){disposeBuildingMaterials(g);g.removeFromParent();const geometries=new Set(),materials=new Set();g.traverse(o=>{if(o.geometry&&!g.userData.detailedTree&&![leafGeo,petalGeo,budGeo].includes(o.geometry)&&!isSharedFlowerGeometry(o.geometry))geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])if(m&&(m.userData.botanicalMaterial||m.userData.flowerPaletteMaterial||(g.userData.flowerContext==='vase'&&m.userData.flowerColorRole)))materials.add(m)});geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose())}
$('#undo').addEventListener('click',()=>removeEntry(entries.at(-1)));
function clearPlanting(){for(const e of entries){dispose(e.group);dispose(e.plant)}entries=[];coDraw.reset();activeBranch=null;nextBranchId=1;counts={branch:0,leaf:0,flower:0};updateCounts();modeSet('draw');$('#status').textContent='按住鼠标在画中落笔，开始造境。'}$('#clearBtn').addEventListener('click',clearPlanting);$('#demoBtn').addEventListener('click',()=>{clearPlanting();world.demo();$('#status').textContent='这是一幅示例山水，可以继续画山或在瓶边指定屋舍、林木的位置。'});$('#drawMode').addEventListener('click',()=>modeSet('draw'));$('#viewMode').addEventListener('click',()=>modeSet('view'));$('#cancel').addEventListener('click',()=>modeSet(mode));document.querySelectorAll('.material').forEach(b=>b.addEventListener('click',()=>select(b.dataset.kind)));document.querySelectorAll('[data-species]').forEach(b=>b.addEventListener('click',()=>select('flower',b.dataset.species)));addEventListener('keydown',e=>{if(e.key==='Escape'&&selected)modeSet(mode)});addEventListener('landscape-stroke',()=>{$('#status').textContent='山势随笔而起。可再描一笔加高，或拾花定落点。'});
function updateScenery(time) {
  for (const e of entries) {
    const grow = ease((time - e.start) / sceneryGrowthDuration);
    if (e.kind === 'leaf' && e.group.userData.treeCluster) {
      fitTreeCluster(e, grow);
    } else {
      e.group.scale.setScalar(Math.max(.001, e.size * grow));
      e.group.position.y = Math.max(.08, world.placementAt(e.x, e.z));
    }
    if (e.kind === 'branch') fitFoundation(e.group, e.plan, e.x, e.z, world.placementAt);
    e.plant.scale.y = Math.max(.001, ease((time - e.start) / .7));
  }
}
function animate(){requestAnimationFrame(animate);const t=world.time();updateScenery(t);if(selected&&lastPreview){marker.position.y=Math.max(.12,(lastPreview.base??world.placementAt(lastPreview.x,lastPreview.z))+.1);ring.scale.setScalar(1+Math.sin(t*3)*.05);updateConnector()}vaseRenderer.render(vaseScene,vaseCamera)}modeSet('draw');
initVaseIntro({
 onShape:updateVaseShape,
 onFocus(height,active){sculptHeight=height;sculpting=active;updateSculptRing();},
 pointAt(clientX,clientY,onSurface){
  const r=$('#vaseCanvas').getBoundingClientRect();if(!r.width||!r.height)return null;
  ndc.set((clientX-r.left)/r.width*2-1,-(clientY-r.top)/r.height*2+1);
  vaseCamera.updateMatrixWorld();vaseMesh.updateWorldMatrix(true,false);vaseRay.setFromCamera(ndc,vaseCamera);
  if(onSurface){const hit=vaseRay.intersectObject(vaseMesh,false)[0];return hit?hit.point:null;}
  return vaseRay.ray.intersectPlane(vasePlane,new THREE.Vector3());
 },
 onStage(stage){const creating=stage==='creating';world.setInteractionEnabled(creating);modeSet('draw');vaseCamera.position.set(0,creating?2.6:1.65,creating?6.8:4.3);vaseCamera.lookAt(0,creating?1.65:.82,0);vaseCamera.zoom=creating?1.1:1;vaseCamera.updateProjectionMatrix();syncCreationStage();resizeVase();},
 onRestart(){world.reset();clearPlanting();}
});
animate();

// Shared integration entry points for the other project modules.
export {select as selectMaterial,place as placeAt};
