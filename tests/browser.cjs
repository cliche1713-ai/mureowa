// 실제 브라우저로 모든 쪽을 열어 오류와 핵심 동작을 본다.
// 사용: PLAYWRIGHT=<playwright-core> CHROMIUM=<실행 파일> node tests/browser.cjs [주소] [a|b|c]
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright-core');
const fs = require('fs');
const assert = require('assert/strict');
const U = process.argv[2] || 'http://127.0.0.1:4120';
const part = process.argv[3] || 'abc';
(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROMIUM,
    args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'],
  });
  const bad = [];
  let n = 0;
  const open = async (path, { w = 390, store = null } = {}) => {
    const c = await b.newContext({ viewport: { width: w, height: 844 }, locale: 'ko-KR' });
    const p = await c.newPage();
    p.on('pageerror', (e) => bad.push(`${path}: ${e.message}`));
    if (store !== null)
      await p.addInitScript((s) => {
        if (!sessionStorage.once) {
          localStorage.setItem('mureowa', s);
          sessionStorage.once = 1;
        }
      }, store);
    await p.goto(U + path);
    return p;
  };
  const ready = (p) =>
    p.waitForFunction(() => document.documentElement.dataset.ready === '1', null, {
      timeout: 9000,
    });
  const ok = (v, m) => {
    n++;
    if (!v) bad.push(m);
  };
  if (part.includes('a')) {
    const urls = [
      ...fs.readFileSync('dist/sitemap.xml', 'utf8').matchAll(/<loc>https:\/\/[^/]+([^<]*)/g),
    ].map((m) => m[1]);
    const p = await open('/');
    for (const u of urls) {
      await p.goto(U + u);
      if (await p.$('#boot')) await ready(p).catch(() => bad.push(`${u}: 시작이 끝나지 않음`));
      ok(
        await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        `${u}: 가로 넘침`,
      );
    }
  }
  if (part.includes('b')) {
    let p = await open('/c/products-pets-toys/');
    await ready(p);
    await p.fill('#find', '없는공');
    ok(await p.$('[data-state=empty]'), '분류: 빈 검색');
    await p.fill('#find', '');
    await p.check('input[name=floor][value=wood]', { force: true });
    await p.click('[data-throw]');
    await p.waitForURL(/floor=wood/);
    await ready(p);
    ok(/나무 마루/.test(await p.getAttribute('#yard', 'aria-label')), '고른 바닥에 던짐');
    ok(await p.$('#yard'), '분류에서 던지기');
    p = await open('/found/');
    await ready(p);
    await p.click('.rest summary');
    ok(
      await p.$$eval(
        '.rest li',
        (L) =>
          L.length > 20 &&
          L.every(
            (e) =>
              /, \d{4}\.\d\d\.\d\d 측정 주/.test(e.innerText) &&
              e.querySelector('a[href*="genrank.com/ko-kr/q/"]') &&
              (!/KONG|콩|Goughnuts|익스트림|Extreme/.test(e.innerText.split('”')[0]) ||
                e.querySelector('a[href*="genrank.com/ko-kr/e/"]')),
          ),
      ),
      '나머지 문장마다 출처가 보임',
    );
    // 그 주의 답 파일이 끊기면 저장된 답으로, 둘 다 끊기면 다시 읽을 길을 보여 준다
    p = await open('/how/');
    await p.route('**/now-*.mjs*', (r) => r.abort());
    await p.goto(`${U}/`);
    await ready(p);
    ok((await p.textContent('#today')).includes('비어'), '답 파일이 끊겨도 켜짐');
    p.removeAllListeners('pageerror');
    for (const [name, json] of [
      ['빈 자료', {}],
      ['지난주 자료', { ...JSON.parse(fs.readFileSync('dist/data/now.json')), week: '2026-12-13' }],
      ['같은 주의 다른 판', { ...JSON.parse(fs.readFileSync('dist/data/now.json')), version: 'x' }],
      ['끊김', null],
    ]) {
      await p.unroute('**/data/now.json');
      await p.route('**/data/now.json', (r) => (json ? r.fulfill({ json }) : r.abort()));
      await p.reload();
      const note = await p.waitForSelector('#state [data-state=api]');
      ok((await note.textContent()).includes('다시 읽기'), `답 파일이 끊기고 ${name}`);
      ok(await p.isVisible('.hint a'), `${name}: 잔디밭 위에서도 다시 읽기`);
    }
    for (const s of [
      '{"box":null}',
      '{"box":[null]}',
      '{"box":["kong-classic.unknown","x"]}',
      '깨짐',
      '[]',
      'null',
    ]) {
      p = await open('/', { store: s });
      await ready(p).catch(() => bad.push(`저장값 ${s}`));
      ok((await p.textContent('#today')).includes('비어'), `저장값 ${s}: 빈 상자`);
      await p.close();
    }
    p = await open(
      '/?t=%3Cimg%20src=x%20onerror=alert(1)%3E&at=lawn.999.1&s=abc&by=%3Cb%3E' +
        'x'.repeat(3000),
    );
    await ready(p);
    ok(!(await p.$('.hero img, .hero b')), '주소의 HTML');
    p = await open('/', {
      store:
        '{"name":"몽이","box":["west-paw-hurley.blue","kong-classic.red"],' +
        '"floor":"wood","week":"2026-12-13"}',
    });
    await ready(p);
    ok((await p.textContent('#today')).includes('나무 마루에서는 West Paw'), '바닥 복원');
    ok((await p.textContent('#weekly')).includes('새 측정이 나왔습니다'), '새 측정 소식');
    ok(/KONG 클래식 지난주 4편, 이번 주 1편/.test(await p.textContent('#weekly')), '상자 변화');
    ok((await p.textContent('#today')).includes('GenRank.com AI 답 지난주'), '상자 출처');
    ok(await p.isChecked('input[name=floor0][value=wood]'), '잔디밭 아래 바닥도 복원');
    await p.check('input[name=floor0][value=dry]', { force: true });
    ok(/마른 풀/.test(await p.getAttribute('#yard', 'aria-label')), '한 번 눌러 바닥 바꾸기');
    ok(await p.isChecked('input[name=floor2][value=dry]'), '세 곳의 바닥이 함께 바뀜');
    ok(await p.$('#paw'), '앞발 그림이 칠 곳을 보여 줌');
    await p.waitForTimeout(1200);
    await p.click('#yard', { position: { x: 20, y: 300 } });
    ok(!(await p.$('#paw')), '한 번 치면 앞발 그림이 사라짐');
    for (const v of ['0', '-1', '999']) {
      await p.fill('#kg', v);
      await p.dispatchEvent('#kg', 'change');
      ok((await p.textContent('#kg-note')).includes('90kg'), `몸무게 ${v}`);
      ok(!(await p.textContent('#list')).includes('이 몸무게는'), `몸무게 ${v} 크기`);
    }
    {
      const good = JSON.parse(fs.readFileSync('dist/data/now.json'));
      const q = await open('/');
      await ready(q);
      await q.route('**/data/now.json', (r) => r.fulfill({ json: { ...good, toys: [{}] } }));
      await q.reload();
      await ready(q);
      ok(await q.$('#state [data-state=api]'), '깨진 장난감 자료');
      await q.unroute('**/data/now.json');
      await q.route('**/data/now.json', (r) =>
        r.fulfill({ json: { ...good, week: '2026-12-27', total: 419, picks: [] } }),
      );
      await q.reload();
      await q.waitForTimeout(1500);
      await ready(q);
      ok((await q.textContent('#weekly')).includes('395편'), '새 주 자료와 옛 화면');
      // 새 주가 나왔는데 옛 HTML이면 한 번만 새로 읽고, 그래도 옛 HTML이면 그 HTML의 주로 그린다
      ok(
        await q.evaluate(() => {
          const boot = JSON.parse(document.querySelector('#boot').textContent);
          const own = `now-${boot.week}-${boot.version}.mjs`;
          const [week] = document.querySelector('#weekly').textContent.trim().split(' ');
          return (
            boot.data.includes(own) &&
            week === boot.week.replaceAll('-', '.') &&
            sessionStorage.getItem('mureowa-2026-12-27') === '1'
          );
        }),
        '옛 HTML은 자기 주의 답만 보여 줌',
      );
      await q.click('[data-pick="0"]');
      await q.waitForTimeout(300);
      ok((await q.textContent('#say')).includes('익스트림'), '옛 화면에서 골라 던지기');
      await q.fill('#kg', '10');
      await q.click('#list [data-throw]');
      ok((await q.textContent('#say')).includes('척잇'), '몸무게를 넣고 바로 던지기');
    }
    await p.route('**/data/now.json', (r) => r.fulfill({ json: { week: '2026-12-20' } }));
    await p.reload();
    await ready(p);
    ok(await p.$('#state [data-state=api]'), '모양이 다른 자료');
  }
  if (part.includes('c')) {
    let p = await open('/?t=kong-classic.red&at=lawn.36.63&s=3.2');
    await ready(p);
    await p.waitForTimeout(900);
    const r = await p.evaluate(() => {
      const q = document.querySelector('#yard').getBoundingClientRect();
      return [q.left, q.top, q.width, q.height];
    });
    await p.mouse.click(r[0] + r[2] * 0.36, r[1] + r[3] * 0.63);
    ok(
      (await p.textContent('#say')).includes('만에 물었습니다') &&
        (await p.textContent('#say')).includes('친구'),
      '찾기와 친구 기록',
    );
    ok(
      /강아지 눈\s*15\s*바닥에 묻힘/.test(await p.textContent('.duo .key')) &&
        /사람 눈\s*86\s*또렷하게 튐/.test(await p.textContent('.duo li:last-child')),
      '두 눈으로 견준 두 칸',
    );
    ok(
      await p.evaluate(() => {
        const box = document.querySelector('.duo').getBoundingClientRect();
        return box.top >= 0 && box.bottom <= innerHeight;
      }),
      '두 칸이 밀지 않아도 보임',
    );
    await p.evaluate(() => {
      window.sent = '';
      const write = async (text) => (window.sent = text);
      Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
      Object.defineProperty(navigator, 'clipboard', { value: { writeText: write } });
    });
    ok(
      await p.evaluate(() => {
        const [say, walk] = ['#say', '.walk'].map((x) => document.querySelector(x));
        const after = say.compareDocumentPosition(walk) & Node.DOCUMENT_POSITION_FOLLOWING;
        return after && say.getBoundingClientRect().top < walk.getBoundingClientRect().top;
      }),
      '찾은 뒤 바닥 고르기는 화면에서도 키보드에서도 결과 다음',
    );
    ok((await p.textContent('[data-dare]')) === '친구에게 이 잔디밭 던지기', '던지기 단추 이름');
    await p.click('[data-dare]');
    const sent = await p.evaluate(() => window.sent);
    ok(
      sent.includes('사람 눈엔 색 차이 86, 강아지 눈 화면에선 15') &&
        sent.includes('t=kong-classic.red&at=lawn.36.63&s='),
      `친구에게 보내는 글: ${sent}`,
    );
    await p.click('[data-again]');
    await p.waitForTimeout(1600);
    Object.assign(
      r,
      await p.evaluate(() => {
        const q = document.querySelector('#yard').getBoundingClientRect();
        return [q.left, q.top, q.width, q.height];
      }),
    );
    ok(/퍼피 하늘색/.test(await p.getAttribute('#yard', 'aria-label')), '그림 설명');
    await p.mouse.click(r[0] + r[2] * 0.36, r[1] + r[3] * 0.63);
    ok(
      (await p.$('[data-fit]')) && (await p.textContent('#say')).includes('329편'),
      '무는 힘 묻기와 발견',
    );
    await p.click('[data-fit=hard]');
    {
      const s = await p.textContent('#say');
      ok(
        !s.includes('척잇') &&
          !s.includes('퍼피') &&
          s.includes('검색어 복사') &&
          s.includes('익스트림'),
        `무는 힘에 맞는 답: ${s.slice(0, 80)}`,
      );
    }
    await p.selectOption('#chew', 'puppy');
    ok(
      (await p.textContent('#say')).includes('KONG 퍼피, 초록 잔디에서 하늘색이 잘 드러납니다'),
      '무는 힘을 바꾸면 답도 바뀜',
    );
    await p.fill('#kg', '40');
    ok((await p.textContent('#say')).includes('40kg에 맞는 크기부터'), '크기표에 없는 몸무게');
    await p.fill('#kg', '');
    await p.click('#say [data-box]');
    ok((await p.textContent('#list')).includes('상자에 있음'), '상자 상태가 목록에도');
    await p.click('[data-out]');
    ok(!(await p.textContent('#list')).includes('상자에 있음'), '빼면 목록도 바뀜');
    await p.selectOption('#chew', '');
    for (const [q, n] of [
      ['파랑', 3],
      ['블루', 3],
      ['핑크', 1],
      ['KONG 퍼피 하늘색', 1],
      ['콩', 4],
      ['콩클래식', 1],
      ['KONG® Classic', 1],
      ['Chuckit! Ultra Ball', 1],
      ['주황/파랑', 1],
      ['®', 0],
    ]) {
      await p.fill('#find', q);
      ok((await p.$$eval('#list .opt', (e) => e.length)) === n, `검색 ${q}`);
    }
    await p.fill('#find', '');
    ok(!(await p.$('[data-answer]')) && (await p.$('[data-fit]')), '모두로 바꾸면 답을 거둠');
    await p.click('[data-fit=puppy]');
    await p.check('input[name=floor2][value=wood]', { force: true });
    await p.waitForTimeout(200);
    ok(
      (await p.textContent('#say')).includes('나무 마루에서') &&
        /나무 마루/.test(await p.getAttribute('#yard', 'aria-label')),
      '상자의 바닥과 잔디밭이 같음',
    );
    await p.check('input[name=floor2][value=lawn]', { force: true });
    ok(
      !(await p.textContent('#say')).includes('친구보다') &&
        !(await p.textContent('#say')).includes('친구가'),
      '둘째 판은 친구와 견주지 않음',
    );
    await p.click('[data-pick="0"]');
    await p.waitForTimeout(1500);
    ok((await p.textContent('#say')).includes('말한 문장'), '문장 골라 던지기');
    p = await open('/?t=kong-classic.red&at=lawn.50.60');
    await p.waitForTimeout(100);
    await p.focus('#eye');
    await p.keyboard.press('Enter');
    await p.waitForTimeout(1400);
    ok((await p.textContent('#say')).includes('코앞'), '던지는 중에 사람 눈');
    p = await open('/?t=kong-classic.red&at=lawn.50.60');
    await p.waitForTimeout(1500);
    await p.focus('#yard');
    await p.keyboard.press('ArrowLeft');
    await p.keyboard.press('ArrowRight');
    await p.keyboard.press('Enter');
    ok((await p.textContent('#say')).includes('만에 물었습니다'), '키보드로 찾기');
    await p.evaluate(() => {
      document.documentElement.style.scrollBehavior = 'auto';
      document.querySelector('#cam').scrollIntoView();
    });
    await p.waitForTimeout(400);
    await p.focus('[data-pre=c]');
    await p.keyboard.press('Space');
    ok(
      (await p.getAttribute('[data-pre=c]', 'aria-pressed')) === 'true',
      '스페이스로 단추 누르기',
    );
    await p.click('[data-pre=b]');
    const g = +(await p.textContent('#lens-say')).match(/개 눈 화면 (\d+)/)[1];
    ok(g > 50, `주황과 파랑 공 ${g}`);
    await p.click('#cam-on');
    ok(
      await p
        .waitForSelector('#cam-off', { state: 'visible', timeout: 8000 })
        .catch(() => null),
      '카메라 켜짐',
    );
    await p.evaluate(() => scrollTo(0, 0));
    await p.waitForTimeout(500);
    await p.evaluate(() => {
      const g = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
      window.tracks = [];
      navigator.mediaDevices.getUserMedia = async (o) => {
        await new Promise((s) => setTimeout(s, 900));
        const m = await g(o);
        window.tracks.push(...m.getTracks());
        return m;
      };
      document.querySelector('#cam').scrollIntoView();
    });
    await p.waitForTimeout(300);
    await p.click('#cam-on');
    await p.evaluate(() => scrollTo(0, 0));
    await p.waitForTimeout(1500);
    ok(
      await p.evaluate(
        () => window.tracks.length && window.tracks.every((t) => t.readyState === 'ended'),
      ),
      '늦게 허락된 카메라는 끔',
    );
    await p.evaluate(() => document.querySelector('#cam').scrollIntoView());
    await p.waitForTimeout(300);
    await p.click('#cam-on');
    await p.waitForSelector('#cam-off', { state: 'visible', timeout: 8000 });
    await p.evaluate(() => dispatchEvent(new Event('pagehide')));
    ok(
      await p.evaluate(() => window.tracks.at(-1).readyState === 'ended'),
      '떠나면 카메라 꺼짐',
    );
    ok(!(await p.isVisible('#cam-off')), '지나치면 카메라 꺼짐');
    const png = (js) =>
      p.evaluate(async (s) => {
        const c = document.createElement('canvas');
        c.width = c.height = 300;
        new Function('x', s)(c.getContext('2d'));
        const bl = await new Promise((f) => c.toBlob(f));
        return [...new Uint8Array(await bl.arrayBuffer())];
      }, js);
    const put = async (js) =>
      p.setInputFiles('#photo', {
        name: 'a.png',
        mimeType: 'image/png',
        buffer: Buffer.from(await png(js)),
      });
    await put("x.fillStyle='#00f';x.fillRect(0,0,300,300)");
    await p.waitForTimeout(300);
    await put("x.fillStyle='#f00';x.fillRect(100,100,100,100)");
    await p.waitForTimeout(300);
    ok(
      await p.evaluate(() => {
        const d = document
          .querySelector('#lens')
          .getContext('2d')
          .getImageData(440, 240, 1, 1).data;
        return d[0] > 250 && d[2] > 250;
      }),
      '투명 사진에 앞 사진이 섞이지 않음',
    );
    await p.evaluate(() => document.querySelector('#chew-test').scrollIntoView());
    for (let i = 0; i < 4; i++) await p.click('#bite');
    await p.click('[data-a=no]');
    ok(
      !(await p.isVisible('#bite')) &&
        (await p.textContent('#ring-say')).includes('드러나 있습니다'),
      '링 물어뜯기',
    );
    {
      const q = await open('/how/');
      await q.route('**/data/now.json', (r) => setTimeout(() => r.continue(), 4000));
      await q.goto(`${U}/?demo=empty`);
      await q.waitForTimeout(3500);
      ok(await q.$('#state [data-state=empty]'), '느린 연결 안내가 다른 안내를 덮지 않음');
    }
    for (const [k, t] of [
      ['slow', '느립니다'],
      ['api', '받지 못했습니다'],
      ['nocam', '카메라를 켤 수 없습니다'],
      ['empty', '찾는 장난감이 없습니다'],
    ]) {
      p = await open(`/?demo=${k}`);
      await p.waitForSelector(`[data-state=${k}]`, { state: 'attached' });
      ok((await p.textContent(`[data-state=${k}]`)).includes(t), k);
    }
  }
  await b.close();
  console.log(`${part}: ${n}가지 확인, 어긋남 ${bad.length}`);
  for (const x of bad) console.log(' -', x);
  process.exitCode = bad.length ? 1 : 0;
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
