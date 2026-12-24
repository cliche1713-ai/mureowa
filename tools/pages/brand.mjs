// 답에 자주 나온 브랜드·제품 이름 하나의 본문: /b/<slug>/
import { KINDS } from '../../src/extract.mjs';
import { esc, genrankBrand, genrankCategory, sourceLine } from '../../src/view.mjs';
import { ANSWERS, CAT, cite, official, toysOf, week } from '../site/data.mjs';
import { askedIn, cam, weekTable } from '../site/sections.mjs';

/** 이 이름을 모두 부르며 색을 말한 문장. 다른 제조사나 같은 제조사의 다른 제품 이야기는 뺀다 */
const LINES = [/클래식|classic/i, /익스트림|extreme|블랙|검은|검정/i, /퍼피|puppy/i];
const OTHERS = /nylabone|나일라본|나이라본|benebone|베네본|outward hound|아웃워드|tuffy|터피/i;
const colorQuotes = (e) => {
  const words = e.name.toLowerCase().split(/[\s()]+/).filter(Boolean);
  const all = (quote) => words.every((w) => quote.toLowerCase().includes(w));
  const line = LINES.find((re) => re.test(e.name));
  const sibling = (quote) => line && LINES.some((re) => re !== line && re.test(quote));
  const other = (quote) =>
    (OTHERS.test(quote) && !OTHERS.test(e.name)) ||
    official.toys.some((t) => {
      const re = new RegExp(t.brand, 'i');
      return re.test(quote) && !re.test(e.name);
    });
  return e.L.flatMap((a) => a.colors.map((c) => ({ ...c, a })))
    .filter((c) => all(c.quote) && !other(c.quote) && !sibling(c.quote))
    .slice(-3)
    .reverse();
};
export function brandBody(e) {
  const said = colorQuotes(e);
  const kin = toysOf(e.name);
  return (
    `<div class="wrap" style="padding-top:8px"><h1>${esc(e.name)}</h1>` +
    `<p class="lead">AI 답 ${ANSWERS.length}편 중 GenRank.com이 ` +
    `<strong>‘${esc(e.name)}’</strong>이라는 이름으로 뽑은 답은 <strong>${e.L.length}편</strong>` +
    '입니다. 다른 제품 이름으로 나온 답은 따로 셉니다. ' +
    (said.length
      ? '색을 말한 문장도 있습니다.'
      : '이 이름의 색이 개에게 어떻게 보이는지 말한 답은 없습니다.') +
    '</p>' +
    said
      .map(
        (c) =>
          `<blockquote>“${esc(c.quote)}”</blockquote><p class="src">${KINDS[c.kind]}. ` +
          `${cite(c.a)}</p>`,
      )
      .join('') +
    `${weekTable(e.L)}${askedIn(e.L)}` +
    sourceLine(week, [
      [genrankBrand(e.slug), e.name],
      [genrankCategory(CAT), '반려동물 장난감'],
    ]) +
    (kin.length
      ? '<p style="margin-top:16px">색을 확인한 제품: ' +
        `${kin.map((t) => `<a href="/b/${t.id}/">${esc(t.name)}</a>`).join(', ')}</p>`
      : '<p class="src" style="margin-top:12px">이 이름의 제품 색은 제조사나 판매처 쪽에서 아직 확인하지 못했습니다. ' +
        '아래에서 직접 비춰 보세요.</p>') +
    `</div>${cam}`
  );
}
