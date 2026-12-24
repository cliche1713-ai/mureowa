// 폭마다 배치를 재고 첫 화면을 찍는다. 결과는 docs/phone-check.json과 docs/phone/에 쓴다.
// 사용: PLAYWRIGHT=<playwright-core> CHROMIUM=<실행 파일> node tools/phone-check.cjs <주소>
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright-core');
const fs = require('fs');
const base = (process.argv[2] || 'http://127.0.0.1:4120').replace(/\/$/, '');
const SIZES = [
  [320, 640],
  [360, 800],
  [390, 844],
  [414, 896],
  [768, 1024],
  [1280, 800],
];
const PAGES = [
  '/',
  '/b/kong-classic/',
  '/b/goughnuts-ring/',
  '/b/버디부-버디볼-프로/',
  '/c/products-pets-toys/',
  '/q/',
  '/q/durable-toys-dogs-chew-lot-ko/',
  '/floor/wood/',
  '/found/',
  '/how/',
  '/b/앱코-오엘라-스마트-롤링볼-비마이펫-라이프-2/',
];
const TAPS =
  'button, select, input:not([type=radio]):not([type=file]), .btn, .link, .chips label, ' +
  'summary, nav a, .idx a';

/** 쪽 안에서 돌린다: 가로로 넘친 것, 낮은 단추, 작은 글자, 잘린 글자, 갈라진 숫자를 센다 */
function measure(taps) {
  const width = document.documentElement.clientWidth;
  const box = (e) => e.getBoundingClientRect();
  const seen = (e) => {
    const r = box(e);
    return r.width > 1 && r.height > 1 && getComputedStyle(e).visibility !== 'hidden';
  };
  const all = [...document.querySelectorAll('body *')].filter(
    (e) => seen(e) && !e.closest('.skip, svg, .ask-table thead'),
  );
  const hasText = (e) =>
    [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
  const over = all.filter((e) => box(e).right > width + 0.5 || box(e).left < -0.5);
  const tap = all.filter((e) => e.matches(taps) && box(e).height < 44);
  const small = all.filter((e) => hasText(e) && parseFloat(getComputedStyle(e).fontSize) < 15);
  const cut = all.filter(
    (e) =>
      e.matches('.nb, .btn, h1, h2, .big, .chips span, .ask-table td') &&
      e.clientWidth &&
      e.scrollWidth > e.clientWidth + 1,
  );
  const wrap = all.filter((e) => e.matches('span.nb') && e.getClientRects().length > 1);
  const bottom = (s) => {
    const e = document.querySelector(s);
    return e ? Math.round(box(e).bottom + scrollY) : null;
  };
  const name = (e) => `${e.tagName}.${e.className} ${e.textContent.trim().slice(0, 16)}`;
  return {
    scroll: document.documentElement.scrollWidth,
    over: over.length,
    tap: tap.length,
    small: small.length,
    cut: cut.length,
    wrap: wrap.length,
    h1: bottom('h1'),
    eye: bottom('#eye'),
    walk: bottom('.walk'),
    worst: [...over, ...tap, ...small, ...cut, ...wrap].slice(0, 5).map(name),
  };
}

/** 첫 화면, 근거표, 색 고르기, 카메라를 찍고, 어느 폭에서든 장난감을 찾은 상태로 끝낸다 */
async function takePhotos(page, w) {
  const save = (name) => page.screenshot({ path: `docs/phone/${name}-${w}.png` });
  await page.evaluate(() => (document.documentElement.style.scrollBehavior = 'auto'));
  await save('home');
  const parts = [
    ['.ask-table', 'table'],
    ['#colors', 'colors'],
    ['#cam', 'cam'],
  ];
  for (const [id, name] of w < 700 ? parts : []) {
    const top = await page.evaluate((s) => {
      const e = document.querySelector(s);
      return (e.previousElementSibling.closest('h3') || e).offsetTop;
    }, id);
    await page.evaluate((y) => scrollTo(0, y - 12), top);
    await page.waitForTimeout(700);
    await save(name);
  }
  await page.evaluate(() => scrollTo(0, 0));
  await page.click('#eye');
  await page.waitForSelector('.duo');
  await page.waitForTimeout(900);
  if (w < 700) await save('result');
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
  fs.mkdirSync('docs/phone', { recursive: true });
  const results = await Promise.all(
    SIZES.map(async ([w, h]) => {
      const context = await browser.newContext({
        viewport: { width: w, height: h },
        isMobile: w < 1000,
        hasTouch: w < 1000,
        locale: 'ko-KR',
      });
      const page = await context.newPage();
      const rows = [];
      for (const p of PAGES) {
        await page.goto(base + p);
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(900);
        rows.push({ p, w, h, ...(await page.evaluate(measure, TAPS)) });
        if (p === '/') await takePhotos(page, w);
        if (p === '/') rows.push({ p: '/ 찾은 뒤', w, h, ...(await page.evaluate(measure, TAPS)) });
      }
      return rows;
    }),
  );
  await browser.close();
  const flat = results.flat();
  const bad = flat.filter((r) => r.worst.length || r.scroll > r.w);
  for (const r of bad) console.log(r.w, r.p, JSON.stringify(r.worst));
  for (const r of flat) delete r.worst;
  fs.writeFileSync('docs/phone-check.json', `${JSON.stringify(flat, null, 1)}\n`);
  console.log(`${flat.length}번 잼, 어긋난 쪽 ${bad.length}`);
})();
