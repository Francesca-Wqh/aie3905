import test from 'node:test';
import assert from 'node:assert/strict';
import {canPlaceCoDraw, chooseCoDraw, readCoDrawRequest} from '../co-draw.js';

const left = {x: -9, z: 0, screenX: 0.25};
const right = {x: 9, z: 0, screenX: 0.65};
const placements = [left, right];
const flat = () => 0;
const noPavilion = () => null;

test('co-drawing responds to changes in the composition', () => {
  for (const [occupied, free] of [[left, right], [right, left]]) {
    const proposal = chooseCoDraw(placements, [{...occupied, kind: 'leaf'}], [], flat, noPavilion);
    assert.equal(proposal.point, free);
    assert.equal(proposal.kind, 'leaf');
  }
});

test('marked empty space prevents overlap with proposed objects', () => {
  const reserve = {...left, radius: 4};
  assert.equal(canPlaceCoDraw({...left, x: -3}, 'leaf', [], [reserve]), false);
  assert.equal(chooseCoDraw(placements, [], [reserve], flat, noPavilion).point, right);
  assert.equal(chooseCoDraw(placements, [], [reserve, {...right, radius: 4}], flat, noPavilion), undefined);
});

test('a pavilion needs a valid platform outside the reserved area', () => {
  const mountain = () => 1;
  const pavilionAt = point => ({...point, x: 0, valid: true, type: 'pavilion'});
  assert.equal(chooseCoDraw([left], [], [], mountain, pavilionAt).kind, 'branch');
  assert.equal(chooseCoDraw([left], [], [{x: 0, z: 0, radius: 2}], mountain, pavilionAt).kind, 'leaf');
});

test('composition requests constrain the next stroke or ask for a removal', () => {
  const add = readCoDrawRequest('左边太稀疏了，补一点树');
  assert.deepEqual(add, {action: 'add', kind: 'leaf', side: 'left', habitat: undefined});
  assert.equal(chooseCoDraw(placements, [], [], flat, noPavilion, add).point, left);
  assert.equal(chooseCoDraw(placements, [], [], flat, noPavilion, readCoDrawRequest('右边加一簇花')).kind, 'flower');

  const tree = {...right, kind: 'leaf'};
  const nearby = {...tree, z: 1};
  const isolated = {...tree, z: 20};
  const house = {...left, kind: 'branch', plan: {type: 'house'}};
  const proposal = chooseCoDraw([], [tree, isolated, nearby, house], [], flat, noPavilion, readCoDrawRequest('右边太密了'));
  assert.equal(proposal.action, 'remove');
  assert.equal(proposal.entry, nearby);
  assert.equal(chooseCoDraw([], [house], [], flat, noPavilion, readCoDrawRequest('太挤了')), undefined);
  assert.deepEqual(readCoDrawRequest('把花瓣改成粉红色'), {error: 'unsupported'});
});

test('synonyms produce the same intent and conflicting requests are rejected', () => {
  assert.deepEqual(readCoDrawRequest('左侧有点空'), readCoDrawRequest('左边太稀疏了'));
  assert.deepEqual(readCoDrawRequest('右边树太多了'), readCoDrawRequest('右侧树林有点挤'));
  assert.equal(readCoDrawRequest('右边山上能不能放个亭子').kind, 'branch');
  assert.deepEqual(readCoDrawRequest('左边删点树，右边加个亭子'), {error: 'multiple'});
  assert.deepEqual(readCoDrawRequest('这里加树和花'), {error: 'multiple'});
  assert.deepEqual(readCoDrawRequest('左边不要加树'), {error: 'unsupported'});
  assert.deepEqual(readCoDrawRequest('我觉得这个花瓶不错'), {error: 'unsupported'});
});

test('a directional request favors a clear foreground point on that side of the current view', () => {
  const farLeft = {...left, screenY: 0.3, relativeDepth: 1.6};
  const clearLeft = {...right, screenX: 0.24, screenY: 0.58, relativeDepth: 0.85};
  const otherSide = {...left, screenX: 0.75, screenY: 0.58, relativeDepth: 0.85};
  const request = readCoDrawRequest('左边太空了');
  const proposal = chooseCoDraw([otherSide, farLeft, clearLeft], [], [], flat, noPavilion, request);
  assert.equal(proposal.point, clearLeft);
  assert.equal(proposal.kind, 'leaf');
});

test('a pavilion snapped across the frame is rejected for a left-side request', () => {
  const pavilionAt = point => ({...point, valid: true, type: 'pavilion', screenX: 0.55});
  const request = readCoDrawRequest('左边加一座亭子');
  assert.equal(chooseCoDraw([left], [], [], () => 2, pavilionAt, request), undefined);
});
