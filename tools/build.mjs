// data/ → dist/ 정적 사이트. 모든 본문과 꾸밈 규칙이 첫 HTML에 들어간다.
import path from 'node:path';
import fs from 'node:fs';
import { genrankCategory } from '../src/view.mjs';
import { renamed } from './font.mjs';
import { brandPages } from './pages/brand.mjs';
import { categoryPage } from './pages/category.mjs';
import { floorPages } from './pages/floor.mjs';
import { foundPage } from './pages/found.mjs';
import { homePage } from './pages/home.mjs';
import { howPage, notFoundPage } from './pages/how.mjs';
import { questionPages } from './pages/question.mjs';
import { questionListPage } from './pages/questions.mjs';
import { toyPages } from './pages/toy.mjs';
import {
  ANSWERS,
  CAT,
  DOG_ANSWERS,
  NAME,
  SITE,
  WEEK,
  blue,
  db,
  next,
  now,
  official,
  red,
  sightAll,
  sightDog,
  status,
  week,
} from './site/data.mjs';
import { BROWSER_FILES, VERSION, pages } from './site/layout.mjs';
import { drawOgImages } from './site/og.mjs';

const OUT = 'dist';
homePage();
toyPages();
brandPages();
categoryPage();
questionListPage();
questionPages();
floorPages();
foundPage();
howPage();
notFoundPage();

/* 있던 파일은 덮어쓴다. 폴더를 지우지 않는다 */
const put = (f, d) => {
  const p = path.join(OUT, f);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, d);
};
for (const p of pages)
  put(decodeURIComponent(p.url.endsWith('/') ? `${p.url}index.html` : p.url), p.html);
for (const [f, s] of BROWSER_FILES)
  put(
    f,
    s.replace(
      /(from|import\() ?'\.\/([a-z]+)\.mjs'/g,
      (m, a, b) => `${a}${a === 'from' ? ' ' : ''}'./${b}.mjs?${VERSION}'`,
    ),
  );
put('data/now.json', JSON.stringify(now));
put('data/genrank_toys.json', JSON.stringify(db));
put('data/official_toys.json', JSON.stringify(official));
put('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
put(
  'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset ` +
    'xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    pages
      .filter((p) => !p.hidden)
      .map(
        (p) =>
          `<url><loc>${SITE}${p.url}</loc><lastmod>` +
          (status.checked || official.checked).slice(0, 10) +
          '</lastmod></url>',
      )
      .join('') +
    `</urlset>\n`,
);
put(
  'llms.txt',
  `# ${NAME}\n${SITE}/\n강아지 장난감을 물은 AI 답 ${DOG_ANSWERS.length}편 중 규칙으로 찾은, 개가 잘 보는 색을 설명한 답은 ` +
    `${sightDog}편, 일반 질문까지 넓힌 ${ANSWERS.length}편 중 ${sightAll}편(${WEEK}` +
    ` 측정 주까지).\n출처: GenRank.com ${genrankCategory(CAT)}\n`,
);
put(
  'remind.ics',
  [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//mureowa//ko',
    'BEGIN:VEVENT',
    'UID:weekly@mureowa',
    `DTSTAMP:${week.replaceAll('-', '')}T000000Z`,
    `DTSTART;TZID=Asia/Seoul:${next.replaceAll('-', '')}T200000`,
    'DURATION:PT10M',
    'RRULE:FREQ=WEEKLY;BYDAY=SU',
    'SUMMARY:물어 와! 새 측정 보기',
    `URL:${SITE}/`,
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n'),
);
put(
  'icon.svg',
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">' +
    '<rect width="64" height="64" fill="#7a6f36"/>' +
    '<circle cx="32" cy="34" r="17" fill="#174a96"/><path d="M8 64q4-22 1-30 9 12 ' +
    '9 30zM20 64q6-16 5-24 8 10 7 24zM38 64q0-14 7-22-1 10 5 22zM50 64q1-16 7-28-2 ' +
    '14 5 28z" fill="#4e4719"/></svg>',
);
const chars = [
  ...new Set(
    pages.map((p) => p.html).join('') +
      BROWSER_FILES.map((x) => x[1]).join('') +
      JSON.stringify(now) +
      Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('') +
      '가나다라마바사아자차카타파하',
  ),
].join('');
for (const [o, f] of [
  ['jua', 'Jua-Regular'],
  ['plex-400', 'IBMPlexSansKR-Regular'],
  ['plex-600', 'IBMPlexSansKR-SemiBold'],
])
  put(`f/${o}.woff2`, await renamed(fs.readFileSync(`assets/fonts/${f}.ttf`), chars));

const ogCount = drawOgImages(put);
console.log(
  `${pages.length}쪽, 공유 그림 ${ogCount}장, 답 ${ANSWERS.length}편(강아지 ${DOG_ANSWERS.length}` +
    `), 개가 보는 색 ${sightAll}편, 잔디 빨강 ${red.human}→${red.dog}, 하늘색 ${blue.human}→` +
    `${blue.dog}`,
);
