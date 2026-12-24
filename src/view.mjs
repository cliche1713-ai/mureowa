// 첫 HTML(tools/build.mjs)과 화면(src/app.mjs)이 함께 쓰는 조각
import { FLOORS, dogHex, gap, hex, level, rgb } from './vision.mjs';
export const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
export const dots = (w) => w.replaceAll('-', '.');

/* GenRank.com의 정식 주소 세 가지: 질문, 브랜드, 카테고리.
   한글 이름은 그대로 둔다. 주소로 쓸 수 있는 글자이고, 소스에서 어느 이름인지 읽힌다 */
const GENRANK = 'https://www.genrank.com/ko-kr';
export const segment = (s) => (/^[\p{L}\p{N}._~-]+$/u.test(s) ? s : encodeURIComponent(s));
export const genrankQuestion = (slug) => `${GENRANK}/q/${segment(slug)}`;
export const genrankBrand = (slug) => `${GENRANK}/e/${segment(slug)}`;
export const genrankCategory = (key) => `${GENRANK}/c/${segment(key)}`;
/** 자료 옆에 바로 붙이는 GenRank.com 링크 하나 */
export const origin = (url, name) =>
  `<a class="src nb" href="${url}">GenRank.com ${esc(name)}</a>`;
export const CATEGORY = 'products-pets-toys';
/** 자료를 보여 주는 곳마다 붙이는 출처 줄. links는 [주소, 이름] 목록 */
export const sourceLine = (week, links) =>
  '<p class="src">출처: GenRank.com ' +
  links.map(([url, name]) => `<a href="${url}">${esc(name)}</a>`).join(', ') +
  ` <span class="nb">${dots(week)} 측정 주</span></p>`;

export const josa = (w, open, closed) => {
  const c = w.trim().charCodeAt(w.trim().length - 1);
  return (
    w +
    ((c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28) || /(?:KONG|Chuckit!)$/i.test(w.trim())
      ? closed
      : open)
  );
};
export const CHEW = {
  puppy: '9개월이 안 된 강아지',
  mid: '보통으로 무는 개',
  hard: '세게 무는 개',
};
/** 친구에게 보낼 수 있는 기록. 화면에 보인 초 그대로이고, 세 자리를 넘으면 보내지 않는다 */
export const record = (ms) => {
  const shown = ms ? parseFloat(secs(ms)) : 0;
  return shown < 1000 ? shown : 0;
};
export const secs = (ms) => `${(Math.max(100, ms) / 1000).toFixed(1)}초`;
/** 제조사 크기표에서 그 몸무게에 맞는 크기 */
export const KG = [1, 90];
export const kgOk = (kg) => kg >= KG[0] && kg <= KG[1];
/** 두 크기에 걸치면 큰 쪽. KONG 안내가 그렇게 권한다. 크기표를 벗어나면 빈 값 */
export const sizeFor = (t, kg) =>
  kgOk(kg) && t.sizes
    ? (t.sizes.filter(([min, max]) => kg >= min && kg <= max).at(-1) || [])[2] || ''
    : '';
export const buyText = (t, c, kg) =>
  [
    t.search.replace(/ (빨강|블루|검정|주황 파랑|Aqua Blue)$/, ''),
    c.id === 'orange-blue' ? '주황 파랑' : t.id === 'west-paw-hurley' ? c.why : c.name,
    sizeFor(t, kg),
  ]
    .filter(Boolean)
    .join(' ');

/** 저녁 바닥에서는 장난감 색도 함께 어두워진다 */
const dim = (h, F) => hex(rgb(h).map((v) => v * (F.dim || 1)));
/** 장난감 색 한 점. 색이 둘이면 가운데에 줄을 넣는다. see는 어느 눈으로 볼지 */
const paint = (colors, F, see) => {
  const [a, b] = colors.map((h) => see(dim(h, F)));
  return b ? `linear-gradient(115deg, ${a} 34%, ${b} 34% 66%, ${a} 66%)` : a;
};
/** 바닥 위 색 두 칸: 개 눈 근사와 사람 눈 */
export const pair = (colors, floor) => {
  const F = FLOORS[floor];
  const dot = (see) => paint(colors, F, see);
  return (
    '<span class="pair" role="img" aria-label="왼쪽은 개 눈 화면, 오른쪽은 사람 눈">' +
    `<i style="background:${dogHex(F.color)}"><b style="background:${dot(dogHex)}">` +
    `</b></i><i style="background:${F.color}"><b style="background:${dot((x) => x)}` +
    '"></b></i></span>'
  );
};

/** 색 목록. 이 바닥에서 개 눈 화면의 색 차이가 큰 것부터 */
const ALSO = {
  blue: '파랑 파란색 하늘색 블루 blue',
  pink: '분홍 핑크 pink',
  red: '빨강 빨간색 레드 red',
  black: '검정 검은색 블랙 black',
  green: '초록 녹색 연두 그린 green',
  orange: '주황 오렌지 orange',
  yellow: '노랑 노란색 옐로 yellow',
};
const words = (t, c) =>
  (
    `${t.name} ${t.maker} ${t.also} ` +
    (t.maker === 'KONG' ? '콩' : '') +
    ' ' +
    (t.shape === 'ball' ? '공 볼' : '') +
    ` ${c.name} ${c.why} ` +
    c.id
      .split('-')
      .map((k) => ALSO[k] || '')
      .join(' ')
  ).toLowerCase();
/* total은 색을 확인한 장난감 모두의 수. 제품 쪽처럼 일부만 보여 줄 때도 안내에는 전체 수를 쓴다 */
export function rows(toys, opts) {
  const { floor, week, chew = '', kg = 0, find = '', box = [], total = toys.length } = opts;
  const q = find
    .toLowerCase()
    .replace(/[^0-9a-z가-힣]+/g, ' ')
    .trim();
  const list = toys
    .filter((t) => !chew || t.chew.includes(chew))
    .flatMap((t) => t.colors.map((c) => ({ t, c, g: gap(c.hex, floor) })))
    .filter(
      ({ t, c }) => !find.trim() || (q && q.split(/\s+/).every((w) => words(t, c).includes(w))),
    )
    .sort((a, b) => b.g.dog - a.g.dog);
  if (!list.length)
    return (
      '<div class="note" data-state="empty"><strong>' +
      (find.trim()
        ? `“${esc(find)}”에 맞는 장난감이 없습니다`
        : total > toys.length
          ? `이 제품은 ${CHEW[chew]}용이 아닙니다`
          : `${CHEW[chew]}에게 맞는 장난감이 없습니다`) +
      `</strong><p>색을 확인한 장난감은 ${total}` +
      '종입니다. 가진 장난감이라면 <a href="/#cam">카메라로 비춰 보세요</a>.</p></div>'
    );
  const li = ({ t, c, g }) => {
    const [w, n] = level(g.dog);
    const size = sizeFor(t, kg);
    return (
      `<li class="opt lv${n}">${pair(c.hex, floor)}<div class="opt-t"><h3>` +
      `<a href="/b/${t.id}/">${esc(t.name)}</a> ${esc(c.name)}</h3><p><strong>${w}` +
      `</strong> <span class="nb">개 눈 화면 ${g.dog},</span> <span class="nb">사람 눈 ` +
      `${g.human}</span>` +
      (c.hex.length > 1
        ? '. <span class="nb">파란 줄 기준이고</span> <span class="nb">주황 바탕은 ' +
          `${gap([c.hex[0]], floor).dog}</span>`
        : '') +
      '</p><p class="src">' +
      (CHEW[t.chew[0]] && t.chew.length === 1 ? `${CHEW[t.chew[0]]}용. ` : '') +
      (t.use === '던지기' ? '던지기용. ' : '') +
      (size ? `이 몸무게는 ${size} 크기. ` : '') +
      `<span class="nb">AI 답변 ${t.count}편에 등장,</span> ` +
      `<span class="nb">${dots(week)} 측정 주까지.</span> <br>` +
      `${origin(genrankBrand(t.genrank), t.maker)} ` +
      (t.quote ? `${origin(genrankQuestion(t.quote.q), '질문')} ` : '') +
      `<a class="nb" href="${esc(t.src)}">${t.srcKind} 색 안내</a></p></div>` +
      '<div class="opt-b">' +
      `<button type="button" class="btn sm" data-throw="${t.id}.${c.id}" aria-label="` +
      esc(`${t.name} ${c.name}`) +
      ' 던져 보기">던져 보기</button><button type="button" class="link" data-copy="' +
      `${esc(buyText(t, c, kg))}" aria-label="` +
      esc(`${t.name} ${c.name}`) +
      ' 구매 검색어 복사">구매 검색어 복사</button><button type="button" class="link" data-box="' +
      `${t.id}.${c.id}" aria-label="` +
      esc(`${t.name} ${c.name}`) +
      ' ' +
      (box.includes(`${t.id}.${c.id}`) ? '상자에 있음' : '상자에 넣기') +
      '">' +
      (box.includes(`${t.id}.${c.id}`) ? '상자에 있음' : '상자에 넣기') +
      '</button></div></li>'
    );
  };
  const cut = q || list.length < 8 ? list.length : 5;
  return (
    `<ul class="opts">${list.slice(0, cut).map(li).join('')}</ul>` +
    (cut < list.length
      ? `<details class="rest"><summary>덜 튀는 색 ${list.length - cut}개 더 보기</summary>` +
        `<ul class="opts">${list.slice(cut).map(li).join('')}</ul></details>`
      : '')
  );
}
/** 이번 주 AI가 한 말. 고르면 그 장난감이 떨어진다 */
export const pickHtml = (p, i, t) =>
  `<li><blockquote>“${esc(p.text)}”</blockquote><p class="src">${esc(p.by)}, ` +
  `${dots(p.week)} 측정 주. 출처: GenRank.com <a href="${genrankQuestion(p.q)}">질문 “` +
  `${esc(p.qText)}”</a>, <a href="${genrankBrand(t.genrank)}">${esc(t.maker)}</a></p>` +
  '<p class="told">' +
  (p.told ? `말한 색: <strong>${esc(p.told)}</strong>` : '색은 말하지 않았습니다') +
  `</p><button type="button" class="btn sm" data-pick="${i}">${esc(t.name)}` +
  ' 던지기</button></li>';
export const floorChips = (floor, name = 'floor') =>
  '<div class="chips floors" role="radiogroup" aria-label="바닥">' +
  Object.entries(FLOORS)
    .map(
      ([k, f]) =>
        `<label><input type="radio" name="${name}" value="${k}"` +
        (k === floor ? ' checked' : '') +
        `><span>${f.name}</span></label>`,
    )
    .join('') +
  '</div>';

/** 같은 자리, 같은 장난감을 두 눈으로 견준 한 문장. 두 화면의 단계가 다를 때만 다르다고 말한다 */
const seenBy = (t, c, floor) => {
  const g = gap(c.hex, floor);
  const [dog, human] = [level(g.dog)[1], level(g.human)[1]];
  const at = FLOORS[floor].name;
  if (dog !== human && Math.abs(g.dog - g.human) < 5) return '두 눈에 거의 비슷하게 보입니다.';
  if (!dog && human)
    return (
      `사람 눈에는 ${human > 1 ? '또렷하게' : '조금'} 튀는데, ` +
      `개 눈 화면에서는 ${at} 색에 묻혔습니다.`
    );
  if (dog > human) return '사람 눈보다 개 눈 화면에서 더 튀는 색입니다.';
  if (dog < human) return `사람 눈에 튀는 만큼 개 눈 화면에서 튀지는 않습니다.`;
  return dog ? '두 눈에 모두 보이는 색입니다.' : `${at}에서는 두 눈에 모두 묻힙니다.`;
};
/** 찾는 순간 잔디밭 바로 아래에 붙는 두 칸: 왼쪽은 개 눈 화면, 오른쪽은 사람 눈 */
export const duoHtml = (t, c, floor) => {
  const g = gap(c.hex, floor);
  const F = FLOORS[floor];
  const cell = (eye, d, see, key = '') =>
    `<li${key}><i style="background:${see(F.color)}">` +
    `<b style="background:${paint(c.hex, F, see)}"></b></i>` +
    `<p>${eye}<strong>${d}</strong>${level(d)[0]}</p></li>`;
  return (
    `<ul class="duo" aria-label="${esc(`${t.name} ${c.name}`)}, 바닥과의 색 차이(ΔE)">` +
    cell('강아지 눈', g.dog, dogHex, ' class="key"') +
    cell('사람 눈', g.human, (h) => h) +
    '</ul>'
  );
};
/** 친구에게 보내는 한마디. 숫자는 화면의 두 칸과 같은 계산값이다 */
export const dareText = (t, c, floor, ms) => {
  const g = gap(c.hex, floor);
  return (
    `사람 눈엔 색 차이 ${g.human}, 강아지 눈 화면에선 ${g.dog}. ` +
    `${FLOORS[floor].at} ${t.name} ${josa(c.name, '를', '을')} 찾아봐. ` +
    (record(ms) ? `나는 ${secs(ms)} 걸렸어.` : ms ? '나는 한참 걸렸어.' : '나는 사람 눈을 빌렸어.')
  );
};
/** 친구 기록은 소수 한 자리로 오므로, 내 기록도 화면에 보이는 자리까지만 견준다 */
export const versus = (ms, { s, by }) => {
  const mine = parseFloat(secs(ms));
  if (mine === s) return `${esc(by)}와 같은 기록입니다`;
  return mine < s
    ? `${esc(by)}보다 빨랐습니다`
    : `${esc(josa(by, '가', '이'))} 더 빨랐습니다`;
};
/** 찾은 뒤에 나오는 말. 숫자는 이 판에서 잰 것과 vision.mjs 계산뿐이다 */
export function verdict({ t, c, floor, how, ms, first }) {
  const g = gap(c.hex, floor);
  const [, n] = level(g.dog);
  const label = `${t.name} ${c.name}`;
  if (how === 'peek')
    return {
      big: n ? `${label}, 거기 있었습니다` : `${josa(c.name, '가', '이')} 코앞에 있었습니다`,
      sub: seenBy(t, c, floor),
    };
  return {
    big: `${secs(ms)} 만에 물었습니다`,
    sub: first
      ? `같은 자리에 던진 ${esc(label)}입니다. ${josa(first.name, '는', '은')} ` +
        (first.ms ? `${secs(first.ms)}` : '사람 눈을 빌려 찾았습니다') +
        (first.ms ? '였습니다' : '') +
        '. 이번에는 자리를 알고 찾았으니, 시간보다 색이 남아 있는지를 보세요.'
      : `${label}입니다. ${seenBy(t, c, floor)}`,
  };
}
/** 무는 힘이 맞는 것만 놓고 셋을 고른다: 답변에 가장 많이 나온 제품, 색이 가장 남는 씹는 장난감, 색이 가장 남는 던지는 장난감 */
export function better(toys, chew, floor) {
  const all = toys
    .filter((t) => t.chew.includes(chew))
    .flatMap((t) => t.colors.map((c) => ({ t, c, d: gap(c.hex, floor).dog })))
    .sort((a, b) => b.d - a.d);
  const chewy = all.filter((o) => o.t.use === '씹기');
  const most = [...chewy].sort((a, b) => b.t.count - a.t.count || a.d - b.d)[0];
  return {
    most,
    own: chewy.find((o) => o.t === most.t),
    best: chewy[0],
    fetch: all.find((o) => o.t.use === '던지기') || null,
  };
}
const FIT = { puppy: '9개월 미만', mid: '보통', hard: '세게' };
export const fitAsk = (on = '') =>
  '<p style="margin-top:16px"><strong>우리 개는 얼마나 세게 무나요</strong></p>' +
  '<div class="go fit">' +
  Object.entries(FIT)
    .map(
      ([k, n]) =>
        '<button type="button" class="btn' +
        (on && on !== k ? ' line' : '') +
        `" data-fit="${k}"` +
        (on ? ` aria-pressed="${on === k}"` : '') +
        `>${n}</button>`,
    )
    .join('') +
  '</div>';
/** 처음 본 제품을 사도 되는지부터 답한다. 두고 씹게 할지, 던지고 찾게 할지에 따라 답이 다르다. 살 단추는 제품마다 따로 둔다 */
export const betterHtml = (toys, chew, floor, kg, week, box = []) => {
  const { most, own, best, fetch } = better(toys, chew, floor);
  const at = FLOORS[floor].at;
  const one = most.t.colors.length === 1;
  const tier = level(own.d)[1]; // 카드에 적히는 단계와 제목의 말을 맞춘다
  const fine = tier === 2 || (tier === 1 && own.d > most.d + 10);
  const noSize = kgOk(kg) && most.t.sizes && !sizeFor(most.t, kg);
  const card = (label, o) => {
    const k = `${o.t.id}.${o.c.id}`;
    const full = esc(`${o.t.name} ${o.c.name}`);
    const size = sizeFor(o.t, kg);
    const miss = kgOk(kg) && o.t.sizes && !size;
    const inBox = box.includes(k) ? '상자에 있음' : '상자에 넣기';
    return (
      `<li class="opt">${pair(o.c.hex, floor)}<div class="opt-t"><p class="src">` +
      `${label}</p><h3>${full}</h3><p><strong>${level(o.d)[0]} ${o.d}</strong>` +
      (o.c.hex.length > 1
        ? ' <span class="nb">파란 줄 기준,</span> <span class="nb">주황 바탕은 ' +
          `${gap([o.c.hex[0]], floor).dog}</span>`
        : '') +
      `</p><p class="src">제품 언급 ${o.t.count}편. ` +
      (size ? `${kg}kg는 ${size} 크기. ` : miss ? `크기표에 ${kg}kg가 없습니다. ` : '') +
      `${origin(genrankBrand(o.t.genrank), o.t.maker)} ` +
      `<a class="nb" href="${esc(o.t.src)}">${o.t.srcKind}</a></p></div>` +
      '<div class="opt-b"><button type="button" class="btn sm" data-copy="' +
      `${esc(buyText(o.t, o.c, kg))}" aria-label="${full} 구매 검색어 복사">검색어 복사</button>` +
      `<button type="button" class="link" data-throw="${k}" aria-label="${full}` +
      ` 던져 보기">던져 보기</button><button type="button" class="link" data-box="${k}` +
      `" aria-label="${full} ${inBox}">${inBox}</button></div></li>`
    );
  };
  const name = esc(most.t.name);
  const answer = noSize
    ? `${name}, ${kg}kg에 맞는 크기부터 확인하세요`
    : fine
      ? `${name}, ${at} ${esc(josa(own.c.name, '가', '이'))} ` +
        (tier === 2 ? '잘 드러납니다' : '그나마 조금 튑니다')
      : `${name}, 두고 씹게 할 거면 색은 덜 중요합니다`;
  const why = noSize
    ? `제조사 크기표에 ${kg}kg가 없습니다. 색보다 크기가 먼저입니다.`
    : !one && own.c !== most.c
      ? `같은 제품이라도 ${at} ${esc(josa(most.c.name, '는', '은'))} ${most.d}, ` +
        `${esc(josa(own.c.name, '는', '은'))} ${own.d}입니다.`
      : '' +
        (one ? `제조사 색은 ${esc(own.c.name)} 하나이고, ` : '') +
        `${at} 색 차이가 ${own.d}입니다.` +
        (fine
          ? ''
          : ' 씹는 용도라면 크기와 단단함을 먼저 보고, 던지고 찾게 할 거면 색이 남는 것을 고르세요.');
  const list = [
    ['이 조건에서 답변에 가장 많이 나온 씹는 장난감', own],
    ['바닥과 색 차이가 가장 큰 씹는 장난감', best],
    ['던지고 찾을 때', fetch],
  ].filter(([, o], n, L) => o && L.findIndex(([, x]) => x && x.t === o.t && x.c === o.c) === n);
  const ours = list.filter(([, o]) => o.t.chewBy === '우리').map(([, o]) => esc(o.t.name));
  const puppy = list.find(([, o]) => o.t.id === 'kong-puppy');
  return (
    `${fitAsk(chew)}<p class="big" tabindex="-1" data-answer>${answer}</p><p>${why}` +
    '</p><ul class="opts">' +
    list.map(([l, o]) => card(l, o)).join('') +
    `</ul><p class="src" style="margin-top:10px">언급은 ${dots(week)}` +
    ' 측정 주까지 제품 이름이 나온 답변 수이고, 그 색을 권한 수가 아닙니다. 색 차이는 모의 화면에서 우리가 계산했습니다.' +
    (ours.length
      ? ` ${ours.join(', ')}의 쓰임과 씹는 힘은 판매처 설명과 AI 답변을 참고해 우리가 나눴습니다.`
      : '') +
    '</p>' +
    (puppy ? `<p class="src">${esc(puppy[1].t.note)}</p>` : '')
  );
};
/** 두 번째로 찾은 바로 그때 보여 주는 발견 */
export const foundLine = (n) =>
  (
    `<p style="margin-top:12px"><strong>강아지 장난감을 추천해 달라고 물은 AI 답변 ${n.dogOnly}` +
    '편에서, 개가 어떤 색을 잘 보는지 설명한 답은 규칙으로 ' +
    (n.sightDog ? `찾아 ${n.sightDog}편뿐` : '찾지 못했') +
    '습니다.</strong> <a href="/found/">세어 본 문장</a></p>'
  ).replace('편뿐습니다', '편뿐이었습니다') +
  sourceLine(n.week, [[genrankCategory(CATEGORY), '반려동물 장난감']]);
export const nearly =
  '<p class="src">사람의 적록 색각 변환식을 빌린 화면이라 개의 눈과 똑같지는 않습니다. <a href="/how/">바꾼 ' +
  '방법</a></p>';
export const quoteHtml = (t) =>
  t.quote
    ? `<blockquote>“${esc(t.quote.text)}”</blockquote><p class="src">` +
      `${esc(t.quote.by)}, ${dots(t.quote.week)} 측정 주. 출처: GenRank.com <a href="` +
      `${genrankQuestion(t.quote.q)}">질문 “${esc(t.quote.qText)}”</a></p>`
    : `<p class="src">출처: GenRank.com <a href="${genrankBrand(t.genrank)}">` +
      `${esc(t.maker)}</a></p>`;

/** 상자에 든 장난감이 지난주와 이번 주 답에 몇 편씩 나왔나 */
export const weekChange = (t) => {
  if (!Array.isArray(t.byWeek) || t.byWeek.length < 2) return '';
  const [before, after] = t.byWeek.slice(-2);
  return `지난주 ${before}편, 이번 주 ${after}편`;
};
