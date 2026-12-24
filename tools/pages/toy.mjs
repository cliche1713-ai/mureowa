// 색을 확인한 장난감 하나의 본문: /b/kong-classic/ …
import {
  esc,
  genrankBrand,
  genrankCategory,
  josa,
  quoteHtml,
  sourceLine,
} from '../../src/view.mjs';
import { FLOORS, gap } from '../../src/vision.mjs';
import { ANSWERS, CAT, WEEK, week } from '../site/data.mjs';
import { askedIn, colors, hero, mybox, weekTable } from '../site/sections.mjs';

const floorTable = (t) =>
  '<table><thead><tr><th scope="col">색</th>' +
  Object.values(FLOORS)
    .map((f) => `<th scope="col">${f.name}</th>`)
    .join('') +
  '</tr></thead><tbody>' +
  t.colors
    .map(
      (c) =>
        `<tr><th scope="row">${esc(c.name)}</th>` +
        Object.keys(FLOORS)
          .map((f) => `<td>${gap(c.hex, f).dog}</td>`)
          .join('') +
        '</tr>',
    )
    .join('') +
  '</tbody></table>';
/** dull은 잔디에서 가장 묻히는 색. 그것부터 찾아보게 던진다 */
export function toyBody(t, dull) {
  const answers = ANSWERS.filter((a) => a.toys.includes(t.id));
  const brandNote =
    t.makerCount > t.count ? `. ${t.maker} 브랜드가 언급된 답은 ${t.makerCount}편` : '';
  return (
    hero({
      h1: `${esc(t.name)}, 개 눈으로 찾기`,
      one: `${WEEK} 측정 주까지 AI 답변 ${t.count}편에 등장했습니다${brandNote}`,
      t,
      c: dull,
    }) +
    `<section class="wrap"><h2>바닥마다 색이 얼마나 튀나</h2>${floorTable(t)}` +
    '<p class="src" style="margin-top:10px">개 눈 화면에서 잰 색 차이. ' +
    `${t.srcKind} 색 이름: “${esc(t.srcText)}” <a href="${esc(t.src)}">${t.srcKind} 페이지</a>. ` +
    '그림에 쓴 색은 우리가 정한 대표 색입니다.</p>' +
    (t.note ? `<div class="note"><p>${esc(t.note)}</p></div>` : '') +
    `</section>${colors([t.id])}` +
    `<section class="wrap"><h2>AI가 ${josa(t.name, '를', '을')} 말한 기록</h2>` +
    `<p class="lead">이 제품까지 말한 답은 ${t.count}편, ` +
    `${esc(t.maker)} 브랜드가 언급된 답은 ${t.makerCount}편입니다.</p>` +
    `${quoteHtml(t)}${weekTable(answers)}${askedIn(answers)}` +
    sourceLine(week, [
      [genrankBrand(t.genrank), t.maker],
      [genrankCategory(CAT), '반려동물 장난감'],
    ]) +
    `</section>${mybox}`
  );
}
