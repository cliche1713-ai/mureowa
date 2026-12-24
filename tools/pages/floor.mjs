// 바닥 하나의 본문: /floor/<key>/
import { esc, floorChips, rows } from '../../src/view.mjs';
import { FLOORS } from '../../src/vision.mjs';
import { toys, week } from '../site/data.mjs';
import { colors, hero, mybox } from '../site/sections.mjs';

/** dull은 이 바닥에서 개 눈 화면에 가장 묻히는 색. 그것부터 찾아보게 던진다 */
export function floorBody(key, dull) {
  const f = FLOORS[key];
  return (
    hero({
      h1: `${f.name}에서 튀는 색`,
      one: `가장 묻히는 ${esc(dull.t.name)} ${esc(dull.c.name)}부터 찾아보세요`,
      t: dull.t,
      c: dull.c,
      floor: key,
    }).replace('잔디밭', f.name) +
    colors()
      .replaceAll('초록 잔디에서', f.at)
      .replace(floorChips('lawn'), floorChips(key))
      .replace(rows(toys, { floor: 'lawn', week }), rows(toys, { floor: key, week })) +
    mybox.replace(floorChips('lawn', 'floor2'), floorChips(key, 'floor2'))
  );
}
