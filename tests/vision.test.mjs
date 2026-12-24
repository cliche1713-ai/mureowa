import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { gap, dogRgb, dogPixels, deltaE, level, FLOORS } from '../src/vision.mjs';
import {
  CHEW,
  betterHtml,
  buyText,
  duoHtml,
  record,
  sizeFor,
  verdict,
  versus,
} from '../src/view.mjs';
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

test('두 눈을 견준 말이 숫자와 어긋나지 않는다', () => {
  const { toys } = JSON.parse(fs.readFileSync('data/official_toys.json', 'utf8'));
  for (const floor of Object.keys(FLOORS))
    for (const t of toys)
      for (const c of t.colors) {
        const g = gap(c.hex, floor);
        const where = `${t.id}.${c.id}@${floor} ${g.dog}/${g.human}`;
        const numbers = [...duoHtml(t, c, floor).matchAll(/<strong>(\d+)<\/strong>/g)];
        assert.deepEqual(
          numbers.map((m) => +m[1]),
          [g.dog, g.human],
          where,
        );
        const { sub } = verdict({ t, c, floor, how: 'peek' });
        if (/사람 눈에는 .+ 튀는데/.test(sub)) assert.ok(g.dog + 5 <= g.human, where);
        if (/더 튀는/.test(sub)) assert.ok(g.dog > g.human, where);
        if (/비슷하게/.test(sub)) assert.ok(Math.abs(g.dog - g.human) < 5, where);
        if (/모두 묻힙니다/.test(sub)) assert.ok(level(g.human)[1] === 0, where);
      }
});

test('친구 기록과 견준 말', () => {
  const friend = { s: 3.2, by: '친구' };
  assert.match(versus(3190, friend), /같은 기록/);
  assert.match(versus(3240, friend), /같은 기록/);
  assert.match(versus(2900, friend), /보다 빨랐/);
  assert.match(versus(3600, friend), /친구가 더 빨랐/);
  assert.deepEqual([0, 35, 3240, 999000, 1000000].map(record), [0, 0.1, 3.2, 999, 0]);
});

test('추천 제목의 말이 카드에 적힌 단계와 같다', () => {
  const { toys } = JSON.parse(fs.readFileSync('data/official_toys.json', 'utf8'));
  const list = toys.map((t, i) => ({ ...t, count: 9 - i }));
  for (const floor of Object.keys(FLOORS))
    for (const chew of Object.keys(CHEW)) {
      const html = betterHtml(list, chew, floor, 0, '2026-12-20');
      const title = html.match(/data-answer>([^<]+)/)[1];
      const own = html.match(/<strong>([^<]+?) (\d+)<\/strong>/)[1];
      if (/잘 드러납니다/.test(title)) assert.equal(own, '또렷하게 튐', `${floor} ${chew}`);
      if (/조금 튑니다/.test(title)) assert.equal(own, '조금 튐', `${floor} ${chew}`);
    }
});
