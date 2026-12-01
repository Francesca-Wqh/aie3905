import * as THREE from 'three';
import {bladeGeometry,curvedStem} from './plants/botanical-geometry.js?v=botanical1';
import {applyFlowerTheme as applyModelFlowerTheme} from './model-theme.js?v=modeltheme1';

const sharedGeometries = new Set();
const shared = geometry => {
  geometry.userData.sharedFlowerGeometry = true;
  sharedGeometries.add(geometry);
  return geometry;
};

const petalGeometry = shared(bladeGeometry('peach',true));
const petalForms=Object.fromEntries(['magnolia','peach','narcissus','camellia','azalea'].map(key=>[key,shared(bladeGeometry(key,true))]));
const budGeometry = shared(new THREE.SphereGeometry(1, 7, 5));
const leafGeometry = shared(bladeGeometry('flowering').translate(0,-.5,0).scale(1,2,1));
const centerGeometry = shared(new THREE.SphereGeometry(1, 8, 6));
const trumpetGeometry = shared(new THREE.LatheGeometry([[.40,-.5],[.42,-.28],[.58,.06],[.82,.34],[1,.5],[.92,.53],[.76,.36],[.53,.08],[.36,-.28]].map(([r,y])=>new THREE.Vector2(r,y)),32));
const bulbGeometry = shared(new THREE.SphereGeometry(1, 8, 5));
const stamenGeometry = shared(new THREE.CylinderGeometry(0.65, 0.45, 1, 5));
const antherGeometry = shared(new THREE.SphereGeometry(1, 6, 4));

const materials = {
  magnoliaBark: new THREE.MeshStandardMaterial({color: '#6b5145', roughness: 0.95}),
  magnoliaPetal: new THREE.MeshStandardMaterial({color: '#fff9f5', emissive: '#fff0ec', emissiveIntensity: 0.22, roughness: 0.8}),
  magnoliaBlush: new THREE.MeshStandardMaterial({color: '#ffc2ce', emissive: '#e86d8b', emissiveIntensity: 0.3, roughness: 0.8}),
  magnoliaLeaf: new THREE.MeshStandardMaterial({color: '#8db979', roughness: 0.9}),
  peachBark: new THREE.MeshStandardMaterial({color: '#70473d', roughness: 0.95}),
  peachPetal: new THREE.MeshStandardMaterial({color: '#e99cac', emissive: '#ff4e84', emissiveIntensity: 0.38, roughness: 0.76}),
  peachPetalLight: new THREE.MeshStandardMaterial({color: '#f3c4ce', emissive: '#ff8eae', emissiveIntensity: 0.3, roughness: 0.78}),
  peachBud: new THREE.MeshStandardMaterial({color: '#d67d91', emissive: '#f4316c', emissiveIntensity: 0.4, roughness: 0.78}),
  peachLeaf: new THREE.MeshStandardMaterial({color: '#82b772', roughness: 0.88}),
  narcissusStem: new THREE.MeshStandardMaterial({color: '#77ad70', roughness: 0.9}),
  narcissusLeaf: new THREE.MeshStandardMaterial({color: '#86ba78', roughness: 0.9, side: THREE.DoubleSide}),
  narcissusPetal: new THREE.MeshStandardMaterial({color: '#fffef8', emissive: '#fff7d7', emissiveIntensity: 0.25, roughness: 0.8}),
  narcissusTrumpet: new THREE.MeshStandardMaterial({color: '#ffd94d', emissive: '#f3a600', emissiveIntensity: 0.32, roughness: 0.76, side: THREE.DoubleSide}),
  bulb: new THREE.MeshStandardMaterial({color: '#cbb985', roughness: 0.95}),
  camelliaBark: new THREE.MeshStandardMaterial({color: '#5c4940', roughness: 0.95}),
  camelliaPetal: new THREE.MeshStandardMaterial({color: '#d67d91', emissive: '#ca3a69', emissiveIntensity: 0.25, roughness: 0.78}),
  camelliaPetalLight: new THREE.MeshStandardMaterial({color: '#edb0bf', emissive: '#e96f91', emissiveIntensity: 0.24, roughness: 0.78}),
  camelliaLeaf: new THREE.MeshStandardMaterial({color: '#315d43', roughness: 0.88}),
  azaleaBark: new THREE.MeshStandardMaterial({color: '#6b5145', roughness: 0.95}),
  azaleaPetal: new THREE.MeshStandardMaterial({color: '#d85b9d', emissive: '#a53276', emissiveIntensity: 0.28, roughness: 0.78}),
  azaleaPetalLight: new THREE.MeshStandardMaterial({color: '#ff9fc8', emissive: '#df5f9a', emissiveIntensity: 0.26, roughness: 0.78}),
  azaleaCenter: new THREE.MeshStandardMaterial({color: '#ffd56b', emissive: '#eaa83b', emissiveIntensity: 0.25, roughness: 0.76}),
  azaleaLeaf: new THREE.MeshStandardMaterial({color: '#5c8b5c', roughness: 0.88}),
  stamen: new THREE.MeshStandardMaterial({color: '#e6a83f', emissive: '#bc6c1b', emissiveIntensity: 0.22, roughness: 0.72}),
  vaseStem: new THREE.MeshStandardMaterial({color: '#706051', roughness: 0.95}),
  vasePetal: new THREE.MeshStandardMaterial({color: '#f6b8cf', emissive: '#ec9ac5', emissiveIntensity: 0.22, roughness: 0.8, side: THREE.DoubleSide}),
  vasePetalViolet: new THREE.MeshStandardMaterial({color: '#b79acb', emissive: '#a582be', emissiveIntensity: 0.2, roughness: 0.8, side: THREE.DoubleSide}),
  vaseBud: new THREE.MeshStandardMaterial({color: '#bbc193', roughness: 0.85})
};

for(const [name,material] of Object.entries(materials)){if(/petal|leaf/i.test(name)){material.vertexColors=true;material.side=THREE.DoubleSide;}if(material.emissiveIntensity)material.emissiveIntensity=Math.min(.12,material.emissiveIntensity);}

const materialRoles = new Map(Object.entries(materials).map(([name, material]) => {
  const role = /leaf/i.test(name) ? 'leaf' : /bark|stem/i.test(name) ? 'stem' : /bulb/i.test(name) ? 'bulb' : /trumpet|center|stamen/i.test(name) ? 'center' : /petal|bud/i.test(name) ? 'petal' : null;
  return [material, role];
}));

export const flowerSpecies = {
  magnolia: {label: '玉兰', sceneLabel: '玉兰树', sceneScale: 1.3, habitats: ['ground', 'mountain']},
  peach: {label: '桃花', sceneLabel: '桃花树', sceneScale: 1.4, habitats: ['ground', 'mountain']},
  narcissus: {label: '水仙', sceneLabel: '水仙簇', sceneScale: 1.0, habitats: ['ground']},
  camellia: {label: '山茶花', sceneLabel: '山茶花丛', sceneScale: 1.1, habitats: ['mountain']},
  azalea: {label: '杜鹃', sceneLabel: '杜鹃丛', sceneScale: 0.95, habitats: ['ground', 'mountain']}
};

export function canPlantFlower(species, habitat) {
  const key = flowerSpecies[species] ? species : 'magnolia';
  return flowerSpecies[key].habitats.includes(habitat === 'mountain' ? 'mountain' : 'ground');
}

const random = value => {
  const n = Math.sin(value * 127.1 + 93.7) * 43758.5453;
  return n - Math.floor(n);
};

export function chooseFlowerSpecies(habitat = 'ground', seed = 1) {
  const pool = Object.keys(flowerSpecies).filter(species => canPlantFlower(species, habitat));
  return pool[Math.floor(random(seed + 13) * pool.length)];
}

export function flowerClusterSize(habitat = 'ground', seed = 1, nearby = 0) {
  if (habitat === 'mountain') return 3 + Math.floor(random(seed + 29) * 4);
  if (nearby > 0) return 1;
  return 1 + Math.floor(random(seed + 29) * 3);
}

function tube(points,radius,material,radialSegments=8){
 return curvedStem(points,radius,Math.max(.001,radius*.18),material,'flower-stem',Math.max(24,points.length*9));
}

function branchBetween(a, b, radius, material) {
  const delta = b.clone().sub(a);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.55, radius, delta.length(), 7), material);
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
  return mesh;
}

function orientY(object, direction) {
  object.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.clone().normalize());
}

function orientPetal(object,direction){
 const y=direction.clone().normalize(),x=new THREE.Vector3(-y.z,0,y.x).normalize(),z=x.clone().cross(y).normalize();
 x.copy(y).cross(z).normalize();object.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z));
}

function addSepals(parent, scale, material, name, count = 5, rotation = 0) {
  for (let index = 0; index < count; index++) {
    const angle = index / count * Math.PI * 2 + rotation;
    const sepal = new THREE.Mesh(leafGeometry, material);
    sepal.name = name;
    sepal.scale.set(0.012 * scale, 0.031 * scale, 0.009 * scale);
    sepal.position.set(Math.cos(angle) * 0.034 * scale, -0.018 * scale, Math.sin(angle) * 0.034 * scale);
    orientPetal(sepal,new THREE.Vector3(Math.cos(angle),-.45,Math.sin(angle)));
    parent.add(sepal);
  }
}

function addStamens(parent, scale, count = 6, rotation = 0) {
  for (let index = 0; index < count; index++) {
    const angle = index / count * Math.PI * 2 + rotation;
    const radial = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
    const stem = new THREE.Mesh(stamenGeometry, materials.stamen);
    stem.name = 'flower-stamen';
    stem.scale.set(0.006 * scale, 0.055 * scale, 0.006 * scale);
    stem.position.copy(radial).multiplyScalar(0.018 * scale);
    stem.position.y = 0.044 * scale;
    parent.add(stem);
    const anther = new THREE.Mesh(antherGeometry, materials.stamen);
    anther.name = 'flower-anther';
    anther.scale.setScalar(0.009 * scale);
    anther.position.copy(radial).multiplyScalar(0.019 * scale);
    anther.position.y = 0.081 * scale;
    parent.add(anther);
  }
}

function addMagnoliaBloom(parent, position, scale = 1, open = 1) {
  const bloom=new THREE.Group();bloom.name='magnolia-bloom';
  const count=scale>.55?9:6;
  for(let i=0;i<count;i++){
    const inner=i>=6,angle=(inner?i-6:i)/(inner?3:6)*Math.PI*2+(inner?.45:0),radial=new THREE.Vector3(Math.cos(angle),0,Math.sin(angle));
    const petal=new THREE.Mesh(petalForms.magnolia,i%3===0?materials.magnoliaBlush:materials.magnoliaPetal);
    petal.scale.set((inner?.056:.075)*scale,(inner?.16:.195)*scale,.043*scale);
    petal.position.copy(radial).multiplyScalar((inner?.035:.073)*scale*open).add(new THREE.Vector3(0,(inner?.07:.045)*scale,0));
    orientPetal(petal,radial.multiplyScalar((inner?.45:.82)*open).add(new THREE.Vector3(0,.88,0)));bloom.add(petal);
  }
  const center=new THREE.Mesh(centerGeometry,materials.narcissusTrumpet);center.scale.set(.025*scale,.045*scale,.025*scale);center.position.y=.07*scale;bloom.add(center);
  addSepals(bloom,scale,materials.magnoliaLeaf,'magnolia-sepal',3);addStamens(bloom,scale,6);
  bloom.position.copy(position);parent.add(bloom);return bloom;
}

function addMagnoliaBud(parent, position, scale = 1) {
  const bud = new THREE.Mesh(budGeometry, materials.magnoliaBlush);
  bud.name = 'magnolia-bud';
  bud.scale.set(0.05 * scale, 0.12 * scale, 0.05 * scale);
  bud.position.copy(position);
  parent.add(bud);
}

function addPeachBloom(parent, position, scale = 1, rotation = 0) {
  const bloom = new THREE.Group();
  bloom.name = 'peach-bloom';
  for (let i = 0; i < 5; i++) {
    const angle = i / 5 * Math.PI * 2 + rotation;
    const radial = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
    const petal = new THREE.Mesh(petalForms['peach'], i % 2 ? materials.peachPetal : materials.peachPetalLight);
    petal.scale.set(0.046 * scale, 0.085 * scale, 0.024 * scale);
    petal.position.copy(radial).multiplyScalar(0.055 * scale);
    orientPetal(petal, radial.clone().multiplyScalar(0.84).add(new THREE.Vector3(0, 0.26, 0)));
    bloom.add(petal);
  }
  const center = new THREE.Mesh(centerGeometry, materials.narcissusTrumpet);
  center.scale.set(0.022 * scale, 0.014 * scale, 0.022 * scale);
  center.position.y = 0.016 * scale;
  bloom.add(center);
  addSepals(bloom, scale, materials.peachLeaf, 'peach-sepal', 5, rotation);
  addStamens(bloom, scale, 5, rotation);
  bloom.position.copy(position);
  parent.add(bloom);
  return bloom;
}

function addPeachBud(parent, position, scale = 1) {
  const bud = new THREE.Mesh(budGeometry, materials.peachBud);
  bud.name = 'peach-bud';
  bud.scale.set(0.035 * scale, 0.064 * scale, 0.035 * scale);
  bud.position.copy(position);
  parent.add(bud);
}

function addPeachLeaf(parent, position, scale = 1, rotation = 0) {
  const leaf = new THREE.Mesh(leafGeometry, materials.peachLeaf);
  leaf.name = 'peach-leaf';
  leaf.scale.set(0.028 * scale, 0.09 * scale, 0.012 * scale);
  leaf.position.copy(position);
  leaf.rotation.set(0, rotation, rotation * 0.18);
  parent.add(leaf);
}

function addNarcissusBloom(parent, position, scale = 1, tilt = 0) {
  const bloom = new THREE.Group();
  bloom.name = 'narcissus-bloom';
  for (let i = 0; i < 6; i++) {
    const angle = i / 6 * Math.PI * 2;
    const radial = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
    const petal = new THREE.Mesh(petalForms['narcissus'], materials.narcissusPetal);
    petal.scale.set(0.04 * scale, 0.105 * scale, 0.018 * scale);
    petal.position.copy(radial).multiplyScalar(0.07 * scale);
    orientPetal(petal, radial.clone().multiplyScalar(0.9).add(new THREE.Vector3(0, 0.12, 0)));
    bloom.add(petal);
  }
  const trumpet = new THREE.Mesh(trumpetGeometry, materials.narcissusTrumpet);
  trumpet.scale.set(0.037 * scale, 0.07 * scale, 0.037 * scale);
  trumpet.position.y = 0.035 * scale;
  bloom.add(trumpet);
  addSepals(bloom, scale, materials.narcissusLeaf, 'narcissus-sepal', 6);
  addStamens(bloom, scale, 6);
  bloom.position.copy(position);
  bloom.rotation.z = tilt;
  parent.add(bloom);
  return bloom;
}

function addCamelliaBloom(parent, position, scale = 1, rotation = 0) {
  const bloom = new THREE.Group();
  bloom.name = 'camellia-bloom';
  for (let ring = 0; ring < 2; ring++) {
    const count = ring ? 7 : 6;
    for (let i = 0; i < count; i++) {
      const angle = i / count * Math.PI * 2 + rotation + ring * 0.24;
      const radial = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
      const petal = new THREE.Mesh(petalForms['camellia'], ring ? materials.camelliaPetalLight : materials.camelliaPetal);
      const petalScale = ring ? 0.075 : 0.062;
      petal.scale.set(petalScale * scale, (ring ? 0.115 : 0.095) * scale, 0.032 * scale);
      petal.position.copy(radial).multiplyScalar((ring ? 0.08 : 0.055) * scale).add(new THREE.Vector3(0, 0.02 * scale, 0));
      orientPetal(petal, radial.clone().multiplyScalar(0.78).add(new THREE.Vector3(0, 0.22, 0)));
      bloom.add(petal);
    }
  }
  const center = new THREE.Mesh(centerGeometry, materials.narcissusTrumpet);
  center.scale.setScalar(0.028 * scale);
  center.position.y = 0.025 * scale;
  bloom.add(center);
  addSepals(bloom, scale, materials.camelliaLeaf, 'camellia-sepal', 5, rotation);
  addStamens(bloom, scale, 8, rotation);
  bloom.position.copy(position);
  parent.add(bloom);
  return bloom;
}

function addAzaleaBloom(parent, position, scale = 1, rotation = 0) {
  const bloom = new THREE.Group();
  bloom.name = 'azalea-bloom';
  for (let i = 0; i < 5; i++) {
    const angle = i / 5 * Math.PI * 2 + rotation;
    const radial = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
    const petal = new THREE.Mesh(petalForms['azalea'], i % 2 ? materials.azaleaPetal : materials.azaleaPetalLight);
    petal.scale.set(0.052 * scale, 0.095 * scale, 0.026 * scale);
    petal.position.copy(radial).multiplyScalar(0.06 * scale);
    orientPetal(petal, radial.clone().multiplyScalar(0.82).add(new THREE.Vector3(0, 0.3, 0)));
    bloom.add(petal);
  }
  const center = new THREE.Mesh(centerGeometry, materials.azaleaCenter);
  center.scale.setScalar(0.022 * scale);
  center.position.y = 0.02 * scale;
  bloom.add(center);
  addSepals(bloom, scale, materials.azaleaLeaf, 'azalea-sepal', 5, rotation);
  addStamens(bloom, scale, 5, rotation);
  bloom.position.copy(position);
  parent.add(bloom);
  return bloom;
}

function ribbonLeaf(height,width,bend,material){
 const positions=[],colors=[],indices=[],segments=24,across=4;
 for(let i=0;i<=segments;i++)for(let j=0;j<=across;j++){
  const t=i/segments,q=j/across*2-1,w=width*Math.pow(Math.max(0,Math.sin(Math.PI*(.09+.91*t))),.6);
  positions.push(bend*t*t+q*w,height*t,.035*t*t+.018*Math.sin(Math.PI*t)*(1-q*q));
  const v=.78+.22*(1-Math.abs(q));colors.push(v,v,v);
 }
 for(let i=0;i<segments;i++)for(let j=0;j<across;j++){const a=i*(across+1)+j,b=a+across+1;indices.push(a,a+1,b,a+1,b+1,b);}
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.setIndex(indices);geometry.computeVertexNormals();const leaf=new THREE.Mesh(geometry,material);leaf.name='narcissus-ribbon-leaf';return leaf;
}

function normalizedEndpoint(endpoint) {
  return endpoint.clone().sub(new THREE.Vector3(0, 1.54, 0));
}

function curvedVaseY(endY, progress, variationLift = 0) {
  const lift = endY < 0 ? Math.min(0.28, -endY * 0.48 + 0.06) : variationLift;
  return endY * progress + lift * Math.sin(Math.PI * progress);
}

const vaseVariations = [
  {x: -0.18, y: 0.01, z: 0.035, bend: 0.13},
  {x: 0.22, y: -0.035, z: -0.075, bend: -0.18},
  {x: -0.2, y: 0.05, z: 0.095, bend: 0.21},
  {x: 0.25, y: 0.015, z: 0.05, bend: -0.24},
  {x: -0.28, y: -0.02, z: -0.1, bend: 0.27},
  {x: 0.1, y: 0.075, z: 0.12, bend: -0.15},
  {x: -0.15, y: 0.1, z: -0.13, bend: 0.18},
  {x: 0.3, y: -0.055, z: 0.1, bend: -0.28}
];

function variedVaseEndpoint(endpoint, variation) {
  const end = normalizedEndpoint(endpoint);
  const slot = vaseVariations[Math.abs(Math.floor(variation)) % vaseVariations.length];
  return {end, bend: slot.bend, depth: slot.z, fan: slot.x, lift: slot.y};
}

function createVaseMagnolia(endpoint, variation = 0) {
  const group = new THREE.Group();
  group.name = 'vase-magnolia-branch';
  const {end, bend, depth, lift} = variedVaseEndpoint(endpoint, variation);
  const {mesh, curve} = tube([
    new THREE.Vector3(),
    new THREE.Vector3(end.x * 0.1 + bend * 0.7, curvedVaseY(end.y, 0.24, lift), depth * 0.45),
    new THREE.Vector3(end.x * 0.34 - bend * 0.5, curvedVaseY(end.y, 0.49, lift), -depth * 0.55),
    new THREE.Vector3(end.x * 0.72 + bend * 0.22, curvedVaseY(end.y, 0.78, lift), depth * 0.72),
    end
  ], 0.022, materials.magnoliaBark, 8);
  group.add(mesh);
  for (let i = 0; i < 3; i++) {
    const t = [0.48,0.76,0.90][i];
    const start = curve.getPoint(t);
    const side = i % 2 ? 1 : -1;
    const tip = start.clone().add(new THREE.Vector3(side * (0.18 + i * 0.025), 0.13 + i * 0.025, 0.025));
    group.add(branchBetween(start, tip, 0.008, materials.magnoliaBark));
    if (i === 1) addMagnoliaBud(group, tip, 0.72);
    else addMagnoliaBloom(group, tip, 0.75 + i * 0.08, 0.82);
  }
  addMagnoliaBloom(group, end, 1.05, 1);
  addMagnoliaBud(group, curve.getPoint(0.68).add(new THREE.Vector3(0, 0.05, 0.03)), 0.6);
  group.position.y = 1.54;
  return group;
}

function createVasePeach(endpoint, variation = 0, flowerCount = 1) {
  const group = new THREE.Group();
  group.name = 'vase-flowering-spray';
  const {end, bend, depth, fan, lift} = variedVaseEndpoint(endpoint, variation);
  const {mesh, curve} = tube([
    new THREE.Vector3(),
    new THREE.Vector3(end.x * 0.1 + bend * 0.45, curvedVaseY(end.y, 0.18, lift), depth * 0.25),
    new THREE.Vector3(end.x * 0.33 + fan * 0.18 - bend * 0.3, curvedVaseY(end.y, 0.42, lift) + 0.035, -depth * 0.6),
    new THREE.Vector3(end.x * 0.76 + bend * 0.2, curvedVaseY(end.y, 0.74, lift) - 0.01, depth * 0.48),
    end
  ], 0.009, materials.vaseStem, 7);
  mesh.name = 'peach-main-branch';
  group.add(mesh);
  const branchCount = Math.max(3, Math.min(5, Math.floor(flowerCount) + 2));
  for (let i = 0; i < branchCount; i++) {
    const t = 0.46 + Math.pow(i / Math.max(1, branchCount - 1), .65) * .43;
    const start = curve.getPoint(t);
    const side = i % 2 ? -1 : 1;
    const reach = 0.21 + (i % 3) * 0.04 + random(variation * 11 + i * 7) * 0.07;
    const tip = start.clone().add(new THREE.Vector3(side * reach + fan * 0.35, 0.06 + Math.max(0, end.y) * 0.11 + i * 0.025, (i - (branchCount - 1) / 2) * 0.036));
    const twigMid = start.clone().lerp(tip, 0.56).add(new THREE.Vector3(side * 0.015, 0.03, depth * 0.2));
    const {mesh: twig, curve: twigCurve} = tube([start, twigMid, tip], 0.0038, materials.vaseStem, 6);
    twig.name = 'peach-side-twig';
    group.add(twig);
    const bloomScale = 0.65 + random(variation * 19 + i * 7 + 3) * 0.38;
    const bloom = addPeachBloom(group, tip, bloomScale, i * .43 + variation);
    bloom.rotation.set(
      Math.PI/2 + (random(variation * 17 + i * 5 + 2) - 0.5) * 0.65,
      (random(variation * 23 + i * 7 + 9) - 0.5) * 1.1,
      side * (0.18 + random(variation * 11 + i * 13 + 6) * 0.65)
    );
    const budStart = twigCurve.getPoint(0.65);
    const budTip = budStart.clone().add(new THREE.Vector3(side * 0.075, 0.045, 0.01));
    group.add(branchBetween(budStart, budTip, 0.0024, materials.vaseStem));
    const bud = new THREE.Mesh(budGeometry, materials.vaseBud);
    bud.name = 'peach-bud';
    bud.position.copy(budTip);
    bud.scale.set(0.014, 0.026, 0.013);
    group.add(bud);
  }
  const terminalBloom = addPeachBloom(group, end, 0.72 + random(variation + 41) * 0.24, variation);
  terminalBloom.rotation.set(Math.PI/2 + (random(variation + 37) - 0.5) * 0.65, variation * 0.2, (random(variation + 29) - 0.5) * 0.9);
  group.position.y = 1.54;
  return group;
}

function createVaseNarcissus(endpoint, variation = 0) {
  const group = new THREE.Group();
  group.name = 'vase-narcissus-spray';
  const {end, bend, depth} = variedVaseEndpoint(endpoint, variation);
  for (let i = 0; i < 2; i++) {
    const side=i?1:-1;
    const leaf = ribbonLeaf(end.y * (i ? .66 : .53), .014, side*.085 + end.x*.06 + bend*.16, materials.narcissusLeaf);
    leaf.name = 'vase-narcissus-leaf';
    leaf.position.x = side*.022;
    leaf.position.z = side*.018;
    leaf.rotation.y = side*.32;
    group.add(leaf);
  }
  for (let i = 0; i < 2; i++) {
    const offset = new THREE.Vector3(i ? -0.11 : 0, -i * 0.1, i * 0.025);
    const target = end.clone().add(offset);
    const {mesh} = tube([
      new THREE.Vector3((i - 0.5) * 0.025, 0, 0),
      new THREE.Vector3(target.x * 0.16 + bend * (i ? -0.45 : 0.45), curvedVaseY(target.y, 0.32), depth * (i ? 0.45 : -0.35)),
      new THREE.Vector3(target.x * 0.64 - bend * (i ? -0.2 : 0.2), curvedVaseY(target.y, 0.72), -depth * 0.3),
      target
    ], 0.008, materials.narcissusStem, 6);
    group.add(mesh);
    const bloom = addNarcissusBloom(group, target, 1.05 - i * 0.08, i ? 0.18 : -0.13);
    bloom.rotation.x = Math.PI * .45;
  }
  group.position.y = 1.54;
  return group;
}

function createSceneMagnolia(seed) {
  const group = new THREE.Group();
  group.name = 'scene-magnolia-tree';
  const trunk = tube([
    new THREE.Vector3(),
    new THREE.Vector3(-0.025, 0.24, 0),
    new THREE.Vector3(0.03, 0.46, 0.01),
    new THREE.Vector3(0.045, 0.68, 0)
  ], 0.048, materials.magnoliaBark, 8);
  trunk.mesh.name = 'magnolia-trunk';
  group.add(trunk.mesh);
  const spread = [-1, -0.38, 0.38, 1];
  spread.forEach((direction, branchIndex) => {
    const origin = trunk.curve.getPoint(0.62 + branchIndex * 0.11);
    const top = new THREE.Vector3(direction * (0.42 + random(seed + branchIndex * 17) * 0.09),
      0.89 + (1 - Math.abs(direction)) * 0.26, (branchIndex % 2 ? -1 : 1) * 0.1);
    const primary = tube([origin,
      origin.clone().lerp(top, 0.4).add(new THREE.Vector3(-direction * 0.045, 0.08, 0)),
      top], 0.023, materials.magnoliaBark);
    primary.mesh.name = 'magnolia-primary-branch';
    group.add(primary.mesh);
    for (let secondaryIndex = 0; secondaryIndex < 3; secondaryIndex++) {
      const start = primary.curve.getPoint(0.48 + secondaryIndex * 0.21);
      const side = secondaryIndex - 1;
      const tip = top.clone().add(new THREE.Vector3(
        direction * (0.13 + secondaryIndex * 0.085) + side * 0.1,
        0.01 + side * 0.1 + random(seed + branchIndex * 31 + secondaryIndex * 7) * 0.13,
        side * 0.16 + (branchIndex % 2 ? -0.06 : 0.06)
      ));
      const secondary = tube([start,
        start.clone().lerp(tip, 0.52).add(new THREE.Vector3(-direction * 0.02, 0.045, 0)),
        tip], 0.009, materials.magnoliaBark, 6);
      secondary.mesh.name = 'magnolia-secondary-branch';
      group.add(secondary.mesh);
      for (let twigIndex = 0; twigIndex < 3; twigIndex++) {
        const blossomIndex = branchIndex * 9 + secondaryIndex * 3 + twigIndex;
        const twigStart = secondary.curve.getPoint(0.46 + twigIndex * 0.24);
        const twigTip = twigStart.clone().add(new THREE.Vector3(
          direction * (0.12 + random(seed + blossomIndex * 13) * 0.11) + (twigIndex - 1) * 0.07,
          (twigIndex - 1) * 0.08 + random(seed + blossomIndex * 19) * 0.085,
          (twigIndex - 1) * 0.06
        ));
        group.add(branchBetween(twigStart, twigTip, 0.0038, materials.magnoliaBark));
        const bloom = addMagnoliaBloom(group, twigTip, 0.3 + random(seed + blossomIndex * 23) * 0.15, 0.75);
        bloom.rotation.set((random(seed + blossomIndex * 5) - 0.5) * 0.65,
          random(seed + blossomIndex * 11) * Math.PI * 2, direction * 0.2);
        if (twigIndex !== 1) {
          const flowerPosition = twigStart.clone().lerp(twigTip, 0.66);
          const smallBloom = addMagnoliaBloom(group, flowerPosition, 0.24 + random(seed + blossomIndex * 29) * 0.08, 0.62);
          smallBloom.rotation.z = direction * 0.4;
        }
        if (twigIndex === 1) addMagnoliaBud(group, twigTip.clone().lerp(twigStart, 0.25), 0.35);
      }
    }
  });
  return group;
}

function createScenePeach(seed) {
  const group = new THREE.Group();
  group.name = 'scene-peach-tree';
  const trunk = tube([
    new THREE.Vector3(),
    new THREE.Vector3(-0.025, 0.3, 0),
    new THREE.Vector3(0.015, 0.54, 0.01),
    new THREE.Vector3(0.035, 0.68, 0)
  ], 0.038, materials.peachBark);
  trunk.mesh.name = 'peach-trunk';
  group.add(trunk.mesh);
  for (let branchIndex = 0; branchIndex < 7; branchIndex++) {
    const angle = branchIndex / 7 * Math.PI * 2 + random(seed) * 0.3;
    const radial = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
    const origin = trunk.curve.getPoint(0.65 + branchIndex * 0.04);
    const end = origin.clone().add(new THREE.Vector3(radial.x * (0.43 + random(seed + branchIndex * 11) * 0.12),
      0.23 + random(seed + branchIndex * 7) * 0.26, radial.z * (0.4 + random(seed + branchIndex * 13) * 0.13)));
    const primary = tube([origin, origin.clone().lerp(end, 0.53).add(new THREE.Vector3(0, 0.085, 0)), end], 0.017, materials.peachBark);
    group.add(primary.mesh);
    for (let secondaryIndex = 0; secondaryIndex < 3; secondaryIndex++) {
      const start = primary.curve.getPoint(0.45 + secondaryIndex * 0.24);
      const tangent = new THREE.Vector3(-radial.z, 0, radial.x);
      const side = secondaryIndex === 1 ? 0 : secondaryIndex === 0 ? -1 : 1;
      const tip = end.clone().addScaledVector(radial, (secondaryIndex - 1) * 0.06 + 0.1)
        .addScaledVector(tangent, side * (0.12 + random(seed + branchIndex * 23 + secondaryIndex) * 0.13));
      tip.y += (secondaryIndex - 1) * 0.065;
      const secondary = tube([start, start.clone().lerp(tip, 0.55).add(new THREE.Vector3(0, 0.045, 0)), tip], 0.006, materials.peachBark, 6);
      group.add(secondary.mesh);
      for (let twigIndex = 0; twigIndex < 4; twigIndex++) {
        const index = branchIndex * 12 + secondaryIndex * 4 + twigIndex;
        const twigStart = secondary.curve.getPoint(0.3 + twigIndex * 0.21);
        const twigTip = twigStart.clone().addScaledVector(radial, 0.09 + random(seed + index * 17) * 0.09)
          .addScaledVector(tangent, (twigIndex % 2 ? 1 : -1) * 0.065);
        twigTip.y += (random(seed + index * 29) - 0.4) * 0.11;
        group.add(branchBetween(twigStart, twigTip, 0.0028, materials.peachBark));
        for (let blossomIndex = 0; blossomIndex < 2; blossomIndex++) {
          const position = twigStart.clone().lerp(twigTip, blossomIndex ? 1 : 0.65);
          position.add(new THREE.Vector3(0, blossomIndex ? 0.018 : -0.013, blossomIndex ? 0 : 0.025));
          const bloom = addPeachBloom(group, position, 0.28 + random(seed + index * 37 + blossomIndex * 5) * 0.15, angle);
          bloom.rotation.set((random(seed + index * 7) - 0.5) * 0.7, angle, (random(seed + index * 19) - 0.5) * 0.8);
        }
        if (twigIndex === 2) addPeachBud(group, twigStart.clone().lerp(twigTip, 0.83), 0.34);
      }
    }
  }
  return group;
}

function createSceneNarcissus(seed) {
  const group = new THREE.Group();
  group.name = 'scene-narcissus-cluster';
  for (let i = 0; i < 10; i++) {
    const angle = i / 10 * Math.PI * 2 + random(seed) * 0.3;
    const radius = 0.03 + random(seed + i * 7) * 0.18;
    const base = new THREE.Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
    const bulb = new THREE.Mesh(bulbGeometry, materials.bulb);
    bulb.scale.set(0.021, 0.026, 0.021);
    bulb.position.copy(base).add(new THREE.Vector3(0, -0.012, 0));
    group.add(bulb);
    const leaf = ribbonLeaf(0.22 + random(seed + i) * 0.18, 0.012, Math.cos(angle) * 0.055, materials.narcissusLeaf);
    leaf.position.copy(base);
    leaf.rotation.y = angle;
    group.add(leaf);
  }
  for (let i = 0; i < 5; i++) {
    const angle = i / 5 * Math.PI * 2 + 0.45;
    const base = new THREE.Vector3(Math.cos(angle) * 0.09, 0, Math.sin(angle) * 0.09);
    const top = base.clone().add(new THREE.Vector3(Math.cos(angle) * 0.035, 0.3 + random(seed + i * 17) * 0.12, Math.sin(angle) * 0.035));
    group.add(branchBetween(base, top, 0.006, materials.narcissusStem));
    const bloom = addNarcissusBloom(group, top, 0.68 + random(seed + i) * 0.1, (i - 2) * 0.08);
    bloom.rotation.x = 0.28;
  }
  return group;
}

function createSceneCamellia(seed) {
  const group = new THREE.Group();
  group.name = 'scene-camellia-shrub';
  group.add(branchBetween(new THREE.Vector3(), new THREE.Vector3(0, 0.56, 0), 0.032, materials.camelliaBark));
  for (let branchIndex = 0; branchIndex < 11; branchIndex++) {
    const angle = branchIndex / 11 * Math.PI * 2 + random(seed) * 0.28;
    const radial = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
    const start = new THREE.Vector3(0, 0.12 + branchIndex * 0.035, 0);
    const tip = new THREE.Vector3(radial.x * (0.23 + random(seed + branchIndex * 7) * 0.14),
      0.41 + random(seed + branchIndex * 11) * 0.29, radial.z * (0.23 + random(seed + branchIndex * 7) * 0.14));
    const stem = tube([start, start.clone().lerp(tip, 0.5).add(new THREE.Vector3(0, 0.04, 0)), tip], 0.009, materials.camelliaBark);
    group.add(stem.mesh);
    for (let leafIndex = 0; leafIndex < 7; leafIndex++) {
      const side = leafIndex % 2 ? 1 : -1;
      const position = stem.curve.getPoint(0.35 + leafIndex * 0.1);
      position.add(new THREE.Vector3(-radial.z * side * 0.046, -0.012, radial.x * side * 0.046));
      const leaf = new THREE.Mesh(leafGeometry, materials.camelliaLeaf);
      leaf.name = 'camellia-leaf';
      leaf.scale.set(0.046, 0.072, 0.02);
      leaf.position.copy(position);
      leaf.rotation.set(0.28 * side, angle + side * 0.6, side * 0.6);
      group.add(leaf);
    }
    if (branchIndex % 2 === 0 || branchIndex === 9) {
      const bloom = addCamelliaBloom(group, tip, 0.66 + random(seed + branchIndex * 3) * 0.2, angle);
      bloom.rotation.set(0.3, angle, (random(seed + branchIndex * 17) - 0.5) * 0.6);
    }
  }
  return group;
}

function createSceneAzalea(seed) {
  const group = new THREE.Group();
  group.name = 'scene-azalea-shrub';
  for (let index = 0; index < 8; index++) {
    const angle = index / 8 * Math.PI * 2 + random(seed + index) * 0.35;
    const radius = 0.05 + random(seed + index * 5) * 0.11;
    const base = new THREE.Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
    const spread = 0.1 + random(seed + index * 9) * 0.11;
    const top = base.clone().add(new THREE.Vector3(Math.cos(angle) * spread, 0.35 + random(seed + index * 13) * 0.18, Math.sin(angle) * spread));
    group.add(branchBetween(base, top, 0.008, materials.azaleaBark));
    addAzaleaBloom(group, top, 0.68 + random(seed + index * 3) * 0.16, angle);
    if (index % 2 === 0) {
      const leaf = new THREE.Mesh(leafGeometry, materials.azaleaLeaf);
      leaf.name = 'azalea-leaf';
      leaf.scale.set(0.032, 0.075, 0.016);
      leaf.position.copy(base.clone().lerp(top, 0.6));
      leaf.rotation.z = angle + 0.6;
      group.add(leaf);
    }
  }
  return group;
}

const scenePalettes = {
  magnolia: [
    {petal: '#fffdf7', light: '#f7f5ed', leaf: '#8db979', center: '#f1d89d'},
    {petal: '#fffaf1', light: '#f8f1e7', leaf: '#79a972', center: '#ebd39c'},
    {petal: '#faf8ff', light: '#f0edf6', leaf: '#719a70', center: '#e9d5a3'}
  ],
  peach: [
    {petal: '#e99cac', light: '#f3c4ce', bud: '#d67d91', leaf: '#82b772', center: '#ffd36a'},
    {petal: '#f26e8d', light: '#ffb8c2', bud: '#e94c70', leaf: '#74a66e', center: '#f7c565'},
    {petal: '#ff9a68', light: '#ffd0aa', bud: '#ef7350', leaf: '#7cae6d', center: '#f6ca62'}
  ],
  narcissus: [
    {petal: '#fffef8', trumpet: '#ffd94d', leaf: '#86ba78', stem: '#77ad70'},
    {petal: '#fff9e4', trumpet: '#f6b83c', leaf: '#7cad70', stem: '#6da267'},
    {petal: '#f5f4ff', trumpet: '#e9b84c', leaf: '#829f83', stem: '#719079'}
  ],
  camellia: [
    {petal: '#d67d91', light: '#edb0bf', leaf: '#315d43', center: '#ffd36b'},
    {petal: '#d83e68', light: '#fa92a9', leaf: '#2b5843', center: '#f6c45b'},
    {petal: '#ec537e', light: '#ff9ab1', leaf: '#396346', center: '#f5c66a'}
  ],
  azalea: [
    {petal: '#d85b9d', light: '#ff9fc8', leaf: '#5c8b5c', center: '#ffd56b'},
    {petal: '#c55fae', light: '#e8a7df', leaf: '#547f5a', center: '#f2c45b'},
    {petal: '#e85b72', light: '#ffb2a8', leaf: '#648f5b', center: '#f4c95e'}
  ]
};

function setMaterialColor(object, color, role) {
  if (!color || !object.isMesh) return;
  object.material = object.material.clone();
  object.material.userData.flowerPaletteMaterial = true;
  object.material.userData.flowerColorRole = role;
  object.material.userData.flowerBaseColor = new THREE.Color(color).getHexString();
  object.material.color.set(color);
}

function applyScenePalette(group, species, seed) {
  const palette = scenePalettes[species]?.[Math.floor(random(seed + 401) * scenePalettes[species].length)];
  if (!palette) return;
  group.traverse(object => {
    if (!object.isMesh) return;
    const parentName = object.parent?.name || '';
    if (parentName === `${species}-bloom`) {
      if ((object.geometry === petalGeometry || object.geometry.userData.botanicalPetal)) {
        setMaterialColor(object, object.parent.children.indexOf(object) % 2 ? palette.light || palette.petal : palette.petal, 'petal');
        if (species === 'magnolia') object.material.emissive.set('#eeeae3');
      }
      else if (object.geometry === trumpetGeometry) setMaterialColor(object, palette.trumpet, 'center');
      else if (object.geometry === centerGeometry) setMaterialColor(object, palette.center || palette.trumpet, 'center');
    } else if (object.name.endsWith('-leaf') || object.name.endsWith('-sepal')) {
      setMaterialColor(object, palette.leaf, 'leaf');
    } else if (object.geometry === bulbGeometry) {
      setMaterialColor(object, palette.bulb, 'bulb');
    } else if ((object.geometry === petalGeometry || object.geometry.userData.botanicalPetal) && palette.petal) {
      setMaterialColor(object, palette.petal, 'petal');
    }
  });
}

function tagVaseFlowerMaterials(group) {
  group.traverse(object => {
    if (!object.isMesh) return;
    const role = materialRoles.get(object.material);
    if (!role) return;
    object.material.userData.flowerColorRole = role;
    object.material.userData.flowerBaseColor = object.material.color.getHexString();
  });
}

function createMountainVariant(model, species, seed) {
  const root = new THREE.Group();
  root.name = `${model.name}-mountain`;
  root.add(model);
  const wind = random(seed + 211) > 0.5 ? 1 : -1;
  const proportions = species === 'narcissus'
    ? new THREE.Vector3(0.92, 0.68, 0.9)
    : new THREE.Vector3(0.84, 0.72, 0.8);
  model.scale.copy(proportions);
  model.rotation.z = wind * (species === 'narcissus' ? 0.12 : 0.16);
  const blooms = [];
  model.traverse(object => {
    if (object.name.endsWith('-bloom')) blooms.push(object);
  });
  blooms.forEach((bloom, index) => {
    if ((index + Math.floor(seed)) % 4 === 0) bloom.visible = false;
    else bloom.scale.multiplyScalar(0.9);
  });
  return root;
}

function createVaseShrubFlower(species,endpoint,variation=0,flowerCount=1){
 const group=new THREE.Group();group.name=`vase-${species}-branch`;
 const {end,bend,depth}=variedVaseEndpoint(endpoint,variation),mat=species==='camellia'?materials.camelliaBark:materials.azaleaBark;
 const main=tube([new THREE.Vector3(),new THREE.Vector3(end.x*.18+bend*.25,end.y*.3,depth*.3),new THREE.Vector3(end.x*.67-bend*.2,end.y*.73,-depth*.3),end],.013,mat);group.add(main.mesh);
 const addBloom=species==='camellia'?addCamelliaBloom:addAzaleaBloom,n=Math.min(4,Math.max(2,flowerCount+1));
 for(let i=0;i<n;i++){
  const terminal=i===n-1,t=.48+Math.pow(i/Math.max(1,n-1),.65)*.47,base=main.curve.getPoint(t),side=i%2?-1:1;
  const tip=terminal?end:base.clone().add(new THREE.Vector3(side*.14,.08,side*.04));
  if(!terminal)group.add(tube([base,base.clone().lerp(tip,.5).add(new THREE.Vector3(0,.025,0)),tip],.004,mat).mesh);
  const bloom=addBloom(group,tip,species==='camellia'?.88+.07*i:.90+.05*i,variation*.3+i);
  bloom.rotation.set(Math.PI/2+(random(i+variation)-.5)*.35,(i-1)*.24,side*.2);
  const leaf=new THREE.Mesh(leafGeometry,species==='camellia'?materials.camelliaLeaf:materials.azaleaLeaf);leaf.name=`${species}-leaf`;leaf.position.copy(base);leaf.scale.set(.044,.085,.022);leaf.rotation.set(.2,side*.5,side*.9);group.add(leaf);
 }
 group.position.y=1.54;return group;
}

// A lighter bloom size and a fuller crown, leaving the middle of the stem open.
function gatherVaseFlowerTips(group,species,variation){
 const blooms=group.children.filter(o=>o.name===`${species}-bloom`);
 for(const bloom of blooms)bloom.scale.multiplyScalar(.66);
 for(const bud of group.children.filter(o=>o.name.endsWith('-bud')))bud.scale.multiplyScalar(.72);
 const main=group.children.find(o=>o.geometry?.parameters?.path),curve=main?.geometry.parameters.path;
 if(!curve)return;
 const end=curve.getPoint(1),terminal=blooms.find(o=>o.position.distanceTo(end)<.00001);
 const addBloom={magnolia:addMagnoliaBloom,peach:addPeachBloom,narcissus:addNarcissusBloom,camellia:addCamelliaBloom,azalea:addAzaleaBloom}[species];
 const bark=species==='narcissus'?materials.narcissusStem:species==='magnolia'?materials.magnoliaBark:species==='camellia'?materials.camelliaBark:species==='azalea'?materials.azaleaBark:materials.vaseStem;
 const count=species==='peach'?7:species==='narcissus'?4:5;
 for(let i=0;i<count;i++){
  const t=.78+i*.20/Math.max(1,count-1),base=curve.getPoint(t),a=i*2.399+variation*.7,reach=.075+random(i+variation*11)*.075;
  const tip=base.clone().add(new THREE.Vector3(Math.cos(a)*reach,.025+random(i+variation)*.055,Math.sin(a)*reach*.7));
  group.add(tube([base,base.clone().lerp(tip,.6).add(new THREE.Vector3(0,.018,0)),tip],.0018,bark).mesh);
  const scale=(species==='magnolia'?.47:species==='peach'?.46:.58)*(.85+random(i+variation*17)*.28);
  const bloom=addBloom(group,tip,scale,species==='magnolia'?.78:a);
  bloom.userData.terminalCluster=true;
  if(species!=='magnolia')bloom.rotation.set(Math.PI*.46+(random(i+variation)-.5)*.6,(random(i*3+variation)-.5)*.65,a*.15);
 }
 // Keep the original chosen endpoint flower as the terminal object.
 if(terminal)group.add(terminal);
}

export function createVaseFlower(species, endpoint, variation = 0, flowerCount = 1) {
  const creators = {magnolia: createVaseMagnolia, peach: createVasePeach, narcissus: createVaseNarcissus,camellia:(end,variation,count)=>createVaseShrubFlower('camellia',end,variation,count),azalea:(end,variation,count)=>createVaseShrubFlower('azalea',end,variation,count)};
  const key = creators[species] ? species : 'magnolia';
  const variationIndex = Math.abs(Math.floor(variation));
  const group = ['peach','camellia','azalea'].includes(key)
    ? creators[key](endpoint, variationIndex, flowerCount)
    : creators[key](endpoint, variationIndex);
  gatherVaseFlowerTips(group,key,variationIndex);
  group.userData.flowerSpecies = key;
  group.userData.flowerContext = 'vase';
  group.userData.vaseVariation = variationIndex % vaseVariations.length;
  group.userData.vaseEndpoint = endpoint.clone();
  group.userData.vaseFlowerCount = Math.max(1, Math.floor(flowerCount));
  tagVaseFlowerMaterials(group);
  applyModelFlowerTheme(group);
  return group;
}

export const vaseFlowerSpecies = 'peach';

export function createSceneFlower(species, seed = 1, habitat = 'ground') {
  const creators = {
    magnolia: createSceneMagnolia,
    peach: createScenePeach,
    narcissus: createSceneNarcissus,
    camellia: createSceneCamellia,
    azalea: createSceneAzalea
  };
  const key = creators[species] ? species : 'magnolia';
  const requestedHabitat = habitat === 'mountain' ? 'mountain' : 'ground';
  const habitatKey = canPlantFlower(key, requestedHabitat) ? requestedHabitat : flowerSpecies[key].habitats[0];
  const model = creators[key](seed);
  applyScenePalette(model, key, seed);
  const group = habitatKey === 'mountain' ? createMountainVariant(model, key, seed) : model;
  group.userData.flowerSpecies = key;
  group.userData.flowerContext = 'scene';
  group.userData.flowerHabitat = habitatKey;
  group.userData.habitatLabel = habitatKey === 'mountain' ? '山地型' : '平地型';
  group.userData.recommendedScale = flowerSpecies[key].sceneScale * (habitatKey === 'mountain' ? 0.92 : 1);
  group.rotation.y = random(seed + 91) * Math.PI * 2;
  applyModelFlowerTheme(group);
  return group;
}

export function isSharedFlowerGeometry(geometry) {
  return sharedGeometries.has(geometry) || Boolean(geometry?.userData?.sharedFlowerGeometry);
}

export {applyModelFlowerTheme as applyFlowerTheme};
