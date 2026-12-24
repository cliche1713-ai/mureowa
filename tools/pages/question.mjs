// 질문 하나의 본문: /q/<slug>/
import { KINDS } from '../../src/extract.mjs';
import {
  dots,
  esc,
  genrankBrand,
  genrankQuestion,
  origin,
  sourceLine,
} from '../../src/view.mjs';
import { ANSWERS, WEEK, aiLabel, brandUrl, brands, db, week } from '../site/data.mjs';
import { field } from '../site/sections.mjs';

/** 이 질문의 답에 많이 나온 이름 여덟 */
const topNames = (answers) => {
  const count = {};
  for (const a of answers) for (const name of a.names) count[name] = (count[name] || 0) + 1;
  return Object.entries(count)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);
};
const nameRow = ([slug, n]) => {
  const name = esc(db.entities[slug]);
  const own = brands.some((e) => e.slug === slug);
  return (
    `<tr><td>${own ? `<a href="${brandUrl(slug)}">${name}</a>` : name} ` +
    `${origin(genrankBrand(slug), '원문')}</td><td class="nb">${n}편</td></tr>`
  );
};
export function questionBody(q) {
  const answers = ANSWERS.filter((a) => a.q === q.slug);
  const names = topNames(answers);
  const said = answers.flatMap((a) => a.colors.map((c) => ({ ...c, a }))).reverse();
  const source = `<a href="${genrankQuestion(q.slug)}">질문 “${esc(q.text)}”</a>`;
  const line = (c) =>
    `<li><blockquote style="margin:0">“${esc(c.quote)}”</blockquote><p class="src">` +
    `${KINDS[c.kind]}. ${aiLabel(c.a)}, ${dots(c.a.week)} 측정 주. ` +
    `출처: GenRank.com <a href="${genrankQuestion(q.slug)}">이 질문</a></p></li>`;
  return (
    `<div class="wrap" style="padding-top:8px"><h1>${esc(q.text)}</h1>` +
    `<p class="lead">AI 답 <strong>${q.total}편</strong>(${dots(db.weeks[0])}부터 ` +
    `${WEEK} 측정 주까지) 가운데 색을 말한 답 ${q.colored}편, 개가 잘 보는 색을 설명한 답 ` +
    `${q.sight}편.</p>` +
    field(answers, `q-${q.slug}`, `이 질문의 답 ${q.total}편`, 'margin-top:16px;max-width:620px') +
    `<p class="src">출처: GenRank.com ${source} ${dots(week)} 측정 주까지</p></div>` +
    '<section class="wrap"><h2>자주 나온 이름</h2>' +
    (names.length
      ? '<table><thead><tr><th scope="col">이름</th><th scope="col">답</th></tr></thead>' +
        `<tbody>${names.map(nameRow).join('')}</tbody></table>` +
        sourceLine(week, [[genrankQuestion(q.slug), `질문 “${q.text}”`]])
      : '') +
    '</section><section class="wrap"><h2>색을 말한 문장</h2>' +
    (said.length
      ? `<ul class="log">${said.slice(0, 12).map(line).join('')}</ul>` +
        (said.length > 12
          ? `<details class="rest"><summary>나머지 ${said.length - 12}문장 모두 보기</summary>` +
            `<ul class="log">${said.slice(12).map(line).join('')}</ul></details>`
          : '')
      : '<p class="lead">이 질문의 답에는 색 이야기가 없습니다.</p>') +
    '<p class="more"><a class="btn" href="/">잔디에서 직접 찾아보기</a> ' +
    '<a class="link" href="/q/">다른 질문과 견주기</a></p></section>'
  );
}
