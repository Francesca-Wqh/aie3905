import * as THREE from 'three';

const clearance = {branch: 3.5, leaf: 2.8, flower: 1.5};
const itemNames = {branch: '一座亭子', leaf: '一簇树', flower: '一簇花'};
const sideFocus = {left: 0.24, center: 0.5, right: 0.76};
const requestMessages = {
  multiple: '一次只调整一处。请把不同的要求分开输入。',
  unsupported: '目前支持调整疏密，或在指定位置添加树、花和亭子。'
};
const requestKeywords = {
  add: /太空|有点空|比较空|很空|空荡|空旷|稀疏|稀少|太稀|太少|不够密|不够多|密一点|多一点|多一些|补|加|添|放|种|栽|想要/,
  remove: /太密|有点密|比较密|太挤|有点挤|拥挤|太满|太多|少一点|少一些|减|删|撤|移除|疏开|疏一点|疏朗一点|留白/,
  sides: {left: /左边|左侧|左面|左半|左上|左下|靠左|偏左/, right: /右边|右侧|右面|右半|右上|右下|靠右|偏右/, center: /中间|中央|正中/},
  habitats: {mountain: /山上|山顶|山腰/, ground: /山脚|山下|平地|水边/},
  kinds: {leaf: /树|树林/, branch: /亭/, flower: /花/}
};

function matchingKeywords(text, group) {
  return Object.entries(group).filter(([, pattern]) => pattern.test(text)).map(([name]) => name);
}

export function readCoDrawRequest(text) {
  if (!text.trim()) return {action: 'add'};
  if (/别(?:加|添|放|种|删|撤|动)|不要|不想|不用|无需|不(?:再)?(?:加|添|放|种|删|撤|移除)|不(?:是|算)?太?(?:密|挤|空|稀疏)|颜色|调色|变色|变红|变绿|季节|天气|改成|改为|换成|换掉|移动|挪|放大|缩小|长高|变矮|画山|房屋|房子|桥|瀑布/.test(text)) {
    return {error: 'unsupported'};
  }
  const add = requestKeywords.add.test(text);
  const remove = requestKeywords.remove.test(text);
  const sides = matchingKeywords(text, requestKeywords.sides);
  const habitats = matchingKeywords(text, requestKeywords.habitats);
  const kinds = matchingKeywords(text.replaceAll('花树', '树'), requestKeywords.kinds);
  if ((add && remove) || [sides, habitats, kinds].some(matches => matches.length > 1)) {
    return {error: 'multiple'};
  }
  if (!add && !remove) return {error: 'unsupported'};
  return {
    action: remove ? 'remove' : 'add',
    kind: kinds[0] ?? (add ? 'leaf' : undefined),
    side: sides[0],
    habitat: habitats[0]
  };
}

async function readLocalModel(text, signal) {
  if (!['localhost', '127.0.0.1'].includes(window.location.hostname)) {
    throw new Error('Local model requires a loopback page');
  }
  const response = await fetch('./api/scene-intent', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({text}),
    signal
  });
  if (!response.ok) throw new Error('Local model unavailable');
  const {operations, reason} = await response.json();
  if (!Array.isArray(operations) || operations.length > 3) throw new Error('Invalid scene plan');
  const requests = operations.map(({action, kind, side, habitat}) => {
    if (!['add', 'remove'].includes(action)
        || !['leaf', 'flower', 'branch', 'any'].includes(kind)
        || !['left', 'center', 'right', 'any'].includes(side)
        || !['ground', 'mountain', 'any'].includes(habitat)) throw new Error('Invalid operation');
    return {action, kind: kind === 'any' ? undefined : kind, side: side === 'any' ? undefined : side,
      habitat: habitat === 'any' ? undefined : habitat};
  });
  return {requests, reason};
}

function inRequestedArea(point, request, heightAt) {
  const area = point.screenX < 0.4 ? 'left' : point.screenX > 0.6 ? 'right' : 'center';
  const habitat = heightAt(point.x, point.z) > 0.7 ? 'mountain' : 'ground';
  return (!request.side || request.side === area) && (!request.habitat || request.habitat === habitat);
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

function screenPlacementScore(point, side) {
  if (!side) return 0;
  const horizontal = Math.abs(point.screenX - sideFocus[side]);
  const vertical = Math.abs((point.screenY ?? 0.58) - 0.58);
  return 5 - horizontal * 24 - vertical * 12 - Math.max(0, (point.relativeDepth ?? 1) - 1) * 4;
}

export function canPlaceCoDraw(point, kind, entries, reserves) {
  return Boolean(point)
    && !reserves.some(area => distance(point, area) < area.radius + clearance[kind])
    && !entries.some(entry => distance(point, entry) < clearance[kind] + (clearance[entry.kind] ?? 1.2));
}

export function chooseCoDraw(candidates, entries, reserves, heightAt, pavilionAt, request = {}) {
  if (request.action === 'remove') {
    const matches = entries.filter(entry => (
      (request.kind ? entry.kind === request.kind && (request.kind !== 'branch' || entry.plan?.type === 'pavilion') : entry.kind !== 'branch')
      && inRequestedArea(entry, request, heightAt)
    ));
    let best;
    for (const entry of matches) {
      const density = entries.reduce((sum, other) => entry === other ? sum : sum + Math.max(0, 1 - distance(entry, other) / 12), 0);
      const score = density + (entry.kind === 'leaf' ? 0.15 : 0);
      if (!best || score >= best.score) best = {action: 'remove', entry, score};
    }
    return best;
  }

  let best;
  const plantKind = request.kind ?? 'leaf';
  for (const point of candidates) {
    if (!inRequestedArea(point, request, heightAt)) continue;
    const height = heightAt(point.x, point.z);
    const shoulder = Math.max(
      heightAt(point.x + 3, point.z), heightAt(point.x - 3, point.z),
      heightAt(point.x, point.z + 3), heightAt(point.x, point.z - 3)
    );
    const spacing = Math.min(12, ...entries.map(entry => distance(point, entry)));
    const balance = entries.length
      ? Math.min(4, Math.abs(point.screenX - entries.reduce((sum, entry) => sum + entry.screenX, 0) / entries.length) * 10)
      : (1 - Math.abs(point.screenX - 0.42)) * 2;
    const score = balance + spacing * 0.45 + (shoulder > 0.7 && height < 0.7 ? 2.5 : 0);
    const plantScore = score + screenPlacementScore(point, request.side);
    if (plantKind !== 'branch' && canPlaceCoDraw(point, plantKind, entries, reserves) && (!best || plantScore > best.score)) {
      best = {point, kind: plantKind, score: plantScore};
    }
    if ((!request.kind || request.kind === 'branch') && height > 0.7 && canPlaceCoDraw(point, 'branch', entries, reserves)) {
      const plan = pavilionAt(point);
      if (plan?.type !== 'pavilion' || !plan.valid || !canPlaceCoDraw(plan, 'branch', entries, reserves)) continue;
      if (!inRequestedArea({...plan, screenX: plan.screenX ?? point.screenX}, request, heightAt)) continue;
      const pavilionScore = score + screenPlacementScore({...point, ...plan}, request.side)
        + (entries.some(entry => entry.plan?.type === 'pavilion') ? -4 : 3);
      if (!best || pavilionScore > best.score) best = {point: plan, kind: 'branch', score: pavilionScore};
    }
  }
  return best;
}

export function connectCoDraw({world, getEntries, setNeutralMode, addEntry, removeEntry, pavilionAt}) {
  const query = id => document.getElementById(id);
  const controls = {
    next: query('coDrawNext'), reserve: query('coDrawReserve'), clear: query('coDrawClear'),
    keep: query('coDrawKeep'), move: query('coDrawMove'), undo: query('coDrawUndo'),
    pending: query('coDrawPending'), status: query('coDrawStatus'),
    form: query('coDrawForm'), request: query('coDrawRequest'), source: query('coDrawSource')
  };
  const reserves = [];
  let pending = null;
  let pendingRemoval = false;
  let inference = null;
  let queue = [];
  let interaction = null;
  let drag = null;
  const marker = new THREE.LineLoop(
    new THREE.BufferGeometry(),
    new THREE.LineBasicMaterial({color: '#66968e', depthTest: false})
  );
  marker.visible = false;
  marker.frustumCulled = false;
  marker.renderOrder = 101;
  world.markGuide(marker);
  world.scene.add(marker);

  function updateRing(ring, point, radius) {
    const points = [];
    for (let step = 0; step < 64; step++) {
      const angle = step / 64 * Math.PI * 2;
      const x = point.x + radius * Math.cos(angle);
      const z = point.z + radius * Math.sin(angle);
      points.push(new THREE.Vector3(x, world.placementAt(x, z) + 0.14, z));
    }
    ring.geometry.setFromPoints(points);
    ring.visible = true;
  }

  function sync() {
    if (pending && !getEntries().includes(pending)) {
      pending = null;
      pendingRemoval = false;
    }
    const active = Boolean(pending);
    controls.pending.hidden = !active;
    controls.next.disabled = active || Boolean(inference);
    controls.keep.textContent = (pendingRemoval ? '确认移除' : '保留') + (queue.length ? '并继续' : '');
    controls.move.hidden = pendingRemoval;
    controls.undo.textContent = pendingRemoval ? '取消调整' : '撤掉这一笔';
    controls.clear.hidden = reserves.length === 0;
    marker.visible = active;
    marker.material.color.set(pendingRemoval ? '#a05c48' : '#66968e');
    if (active) updateRing(marker, pending, clearance[pending.kind] * 0.63);
    for (const area of reserves) updateRing(area.ring, area, area.radius);
  }

  function finishInteraction() {
    if (interaction) world.setMode('draw');
    interaction = null;
    if (drag) {
      drag.ring.removeFromParent();
      drag.ring.geometry.dispose();
      drag.ring.material.dispose();
      drag = null;
    }
    controls.reserve.setAttribute('aria-pressed', 'false');
    controls.move.setAttribute('aria-pressed', 'false');
  }

  function startInteraction(next) {
    setNeutralMode();
    world.setMode('place');
    interaction = next;
    controls[next].setAttribute('aria-pressed', 'true');
    controls.status.textContent = next === 'reserve' ? '在画面上按住并拖动，圈出要留白的区域。' : '点击画面，为这一笔选择新位置。';
  }

  function place(choice) {
    pendingRemoval = false;
    pending = addEntry(choice);
    sync();
  }

  function project(point) {
    const height = Math.max(0.08, world.placementAt(point.x, point.z));
    const position = new THREE.Vector3(point.x, height, point.z);
    const relativeDepth = position.distanceTo(world.camera.position) / Math.max(1, world.controls.getDistance());
    const clip = position.project(world.camera);
    return {screenX: (clip.x + 1) / 2, screenY: (1 - clip.y) / 2, relativeDepth, clipZ: clip.z};
  }

  function visiblePlacement(point) {
    const projected = project(point);
    const {screenX, screenY, clipZ} = projected;
    if (clipZ < -1 || clipZ > 1 || screenX < 0.08 || screenX > 0.92 || screenY < 0.21 || screenY > 0.86) return null;
    const x = innerWidth * screenX, y = innerHeight * screenY;
    const dock = controls.form.closest('#coDraw').getBoundingClientRect();
    if (x >= dock.left - 12 && x <= dock.right + 12 && y >= dock.top - 55 && y <= dock.bottom) return null;
    if (document.elementFromPoint(x, y) !== world.canvas) return null;
    const visibleSurface = world.pickSurface(x, y);
    if (!visibleSurface || distance(visibleSurface, point) > 1) return null;
    return {...point, ...projected};
  }

  function preview(request) {
    setNeutralMode();
    world.camera.updateMatrixWorld();
    const candidates = [];
    if (request.action !== 'remove') {
      for (let row = 0; row < 7; row++) {
        for (let column = 0; column < 11; column++) {
          const x = innerWidth * (0.11 + column * 0.078);
          const y = innerHeight * (0.30 + row * 0.085);
          if (document.elementFromPoint(x, y) !== world.canvas) continue;
          const point = world.pickSurface(x, y);
          const candidate = point && visiblePlacement(point);
          if (candidate) candidates.push(candidate);
        }
      }
    }
    const entries = getEntries().map(entry => ({
      ...entry,
      original: entry,
      ...project(entry)
    }));
    const projectedPavilion = point => {
      const plan = pavilionAt(point);
      return plan?.valid ? visiblePlacement(plan) : null;
    };
    const choice = chooseCoDraw(candidates, entries, reserves, world.placementAt, projectedPavilion, request);
    if (!choice) {
      controls.status.textContent = request.action === 'remove' ? '指定区域里没有可疏开的景物。' : '当前视角找不到符合需求的落点。可以转动画面，或调整位置要求。';
      return false;
    }
    if (choice.action === 'remove') {
      pending = choice.entry.original;
      pendingRemoval = true;
      sync();
      controls.status.textContent = `建议移除圈中的${itemNames[pending.kind]}，给画面留出一点空间。`;
      return true;
    }
    place(choice);
    const area = {left: '左侧', right: '右侧', center: '中间'}[request.side] ?? '画面中';
    controls.status.textContent = `建议在${area}添${itemNames[choice.kind]}。你可以保留、移动或撤回。`;
    return Boolean(pending);
  }

  function nextPreview() {
    let skipped = 0;
    while (queue.length) {
      if (preview(queue.shift())) {
        const next = queue.length ? `还有 ${queue.length} 步待预览。` : '';
        const unavailable = skipped ? `前面 ${skipped} 步找不到合适落点。` : '';
        controls.status.textContent += unavailable + next;
        return;
      }
      skipped++;
    }
    sync();
  }

  controls.form.addEventListener('submit', async event => {
    event.preventDefault();
    if (pending || inference) return;
    const text = controls.request.value.trim();
    if (!text) {
      controls.source.textContent = '自动接笔 · 本地构图规则';
      preview({action: 'add'});
      return;
    }
    const request = new AbortController();
    inference = request;
    const timer = setTimeout(() => request.abort(), 70000);
    controls.source.textContent = '正在连接本机 DeepSeek…';
    controls.status.textContent = '正在读你的描述。模型首次启动可能较慢。';
    sync();
    try {
      const {requests, reason} = await readLocalModel(text, request.signal);
      if (inference !== request) return;
      if (reason === 'manual_terrain') {
        controls.source.textContent = '';
        controls.status.textContent = '山体需要手动画。选择「画山」，在画面上按住鼠标左键拖动。';
        return;
      }
      controls.source.textContent = 'DeepSeek R1 · 本机解析';
      queue = requests;
    } catch {
      if (inference !== request) return;
      controls.source.textContent = '本机模型暂不可用 · 已切换关键词识别';
      const fallback = readCoDrawRequest(text);
      if (fallback.error) {
        controls.status.textContent = requestMessages[fallback.error];
        return;
      }
      queue = [fallback];
    } finally {
      clearTimeout(timer);
      if (inference === request) {
        inference = null;
        sync();
      }
    }
    if (!queue.length) {
      controls.status.textContent = '这句话里没有可执行的造景动作。可以描述想添什么，或哪里需要疏开。';
      return;
    }
    nextPreview();
  });

  controls.keep.addEventListener('click', () => {
    finishInteraction();
    const removing = pendingRemoval;
    if (removing && pending) removeEntry(pending);
    pending = null;
    pendingRemoval = false;
    sync();
    controls.status.textContent = removing ? '已移除圈中的景物。轮到你落笔。' : '已留在画中。轮到你落笔。';
    if (queue.length) nextPreview();
  });
  controls.undo.addEventListener('click', () => {
    finishInteraction();
    const removing = pendingRemoval;
    if (!removing && pending) removeEntry(pending);
    pending = null;
    pendingRemoval = false;
    queue = [];
    sync();
    controls.status.textContent = removing ? '已取消调整。' : '已撤去这一笔。你可以再圈一处留白。';
  });
  controls.move.addEventListener('click', () => startInteraction('move'));
  controls.reserve.addEventListener('click', () => startInteraction('reserve'));
  controls.clear.addEventListener('click', () => {
    finishInteraction();
    clearReserves();
    sync();
    controls.status.textContent = '已清除留白标记。';
  });

  function clearReserves() {
    for (const {ring} of reserves.splice(0)) {
      ring.removeFromParent();
      ring.geometry.dispose();
      ring.material.dispose();
    }
  }

  function pick(event) {
    return world.pickSurface(event.clientX, event.clientY);
  }

  world.canvas.addEventListener('pointerdown', event => {
    if (!interaction || event.button !== 0 || drag) return;
    const point = pick(event);
    if (!point) return;
    if (interaction === 'move') {
      if (!pending) return finishInteraction();
      const kind = pending.kind;
      const plan = kind === 'branch' ? pavilionAt(point, pending) : point;
      if ((kind === 'branch' && (!plan?.valid || plan.type !== 'pavilion'))
          || (pending.species === 'willow' && world.placementAt(point.x, point.z) > 0.7)
          || !canPlaceCoDraw(plan, kind, getEntries().filter(entry => entry !== pending), reserves)) {
        controls.status.textContent = '这个位置放不下，试试另一处。';
        return;
      }
      const {species} = pending;
      removeEntry(pending);
      place({point: plan, kind, species});
      finishInteraction();
      controls.status.textContent = '已移到新的位置。';
      return;
    }
    const ring = new THREE.LineLoop(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({color: '#8a7051', depthTest: false, transparent: true, opacity: 0.72})
    );
    ring.frustumCulled = false;
    ring.renderOrder = 100;
    world.markGuide(ring);
    world.scene.add(ring);
    drag = {...point, radius: 1.25, ring, pointerId: event.pointerId};
    world.canvas.setPointerCapture(event.pointerId);
    updateRing(ring, point, drag.radius);
  });
  world.canvas.addEventListener('pointermove', event => {
    if (drag?.pointerId !== event.pointerId) return;
    const point = pick(event);
    if (!point) return;
    drag.radius = Math.max(1.25, Math.min(15, distance(drag, point)));
    updateRing(drag.ring, drag, drag.radius);
  });
  world.canvas.addEventListener('pointerup', event => {
    if (drag?.pointerId !== event.pointerId) return;
    reserves.push(drag);
    drag = null;
    finishInteraction();
    sync();
    controls.status.textContent = '这片区域已标为留白，AI 下次会绕开。';
  });
  world.canvas.addEventListener('pointercancel', finishInteraction);
  addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !interaction) return;
    finishInteraction();
    controls.status.textContent = '已取消本次操作。';
  });

  return {
    sync, finishInteraction,
    reset() {
      finishInteraction();
      clearReserves();
      inference?.abort();
      inference = null;
      queue = [];
      pending = null;
      pendingRemoval = false;
      controls.request.value = '';
      controls.source.textContent = '文字在本机处理';
      sync();
      controls.status.textContent = '画山或添景后，请 AI 接一笔。';
    }
  };
}
