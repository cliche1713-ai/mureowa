// 질문마다 한 쪽: /q/<slug>/
import { KINDS } from '../../src/extract.mjs';
import { dots, esc, genrankQuestion } from '../../src/view.mjs';
import {
  ANSWERS,
  CAT,
  QUESTIONS,
  WEEK,
  aiLabel,
  brandUrl,
  brands,
  classic,
  countKind,
  db,
  lead,
} from '../site/data.mjs';
import { hash, page } from '../site/layout.mjs';
import { field } from '../site/sections.mjs';

export function questionPages() {
  for (const [s, q] of QUESTIONS) {
    const L = ANSWERS.filter((a) => a.q === s);
    const url = `/q/${s}/`;
    const top = {};
    for (const a of L) for (const x of a.names) top[x] = (top[x] || 0) + 1;
    const T = Object.entries(top)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);
    const cs = L.flatMap((a) => a.colors.map((c) => ({ ...c, a }))).reverse();
    const line = (c) =>
      `<li><blockquote style="margin:0">“${esc(c.quote)}”</blockquote><p class="src">` +
      `${KINDS[c.kind]}. ${aiLabel(c.a)}, ${dots(c.a.week)}` +
      ` 측정 주. 출처: GenRank.com <a href="${genrankQuestion(s)}">이 질문</a></p></li>`;
    const short = q.text.replace(/ 추천해 줘$/, '').replace(/\?$/, '');
    page({
      url,
      crumbs: [
        ['반려동물 장난감', `/c/${CAT}/`],
        ['질문', '/q/'],
        [q.text, url],
      ],
      title: `“${q.text}” AI 답 ${L.length}편의 색 이야기`,
      desc:
        `${short}. 이 질문의 AI 답 ${L.length}편 중 색을 말한 답은 ` +
        `${L.filter((a) => a.colors.length).length}편, 규칙으로 찾은 개가 보는 색 설명은 ` +
        `${countKind('dogsight', L)}편입니다. 문장과 측정 주를 모두 적었습니다.`,
      og: {
        file: `q-${hash(s)}`,
        t: classic,
        c: lead,
        floor: 'lawn',
        line: short,
      },
      body:
        `<div class="wrap" style="padding-top:8px"><h1>${esc(q.text)}</h1>` +
        `<p class="lead">AI 답 <strong>${L.length}편</strong>(${dots(db.weeks[0])}부터 ${WEEK}` +
        ` 측정 주까지) 가운데 색을 말한 답 ${L.filter((a) => a.colors.length).length}` +
        `편, 개가 잘 보는 색을 설명한 답 ${countKind('dogsight', L)}편.</p>` +
        field(L, `답 ${L.length}편`).replace(
          'class="field"',
          'class="field" style="margin-top:16px;max-width:620px"',
        ) +
        `<p class="src">출처: GenRank.com <a href="${genrankQuestion(s)}">질문 “` +
        `${esc(q.text)}”</a> ${WEEK} 측정 주까지</p></div><section class="wrap">` +
        '<h2>자주 나온 이름</h2>' +
        (T.length
          ? '<table><thead><tr><th scope="col">이름</th><th scope="col">답</th></tr></thead>' +
            '<tbody>' +
            T.map(
              ([x, c]) =>
                '<tr><td>' +
                (brands.some((e) => e.slug === x)
                  ? `<a href="${brandUrl(x)}">${esc(db.entities[x])}</a>`
                  : esc(db.entities[x])) +
                `</td><td class="nb">${c}편</td></tr>`,
            ).join('') +
            '</tbody></table>'
          : '') +
        '</section><section class="wrap"><h2>색을 말한 문장</h2>' +
        (cs.length
          ? `<ul class="log">${cs.slice(0, 12).map(line).join('')}</ul>` +
            (cs.length > 12
              ? `<details class="rest"><summary>나머지 ${cs.length - 12}문장 모두 보기</summary>` +
                `<ul class="log">${cs.slice(12).map(line).join('')}</ul></details>`
              : '')
          : '<p class="lead">이 질문의 답에는 색 이야기가 없습니다.</p>') +
        '<p class="more"><a class="btn" href="/">잔디에서 직접 찾아보기</a> ' +
        '<a class="link" href="/q/">다른 질문과 견주기</a></p>' +
        '</section>',
    });
  }
}
