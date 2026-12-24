// 만든 쪽과 그 밖의 파일을 dist/에 쓴다. 있던 파일은 덮어쓰고 폴더를 지우지 않는다.
import fs from 'node:fs';
import path from 'node:path';
import { genrankCategory } from '../../src/view.mjs';
import { renamed } from '../font.mjs';
import * as D from './data.mjs';
import { BROWSER_FILES, NOW_FILE, STYLE, VERSION, pages } from './layout.mjs';
import { drawOgImages } from './og.mjs';
import { arts } from './sections.mjs';

const { CAT, NAME, SITE, WEEK, db, next, now, official, status, week } = D;

const sitemap = () =>
  '<?xml version="1.0" encoding="UTF-8"?>\n' +
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  pages
    .filter((p) => !p.hidden)
    .map(
      (p) =>
        `<url>\n<loc>${SITE}${encodeURI(p.url)}</loc>\n<lastmod>` +
        `${(status.checked || official.checked).slice(0, 10)}</lastmod>\n</url>\n`,
    )
    .join('') +
  '</urlset>\n';
const llms = () =>
  `# ${NAME}\n${SITE}/\n강아지 장난감을 물은 AI 답 ${D.DOG_ANSWERS.length}편 중\n` +
  `규칙으로 찾은, 개가 잘 보는 색을 설명한 답은 ${D.sightDog}편.\n` +
  `일반 질문까지 넓힌 ${D.ANSWERS.length}편 중 ${D.sightAll}편(${WEEK} 측정 주까지).\n` +
  `출처: GenRank.com ${genrankCategory(CAT)}\n`;
/* 매주 월요일 아침 8시(한국 시간) 달력 알림. 일요일 측정을 월요일 06:35에 받은 뒤다 */
const reminder = () =>
  [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//mureowa//ko',
    'BEGIN:VEVENT',
    'UID:weekly@mureowa',
    `DTSTAMP:${week.replaceAll('-', '')}T000000Z`,
    `DTSTART:${next.replaceAll('-', '')}T230000Z`,
    'DURATION:PT10M',
    'RRULE:FREQ=WEEKLY;BYDAY=SU',
    'SUMMARY:물어 와! 새 측정 보기',
    `URL:${SITE}/`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'TRIGGER:PT0S',
    'DESCRIPTION:물어 와! 새 측정 보기',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
const icon =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">' +
  '<rect width="64" height="64" fill="#7a6f36"/>' +
  '<circle cx="32" cy="34" r="17" fill="#174a96"/><path d="M8 64q4-22 1-30 9 12 ' +
  '9 30zM20 64q6-16 5-24 8 10 7 24zM38 64q0-14 7-22-1 10 5 22zM50 64q1-16 7-28-2 ' +
  '14 5 28z" fill="#4e4719"/></svg>\n';
/* 브라우저가 같은 판의 파일끼리만 불러오게 import 주소에 판 번호를 붙인다 */
const versioned = (source) =>
  source.replace(
    /(from|import\() ?'\.\/([a-z]+)\.mjs'/g,
    (m, a, b) => `${a}${a === 'from' ? ' ' : ''}'./${b}.mjs?${VERSION}'`,
  );
/* 글꼴에는 화면에 나올 수 있는 글자만 남긴다 */
const FONTS = [
  ['jua', 'Jua-Regular'],
  ['plex-400', 'IBMPlexSansKR-Regular'],
  ['plex-600', 'IBMPlexSansKR-SemiBold'],
];
const usedLetters = () => {
  const ascii = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i));
  const text = [...pages.map((p) => p.html), ...BROWSER_FILES.map((x) => x[1])].join('');
  return [
    ...new Set(`${text}${JSON.stringify(now)}${ascii.join('')}가나다라마바사아자차카타파하`),
  ].join('');
};

export async function writeSite(out) {
  const put = (file, data) => {
    const p = path.join(out, file);
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, data);
  };
  for (const p of pages) put(p.url.endsWith('/') ? `${p.url}index.html` : p.url, p.html);
  for (const [file, source] of BROWSER_FILES) put(file, versioned(source));
  put('style.css', STYLE);
  // 화면이 쓰는 답(지난 판의 파일도 남겨 둔다)과, 새 주가 나왔는지 읽어 보는 답
  put(NOW_FILE, `export default ${JSON.stringify(now, null, 1)};\n`);
  put('data/now.json', JSON.stringify(now, null, 1));
  put('data/genrank_toys.json', JSON.stringify(db, null, 1));
  put('data/official_toys.json', JSON.stringify(official, null, 1));
  put('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
  put('sitemap.xml', sitemap());
  put('llms.txt', llms());
  put('remind.ics', reminder());
  put('icon.svg', icon);
  for (const [file, svg] of arts) put(`art/${file}.svg`, svg);
  // 실제 휴대폰 폭에서 찍은 화면. /how/#phone에서 본다
  for (const f of fs.readdirSync('docs/phone'))
    put(`phone/${f}`, fs.readFileSync(`docs/phone/${f}`));
  const letters = usedLetters();
  await Promise.all(
    FONTS.map(async ([o, f]) =>
      put(`f/${o}.woff2`, await renamed(fs.readFileSync(`assets/fonts/${f}.ttf`), letters)),
    ),
  );
  for (const f of ['OFL-Jua.txt', 'OFL-IBMPlexSansKR.txt'])
    put(`f/${f}`, fs.readFileSync(`assets/fonts/${f}`)); // 글꼴 라이선스는 글꼴과 함께 둔다
  return drawOgImages(put);
}
