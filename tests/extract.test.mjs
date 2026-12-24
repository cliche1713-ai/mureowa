import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { colorSentences } from '../src/extract.mjs';
import { ingest, emptyStore } from '../src/ingest.mjs';
import { rows } from '../src/view.mjs';
const k = (s) => colorSentences(s).map((c) => c.kind);
test('색 문장이 누구에게 하는 말인지 나눈다', () => {
  assert.deepEqual(
    k(
      '반려동물 장난감의 경우, 개는 파란색과 노란색의 고대비 디자인을 가장 효과적으로 인지하는 경향이 있습니다.',
    ),
    ['dogsight'],
  );
  assert.deepEqual(k('안쪽 빨간 표시가 보이면 치우라는 안전 표시가 있어요.'), ['wear']);
  assert.deepEqual(k('**KONG Extreme(검은색)**은 일반 빨간색보다 단단합니다.'), ['grade']);
  assert.deepEqual(
    k(
      '독보적인 천연고무 내구성을 자랑하며, 클래식한 빨간색 고무 콩 장난감은 필수품으로 꼽힙니다.',
    ),
    ['name'],
  ); // 색 이름과 내구성이 나란히 있을 뿐
  assert.deepEqual(
    k(
      '[콩 - 익스트림 구디 본 파워 츄어용 가장 검은색 개 천연 뼈 고무 콩의 Medium (Pack of 1)]',
    ),
    ['name'],
  ); // 판매처 상품명
  assert.deepEqual(k('색상별 씹는 강도는 분홍색이 가장 약하고 파란색이 가장 강합니다.'), [
    'grade',
  ]);
  assert.deepEqual(
    k('두꺼운 천연고무 장난감 (콩 익스트림·블랙 라인 등): 솜이 없어 잘 찢어지지 않아요.'),
    ['name'],
  ); // 질긴 까닭이 색이 아니라 재질
  assert.deepEqual(k('[KONG Extreme] 검은색이고 빨간색 클래식보다 더 단단합니다.'), ['grade']);
  assert.deepEqual(k('"Extreme" toys are made of black heavy-duty rubber.'), ['grade']);
  assert.deepEqual(k('물에 뜨며, 발색이 선명해 잘 보입니다.'), ['visible']);
  assert.deepEqual(k('삑삑이 완구 아령 옐로우가 튼튼했습니다.'), ['name']);
  assert.deepEqual(k('오렌지 자동 공 던져 주는 기계는 공을 던져 줍니다.'), []); // 상표
  assert.deepEqual(k('인형 안에 하얀 솜이 없습니다. 화이트퍼피 삑삑이 인형입니다.'), []);
  assert.deepEqual(k('LED 불빛으로 흥미를 끕니다. 투명해서 간식이 보입니다.'), []);
  assert.deepEqual(k('딩동펫 갈색 곰인형입니다.'), ['name']);
  assert.deepEqual(k('알록달록한 면실을 꼬았습니다.'), ['look']);
  assert.deepEqual(k('시인성이 높은 주황색/파란색 디자인입니다.'), ['visible']);
  assert.deepEqual(k('Spunky Pup — 야간 발광·친환경 소재 등 독창적 기능'), []); // 빛은 색이 아니다
  assert.deepEqual(k('블루투스 스피커와 스레드, 이빨 간격은 색이 아닙니다.'), []);
});
test('저장한 자료의 수', () => {
  const d = JSON.parse(fs.readFileSync('data/genrank_toys.json'));
  const first = d.answers.filter((a) => a.week <= '2026-12-20');
  const has = (a, x) => a.colors.some((c) => c.kind === x);
  assert.equal(first.length, 395);
  assert.equal(first.filter((a) => d.questions[a.q].dogOnly).length, 329);
  assert.equal(first.filter((a) => has(a, 'dogsight')).length, 1);
  assert.equal(first.filter((a) => has(a, 'dogsight') && d.questions[a.q].dogOnly).length, 0);
  assert.equal(first.filter((a) => has(a, 'wear')).length, 11);
  assert.equal(first.filter((a) => a.colors.length).length, 64);
  assert.equal(first.filter((a) => has(a, 'grade')).length, 31);
});
test('끝난 주의 답만 쌓고, 다시 받으면 바꾼다', () => {
  const s = emptyStore();
  const R = (w, m, t) => ({ status: 'ok', week_start: w, model_id: m, response_text: t });
  const d = (r) => ({
    question: { slug: 'pets-toys-best-rope-dental', text: '강아지' },
    responses: r,
  });
  ingest(
    s,
    d([
      R('2026-12-27', 'a/b', '빨간 속이 보이면 바꾸세요.'),
      R('2027-01-03', 'a/b', '다음 주'),
      R('2026-12-27', undefined, 'x'),
      R('2026-12-27', 'a/c', { a: 1 }),
    ]),
    [],
    { only: '2026-12-27' },
  );
  assert.deepEqual(s.weeks, ['2026-12-27']);
  assert.equal(s.answers.length, 1);
  ingest(s, d([R('2026-12-27', 'a/b', '강아지는 파란색을 잘 봅니다.')]), [], {
    only: '2026-12-27',
    replace: true,
  });
  assert.equal(s.answers.length, 1);
  assert.equal(s.answers[0].colors[0].kind, 'dogsight');
});
test('개의 눈과 사람의 눈을 가른다', () => {
  assert.deepEqual(k('강아지는 파란색을 잘 봅니다.'), ['dogsight']);
  assert.notDeepEqual(k('빨간색은 색맹인 보호자에게는 구분하기 어렵습니다.'), ['dogsight']);
  assert.match(colorSentences('12 kg과 9 kg 개는 파란색을 잘 봅니다.')[0].quote, /9 kg/);
});
test('같은 답을 두 번 더하지 않고 전문을 남기지 않는다', () => {
  const s = emptyStore();
  const r = {
    question: { slug: 'pets-toys-best-rope-dental', text: '이갈이 강아지' },
    responses: [
      {
        status: 'ok',
        week_start: '2026-12-27',
        model_id: 'x/y',
        response_text: '긴 본문입니다. 빨간 표시가 보이면 바꾸세요.',
        entities: [{ slug: 'kong', name: 'KONG' }],
      },
      { status: 'failed', week_start: '2026-12-27', model_id: 'x/z' },
    ],
  };
  assert.equal(ingest(s, r, []), 1);
  assert.equal(ingest(s, r, []), 0);
  assert.ok(!JSON.stringify(s).includes('긴 본문'));
});
test('수집할 때 알아보는 한글 이름으로 찾아도 그 장난감이 나온다', () => {
  const toys = JSON.parse(fs.readFileSync('data/official_toys.json')).toys;
  const hit = (find) =>
    [
      ...new Set(
        [
          ...rows(toys, { week: '2026-12-20', floor: 'lawn', find }).matchAll(
            /href="\/b\/([^/]+)\//g,
          ),
        ].map((m) => m[1]),
      ),
    ].sort();
  for (const n of [
    '고넛',
    '고그넛',
    '고그넛츠',
    '구프넛',
    '구프넛츠',
    '고그넛 링',
    '구프넛츠 링',
    'Goughnuts 링',
  ])
    assert.deepEqual(hit(n), ['goughnuts-ring'], n);
  for (const n of ['헐리', '웨스트포', '웨스트 포', '웨스트포 헐리', 'West Paw 헐리'])
    assert.deepEqual(hit(n), ['west-paw-hurley'], n);
  for (const n of ['척잇', '처킷', '울트라볼', '울트라 볼', '척잇 울트라볼', '처킷 울트라 볼'])
    assert.deepEqual(hit(n), ['chuckit-ultra-ball'], n);
  assert.deepEqual(hit('콩'), ['kong-classic', 'kong-extreme', 'kong-puppy']);
  assert.deepEqual(hit('콩 클래식'), ['kong-classic']);
  assert.deepEqual(hit('일반 콩'), ['kong-classic']);
  assert.deepEqual(hit('콩 퍼피'), ['kong-puppy']);
  for (const n of ['콩 익스트림', '블랙 콩', '검은 콩'])
    assert.deepEqual(hit(n), ['kong-extreme'], n);
});
