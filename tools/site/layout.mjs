// 쪽 하나의 HTML 틀. 제목, 설명, 대표 주소, 공유 그림은 쪽마다 page()에 넘긴 값으로 채운다.
import crypto from 'node:crypto';
import fs from 'node:fs';
import { dots, esc, genrankCategory } from '../../src/view.mjs';
import { ANSWERS, CAT, NAME, QUESTIONS, REPO, SITE, WEEK, now, official } from './data.mjs';

export const hash = (s) => crypto.createHash('sha256').update(s).digest('hex').slice(0, 8);
export const BROWSER_FILES = ['app', 'view', 'vision', 'scene', 'card'].map((f) => [
  `${f}.mjs`,
  fs.readFileSync(`src/${f}.mjs`, 'utf8'),
]);
export const VERSION = hash(BROWSER_FILES.map((x) => x[1]).join(''));
/* 글꼴 주소에 붙이는 판 번호. 쪽에 쓰는 글자가 바뀔 수 있는 파일이 바뀌면 함께 바뀐다 */
const sources = ['tools', 'tools/site', 'tools/pages'].flatMap((dir) =>
  fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.mjs'))
    .sort()
    .map((f) => fs.readFileSync(`${dir}/${f}`, 'utf8')),
);
const FILE_VERSION = hash(
  fs.readFileSync('data/genrank_toys.json', 'utf8') + sources.join('') + VERSION,
);
/* src/style.css에서 주석과 줄바꿈만 빼서 넣는다. 본문이 첫 HTML 앞쪽에 오게 하려는 것 */
const CSS = fs
  .readFileSync('src/style.css', 'utf8')
  .replaceAll('?FV', `?${FILE_VERSION}`)
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/\s+/g, ' ');
export const pages = [];
export const ogs = [];

/** 검색과 공유에 쓰는 머리말. 쪽마다 넘긴 제목, 설명, 주소, 그림이 그대로 들어간다 */
const seoTags = ({ url, title, desc, og, hidden }) => {
  const address = SITE + url;
  const image = `${SITE}/og/${og.file}.png`;
  return [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(desc)}">`,
    hidden
      ? '<meta name="robots" content="noindex">'
      : `<link rel="canonical" href="${address}">`,
    '<meta property="og:type" content="website">',
    '<meta property="og:locale" content="ko_KR">',
    `<meta property="og:site_name" content="${NAME}">`,
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(desc)}">`,
    `<meta property="og:url" content="${address}">`,
    `<meta property="og:image" content="${image}">`,
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    `<meta property="og:image:alt" content="${esc(title)}">`,
    '<meta name="twitter:card" content="summary_large_image">',
  ].join('\n');
};
const breadcrumb = (crumbs) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [[NAME, '/'], ...crumbs].map(([name, url], i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name,
    item: SITE + url,
  })),
});
const jsonLd = (data) =>
  '<script type="application/ld+json">' +
  JSON.stringify(data).replace(/</g, '\\u003c') +
  '</script>';

const header =
  '<a class="skip" href="#main">본문으로</a>\n' +
  `<header class="wrap top"><a class="mark" href="/">${NAME}</a>` +
  `<nav aria-label="메뉴"><a href="/c/${CAT}/">장난감</a><a href="/q/">질문</a>` +
  '<a href="/found/">발견</a><a href="/how/">방법</a></nav></header>\n';
const crumbTrail = (crumbs) =>
  '<div class="wrap crumb"><a href="/">처음</a> / ' +
  crumbs
    .slice(0, -1)
    .map(([name, url]) => `<a href="${url}">${esc(name)}</a> / `)
    .join('') +
  `${esc(crumbs.at(-1)[0])}</div>`;
const footer =
  `<footer><div class="wrap"><p><strong>출처: GenRank.com</strong> ${WEEK} 측정 주까지, ` +
  `한국어 질문 ${QUESTIONS.length}개의 AI 답 ${ANSWERS.length}편. ` +
  `장난감 색은 제조사와 판매처 페이지에서 ${dots(official.checked)}에 확인했습니다.</p>\n` +
  '<p>개의 눈에 가깝다고 알려진 색으로 바꾼 화면이고, 개의 눈을 그대로 옮긴 것이 아닙니다. ' +
  '개는 냄새와 움직임으로도 찾습니다. AI가 부른 횟수는 품질이나 판매 순위가 아닙니다.</p>\n' +
  `<p><a href="${genrankCategory(CAT)}">GenRank.com 반려동물 장난감</a>` +
  `<a href="/how/">바꾼 방법과 한계</a><a href="${REPO}">코드</a></p></div></footer>\n`;
const bootScript = (boot) =>
  '<script type="application/json" id="boot">' +
  JSON.stringify({ ...boot, now }).replace(/</g, '\\u003c') +
  `</script><script type="module" src="/app.mjs?${VERSION}"></script>`;

/** 쪽 하나를 만든다. url, title, desc, og는 쪽마다 달라야 하고 tests/site.test.mjs가 겹치는지 본다 */
export function page({ url, title, desc, body, og, crumbs = [], boot, ld = [], hidden }) {
  const data = crumbs.length ? [...ld, breadcrumb(crumbs)] : ld;
  const needsState = boot && !body.includes('id="state"');
  const html = `<!doctype html>
<html lang="ko"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
${seoTags({ url, title, desc, og, hidden })}
<meta name="theme-color" content="#f3edd2">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="preload" href="/f/jua.woff2?${FILE_VERSION}" as="font" type="font/woff2" crossorigin>
<style>${CSS}</style>
${data.map(jsonLd).join('\n')}</head><body>
${header}<main id="main">${crumbs.length ? crumbTrail(crumbs) : ''}
${needsState ? '<div class="wrap"><div id="state"></div></div>' : ''}${body}</main>
${footer}${boot ? bootScript(boot) : ''}</body></html>`;
  pages.push({ url, html, hidden });
  ogs.push(og);
}
