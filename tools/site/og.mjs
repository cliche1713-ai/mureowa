// 공유 그림 /og/<쪽>.png: 왼쪽 개 눈 화면, 오른쪽 사람 눈. 쪽마다 넘긴 장난감과 문구로 그린다.
import fs from 'node:fs';
import path from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import { seeded } from '../../src/scene.mjs';
import { esc } from '../../src/view.mjs';
import { FLOORS, dogHex, hex, rgb } from '../../src/vision.mjs';
import { WEEK } from './data.mjs';
import { hash, ogs } from './layout.mjs';

const shape = (t, c, X, Y, R) => {
  const k = c.hex;
  const f = k[0];
  if (t.shape === 'kong')
    return (
      `<ellipse cx="${X}" cy="${Y + R * 0.42}" rx="${R}" ry="${R * 0.66}" fill="${f}` +
      `"/><ellipse cx="${X}" cy="${Y - R * 0.32}" rx="${R * 0.78}" ry="${R * 0.52}` +
      `" fill="${f}"/><ellipse cx="${X}" cy="${Y - R * 0.88}" rx="${R * 0.52}" ry="` +
      `${R * 0.35}" fill="${f}"/>`
    );
  if (t.shape === 'ring')
    return (
      `<ellipse cx="${X}" cy="${Y}" rx="${R}" ry="${R * 0.72}" fill="none" stroke="` +
      `${f}" stroke-width="${R * 0.46}"/>`
    );
  if (t.shape === 'bone')
    return (
      `<g transform="rotate(-12 ${X} ${Y})" fill="${f}"><rect x="${X - R}" y="` +
      `${Y - R * 0.34}" width="${R * 2}" height="${R * 0.68}"/>` +
      [-1, 1]
        .map((s) =>
          [-1, 1]
            .map((q) => `<circle cx="${X + s * R}" cy="${Y + q * R * 0.3}" r="${R * 0.44}"/>`)
            .join(''),
        )
        .join('') +
      '</g>'
    );
  return (
    `<circle cx="${X}" cy="${Y}" r="${R}" fill="${f}"/>` +
    (k[1]
      ? `<path d="M${X - R * 0.97} ${Y + R * 0.2}Q${X} ${Y - R * 0.5} ${X + R * 0.97} ` +
        `${Y - R * 0.2}" fill="none" stroke="${k[1]}" stroke-width="${R * 0.4}"/>`
      : '')
  );
};
const half = (o, x0, seed) => {
  const r = seeded(seed);
  const F = FLOORS[o.floor];
  const base = rgb(F.color);
  let s =
    `<rect x="${x0}" width="600" height="430" fill="` + `${hex(base.map((v) => v * 0.72))}"/>`;
  const bl = (X, Y, L, k) =>
    `<path d="M${X.toFixed(0)} ${Y.toFixed(0)}q${(k * 0.4).toFixed(0)} ` +
    `${(-L * 0.6).toFixed(0)} ${k.toFixed(0)} ${(-L).toFixed(0)}q` +
    `${(4 - k * 0.3).toFixed(0)} ${(L * 0.5).toFixed(0)} ${(8 - k).toFixed(0)} ` +
    `${L.toFixed(0)}z" fill="` +
    hex(base.map((v) => Math.min(255, v * (0.62 + r() * 0.72)))) +
    '"/>';
  const row = (n, a, b) =>
    Array.from({ length: n }, () => a + r() * (b - a))
      .sort((p, q) => p - q)
      .map((Y) => bl(x0 + r() * 600, Y, 46 + Y * 0.12 + r() * 26, (r() - 0.5) * 34))
      .join('');
  if (o.floor !== 'wood') s += row(520, 20, 430);
  else
    for (let i = 0; i < 7; i++)
      s +=
        `<rect x="${x0}" y="${i * 62}" width="600" height="59" fill="` +
        hex(base.map((v) => Math.min(255, v * (0.9 + r() * 0.2)))) +
        '"/>';
  s += shape(o.t, o.c, x0 + 300, 215, 58);
  if (o.floor !== 'wood')
    s += Array.from({ length: 34 }, () =>
      bl(x0 + 210 + r() * 180, 290 + r() * 34, 40 + r() * 44, (r() - 0.5) * 34),
    ).join('');
  return s;
};
const wrapT = (s, m) => {
  const out = [''];
  for (const w of s.split(' '))
    (out.at(-1) + w).length > m && out.at(-1)
      ? out.push(w)
      : (out[out.length - 1] = `${out.at(-1)} ${w}`.trim());
  return out.slice(0, 1).join(' ') + (out.length > 1 ? '…' : '');
};
export function drawOgImages(put) {
  const seen = new Set();
  for (const o of ogs) {
    if (!o.t || seen.has(o.file)) continue;
    seen.add(o.file);
    const dog = half(o, 0, 9).replace(/#[0-9a-f]{6}/g, (h) => dogHex(h));
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">' +
      '<rect width="1200" height="630" fill="#f3edd2"/><svg width="598" height="430">' +
      `${dog}</svg><svg x="602" width="598" height="430" viewBox="600 0 598 430">` +
      `${half(o, 600, 9)}</svg><g font-family="Jua" font-size="30">` +
      '<rect x="28" y="28" width="150" height="50" fill="#25230f"/>' +
      '<text x="48" y="63" fill="#fbf8ea">강아지 눈</text>' +
      '<rect x="630" y="28" width="124" height="50" fill="#25230f"/>' +
      '<text x="650" y="63" fill="#fbf8ea">사람 눈</text></g>' +
      '<text x="48" y="526" font-family="Jua" font-size="66" fill="#25230f">' +
      `${esc(wrapT(o.line, 22))}</text><text x="48" y="588" font-family="IBM Plex ` +
      `Sans KR" font-size="28" fill="#5a5534">물어 와!  출처: GenRank.com ${WEEK} 측정 주</text>` +
      '</svg>';
    const cached = `node_modules/.cache/og/${hash(svg)}.png`;
    if (!fs.existsSync(cached)) {
      fs.mkdirSync(path.dirname(cached), { recursive: true });
      fs.writeFileSync(
        cached,
        new Resvg(svg, {
          font: {
            fontFiles: [
              'assets/fonts/Jua-Regular.ttf',
              'assets/fonts/IBMPlexSansKR-Regular.ttf',
            ],
            loadSystemFonts: false,
            defaultFontFamily: 'IBM Plex Sans KR',
          },
        })
          .render()
          .asPng(),
      );
    }
    put(`og/${o.file}.png`, fs.readFileSync(cached));
  }

  return seen.size;
}
