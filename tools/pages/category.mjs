// 카테고리 쪽 본문: /c/products-pets-toys/
import { esc, genrankBrand, genrankCategory, origin, sourceLine } from '../../src/view.mjs';
import { CAT, WEEK, brandUrl, brands, week } from '../site/data.mjs';
import { colors, index } from '../site/sections.mjs';

const brandRow = (e) =>
  `<tr><td><a href="${brandUrl(e.slug)}">${esc(e.name)}</a> ` +
  `${origin(genrankBrand(e.slug), '원문')}</td><td class="nb">${e.L.length}편</td>` +
  `<td class="nb">${e.L.some((a) => a.week === week) ? '나옴' : '없음'}</td></tr>`;
export const categoryBody = () =>
  `<div class="wrap"><h1>반려동물 장난감, 개 눈에 튀는 색부터</h1></div>${colors()}` +
  '<section class="wrap"><h2>답에 자주 나온 이름</h2>' +
  '<p class="lead">GenRank.com이 답에서 뽑은 이름이고, 많이 나온 순서입니다. 품질 순위가 아닙니다. ' +
  '이름을 누르면 그 이름만 모은 쪽이 열립니다.</p><table>' +
  `<thead><tr><th scope="col">이름</th><th scope="col">답</th><th scope="col">${WEEK}` +
  `</th></tr></thead><tbody>${brands.map(brandRow).join('')}</tbody></table>` +
  sourceLine(week, [[genrankCategory(CAT), '반려동물 장난감']]) +
  `</section>${index}`;
