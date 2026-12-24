// 여러 쪽이 함께 쓰는 화면 조각.
import { seeded } from '../../src/scene.mjs';
import {
  CHEW,
  dots,
  esc,
  floorChips,
  genrankBrand,
  genrankCategory,
  genrankQuestion,
  josa,
  origin,
  pickHtml,
  quoteHtml,
  rows,
  sourceLine,
} from '../../src/view.mjs';
import { FLOORS } from '../../src/vision.mjs';
import {
  ANSWERS,
  CAT,
  QUESTIONS,
  WEEK,
  aiLabel,
  brandUrl,
  brands,
  db,
  hasKind,
  log,
  next,
  questionStats,
  picks,
  qText,
  sightAll,
  toys,
  wear,
  week,
} from './data.mjs';
import { hash } from './layout.mjs';

/* 첫 화면의 잔디밭. 앞발 그림이 칠 곳을 보여 주고, 바로 아래에서 오늘 갈 바닥을 고른다 */
const pawCue =
  '<svg class="paw" id="paw" viewBox="0 0 64 64" aria-hidden="true">' +
  '<ellipse cx="32" cy="42" rx="15" ry="12"/><ellipse cx="12" cy="29" rx="6" ry="8"/>' +
  '<ellipse cx="25" cy="16" rx="6" ry="9"/><ellipse cx="41" cy="16" rx="6" ry="9"/>' +
  '<ellipse cx="53" cy="29" rx="6" ry="8"/></svg>';
const yard = (toy) =>
  '<div class="yard" data-view="dog">' +
  '<canvas id="yard" role="application" tabindex="0" aria-label="개 눈높이의 잔디밭. ' +
  `${esc(josa(toy.name, '가', '이'))} 떨어져 있습니다. ` +
  '톡톡 쳐서 찾고, 아래 단추로 사람 눈으로 바꿉니다."></canvas>' +
  `<span class="eyes">강아지 눈</span>${pawCue}` +
  '<p class="hint" role="status">잔디를 톡톡 쳐서 찾아보세요</p>' +
  '<button type="button" class="eye" id="eye" aria-pressed="false">' +
  '<span>사람 눈으로 보기</span></button></div>';
const walk = (floor) =>
  '<div class="wrap walk"><p id="walk-label">오늘 갈 바닥</p>' +
  `${floorChips(floor, 'floor0')}</div>`;
export const hero = ({ h1, one, t, c, floor = 'lawn' }) =>
  `<div class="hero"><div class="wrap head"><h1>${h1}</h1><p class="one">${one}</p></div>` +
  `${yard(t)}${walk(floor)}` +
  '<div class="wrap"><div class="say" id="say" aria-live="polite">' +
  `<p class="big">${esc(t.name)} ${esc(c.name)}</p>` +
  `<p>${WEEK} 측정 주까지 AI 답 ${ANSWERS.length}편 중 ${t.count}편에 등장한 장난감입니다.</p>` +
  `${toySource(t)}</div><div id="state"></div></div></div>`;
/** 장난감 하나의 출처: 브랜드와 카테고리 */
const toySource = (t) =>
  sourceLine(week, [
    [genrankBrand(t.genrank), t.maker],
    [genrankCategory(CAT), '반려동물 장난감'],
  ]);

/* 이번 주 소식과 다음에 올 까닭 */
export const weekly =
  '<div class="weekly"><div class="wrap">' +
  `<p id="weekly"><strong>${WEEK} 측정 주</strong> ` +
  `<span>규칙으로 찾은, 개가 잘 보는 색을 설명한 답은 이번 주 ${log.at(-1).dogsight}편, ` +
  `지금까지 ${ANSWERS.length}편 중 ${sightAll}편.</span> ` +
  '<a href="/found/#log">주마다 보기</a></p>' +
  `<p>다음 측정 주는 ${dots(next)} 일요일. <a href="#box">상자에 담은 장난감</a>이 AI 답에 ` +
  '몇 편 더 나왔는지 여기서 알려 드립니다. <a href="/remind.ics">달력에 알림 넣기</a></p>' +
  `<p>출처: GenRank.com <a href="${genrankCategory(CAT)}">반려동물 장난감</a></p></div></div>`;
/* 그림 파일로 내보낼 풀밭. output.mjs가 /art/에 쓴다 */
export const arts = [];
/** 답 한 편이 풀 한 포기. 짙은 풀은 색을 말한 답, 파란 풀은 개가 보는 색을 설명한 답 */
export const field = (answers, file, label, style = '') => {
  const cols = 34;
  const r = seeded(5);
  const width = cols * 13;
  const height = Math.ceil(answers.length / cols) * 13 + 6;
  const blade = (a, i) => {
    const x = (i % cols) * 13 + 6;
    const y = Math.floor(i / cols) * 13 + 15;
    const k = (r() - 0.5) * 6;
    const fill = hasKind(a, 'dogsight') ? '#174a96' : a.colors.length ? '#6d632d' : '#c3b77e';
    return (
      `<path d="M${x - 2.4} ${y}q${(k * 0.4).toFixed(1)} -6 ${(k + 1.6).toFixed(1)} -11` +
      `q${(-k * 0.3 + 2.6).toFixed(1)} 5 ${(3.2 - k).toFixed(1)} 11z" fill="${fill}"/>`
    );
  };
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">\n` +
    `${answers.map(blade).join('\n')}\n</svg>\n`;
  arts.push([file, svg]);
  return (
    `<img class="field" src="/art/${file}.svg?${hash(svg)}" width="${width}" height="${height}"` +
    ` alt="${label}"${style ? ` style="${style}"` : ''}>`
  );
};
export const said = picks.length
  ? '<section class="wrap" id="week"><h2>이번 주 AI의 말을 골라 던지기</h2><p class="lead">' +
    `${WEEK} 측정 주의 답에서 장난감을 말한 문장입니다. 고르면 그 장난감이 잔디에 떨어집니다. 매주 바뀝니다.</p>` +
    sourceLine(week, [[genrankCategory(CAT), '반려동물 장난감']]) +
    '<ul class="picks">' +
    picks
      .map((p, i) =>
        pickHtml(
          p,
          i,
          toys.find((t) => t.id === p.toy),
        ),
      )
      .join('') +
    '</ul></section>'
  : '';
export const colors = (only) =>
  '<section class="wrap" id="colors"><h2>' +
  '<span data-floor-name>초록 잔디에서</span> 튀는 색 고르기</h2><p class="lead">왼쪽 칸이 개 눈 ' +
  '화면, 오른쪽 칸이 사람 눈입니다. 숫자는 모의 화면에서 계산한 장난감과 바닥의 색 차이이고 클수록 튑니다. ' +
  `${only ? '' : '이름을 누르면 그 장난감만 모은 쪽이 열립니다.'}</p>` +
  `<div style="margin-top:16px">${floorChips('lawn')}</div><div class="ask">` +
  '<label>무는 힘<select id="chew"><option value="">모두</option>' +
  Object.entries(CHEW)
    .map(([k, v]) => `<option value="${k}">${v}</option>`)
    .join('') +
  '</select></label><label>몸무게(kg)<input id="kg" type="number" ' +
  'inputmode="decimal" min="1" max="90" step="0.1" placeholder="예: 7" ' +
  'aria-describedby="kg-note"></label><label class="w">장난감 이름<input id="find" ' +
  'type="search" placeholder="KONG, 링, 파랑"></label></div>' +
  `<p class="src" id="kg-note" role="status"></p>\n` +
  '<div id="list">' +
  rows(only ? toys.filter((t) => only.includes(t.id)) : toys, { floor: 'lawn', week }) +
  '</div><p class="src" style="margin-top:12px">' +
  (only
    ? `처음에는 이 제품만 보입니다. 이름을 넣으면 색을 확인한 ${toys.length}종에서 찾습니다. `
    : `답에 나온 장난감 가운데 색을 페이지에서 확인한 ${toys.length}종. `) +
  `출처: <a href="${genrankCategory(CAT)}` +
  `">GenRank.com 반려동물 장난감</a> ${WEEK}` +
  ' 측정 주까지, 제조사와 판매처 페이지. 색 차이는 바닥 대표 색과 견준 계산값입니다.</p></section>';
export const chew =
  '<section class="wrap" id="chew-test"><h2>빨간 속이 보이면 바꾸라는데, 누가 보나요</h2>' +
  `<p class="lead">AI 답 ${wear}` +
  '편이 색을, 장난감을 치우거나 바꾸는 일과 함께 말했습니다. 강아지가 되어 직접 물어뜯어 보세요.</p>' +
  sourceLine(
    week,
    questionStats
      .filter((q) => q.wear)
      .map((q) => [genrankQuestion(q.slug), `질문 “${q.text}”`]),
  ) +
  '<div class="two">' +
  '<div class="ringbox"><canvas id="ring" width="520" height="374" role="img" ' +
  'aria-label="링 장난감. 누르면 물어뜯습니다"></canvas>' +
  `<span class="eyes" id="ring-eye">강아지 눈</span></div>\n` +
  '<div><div class="chips" role="radiogroup" aria-label="링 색">' +
  toys
    .find((t) => t.core)
    .colors.filter((c) => c.id !== 'black')
    .map(
      (c, i) =>
        `<label><input type="radio" name="ringc" value="${c.id}"` +
        (i ? '' : ' checked') +
        `><span>${c.name} 링</span></label>`,
    )
    .join('') +
  '</div><p id="ring-say" style="margin-top:16px" aria-live="polite">링을 눌러 네 번 ' +
  '물어뜯어 보세요.</p><div class="go">' +
  '<button type="button" class="btn" id="bite">물어뜯기</button>' +
  '<span id="ring-q" hidden><button type="button" class="btn" data-a="no">안 ' +
  '보인다</button> <button type="button" class="btn line" data-a="yes">보인다</button>' +
  '</span><button type="button" class="btn line" id="ring-flip" hidden>강아지 눈과 ' +
  `번갈아 보기</button></div>\n` +
  `${quoteHtml(toys.find((t) => t.core))}<p class="src">빨간 속은 초록·주황·노랑 링에 들어 ` +
  '있습니다. <a href="https://www.goughnuts.com/guarantee">Goughnuts ' +
  '안내</a></p></div></div></section>';
export const cam =
  '<section class="wrap" id="cam"><h2>우리 집 장난감 비춰 보기</h2><p class="lead">장난감을 ' +
  '바닥에 놓고 가운데 동그라미에 맞추세요. 왼쪽이 개 눈 화면입니다. 사진은 휴대폰 안에서만 바꾸고 보내지 않습니다.</p>' +
  '<div class="two"><div><div class="lensbox"><canvas id="lens" width="480" ' +
  'height="480" role="img" aria-label="카메라 화면. 왼쪽은 개 눈, 오른쪽은 사람 눈"></canvas>' +
  '<span class="eyes">강아지 눈</span><span class="eyes r">사람 눈</span></div><input ' +
  'type="range" id="split" min="0" max="100" value="50" aria-label="개 눈과 사람 눈의 ' +
  `경계 밀기"></div>\n` +
  '<div><p id="lens-say" role="status"><strong>가운데와 둘레의 색 차이를 잽니다</strong></p>' +
  '<div class="go"><button type="button" class="btn" id="cam-on">카메라 켜기</button>' +
  '<button type="button" class="btn line" id="cam-off" hidden>끄기</button><label ' +
  'class="btn line file">사진 고르기<input type="file" id="photo" accept="image/*">' +
  '</label></div><div id="cam-state"></div>' +
  '<p class="src" style="margin-top:16px">카메라가 없으면 보기 그림으로</p>' +
  '<div class="pre" role="group" aria-label="보기 그림">' +
  '<button type="button" data-pre="a">잔디 위 빨강</button>' +
  '<button type="button" data-pre="b">잔디 위 주황과 파랑</button>' +
  '<button type="button" data-pre="c">마루 위 초록 링</button>' +
  '<button type="button" data-pre="d">마른 풀 위 파랑</button></div><div class="go">' +
  '<button type="button" class="btn" id="card">나란히 카드 만들기</button></div>' +
  '<p class="src">카드에는 저장한 개 이름과 사진 속 집 안이 들어갑니다.</p>' +
  '<p class="src" id="cam-note" role="status"></p></div></div></section>';
export const mybox =
  '<section class="wrap" id="box"><h2>우리 개 장난감 상자</h2><p class="lead">산책 갈 바닥을 ' +
  '고르면 상자에서 오늘 챙길 것을 골라 드립니다. 매주 일요일 새 측정이 나오면, 담아 둔 장난감이 지난주보다 AI 답에 더 나왔는지 알려 드립니다.</p>' +
  sourceLine(week, [[genrankCategory(CAT), '반려동물 장난감']]) +
  '<div class="mybox" style="margin-top:18px">' +
  '<label class="src" for="name">개 이름</label>' +
  '<input id="name" maxlength="12" autocomplete="off" placeholder="예: 몽이">' +
  `${floorChips('lawn', 'floor2')}<div id="today" aria-live="polite">` +
  '<p>아직 비어 있습니다. 위 목록에서 ‘상자에 넣기’를 누르면, 바닥을 바꿀 때마다 오늘 챙길 장난감을 골라 드립니다.</p></div>' +
  '<div class="go" style="margin-top:0">' +
  '<button type="button" class="btn" id="save">이름과 상자 저장</button>' +
  '<a class="btn line" href="/remind.ics">새 측정 알림을 달력에 넣기</a></div>' +
  '<p class="src" id="save-note" role="status"></p></div></section>';
/* 따로 열리는 주소 목록. 자료가 GenRank.com에 있는 것은 그 원문 주소도 나란히 둔다 */
const linkList = (items) =>
  '<ul>' +
  items
    .map(
      ([url, name, source]) =>
        `<li><a href="${url}">${esc(name)}</a>` +
        (source ? ` ${origin(source, '원문')}` : '') +
        '</li>',
    )
    .join('') +
  '</ul>';
const indexColumn = (title, items, more = '') =>
  `<div><h3>${title}</h3>${linkList(items)}${more}</div>`;
export const index =
  '<section class="wrap" id="index"><h2>질문, 브랜드, 분류마다 따로 보기</h2>' +
  sourceLine(week, [[genrankCategory(CAT), '반려동물 장난감']]) +
  '<div class="idx">' +
  indexColumn(
    '질문',
    QUESTIONS.map(([s, q]) => [`/q/${s}/`, q.text, genrankQuestion(s)]),
    `<a href="/q/">질문 ${QUESTIONS.length}개 나란히 보기</a>`,
  ) +
  indexColumn(
    '색을 확인한 장난감',
    toys.map((t) => [`/b/${t.id}/`, t.name, genrankBrand(t.genrank)]),
  ) +
  indexColumn(
    '답에 자주 나온 브랜드와 제품',
    brands.slice(0, 8).map((e) => [brandUrl(e.slug), e.name, genrankBrand(e.slug)]),
    `<a href="/c/${CAT}/">이름 ${brands.length}개 모두 보기</a>`,
  ) +
  indexColumn('분류와 바닥', [
    [`/c/${CAT}/`, '반려동물 장난감', genrankCategory(CAT)],
    ...Object.entries(FLOORS).map(([k, f]) => [`/floor/${k}/`, `${f.name}에서 튀는 색`]),
  ]) +
  '</div></section>';

export const weekTable = (L) =>
  '<table><thead><tr><th scope="col">측정 주</th><th scope="col">답</th>' +
  '<th scope="col">말한 AI</th></tr></thead><tbody>' +
  [...db.weeks]
    .reverse()
    .map((w) => {
      const X = L.filter((a) => a.week === w);
      return X.length
        ? `<tr><td class="nb">${dots(w)}</td><td class="nb">${X.length}편</td><td>` +
            [...new Set(X.map(aiLabel))].map(esc).join(', ') +
            '</td></tr>'
        : '';
    })
    .join('') +
  '</tbody></table>';
export const askedIn = (L) =>
  '<p class="src" style="margin-top:12px">나온 질문: ' +
  [...new Set(L.map((a) => a.q))]
    .map((q) => `<a href="/q/${q}/">${esc(qText(q))}</a>`)
    .join(', ') +
  '</p>';
