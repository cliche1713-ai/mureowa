// 바닥마다 한 쪽: /floor/lawn/ /floor/dry/ /floor/wood/ /floor/dusk/
import { esc, floorChips, josa, rows } from '../../src/view.mjs';
import { FLOORS, gap } from '../../src/vision.mjs';
import { toys, week } from '../site/data.mjs';
import { page } from '../site/layout.mjs';
import { colors, hero, mybox } from '../site/sections.mjs';

export function floorPages() {
  for (const [k, f] of Object.entries(FLOORS)) {
    const L = toys
      .flatMap((t) => t.colors.map((c) => ({ t, c, g: gap(c.hex, k) })))
      .sort((a, b) => b.g.dog - a.g.dog);
    const url = `/floor/${k}/`;
    const a = L[0];
    const z = L.at(-1);
    const top = `${a.t.name} ${a.c.name}`;
    page({
      url,
      crumbs: [[f.name, url]],
      title: `${f.name}에서 개 눈에 튀는 장난감 색`,
      desc:
        `${f.name}에서는 ${top}의 색 차이가 ${a.g.dog}로 가장 크고, ${z.t.name} ` +
        `${josa(z.c.name, '가', '이')} ${z.g.dog}로 가장 작습니다. 개 눈에 가까운 색으로 바꿔 잰 값입니다.`,
      og: { file: `f-${k}`, t: z.t, c: z.c, floor: k, line: `${f.name}에서 튀는 색` },
      boot: { toy: z.t.id, color: z.c.id, floor: k },
      body:
        hero({
          h1: `${f.name}에서 튀는 색`,
          one: `가장 묻히는 ${esc(z.t.name)} ${esc(z.c.name)}부터 찾아보세요`,
          t: z.t,
          c: z.c,
          floor: k,
        }).replace('잔디밭', f.name) +
        colors()
          .replaceAll('초록 잔디에서', f.at)
          .replace(floorChips('lawn'), floorChips(k))
          .replace(rows(toys, { floor: 'lawn', week }), rows(toys, { floor: k, week })) +
        mybox.replace(floorChips('lawn', 'floor2'), floorChips(k, 'floor2')),
    });
  }
}
