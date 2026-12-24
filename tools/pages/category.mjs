// 카테고리 쪽: /c/products-pets-toys/
import { esc, genrankCategory, sourceLine } from '../../src/view.mjs';
import { ANSWERS, CAT, WEEK, brandUrl, brands, toys, week } from '../site/data.mjs';
import { page } from '../site/layout.mjs';
import { colors, index } from '../site/sections.mjs';

export function categoryPage() {
  const url = `/c/${CAT}/`;
  page({
    url,
    crumbs: [['반려동물 장난감', url]],
    title: `반려동물 장난감 ${toys.length + brands.length}개, 개 눈에 튀는 색부터`,
    desc:
      `AI 답 ${ANSWERS.length}편에 나온 반려동물 장난감입니다. 색을 확인한 ${toys.length}` +
      '종은 잔디에서 개 눈에 튀는 순서로, 나머지는 많이 나온 순서로 적었습니다.',
    og: {
      file: 'toys',
      t: toys.at(-1),
      c: toys.at(-1).colors[0],
      floor: 'lawn',
      line: '개 눈에 튀는 색부터',
    },
    boot: { toy: 'chuckit-ultra-ball', color: 'orange-blue' },
    body:
      `<div class="wrap"><h1>반려동물 장난감, 개 눈에 튀는 색부터</h1></div>${colors()}` +
      '<section class="wrap"><h2>답에 자주 나온 이름</h2>' +
      '<p class="lead">GenRank.com이 답에서 뽑은 이름이고, 많이 나온 순서입니다. 품질 순위가 아닙니다.</p><table>' +
      `<thead><tr><th scope="col">이름</th><th scope="col">답</th><th scope="col">${WEEK}` +
      '</th></tr></thead><tbody>' +
      brands
        .map(
          (e) =>
            `<tr><td><a href="${brandUrl(e.slug)}">${esc(e.name)}</a></td><td class="nb">` +
            `${e.L.length}편</td><td>` +
            (e.L.some((a) => a.week === week) ? '나옴' : '없음') +
            '</td></tr>',
        )
        .join('') +
      `</tbody></table>` +
      sourceLine(week, [[genrankCategory(CAT), '반려동물 장난감']]) +
      `</section>${index}`,
  });
}
