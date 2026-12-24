// npm run build 뒤에 돌린다
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';
import { format } from '../tools/site/format.mjs';
const files = fs
  .readdirSync('dist', { recursive: true })
  .filter((f) => f.endsWith('.html'));
/* 화면의 수와 견줄 값. 새 측정 주가 쌓여도 맞도록 자료에서 다시 센다 */
const DB = JSON.parse(fs.readFileSync('data/genrank_toys.json', 'utf8'));
const WEEK = `${DB.weeks.at(-1).replaceAll('-', '.')} 측정 주`;
const DOGS = DB.answers.filter((a) => DB.questions[a.q].dogOnly);
const has = (list, kind) => list.filter((a) => a.colors.some((c) => c.kind === kind)).length;
const plain = (e) => e.textContent.replace(/\s+/g, ' ');
const H = files.map((f) => [f, fs.readFileSync(path.join('dist', f), 'utf8')]);
test('쪽마다 제목, 설명, 공유 그림이 있고 서로 다르다', () => {
  const g = (re) =>
    H.map(([f, h]) => {
      const m = h.match(re);
      assert.ok(m, f);
      return m[1];
    });
  const T = g(/<title>([^<]+)</);
  const D = g(/name="description"\s+content="([^"]+)"/);
  const O = g(/og:image"\s+content="([^"]+)"/);
  assert.equal(new Set(T).size, T.length);
  assert.equal(new Set(D).size, D.length);
  assert.equal(new Set(O).size, O.length);
  for (const [i, d] of D.entries()) assert.ok(d.length <= 98, `${H[i][0]} 설명 ${d.length}자`);
  for (const o of O) assert.ok(fs.existsSync('dist' + new URL(o).pathname), o);
});
test('색인을 막지 않고 본문과 첫 화면의 꾸밈 규칙이 첫 HTML에 있다', () => {
  for (const [f, h] of H.filter(([f]) => f !== '404.html')) {
    assert.ok(!/noindex/.test(h), f);
    assert.ok(/<style>[\s\S]+@media \(min-width: 360px\)[\s\S]+<\/style>/.test(h), f);
    const css = h.match(/<link rel="stylesheet" href="\/(style\.css)\?[0-9a-f]{8}">/);
    assert.ok(css && fs.existsSync(`dist/${css[1]}`), f);
    const body = h.split('\n').findIndex((l) => l === '<body>') + 1;
    assert.ok(body > 0 && body <= 60, `${f} 본문이 ${body}째 줄에서 시작`);
    assert.ok(/출처: GenRank\.com/.test(h), f);
    assert.ok(/genrank\.com\/ko-kr\/(q|e|c)\//.test(h), f);
    assert.ok(/측정 주/.test(h), f);
  }
});
test('안쪽 링크가 모두 열린다', () => {
  const bad = new Set();
  for (const [, h] of H)
    for (const m of h.matchAll(/href="(\/[^"#?]*)/g)) {
      const p = decodeURIComponent(m[1]);
      if (!fs.existsSync('dist' + (p.endsWith('/') ? p + 'index.html' : p))) bad.add(p);
    }
  assert.deepEqual([...bad], []);
});
test('흔한 꾸밈과 빈말, 열쇠가 없다', () => {
  const all = H.map((x) => x[1]).join('');
  assert.ok(
    !/AI 기반|한눈에|인사이트|스마트한 /.test(
      all.replace(/<blockquote[\s\S]*?<\/blockquote>|“[^”]*”/g, ''),
    ),
  );
  assert.ok(
    !/linear-gradient\([^)]*(purple|#[67][0-9a-f]{2}[ef])/i.test(
      fs.readFileSync('src/style.css', 'utf8'),
    ),
  );
  assert.ok(
    !/\p{Extended_Pictographic}/u.test(
      all.replace(/“[^”]*”|<blockquote[\s\S]*?<\/blockquote>/g, '').replace(/[©®™]/g, ''),
    ),
  );
  assert.ok(!/Bearer |gr_[a-zA-Z0-9]{12}/.test(all));
});
test('첫 화면에 개별 주소와 발견이 있다', () => {
  const d = new JSDOM(H.find(([f]) => f === 'index.html')[1]).window.document;
  for (const s of [
    'a[href^="/b/"]',
    'a[href^="/c/"]',
    'a[href^="/q/"]',
    '#yard',
    '#eye',
    '#list .opt',
    '#cam-on',
    '#save',
  ])
    assert.ok(d.querySelector(s), s);
  assert.equal(d.querySelectorAll('#index li a[href^="/q/"]').length, 6);
  assert.ok(plain(d.querySelector('#found')).includes(`${DOGS.length}편`));
  // 질문은 근거표에서, 장난감은 목록에서, 휴대폰 화면 설명은 바닥글에서도 바로 열린다
  assert.equal(d.querySelectorAll('.ask-table th a[href^="/q/"]').length, 6);
  for (const e of d.querySelectorAll('#colors .opt'))
    assert.ok(e.querySelector('h3 a[href^="/b/"]'));
  assert.ok(d.querySelector('footer a[href="/how/#phone"]'));
});
test('휴대폰 화면 사진과 정한 까닭이 /how/#phone에 있다', () => {
  const h = H.find(([f]) => f === path.join('how', 'index.html'))[1];
  const phone = new JSDOM(h).window.document.querySelector('#phone');
  const shots = [...phone.querySelectorAll('img')].map((e) => e.getAttribute('src'));
  assert.ok(shots.length >= 5);
  for (const f of shots) assert.ok(fs.existsSync(`dist${f}`), f);
  for (const word of ['#f3edd2', '#25230f', '#174a96', '#6d632d', 'Jua', 'IBM Plex Sans KR'])
    assert.ok(plain(phone).includes(word), word);
});

test('자료를 보여 주는 구역마다 GenRank.com 정식 주소와 측정 주가 있다', () => {
  const home = H.find(([f]) => f === 'index.html')[1];
  const d = new JSDOM(home).window.document;
  const link = /^https:\/\/www\.genrank\.com\/ko-kr\/(q|e|c)\/./;
  const parts = [
    '.hero',
    '.weekly',
    '#found',
    '#week',
    '#colors',
    '#chew-test',
    '#box',
    '#index',
  ];
  const items = [
    '#week .picks li',
    '#colors .opt',
    '#found .ask-table tbody tr:not(.sum)',
    '#found .eye-table tbody tr',
    '#found .kinds li',
  ];
  for (const s of parts) {
    const e = d.querySelector(s);
    assert.ok(
      [...e.querySelectorAll('a')].some((a) => link.test(a.href)),
      `${s} 링크`,
    );
    assert.ok(plain(e).includes(WEEK), `${s} 측정 주`);
  }
  for (const s of items)
    for (const e of d.querySelectorAll(s))
      assert.ok(
        [...e.querySelectorAll('a')].some((a) => link.test(a.href)),
        s,
      );
});
test('달력 파일은 새 측정을 받은 뒤 월요일 아침에 울린다', () => {
  const ics = fs.readFileSync('dist/remind.ics', 'utf8');
  const [, y, m, d, h] = ics.match(/DTSTART:(\d{4})(\d\d)(\d\d)T(\d\d)0000Z/).map(Number);
  const seoul = new Date(Date.UTC(y, m - 1, d, h + 9));
  assert.deepEqual([seoul.getUTCDay(), seoul.getUTCHours()], [1, 8]);
  assert.match(ics, /BEGIN:VALARM[\s\S]+TRIGGER:PT0S[\s\S]+END:VALARM/);
});
test('편수를 말하는 구역은 어느 쪽에서나 GenRank.com 링크와 측정 주를 함께 보여 준다', () => {
  for (const [f, h] of H) {
    const d = new JSDOM(h).window.document;
    for (const e of d.querySelectorAll('main > section, main > .wrap, main > .weekly, .hero')) {
      if (!/\d편/.test(plain(e))) continue;
      const where = `${f} ${e.querySelector('h1, h2')?.textContent.trim()}`;
      assert.ok(e.querySelector('a[href^="https://www.genrank.com/ko-kr/"]'), where);
      assert.match(plain(e), /\d{4}\.\d\d\.\d\d 측정 주/, where);
    }
  }
});
test('GenRank.com 링크는 모두 자료에 있는 질문, 브랜드, 카테고리다', () => {
  const known = { q: DB.questions, e: DB.entities, c: { 'products-pets-toys': 1 } };
  const seen = new Set();
  for (const [f, h] of H)
    for (const [, kind, slug] of h.matchAll(/genrank\.com\/ko-kr\/([qec])\/([^"\s]+)/g)) {
      assert.ok(decodeURIComponent(slug) in known[kind], `${f} ${kind}/${slug}`);
      seen.add(kind);
    }
  assert.equal(seen.size, 3);
});
test('질문별 근거표의 합이 전체와 맞는다', () => {
  const home = H.find(([f]) => f === 'index.html')[1];
  const d = new JSDOM(home).window.document;
  const row = (tr) => [...tr.querySelectorAll('td')].map((td) => parseInt(td.textContent, 10));
  const all = [...d.querySelectorAll('.ask-table tbody tr')];
  const add = (list) => list.map(row).reduce((a, b) => a.map((v, i) => v + b[i]));
  const at = all.findIndex((tr) => tr.classList.contains('sum'));
  assert.deepEqual(row(all[at]), add(all.slice(0, at)));
  assert.deepEqual(row(all.at(-1)), add([all[at], ...all.slice(at + 1, -1)]));
  assert.deepEqual(row(all[at]).slice(0, 2), [DOGS.length, has(DOGS, 'dogsight')]);
  assert.deepEqual(row(all.at(-1)), [
    DB.answers.length,
    has(DB.answers, 'dogsight'),
    DB.answers.filter((a) => a.colors.length).length,
    has(DB.answers, 'grade'),
    has(DB.answers, 'wear'),
  ]);
});
const longest = (file, max) => {
  for (const [i, line] of fs.readFileSync(file, 'utf8').split('\n').entries())
    assert.ok(line.length <= max, `${file}:${i + 1} ${line.length}자`);
};
test('소스와 문서 한 줄은 100자를 넘지 않는다', () => {
  const list = ['src', 'tools', 'tools/site', 'tools/pages', 'tests', 'docs', '.'].flatMap((dir) =>
    fs
      .readdirSync(dir)
      .filter((f) => /\.(mjs|cjs|css|sh|md|yml)$/.test(f))
      .map((f) => `${dir}/${f}`),
  );
  for (const f of list) longest(f, 100);
});
test('만든 HTML 한 줄은 115자를 넘지 않는다', () => {
  const all = fs.readdirSync('dist', { recursive: true }).filter((f) => f.endsWith('.html'));
  assert.ok(all.length > 60);
  for (const f of all) longest(path.join('dist', f), 115);
  longest('dist/style.css', 100);
});
test('줄을 나눠도 글과 빈칸은 그대로다', () => {
  const text = (html) =>
    new JSDOM(html).window.document.body.textContent.replace(/\s+/g, ' ').trim();
  const word = '개 눈 화면에서 잰 색 차이 ';
  const html =
    `<html><body><p>${word.repeat(20)}<a href="/q/">질문 “<b>하나</b>”</a>,` +
    `<span class="nb">2026.12.20 측정 주</span></p></body></html>`;
  const out = format(html);
  assert.equal(text(out), text(html));
  assert.ok(out.split('\n').every((line) => line.length <= 100));
});
