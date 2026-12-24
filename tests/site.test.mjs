// npm run build 뒤에 돌린다
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';
const files = fs
  .readdirSync('dist', { recursive: true })
  .filter((f) => f.endsWith('index.html'));
const H = files.map((f) => [f, fs.readFileSync(path.join('dist', f), 'utf8')]);
test('쪽마다 제목, 설명, 공유 그림이 있고 서로 다르다', () => {
  const g = (re) =>
    H.map(([f, h]) => {
      const m = h.match(re);
      assert.ok(m, f);
      return m[1];
    });
  const T = g(/<title>([^<]+)</);
  const D = g(/name="description" content="([^"]+)"/);
  const O = g(/og:image" content="([^"]+)"/);
  assert.equal(new Set(T).size, T.length);
  assert.equal(new Set(D).size, D.length);
  assert.equal(new Set(O).size, O.length);
  for (const o of O) assert.ok(fs.existsSync('dist' + new URL(o).pathname), o);
});
test('색인을 막지 않고 본문과 꾸밈 규칙이 첫 HTML에 있다', () => {
  for (const [f, h] of H) {
    assert.ok(!/noindex/.test(h), f);
    assert.ok(/<style>[\s\S]+@media \(max-width: 359px\)/.test(h), f);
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
  assert.match(d.querySelector('#found').textContent, /329편/);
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
  const items = ['#week .picks li', '#colors .opt', '#found .ask-table tbody tr:not(.sum)'];
  for (const s of parts) {
    const e = d.querySelector(s);
    assert.ok(
      [...e.querySelectorAll('a')].some((a) => link.test(a.href)),
      `${s} 링크`,
    );
    assert.match(e.textContent, /2026\.12\.20 측정 주/, `${s} 측정 주`);
  }
  for (const s of items)
    for (const e of d.querySelectorAll(s))
      assert.ok(
        [...e.querySelectorAll('a')].some((a) => link.test(a.href)),
        s,
      );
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
  assert.deepEqual(row(all[at]).slice(0, 2), [329, 0]);
  assert.deepEqual(row(all.at(-1)), [395, 1, 65, 31, 11]);
});
test('소스 한 줄은 100자를 넘지 않는다', () => {
  const list = ['src', 'tools', 'tools/site', 'tools/pages', 'tests'].flatMap((dir) =>
    fs
      .readdirSync(dir)
      .filter((f) => /\.(mjs|cjs|css|sh)$/.test(f))
      .map((f) => `${dir}/${f}`),
  );
  for (const f of list)
    for (const [i, line] of fs.readFileSync(f, 'utf8').split('\n').entries())
      assert.ok(line.length <= 100, `${f}:${i + 1}`);
});
