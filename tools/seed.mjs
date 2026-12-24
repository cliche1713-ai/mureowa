// 이미 받아 둔 응답 파일(폴더)로 data/genrank_toys.json을 처음 만든다. 사용: node tools/seed.mjs <폴더>
import fs from 'node:fs';
import path from 'node:path';
import { ingest, emptyStore } from '../src/ingest.mjs';
const dir = process.argv[2];
if (!dir) {
  console.error('응답 JSON이 든 폴더를 적어 주세요');
  process.exit(1);
}
const { toys } = JSON.parse(fs.readFileSync('data/official_toys.json'));
const store = emptyStore();
for (const f of fs
  .readdirSync(dir)
  .filter((x) => x.endsWith('.json'))
  .sort()) {
  let j;
  try {
    j = JSON.parse(fs.readFileSync(path.join(dir, f)));
  } catch {
    continue;
  }
  for (const d of Array.isArray(j.results) ? j.results : j.question && j.responses ? [j] : [])
    if (d.question && d.responses) ingest(store, d, toys);
}
fs.writeFileSync('data/genrank_toys.json', JSON.stringify(store, null, 1) + '\n');
console.log(
  `답 ${store.answers.length}편, ${store.weeks.length}주, 색 문장이 있는 답 ` +
    store.answers.filter((a) => a.colors.length).length +
    '편',
);
