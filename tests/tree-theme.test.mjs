import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {GLTFLoader} from '../vendor/loaders/GLTFLoader.js';
import {applyTreeTheme, prepareTreeModel} from '../tree-theme.js';

function treeMaterials(root) {
  const materials = [];
  root.traverse(object => {
    if (object.isMesh) materials.push(...[object.material].flat());
  });
  return materials;
}

for (const species of ['pine', 'maple', 'willow', 'flowering']) {
  test(`${species} retains its original material colors across theme switches`, async () => {
    const asset = await readFile(new URL(`../assets/trees/${species}.glb`, import.meta.url));
    const {scene} = await new GLTFLoader().parseAsync(new Uint8Array(asset).buffer, '');
    prepareTreeModel(scene, species);
    const tree = scene.clone(true);
    const snapshot = () => treeMaterials(tree).map(({color, emissive}) => [color.toArray(), emissive?.toArray()]);
    const original = snapshot();
    applyTreeTheme(tree, 'classic');
    assert.deepEqual(snapshot(), original);

    const leaves = treeMaterials(tree).filter(material => material.userData.modelThemeRole === 'foliage');
    assert.ok(new Set(leaves.map(({color}) => color.getHexString())).size > 1);

    for (const theme of ['ink', 'green', 'dusk', 'night']) {
      applyTreeTheme(tree, theme);
      const themed = snapshot();
      assert.notDeepEqual(themed, original);
      applyTreeTheme(tree, theme);
      assert.deepEqual(snapshot(), themed);
      if (species === 'flowering') {
        const petals = treeMaterials(tree).filter(material => material.userData.modelThemeRole === 'blossom');
        assert.equal(petals.length, 2);
        assert.notEqual(petals[0].color.getHex(), petals[1].color.getHex());
        assert.ok(petals.every(({color}) => color.r > color.g));
        assert.ok(petals.every(material => material.depthTest && material.depthWrite && !material.transparent));
      }
    }
    applyTreeTheme(tree, 'classic');
    assert.deepEqual(snapshot(), original);
  });
}
