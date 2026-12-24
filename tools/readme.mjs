// docs/README.tpl.md로 README.md를, 잰 값으로 docs/phone-check.md를 만든다. 한 줄은 100자를 넘기지 않는다.
// {{파일|찾을 글}}은 실제 줄 번호 링크가 되고, {{ROUTES}}는 만든 HTML에서 읽은 제목·설명·공유 그림이 된다.
// 사용: node tools/build.mjs && node tools/readme.mjs (폭마다 잰 값은 tools/phone-check.cjs가 먼저 쓴다)
import fs from 'node:fs';
const read = (f) => fs.readFileSync(f, 'utf8');
const toys = JSON.parse(read('data/official_toys.json')).toys;
const db = JSON.parse(read('data/genrank_toys.json'));
const checks = JSON.parse(read('docs/phone-check.json'));
const SITE = 'https://mureowa.kms.hertalab.com';

/** 긴 글을 빈칸에서 나눈다. 표와 코드 묶음은 그대로 둔다 */
const wrap = (text, width = 98) => {
  let code = false;
  return text
    .split('\n')
    .flatMap((line) => {
      if (line.startsWith('```')) code = !code;
      if (code || /^[|#]/.test(line) || line.length <= width) return [line];
      const head = line.match(/^\s*(?:- |\d+\. )?/)[0];
      const [first, ...words] = line.slice(head.length).split(' ');
      const out = [head + first];
      for (const word of words)
        if (out.at(-1).length + 1 + word.length > width) out.push(' '.repeat(head.length) + word);
        else out[out.length - 1] += ` ${word}`;
      return out;
    })
    .join('\n');
};

/* ── 폭마다 잰 값 ── */
const home = checks.filter((r) => r.p === '/');
const table = [
  '| 폭 × 높이 | 가로 넘침 | 44px 미만 단추 | 15px 미만 글자 | ‘사람 눈’ 단추 아래 끝 |',
  '|---|---:|---:|---:|---:|',
  ...home.map((r) => `| ${r.w} × ${r.h} | ${r.over} | ${r.tap} | ${r.small} | ${r.eye}px |`),
].join('\n');

/* ── 따로 열리는 주소 ── */
const SAMPLES = [
  '/',
  '/c/products-pets-toys/',
  '/q/durable-toys-dogs-chew-lot-ko/',
  '/b/kong/',
  '/b/kong-classic/',
  '/floor/lawn/',
];
const routes = SAMPLES.map((url) => {
  const html = read(`dist${url}index.html`);
  const get = (re) => html.match(re)[1].replaceAll('&quot;', '"');
  return [
    `**\`${url}\`** <${SITE}${url}>`,
    `- title: ${get(/<title>([^<]+)</)}`,
    `- description: ${get(/name="description"\s+content="([^"]+)"/)}`,
    `- og:image: <${get(/og:image"\s+content="([^"]+)"/)}>`,
  ].join('\n');
}).join('\n\n');
const list = (paths) => paths.map(([url, name]) => `  - ${name}: <${SITE}${url}>`);
const rest = (paths) => paths.filter(([url]) => !SAMPLES.includes(url));
const pages = [
  '- 질문',
  ...list([
    ['/q/', '질문 목록'],
    ...rest(Object.entries(db.questions).map(([s, q]) => [`/q/${s}/`, q.text])),
  ]),
  '- 브랜드와 제품',
  ...list(rest(toys.map((t) => [`/b/${t.id}/`, t.name]))),
  ...list(
    ['west-paw-2', 'chuckit', 'nylabone', 'benebone']
      .filter((s) => fs.existsSync(`dist/b/${s}/index.html`))
      .map((s) => [`/b/${s}/`, db.entities[s]]),
  ),
  '- 바닥',
  ...list([
    ['/floor/dry/', '마른 풀'],
    ['/floor/wood/', '나무 마루'],
    ['/floor/dusk/', '저녁 공원'],
  ]),
  `- 전체: <${SITE}/sitemap.xml>`,
].join('\n');

/* ── 본문의 편수 ── */
const has = (k, L = db.answers) => L.filter((a) => a.colors.some((c) => c.kind === k)).length;
const dogs = db.answers.filter((a) => db.questions[a.q].dogOnly);
const N = {
  weeks: db.weeks.length,
  q: Object.keys(db.questions).length,
  total: db.answers.length,
  dog: dogs.length,
  sight: has('dogsight'),
  sightDog: has('dogsight', dogs),
  colored: db.answers.filter((a) => a.colors.length).length,
  grade: has('grade'),
  wear: has('wear'),
};
const lineLink = (m, file, text) => {
  const i = read(file)
    .split('\n')
    .findIndex((l) => l.includes(text));
  if (i < 0) throw new Error(`찾지 못함: ${file} ${text}`);
  return `[${file}:${i + 1}](${file}#L${i + 1})`;
};
/** 틀에서 줄을 바꿔 쓴 한 문단을 도로 잇는다. 링크로 바뀐 뒤의 길이로 다시 나누려는 것 */
const unwrap = (text) => {
  let code = false;
  return text.split('\n').reduce((out, line) => {
    const last = out.at(-1);
    if (line.startsWith('```')) code = !code;
    const starts = /^(\s*(- |\d+\. )|[|#<`]|\{\{|$)/.test(line);
    if (code || starts || !last || /^[|#<`]/.test(last)) out.push(line);
    else out[out.length - 1] = `${last} ${line.trim()}`;
    return out;
  }, []).join('\n');
};
const readme = unwrap(read('docs/README.tpl.md'))
  .replaceAll('{{W}}', db.weeks.at(-1).replaceAll('-', '.'))
  .replace(/\{\{N\.(\w+)\}\}/g, (m, k) => N[k])
  .replace('{{ROUTES}}', () => routes)
  .replace('{{PAGES}}', () => pages)
  .replace('{{PHONE}}', () => table)
  .replace(/\[\{\{([^|\]]+)\|([^\n]+?)\}\}\]/g, lineLink);
fs.writeFileSync('README.md', `${wrap(readme).trimEnd()}\n`);

/* ── docs/phone-check.md ── */
const cell = (p, w) => {
  const r = checks.find((x) => x.p === p && x.w === w);
  return r ? `${r.over}/${r.tap}/${r.small}` : '';
};
const photo = (name) => (r) => `![폭 ${r.w}](phone/${name}-${r.w}.png)`;
const phones = home.filter((r) => r.w < 700);
const album = [
  ['첫 화면', 'home', home],
  ['찾은 순간', 'result', phones],
  ['질문별 근거표', 'table', phones],
  ['색 고르기', 'colors', phones],
  ['카메라', 'cam', phones],
];
const report = [
  '# 휴대폰 점검',
  '',
  '배포한 쪽 가운데 종류마다 골라 연 11쪽과 장난감을 찾은 뒤의 첫 화면을 Chromium에서 ' +
    '`tools/phone-check.cjs`로 잰 값입니다. 세 숫자는 순서대로 ' +
    '가로로 넘친 요소, 44px보다 낮은 단추, 15px보다 작은 글자의 수입니다. 단추는 단추, 입력 칸, ' +
    '고르는 칸, 메뉴와 주소 목록의 링크이고 문장 속 링크는 뺐습니다.',
  '',
  `| 쪽 | ${home.map((r) => r.w).join(' | ')} |`,
  `|---|${home.map(() => '---:').join('|')}|`,
  ...[...new Set(checks.map((r) => r.p))].map(
    (p) => `| \`${p}\` | ${home.map((h) => cell(p, h.w)).join(' | ')} |`,
  ),
  '',
  '줄이 갈라진 숫자와 단위, 단추·제목·바닥 칸·근거표 칸 안에서 가로로 잘린 글자: ' +
    `${checks.reduce((n, r) => n + r.cut + r.wrap, 0)}곳(${checks.length}번 잼).`,
  '',
  table,
  ...album.flatMap(([title, name, L]) => ['', `## ${title}`, '', ...L.map(photo(name))]),
  '',
].join('\n');
fs.writeFileSync('docs/phone-check.md', wrap(report));
console.log('README.md, docs/phone-check.md');
