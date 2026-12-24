import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { gap, dogRgb, dogPixels, deltaE, level, FLOORS } from '../src/vision.mjs';
import { sizeFor, buyText } from '../src/view.mjs';
const toys = JSON.parse(fs.readFileSync('data/official_toys.json')).toys;
test('회색은 그대로이고 빨강과 초록은 가까워진다', () => {
  for (const v of [0, 90, 255])
    for (const x of dogRgb([v, v, v])) assert.ok(Math.abs(x - v) <= 2);
  assert.ok(
    deltaE(dogRgb([200, 40, 40]), dogRgb([85, 120, 50])) <
      deltaE([200, 40, 40], [85, 120, 50]) / 3,
  );
});
test('화면의 픽셀 변환과 목록의 계산이 같다', () => {
  const d = new Uint8ClampedArray([200, 40, 40, 255]);
  dogPixels(d);
  assert.deepEqual([...d.slice(0, 3)], dogRgb([200, 40, 40]));
});
test('잔디 위 빨강과 하늘색', () => {
  assert.deepEqual(gap('#c82828', 'lawn'), { human: 86, dog: 15 });
  assert.ok(gap('#5f9fdc', 'lawn').dog > 60);
});
test('모든 색과 바닥에서 값이 나온다', () => {
  for (const t of toys)
    for (const c of t.colors)
      for (const f in FLOORS) {
        const g = gap(c.hex, f);
        assert.ok(Number.isInteger(g.dog) && Number.isInteger(g.human));
      }
  assert.equal(level(29)[1], 0);
  assert.equal(level(30)[1], 1);
  assert.equal(level(50)[1], 2);
});
test('몸무게 크기와 살 이름', () => {
  const k = toys.find((t) => t.id === 'kong-puppy');
  assert.equal(sizeFor(k, 5), 'S');
  assert.equal(sizeFor(k, 7), 'M');
  assert.equal(sizeFor(k, 15), 'L');
  assert.equal(sizeFor(k, 40), '');
  assert.equal(
    sizeFor(
      toys.find((x) => x.core),
      2,
    ),
    '',
  );
  assert.equal(
    sizeFor(
      toys.find((x) => x.core),
      10,
    ),
    'Small',
  );
  assert.equal(sizeFor(k, 0), '');
  assert.equal(sizeFor(k, 60), '');
  assert.equal(buyText(k, k.colors[0], 7), 'KONG 퍼피 하늘색 M');
  assert.ok(toys.every((t) => /^https:/.test(t.src) && t.srcText));
});
