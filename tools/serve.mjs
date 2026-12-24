// dist/를 127.0.0.1에서 연다. 사용: npm start (포트는 PORT)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const T = {
  html: 'text/html; charset=utf-8',
  css: 'text/css',
  mjs: 'text/javascript',
  json: 'application/json',
  woff2: 'font/woff2',
  png: 'image/png',
  svg: 'image/svg+xml',
  xml: 'application/xml',
  txt: 'text/plain; charset=utf-8',
  ics: 'text/calendar',
};
if (!fs.existsSync('dist/index.html')) await import('./build.mjs');
http
  .createServer((q, s) => {
    let f = path.join(
      'dist',
      path.normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)),
    );
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    const ok = fs.existsSync(f);
    s.writeHead(ok ? 200 : 404, {
      'content-type': T[(ok ? f : '.html').split('.').pop()] || 'application/octet-stream',
    });
    s.end(fs.readFileSync(ok ? f : 'dist/404.html'));
  })
  .listen(process.env.PORT || 4120, '127.0.0.1', () =>
    console.log(`http://127.0.0.1:${process.env.PORT || 4120}/`),
  );
