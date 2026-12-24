// 답에 자주 나온 브랜드·제품 이름마다 한 쪽: /b/<slug>/
import { KINDS } from '../../src/extract.mjs';
import { esc, genrankBrand, josa, sourceLine, genrankCategory } from '../../src/view.mjs';
import { ANSWERS, CAT, brandUrl, brands, cite, official, toys, week } from '../site/data.mjs';
import { hash, page } from '../site/layout.mjs';
import { askedIn, cam, weekTable } from '../site/sections.mjs';

export function brandPages() {
  for (const e of brands) {
    const url = brandUrl(e.slug);
    const cs = e.L.flatMap((a) =>
      a.colors
        .filter(
          (c) =>
            c.quote.toLowerCase().includes(e.name.toLowerCase().split(' ')[0]) &&
            !official.toys.some(
              (t) =>
                new RegExp(t.brand, 'i').test(c.quote) &&
                !new RegExp(t.brand, 'i').test(e.name),
            ),
        )
        .map((c) => ({ ...c, a })),
    )
      .slice(-3)
      .reverse();
    const kin = toys.filter((t) =>
      e.name.toLowerCase().includes(t.maker.toLowerCase().replace('!', '')),
    );
    page({
      url,
      crumbs: [
        ['반려동물 장난감', `/c/${CAT}/`],
        [e.name, url],
      ],
      title: `${e.name}, AI가 ${e.L.length}번 부른 장난감의 색`,
      desc: (
        `${e.name}은 반려동물 장난감을 물은 AI 답 ${ANSWERS.length}편 중 ${e.L.length}` +
        '편에 나왔습니다. 어느 주에 어떤 AI가 말했는지 보고, 가진 색을 카메라로 비춰 개 눈에 가까운 색으로 확인하세요.'
      ).replace(`${e.name}은`, josa(e.name, '는', '은')),
      og: {
        file: `n-${hash(e.slug)}`,
        t: { shape: 'ball', name: e.name },
        c: { hex: ['#1f5fc4'] },
        floor: 'lawn',
        line: e.name,
      },
      boot: { toy: kin[0]?.id || 'kong-classic', color: '', lite: true },
      body:
        `<div class="wrap" style="padding-top:8px"><h1>${esc(e.name)}</h1>` +
        `<p class="lead">AI 답 ${ANSWERS.length}편 중 GenRank.com이 <strong>‘${esc(e.name)}` +
        `’</strong>이라는 이름으로 뽑은 답은 <strong>${e.L.length}` +
        '편</strong>입니다. 다른 제품 이름으로 나온 답은 따로 셉니다. ' +
        (cs.length
          ? '색을 말한 문장도 있습니다.'
          : '이 이름의 색이 개에게 어떻게 보이는지 말한 답은 없습니다.') +
        '</p>' +
        cs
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
            kin.map((t) => `<a href="/b/${t.id}/">${esc(t.name)}</a>`).join(', ') +
            '</p>'
          : '<p class="src" style="margin-top:12px">이 이름의 공식 색은 아직 확인하지 못했습니다. 아래에서 직접 비춰 ' +
            '보세요.</p>') +
        `</div>${cam}`,
    });
  }
}
