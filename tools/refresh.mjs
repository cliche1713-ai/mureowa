// 새 측정 주가 나왔는지 GET /runs로 보고, 나왔을 때만 질문 6개의 답을 받아 data/genrank_toys.json에 더한다.
// 키는 환경 변수 GENRANK_API_KEY에서만 읽는다. 실패하면 지난 자료를 그대로 두고 data/status.json에 까닭을 적는다.
import fs from 'node:fs';
import { ingest, usable } from '../src/ingest.mjs';
const BASE = 'https://www.genrank.com/api/v2';
const key = process.env.GENRANK_API_KEY;
const read = (f) => JSON.parse(fs.readFileSync(f));
const store = read('data/genrank_toys.json');
const { toys } = read('data/official_toys.json');
const save = (o) =>
  fs.writeFileSync(
    'data/status.json',
    JSON.stringify(
      { checked: new Date().toISOString(), week: store.weeks.at(-1), ...o },
      null,
      1,
    ) + '\n',
  );
async function get(p, tries = 3) {
  for (let i = 1; ; i++) {
    let r;
    try {
      r = await fetch(BASE + p, {
        headers: { Authorization: `Bearer ${key}` },
        signal: AbortSignal.timeout(60000),
      });
    } catch (e) {
      if (i >= tries) throw new Error('GenRank.com에 연결하지 못함');
      await new Promise((s) => setTimeout(s, 4000 * i));
      continue;
    }
    if (r.ok) return r.json();
    if ((r.status === 429 || r.status === 503) && i < tries) {
      const s = Math.min(90, Number(r.headers.get('retry-after')) || 10);
      await new Promise((x) => setTimeout(x, s * 1000));
      continue;
    }
    throw new Error(`GenRank.com 응답 ${r.status}`);
  }
}
try {
  if (!key) throw new Error('GENRANK_API_KEY가 없음');
  const { runs } = await get('/runs?language=ko&weeks=2');
  const done = runs
    .filter((r) => r.status === 'completed' && r.scope === 'national')
    .map((r) => r.week_start)
    .sort()
    .at(-1);
  if (!done) throw new Error('끝난 측정이 없음');
  if (store.weeks.includes(done) && !process.argv.includes('--force')) {
    save({ ok: true, note: '새 측정 없음' });
    console.log(`새 측정 없음 (${done})`);
    process.exit(0);
  }
  const slugs = Object.keys(store.questions).join(',');
  const { results } = await get(
    `/questions/results?language=ko&slugs=${encodeURIComponent(slugs)}`,
  );
  if (!Array.isArray(results)) throw new Error('/questions/results 응답에 results 배열이 없음');
  // 질문이 빠졌거나 답이 모자라면 반쪽 자료를 섞지 않고 지난 자료를 둔다
  for (const slug of Object.keys(store.questions)) {
    const r = results.find((x) => x.question?.slug === slug);
    const good = Array.isArray(r?.responses)
      ? new Set(
          r.responses
            .filter((x) => usable(x, done) && x.response_text.trim().length > 80)
            .map((x) => x.model_id),
        ).size
      : 0;
    if (good < 4)
      throw new Error(`${done} 주 답이 모자람(${slug}, AI ${good}곳). 다음 확인 때 다시 받음`);
  }
  for (const slug of Object.keys(store.questions))
    ingest(
      store,
      results.find((x) => x.question?.slug === slug),
      toys,
      { only: done, replace: process.argv.includes('--force') },
    ); // 끝난 주의 답만 쌓는다
  fs.writeFileSync('data/genrank_toys.json.new', JSON.stringify(store, null, 1) + '\n');
  fs.renameSync('data/genrank_toys.json.new', 'data/genrank_toys.json');
  save({ ok: true, note: `${store.weeks.at(-1)} 주 추가` });
  console.log(`${store.weeks.at(-1)} 주를 더함`);
} catch (e) {
  save({ ok: false, note: e.message });
  console.error(`갱신 실패: ${e.message}. 지난 자료를 그대로 씁니다.`);
  process.exitCode = process.argv.includes('--strict') ? 1 : 0;
}
