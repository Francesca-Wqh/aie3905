import * as THREE from 'three';

const photoWidth = 1800;
const photoHeight = 1200;
const imageBox = { x: 34, y: 34, width: 1732, height: 1068 };
const up = new THREE.Vector3(0, 1, 0);

function collectSubjects(world, entries) {
  const terrainPoints = [];
  const half = world.terrainSize / 2;
  for (let z = -half; z <= half; z += 1) {
    for (let x = -half; x <= half; x += 1) {
      const y = world.surfaceAt(x, z);
      if (y > 0.22) terrainPoints.push(new THREE.Vector3(x, y, z));
    }
  }
  const points = [...terrainPoints];
  const landmarks = [];
  for (const { group } of entries) {
    const box = new THREE.Box3().setFromObject(group);
    if (box.isEmpty()) continue;
    const center = box.getCenter(new THREE.Vector3());
    landmarks.push(center, center.clone().lerp(new THREE.Vector3(center.x, box.max.y, center.z), 0.75));
    for (const x of [box.min.x, box.max.x]) {
      for (const y of [box.min.y, box.max.y]) {
        for (const z of [box.min.z, box.max.z]) points.push(new THREE.Vector3(x, y, z));
      }
    }
  }
  return { points, landmarks, terrainPoints };
}

function hasClearSight(eye, target, surfaceAt) {
  const steps = Math.ceil(eye.distanceTo(target) / 1.2);
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const x = THREE.MathUtils.lerp(target.x, eye.x, t);
    const y = THREE.MathUtils.lerp(target.y, eye.y, t);
    const z = THREE.MathUtils.lerp(target.z, eye.z, t);
    if (surfaceAt(x, z) > y + 0.10) return false;
  }
  return true;
}

function scoreView(camera, terrainPoints, landmarks, surfaceAt) {
  let visible = 0;
  for (const point of landmarks) {
    if (hasClearSight(camera.position, point, surfaceAt)) visible++;
  }
  const columns = Array(16).fill(-1);
  const projected = new THREE.Vector3();
  for (const point of terrainPoints) {
    projected.copy(point).project(camera);
    const column = Math.floor((projected.x + 1) * columns.length / 2);
    if (column >= 0 && column < columns.length) {
      columns[column] = Math.max(columns[column], projected.y);
    }
  }
  // Reward distinct, spread-out ridges and give foreground landmarks priority.
  const silhouette = columns.filter(height => height > -1);
  const spread = silhouette.length / columns.length;
  const relief = silhouette.length ? Math.max(...silhouette) - Math.min(...silhouette) : 0;
  return (landmarks.length ? 2 * visible / landmarks.length : 0) + spread + relief * 0.65;
}

function rankViews(world, entries) {
  const { points, landmarks, terrainPoints } = collectSubjects(world, entries);
  if (!points.length) return [];
  const focus = new THREE.Box3().setFromPoints(points).getCenter(new THREE.Vector3());
  focus.y += 0.35;
  const start = world.controls.getAzimuthalAngle();
  const views = [];
  const delta = new THREE.Vector3();
  for (let bearing = 0; bearing < 8; bearing++) {
    for (const elevation of [19, 28, 37]) {
      const camera = new THREE.PerspectiveCamera(40, imageBox.width / imageBox.height, 0.1, 900);
      const direction = new THREE.Vector3().setFromSphericalCoords(
        1, THREE.MathUtils.degToRad(90 - elevation), start + bearing * Math.PI / 4
      );
      const right = new THREE.Vector3().crossVectors(up, direction).normalize();
      const vertical = new THREE.Vector3().crossVectors(direction, right);
      const halfHeight = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const halfWidth = halfHeight * camera.aspect;
      let distance = 14;
      for (const point of points) {
        delta.subVectors(point, focus);
        const required = Math.max(
          Math.abs(delta.dot(right)) / (halfWidth * 0.86),
          Math.abs(delta.dot(vertical)) / (halfHeight * 0.77)
        );
        distance = Math.max(distance, required + delta.dot(direction));
      }
      camera.position.copy(focus).addScaledVector(direction, distance);
      camera.lookAt(focus);
      camera.updateMatrixWorld();
      const score = scoreView(camera, terrainPoints, landmarks, world.surfaceAt)
        - Math.abs(elevation - 28) * 0.009;
      views.push({ bearing, camera, score });
    }
  }
  views.sort((a, b) => b.score - a.score);
  return views.filter((view, index) => views.findIndex(other => other.bearing === view.bearing) === index);
}

function capturePhoto(world, camera) {
  const { renderer, scene } = world;
  const originalSize = renderer.getSize(new THREE.Vector2());
  const originalRatio = renderer.getPixelRatio();
  const paper = document.createElement('canvas');
  paper.width = photoWidth;
  paper.height = photoHeight;
  const ink = paper.getContext('2d');
  if (!ink || renderer.getContext().isContextLost()) throw new Error('Photo rendering unavailable');
  ink.fillStyle = '#f4efe3';
  ink.fillRect(0, 0, photoWidth, photoHeight);
  try {
    renderer.setDrawingBufferSize(imageBox.width, imageBox.height, 1);
    world.renderPhoto(camera);
    ink.drawImage(renderer.domElement, imageBox.x, imageBox.y, imageBox.width, imageBox.height);
  } finally {
    renderer.setDrawingBufferSize(originalSize.x, originalSize.y, originalRatio);
    renderer.render(scene, world.camera);
  }

  ink.textBaseline = 'middle';
  ink.font = '30px "Songti SC", "Noto Serif CJK SC", SimSun, serif';
  ink.fillStyle = '#315656';
  ink.fillText('一瓶春山', 36, 1151);
  ink.font = '22px Georgia, serif';
  ink.fillStyle = '#646357';
  ink.textAlign = 'right';
  ink.fillText(new Date().toLocaleDateString('zh-CN'), photoWidth - 36, 1151);
  return new Promise((resolve, reject) => {
    paper.toBlob(blob => blob ? resolve(blob) : reject(new Error('Photo encoding failed')), 'image/png');
  });
}

export function connectSouvenirPhoto(world, getEntries, withFinishedScenery) {
  const get = id => document.getElementById(id);
  const trigger = get('takePhoto');
  const dialog = get('photoDialog');
  const preview = get('photoPreview');
  const output = get('photoPrint');
  const download = get('downloadPhoto');
  const print = get('printPhoto');
  const retake = get('retakePhoto');
  const status = get('photoStatus');
  let views = [];
  let index = 0;
  let photoUrl;
  let captureId = 0;

  function releasePhoto() {
    if (photoUrl) URL.revokeObjectURL(photoUrl);
    photoUrl = undefined;
    preview.removeAttribute('src');
    output.removeAttribute('src');
    download.removeAttribute('href');
  }

  async function shoot() {
    const id = ++captureId;
    retake.disabled = print.disabled = true;
    download.hidden = preview.hidden = true;
    status.textContent = '正在取景…';
    status.hidden = false;
    await new Promise(resolve => setTimeout(resolve, 0));
    if (id !== captureId || !dialog.open) return;
    try {
      const pendingPhoto = withFinishedScenery(() => {
        if (!views.length) views = rankViews(world, getEntries());
        return views.length ? capturePhoto(world, views[index].camera) : null;
      });
      if (!pendingPhoto) {
        status.textContent = '先画一笔山，或者添一些景物，再来拍照。';
        return;
      }
      const blob = await pendingPhoto;
      if (id !== captureId || !dialog.open) return;
      releasePhoto();
      photoUrl = URL.createObjectURL(blob);
      preview.src = output.src = download.href = photoUrl;
      await Promise.all([preview.decode(), output.decode()]);
      if (id !== captureId || !dialog.open) return;
      preview.hidden = download.hidden = false;
      status.hidden = true;
      print.disabled = false;
    } catch {
      if (id === captureId) status.textContent = '这次没有拍成。请换个角度重试。';
    } finally {
      if (id === captureId) retake.disabled = !views.length;
    }
  }

  trigger.addEventListener('click', () => {
    dialog.showModal();
    shoot();
  });
  retake.addEventListener('click', () => {
    index = (index + 1) % views.length;
    shoot();
  });
  print.addEventListener('click', () => setTimeout(() => {
    if (dialog.open && !print.disabled) window.print();
  }, 0));
  dialog.addEventListener('close', () => {
    captureId++;
    releasePhoto();
    views = [];
    index = 0;
  });
}
