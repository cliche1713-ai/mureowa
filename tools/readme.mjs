// docs/README.tpl.md의 {{파일|찾을 글}}을 실제 줄 번호 링크로, {{PAGES}}와 {{PHONE}}을 목록과 표로 바꿔 README.md를 만든다.
// 사용: node tools/readme.mjs (폭마다 잰 값은 tools/phone-check.cjs가 먼저 쓴다)
import fs from 'node:fs';
const toys = JSON.parse(fs.readFileSync('data/official_toys.json')).toys;
const db = JSON.parse(fs.readFileSync('data/genrank_toys.json'));
const U = 'https://mureowa.kms.hertalab.com';
const R = JSON.parse(fs.readFileSync('docs/phone-check.json'));
const home = R.filter((r) => r.p === '/');
const table =
  '| 폭 × 높이 | 가로 넘침 | 44px보다 낮은 단추 | 15px보다 작은 글자 | 제목 아래 | ‘사람 눈’ 단추 아래 | 첫 화면 ' +
  `안 |\n|---|---:|---:|---:|---:|---:|---|\n` +
  home
    .map(
      (r) =>
        '| ' +
        (r.w === 1280 ? 1280 : r.w) +
        ` × ${r.h} | ${r.over} | ${r.tap} | ${r.small} | ${r.h1}px | ${r.eye}px | ` +
        (r.eye <= r.h ? '제목, 잔디밭, 단추가 밀지 않고 보임' : '아님') +
        ' |',
    )
    .join('\n');
const pages = [
  `- 카테고리: [${U}/c/products-pets-toys/](${U}/c/products-pets-toys/)`,
  '- 브랜드·제품',
  ...toys.map((t) => `  - ${t.name}: [${U}/b/${t.id}/](${U}/b/${t.id}/)`),
  ...['kong', 'west-paw-2', 'chuckit', 'nylabone', 'benebone']
    .filter((s) => db.entities[s])
    .map((s) => `  - ${db.entities[s]}: [${U}/b/${s}/](${U}/b/${s}/)`),
  '- 질문',
  ...Object.entries(db.questions).map(([s, q]) => `  - ${q.text} [${U}/q/${s}/](${U}/q/${s}/)`),
  '- 바닥',
  ...['lawn', 'dry', 'wood', 'dusk'].map((f) => `  - [${U}/floor/${f}/](${U}/floor/${f}/)`),
  `- 전체: [${U}/sitemap.xml](${U}/sitemap.xml)`,
].join('\n');
const has = (k, L = db.answers) => L.filter((a) => a.colors.some((c) => c.kind === k)).length;
const dogA = db.answers.filter((a) => db.questions[a.q].dogOnly);
const N = {
  weeks: db.weeks.length,
  q: Object.keys(db.questions).length,
  total: db.answers.length,
  dog: dogA.length,
  sight: has('dogsight'),
  sightDog: has('dogsight', dogA),
  colored: db.answers.filter((a) => a.colors.length).length,
  grade: has('grade'),
  wear: has('wear'),
};
const out = fs
  .readFileSync('docs/README.tpl.md', 'utf8')
  .replaceAll('{{W}}', db.weeks.at(-1).replaceAll('-', '.'))
  .replace(/\{\{N\.(\w+)\}\}/g, (m, k) => N[k])
  .replace('{{PAGES}}', pages)
  .replace('{{PHONE}}', table)
  .replace(/\[\{\{([^|]+)\|([\s\S]+?)\}\}\]/g, (m, f, s) => {
    const i = fs
      .readFileSync(f, 'utf8')
      .split('\n')
      .findIndex((l) => l.includes(s));
    if (i < 0) throw new Error(`찾지 못함: ${f} ${s}`);
    return `[${f}:${i + 1}](${f}#L${i + 1})`;
  });
fs.writeFileSync('README.md', out);
fs.writeFileSync(
  'docs/phone-check.md',
  '# 휴대폰 점검\n\n실제 배포 주소를 Chromium으로 열어 `tools/phone-check.cjs`로 잰 값입니다. ' +
    '세 숫자는 순서대로 가로로 넘친 요소, 44px보다 낮은 단추, 15px보다 작은 글자의 수입니다.\n\n' +
    `| 쪽 | ${home.map((r) => r.w).join(' | ')} |\n|---|` +
    `${home.map(() => '---:').join('|')}|\n` +
    [...new Set(R.map((r) => r.p))]
      .map(
        (p) =>
          `| \`${p}\` | ` +
          home
            .map((h) => {
              const r = R.find((x) => x.p === p && x.w === h.w);
              return r ? `${r.over} / ${r.tap} / ${r.small}` : '';
            })
            .join(' | ') +
          ' |',
      )
      .join('\n') +
    `\n\n줄이 갈라진 숫자와 단위, 단추 안에서 잘린 글자: ` +
    R.reduce((n, r) => n + r.cut + r.wrap, 0) +
    `곳(${R.length}번 잼).\n\n## 첫 화면\n\n${table}\n\n` +
    home.map((r) => `![폭 ${r.w}](phone/home-${r.w}.png)`).join('\n') +
    '\n\n## 질문별 근거표\n\n' +
    home
      .filter((r) => r.w < 700)
      .map((r) => `![폭 ${r.w}](phone/table-${r.w}.png)`)
      .join('\n') +
    '\n',
);
console.log('README.md, docs/phone-check.md');
