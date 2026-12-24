// 색을 확인한 장난감마다 한 쪽: /b/kong-classic/ …
import {
  esc,
  genrankBrand,
  josa,
  quoteHtml,
  sourceLine,
  genrankCategory,
} from '../../src/view.mjs';
import { FLOORS, gap } from '../../src/vision.mjs';
import { ANSWERS, CAT, WEEK, toys, week } from '../site/data.mjs';
import { page } from '../site/layout.mjs';
import { askedIn, colors, hero, mybox, weekTable } from '../site/sections.mjs';

export function toyPages() {
  for (const t of toys) {
    const L = ANSWERS.filter((a) => a.toys.includes(t.id));
    const best = [...t.colors].sort(
      (a, b) => gap(b.hex, 'lawn').dog - gap(a.hex, 'lawn').dog,
    )[0];
    const g = gap(best.hex, 'lawn');
    const first = [...t.colors].sort(
      (a, b) => gap(a.hex, 'lawn').dog - gap(b.hex, 'lawn').dog,
    )[0];
    const url = `/b/${t.id}/`;
    page({
      url,
      crumbs: [
        ['반려동물 장난감', `/c/${CAT}/`],
        [t.name, url],
      ],
      title:
        `${t.name} 색, 개 눈에는 ` +
        (t.colors.length > 1
          ? `${josa(best.name, '가', '이')} 가장 튑니다`
          : `${josa(best.name, '가', '이')} 어떻게 보일까`),
      desc:
        `${t.name}의 ${t.colors.map((c) => c.name).join(', ')}` +
        `을 잔디와 마루에서 개 눈에 가까운 색으로 봅니다. 잔디에서 ${best.name}의 색 차이는 개 눈 화면 ${g.dog}, 사람 눈 ` +
        `${g.human}. AI 답변 ${t.count}편에 등장했습니다.`,
      og: { file: t.id, t, c: first, floor: 'lawn', line: `${t.name}, 개 눈에는` },
      boot: { toy: t.id, color: first.id, only: [t.id] },
      body:
        hero({
          h1: `${esc(t.name)}, 개 눈으로 찾기`,
          one:
            `${WEEK} 측정 주까지 AI 답변 ${t.count}편에 등장했습니다` +
            (t.makerCount > t.count
              ? `. ${t.maker} 브랜드가 언급된 답은 ${t.makerCount}편`
              : ''),
          t,
          c: first,
        }) +
        ('<section class="wrap"><h2>바닥마다 색이 얼마나 튀나</h2><table><thead><tr>' +
          '<th scope="col">색</th>' +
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
          '</tbody></table>' +
          '<p class="src" style="margin-top:10px">개 눈 화면에서 잰 색 차이. 제조사 색 이름: “' +
          `${esc(t.srcText)}” <a href="${esc(t.src)}">${t.srcKind}` +
          ' 페이지</a>. 그림에 쓴 색은 우리가 정한 대표 색입니다.</p>' +
          (t.note ? `<div class="note"><p>${esc(t.note)}</p></div>` : '') +
          `</section>${colors([t.id])}<section class="wrap"><h2>AI가 ` +
          `${josa(t.name, '를', '을')} 말한 기록</h2><p class="lead">이 제품까지 말한 답은 ${t.count}편, ` +
          `${esc(t.maker)} 브랜드가 언급된 답은 ${t.makerCount}편입니다.</p>${quoteHtml(t)}${weekTable(L)}` +
          `${askedIn(L)}` +
          sourceLine(week, [
            [genrankBrand(t.genrank), t.maker],
            [genrankCategory(CAT), '반려동물 장난감'],
          ]) +
          `</section>${mybox}`),
    });
  }
}
