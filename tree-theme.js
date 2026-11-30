import * as THREE from 'three';
import {getModelTheme} from './model-theme.js?v=modeltheme1';

export function prepareTreeModel(scene, species) {
  scene.traverse(mesh => {
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.renderOrder = 0;
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const foliage = /needle|leaves|blossom/i.test([mesh.name, ...materials.map(material => material.name)].join(' '));
    const visibleMaterials = materials.map(material => {
      const name = material.name || 'tree material';
      if (foliage) {
        let color = material.color || 0x6d8b66;
        if (species === 'maple') color = /deep/i.test(name) ? '#385f3d' : /warm/i.test(name) ? '#6d9257' : '#527a45';
        if (species === 'willow') color = /shadow/i.test(name) ? '#4c7453' : /tip/i.test(name) ? '#8aa77a' : '#698e63';
        const surface = new THREE.MeshBasicMaterial({
          name: `${name} visible`, color, map: material.map || null,
          side: THREE.DoubleSide, fog: false, depthTest: true, depthWrite: true
        });
        surface.userData.modelThemeRole = /blossom/i.test(name) ? 'blossom' : 'foliage';
        return surface;
      }
      const solid = material.clone();
      solid.userData.modelThemeRole = 'trunk';
      solid.transparent = false;
      solid.opacity = 1;
      solid.alphaTest = 0;
      solid.depthTest = true;
      solid.depthWrite = true;
      solid.needsUpdate = true;
      return solid;
    });
    mesh.material = Array.isArray(mesh.material) ? visibleMaterials : visibleMaterials[0];
  });
}

const blossomTints = {
  ink: '#aaa1a5',
  green: '#edc9d2',
  dusk: '#c48da3',
  night: '#8d82b1'
};

export function applyTreeTheme(root, themeId) {
  const theme = getModelTheme(themeId);
  const blossomTint = blossomTints[theme.flower.mode];
  const foliageTint = new THREE.Color(theme.tree.foliage);
  const trunkTint = new THREE.Color(theme.tree.trunk);
  const petalTint = blossomTint && new THREE.Color(blossomTint);
  const themedMaterials = new Map();

  function recolor(source) {
    if (!source?.color) return source;
    if (themedMaterials.has(source)) return themedMaterials.get(source);

    const material = source.clone();
    const role = source.userData.modelThemeRole;
    const base = source.userData.treeBaseColor ?? source.color.toArray();
    material.userData.treeBaseColor = base;
    material.color.fromArray(base);
    if (petalTint) {
      const tint = role === 'blossom' ? petalTint : role === 'foliage' ? foliageTint : trunkTint;
      material.color.lerp(tint, 0.35);
    }
    themedMaterials.set(source, material);
    return material;
  }

  root.traverse(object => {
    if (!object.isMesh) return;
    object.material = Array.isArray(object.material)
      ? object.material.map(recolor)
      : recolor(object.material);
  });
  return root;
}
