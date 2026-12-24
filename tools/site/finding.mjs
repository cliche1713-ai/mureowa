// 알아낸 것: AI 답이 장난감 색을 무엇과 함께 말하는지, 개가 보는 색을 설명한 답은 몇 편인지.
// 편수는 모두 data.mjs가 GenRank.com 답변에서 센 값이고, 색 차이는 src/vision.mjs의 계산값이다.
import { KINDS } from '../../src/extract.mjs';
import {
  dots,
  esc,
  genrankBrand,
  genrankCategory,
  genrankQuestion,
  origin,
  pair,
  sourceLine,
} from '../../src/view.mjs';
import { gap } from '../../src/vision.mjs';
import {
  ANSWERS,
  CAT,
  DOG_ANSWERS,
  LOUD,
  QUESTIONS,
  WEEK,
  allStats,
  cite,
  classic,
  db,
  dogStats,
  isDog,
  lead,
  official,
  questionStats,
  quotes,
  week,
} from './data.mjs';
import { field } from './sections.mjs';

/* ── 질문별 근거표 ─────────────────────────────────────────────── */
const COLUMNS = [
  ['total', 'AI 답'],
  ['sight', '개 눈 설명'],
  ['colored', '색 언급'],
  ['grade', '단단함'],
  ['wear', '치우기'],
];
const cells = (stats) =>
  COLUMNS.map(
    ([key, label]) =>
      `<td role="cell" data-label="${label}"${key === 'sight' ? ' class="key"' : ''}>` +
      `${stats[key]}편</td>`,
  ).join('');
const questionRow = (q) =>
  '<tr role="row"><th role="rowheader" scope="row">' +
  `<a href="/q/${q.slug}/">${esc(q.text)}</a> ` +
  `${origin(genrankQuestion(q.slug), '질문')}</th>` +
  `${cells(q)}</tr>`;
const sumRow = (label, stats) =>
  `<tr class="sum" role="row"><th role="rowheader" scope="row">${label}</th>${cells(stats)}</tr>`;
export const questionTable = () =>
  '<table class="ask-table" role="table"><caption class="src">' +
  `${dots(db.weeks[0])}~${WEEK} 측정 주, ${db.weeks.length}주. ` +
  '단단함과 치우기(바꾸기)는 색과 함께 말한 답이고, 한 답이 여러 칸에 들 수 있습니다. ' +
  '질문을 누르면 그 질문만 모은 쪽이 열립니다.</caption>' +
  '<thead role="rowgroup"><tr role="row"><th role="columnheader" scope="col">질문</th>' +
  COLUMNS.map(([, label]) => `<th role="columnheader" scope="col">${label}</th>`).join('') +
  '</tr></thead><tbody role="rowgroup">' +
  questionStats
    .filter((q) => q.dogOnly)
    .map(questionRow)
    .join('') +
  sumRow('강아지 질문 합계', dogStats) +
  questionStats
    .filter((q) => !q.dogOnly)
    .map(questionRow)
    .join('') +
  sumRow('반려동물 장난감 전체', allStats) +
  '</tbody></table>' +
  sourceLine(week, [[genrankCategory(CAT), '반려동물 장난감']]);

/* ── 같은 색을 두 눈으로 잰 값 ─────────────────────────────────── */
const eyeRow = (toy, color) => {
  const g = gap(color.hex, 'lawn');
  return (
    `<tr><th scope="row"><a href="/b/${toy.id}/">${esc(toy.name)}</a> ${esc(color.name)} ` +
    `${origin(genrankBrand(toy.genrank), toy.maker)}` +
    ` <a class="src" href="${esc(toy.src)}">${toy.srcKind} 색 안내</a></th>` +
    `<td>${pair(color.hex, 'lawn')}</td>` +
    `<td class="nb">${g.human}</td><td class="nb key">${g.dog}</td></tr>`
  );
};
const eyeTable = () =>
  '<table class="eye-table"><thead><tr><th scope="col">초록 잔디 위</th>' +
  '<th scope="col">개 눈 / 사람 눈</th><th scope="col">사람</th><th scope="col">개</th>' +
  `</tr></thead><tbody>${eyeRow(classic, lead)}${eyeRow(LOUD.t, LOUD.c)}</tbody></table>` +
  '<p class="src">바닥과 장난감의 색 차이(ΔE)입니다. 개 쪽은 사람의 적록 색각 변환식을 빌린 ' +
  `근사이고, 색은 우리가 정한 대표 색입니다. <a href="/how/">잰 방법</a>. ${WEEK} 측정 주까지 ` +
  `${classic.name}은 AI 답 ${classic.count}편, ${LOUD.t.name}는 ${LOUD.t.count}편에 나왔습니다.</p>`;

/* ── AI가 색과 함께 한 말과 실제 문장 ───────────────────────────── */
const kindRow = (kind, count, extra = '') => {
  const q = quotes(kind)[0];
  const text = q && (q.quote.length > 96 ? `${q.quote.slice(0, 95)}…` : q.quote);
  return (
    `<li><b>${count}편</b><span>${KINDS[kind]}${extra}</span>` +
    (q ? `<p class="src">“${esc(text)}” ${cite(q.a, q.quote)}</p>` : '') +
    '</li>'
  );
};
const redWear = ANSWERS.filter((a) =>
  a.colors.some((c) => c.kind === 'wear' && /빨간|붉은/.test(c.quote)),
).length;
const nameOnly = ANSWERS.filter(
  (a) => a.colors.length && a.colors.every((c) => c.kind === 'name'),
).length;
const kindList = () =>
  '<ul class="kinds">' +
  kindRow('grade', allStats.grade) +
  kindRow('wear', allStats.wear, `. 그중 ${redWear}편이 빨간색이라고 말함`) +
  kindRow('name', nameOnly, '만 있음') +
  kindRow('dogsight', allStats.sight) +
  '</ul>';
const makerQuotes = () =>
  '<div class="maker">' +
  official.makerSays
    .map(
      (m) =>
        `<div><blockquote lang="en">“${esc(m.quote)}”</blockquote><p>${esc(m.ko)}</p>` +
        `<p class="src">${esc(m.maker)} <a href="${m.url}">제조사 페이지</a></p></div>`,
    )
    .join('') +
  '</div>';

const answerField = () =>
  '<figure class="answers">' +
  field(
    [...DOG_ANSWERS, ...ANSWERS.filter((a) => !isDog(a))],
    'answers',
    `답 ${allStats.total}편 중 개가 보는 색을 설명한 답 ${allStats.sight}편`,
  ) +
  '<figcaption class="src">풀 한 포기가 답 한 편입니다. 색이나 시인성을 말한 ' +
  `${allStats.colored}편은 짙은 풀 ${allStats.colored - allStats.sight}포기와, ` +
  `개가 보는 색까지 설명한 파란 풀 ${allStats.sight}포기입니다.</figcaption></figure>`;

/** 첫 화면과 /found/가 함께 쓰는 발견. full이면 /found/ 본문 */
export const found = (full = false) =>
  '<section class="wrap" id="found">' +
  '<h2>강아지 장난감을 물은 AI 답에서, 개가 보는 색 설명을 찾지 못했습니다</h2>' +
  `<div class="count"><p class="n">${dogStats.sight}<small>편</small></p><div>` +
  `<p class="lead">강아지 장난감 질문 ${QUESTIONS.filter(([, q]) => q.dogOnly).length}개에 ` +
  `나온 AI 답 <strong>${dogStats.total}편</strong> 가운데, 개가 어떤 색을 잘 보는지 설명한 답을 ` +
  '분류 규칙으로 찾은 수입니다. 반려동물 장난감 전체 ' +
  `<strong>${allStats.total}편</strong>으로 넓혀도 ${allStats.sight}편입니다.</p>` +
  `<p class="lead">색을 말한 답은 전체에서 ${allStats.colored}편 있었습니다. ` +
  `${allStats.grade}편은 색을 단단함이나 세게 무는 개와 함께 말했고, ${allStats.wear}편은 ` +
  '장난감을 치우거나 바꾸는 일과 함께 말했습니다. 규칙이 놓친 문장이 있을 수 있습니다.</p></div></div>' +
  answerField() +
  `<h3 class="sub">질문마다 세어 보면</h3>${questionTable()}` +
  `<h3 class="sub">그 색을 두 눈으로 재면</h3>${eyeTable()}` +
  `<h3 class="sub">AI가 색과 함께 한 말</h3>${kindList()}` +
  `<h3 class="sub">제조사도 색을 사람에게 설명합니다</h3>${makerQuotes()}` +
  (full
    ? ''
    : '<p class="more"><a class="link" href="/found/">문장과 세는 방법 모두 보기</a></p>') +
  '</section>';
