// GenRank.com 답변 기록에서 편수와 문장을 세어, 모든 쪽이 함께 쓰는 값으로 내놓는다.
import crypto from 'node:crypto';
import fs from 'node:fs';
import { aiName } from '../../src/ingest.mjs';
import { CATEGORY, dots, esc, genrankBrand, genrankQuestion, segment } from '../../src/view.mjs';
import { gap } from '../../src/vision.mjs';

export const SITE = (process.env.SITE_URL || 'https://mureowa.kms.hertalab.com').replace(
  /\/$/,
  '',
);
export const NAME = '물어 와!';
export const CAT = CATEGORY;
export const REPO = 'https://github.com/cliche1713-ai/mureowa';
const read = (f) => JSON.parse(fs.readFileSync(f));
export const db = read('data/genrank_toys.json');
export const official = read('data/official_toys.json');
export const status = fs.existsSync('data/status.json')
  ? read('data/status.json')
  : { ok: true };

/* 1. 답변에서 세기 */
export const ANSWERS = db.answers;
export const week = db.weeks.at(-1);
export const WEEK = dots(week);
export const next = new Date(Date.parse(week) + 7 * 864e5).toISOString().slice(0, 10);
export const QUESTIONS = Object.entries(db.questions);
export const isDog = (a) => db.questions[a.q].dogOnly;
export const DOG_ANSWERS = ANSWERS.filter(isDog);
export const hasKind = (a, k) => a.colors.some((c) => c.kind === k);
export const countKind = (k, L = ANSWERS) => L.filter((a) => hasKind(a, k)).length;
export const sightAll = countKind('dogsight');
export const sightDog = countKind('dogsight', DOG_ANSWERS);
export const colored = ANSWERS.filter((a) => a.colors.length).length;
export const wear = countKind('wear');
export const grade = countKind('grade');
export const quotes = (k) =>
  ANSWERS.flatMap((a) =>
    a.colors.filter((c) => c.kind === k).map((c) => ({ ...c, a })),
  ).reverse();
export const aiLabel = (a) => esc(aiName(a.ai));
export const qText = (q) => db.questions[q].text;
/** 문장이 이름을 부른 브랜드. ‘익스트림’만 적힌 줄은 그 답이 KONG을 말했을 때만 KONG으로 본다.
    아무 이름도 없는 문장에는 짐작으로 붙이지 않는다 */
const namedBrand = (a, quote) =>
  official.toys.find((t) => new RegExp(t.brand, 'i').test(quote)) ||
  (/익스트림|extreme/i.test(quote) &&
    a.brands.includes('KONG') &&
    official.toys.find((t) => t.id === 'kong-extreme'));
/** 인용문 옆의 출처: 말한 AI, 측정 주, 나온 질문. 문장이 부른 브랜드가 있으면 그 주소도 붙인다 */
export const cite = (a, quote = '') => {
  const named = namedBrand(a, quote);
  return (
    `${aiLabel(a)}, ${dots(a.week)} 측정 주. 출처: GenRank.com ` +
    `<a href="${genrankQuestion(a.q)}">질문 “${esc(qText(a.q))}”</a>` +
    (named ? `, <a href="${genrankBrand(named.genrank)}">${esc(named.maker)}</a>` : '')
  );
};
const PICK = {
  'kong-classic': /클래식한 빨간색 고무 콩/,
  'goughnuts-ring': /표시가 드러나면 치우도록/,
  'chuckit-ultra-ball': /주황색\/파란색 디자인/,
  'kong-extreme': /검은색 고무\)부터/,
  'kong-puppy': /KONG Puppy.*핑크/,
};
export const toys = official.toys.map((t) => {
  const L = ANSWERS.filter((a) => a.toys.includes(t.id));
  const cand = [
    ...L.flatMap((a) =>
      a.colors
        .filter((c) => PICK[t.id]?.test(c.quote))
        .map((c) => ({ text: c.quote, a, s: 5 })),
    ),
    ...L.flatMap((a) =>
      a.colors
        .filter(
          (c) =>
            new RegExp(t.match, 'i').test(c.quote) &&
            (c.kind !== 'name' || PICK[t.id]?.test(c.quote)),
        )
        .map((c) => ({ text: c.quote, a, s: PICK[t.id]?.test(c.quote) ? 3 : 1 })),
    ),
    ...L.filter((a) => a.say[t.id]).map((a) => ({
      text: a.say[t.id],
      a,
      s: PICK[t.id]?.test(a.say[t.id]) ? 2 : 0,
    })),
  ]
    .filter(
      (c) =>
        c.text.length < 130 &&
        /[가-힣]/.test(c.text) &&
        !/:$/.test(c.text) &&
        !/moderate|\[|보다 /.test(c.text),
    )
    .sort((x, y) => y.s - x.s || y.a.week.localeCompare(x.a.week));
  const q = cand[0];
  const { match, brand, ...rest } = t;
  return {
    ...rest,
    count: L.length,
    makerCount: ANSWERS.filter((a) => a.brands.includes(t.maker)).length,
    now: L.some((a) => a.week === week),
    weeks: new Set(L.map((a) => a.week)).size,
    byWeek: db.weeks.map((w) => L.filter((a) => a.week === w).length),
    quote: q
      ? {
          text: q.text.replace(/\*/g, ''),
          by: aiLabel(q.a),
          week: q.a.week,
          q: q.a.q,
          qText: qText(q.a.q),
        }
      : null,
  };
});
export const log = db.weeks.map((w, i) => {
  const L = ANSWERS.filter((a) => a.week === w);
  const before = new Set(ANSWERS.filter((a) => a.week < w).flatMap((a) => a.names));
  return {
    week: w,
    n: L.length,
    dogsight: countKind('dogsight', L),
    wear: countKind('wear', L),
    grade: countKind('grade', L),
    fresh: i
      ? [...new Set(L.flatMap((a) => a.names))].filter((e) => !before.has(e)).length
      : null,
  };
});
const TOLD = [
  [/검은|검정|블랙/, 'black', '검정'],
  [/(?:빨간|붉은)[^.]{0,20}(?:속|층|표시|코어)/, '', '빨간 속'],
  [/주황색\/파란/, 'orange-blue', '주황과 파랑'],
  [/빨간|레드/, 'red', '빨강'],
];
/** 이번 주 AI가 장난감을 말한 문장. 장난감마다 하나씩, 색을 말한 문장이 먼저 */
export const picks = toys
  .map((t) => {
    const c = ANSWERS.filter(
      (a) =>
        a.week === week && a.toys.includes(t.id) && a.say[t.id] && a.say[t.id].length < 130,
    )
      .map((a) => {
        const text = a.say[t.id].replace(/\*/g, '');
        const k = TOLD.find(
          ([re, id]) => re.test(text) && (!id || t.colors.some((x) => x.id === id)),
        );
        return {
          toy: t.id,
          color: k?.[1] || '',
          told: k?.[2] || '',
          text,
          by: aiLabel(a),
          week,
          q: a.q,
          qText: qText(a.q),
        };
      })
      .sort((x, y) => !!y.told - !!x.told || x.text.length - y.text.length);
    return c[0];
  })
  .filter(Boolean)
  .sort((x, y) => !!y.told - !!x.told);
/* 화면이 쓰는 답 한 묶음. version은 내용이 바뀌면 달라져, HTML과 답이 같은 판인지 가린다 */
const answers = {
  week,
  next,
  total: ANSWERS.length,
  dogOnly: DOG_ANSWERS.length,
  dogsight: sightAll,
  sightDog,
  log,
  picks,
  toys,
};
export const now = {
  ...answers,
  version: crypto.createHash('sha256').update(JSON.stringify(answers)).digest('hex').slice(0, 8),
  status: { ok: status.ok !== false, note: status.note || '', checked: status.checked || null },
};
export const LOUD = {
  t: toys.find((t) => t.id === 'kong-puppy'),
  c: toys.find((t) => t.id === 'kong-puppy').colors[0],
};
export const classic = [...toys].sort((a, b) => b.count - a.count)[0];
export const lead = [...classic.colors].sort(
  (x, y) => gap(x.hex, 'lawn').dog - gap(y.hex, 'lawn').dog,
)[0];
export const red = gap(lead.hex, 'lawn');
export const blue = gap(LOUD.c.hex, 'lawn');

/* 2. 이름(제품·브랜드) 쪽: GenRank.com이 답에서 뽑은 이름 가운데 여러 번 나온 것 */
export const brands = Object.entries(db.entities)
  .map(([slug, name]) => ({ slug, name, L: ANSWERS.filter((a) => a.names.includes(slug)) }))
  .filter(
    (e) => e.L.length >= 6 && !/[/\\]|^\.+$/.test(e.slug) && !toys.some((t) => t.id === e.slug),
  )
  .sort((a, b) => b.L.length - a.L.length)
  .slice(0, 40);

export const brandUrl = (s) => `/b/${segment(s)}/`;
/** 그 이름에 해당하는, 색을 확인한 장난감. 제품 이름이면 그 제품만, 제조사 이름이면 그 제조사 것 모두 */
export const toysOf = (name) => {
  const exact = official.toys.filter((t) => new RegExp(t.match, 'i').test(name));
  return toys.filter((t) =>
    exact.length
      ? exact.some((e) => e.id === t.id)
      : name.toLowerCase().includes(t.maker.toLowerCase().replace('!', '')),
  );
};

/* 3. 질문마다 세기: 색을 말한 답이 무엇을 말하려고 색을 꺼냈나 */
const tally = (list) => ({
  total: list.length,
  sight: countKind('dogsight', list),
  colored: list.filter((a) => a.colors.length).length,
  grade: countKind('grade', list),
  wear: countKind('wear', list),
});
export const questionStats = QUESTIONS.map(([slug, q]) => ({
  slug,
  text: q.text,
  dogOnly: q.dogOnly,
  ...tally(ANSWERS.filter((a) => a.q === slug)),
})).sort((a, b) => b.dogOnly - a.dogOnly || b.colored - a.colored);
export const dogStats = tally(DOG_ANSWERS);
export const allStats = tally(ANSWERS);
