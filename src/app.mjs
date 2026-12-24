// 물어 와! 화면 동작. 쪽마다 다른 시작값과 그 HTML을 만든 주는 #boot에 있다.
import { FLOORS, dogPixels, deltaE, gap, level } from './vision.mjs';
import { Yard, toyR, still, drawToy, HORIZON } from './scene.mjs';
import {
  rows,
  verdict,
  duoHtml,
  versus,
  record,
  dareText,
  quoteHtml,
  nearly,
  betterHtml,
  fitAsk,
  foundLine,
  esc,
  dots,
  secs,
  CHEW,
  josa,
  kgOk,
  weekChange,
  sourceLine,
  genrankBrand,
  genrankCategory,
  origin,
  CATEGORY,
} from './view.mjs';

/* 이 HTML을 만든 답(/now-<주>-<판>.mjs). 판마다 파일이 따로라, 옛 HTML은 늘 자기 답을 읽는다 */
const boot = JSON.parse(document.querySelector('#boot').textContent);
if (boot.data) boot.now = await firstData();
boot.week ||= boot.now.week; // 답을 HTML에 직접 넣던 옛 판이 열려 있을 때
const now = boot.now;
/** 답 파일을 못 받으면 같은 판의 now.json으로 갈음하고, 그것도 안 되면 다시 읽을 길을 보여 준다 */
async function firstData() {
  const hint = document.querySelector('.hint');
  const slow = setTimeout(() => {
    if (hint) hint.textContent = '장난감을 받아 오는 중입니다';
  }, 2000);
  const within = (work) => {
    let timer;
    const late = new Promise((_, no) => {
      timer = setTimeout(no, 6000, new Error('6초를 넘김'));
    });
    return Promise.race([work, late]).finally(() => clearTimeout(timer));
  };
  const fit = (n) => {
    if (!sound(n) || n.week !== boot.week || n.version !== boot.version)
      throw new Error('이 쪽과 맞는 자료가 아님');
    return n;
  };
  const saved = async () => {
    const r = await fetch('/data/now.json', { signal: AbortSignal.timeout(6000) });
    if (!r.ok) throw new Error(`응답 ${r.status}`);
    return r.json();
  };
  try {
    return fit((await within(import(boot.data))).default); // 이 HTML을 만든 주의 답
  } catch {
    try {
      return fit(await within(saved()));
    } catch (e) {
      const again = '<a href="">다시 읽기</a>';
      if (hint) hint.innerHTML = `장난감 자료를 읽지 못했습니다. ${again}`;
      document.querySelector('#state').innerHTML =
        '<div class="note" data-state="api" role="alert">' +
        '<strong>장난감 자료를 읽지 못했습니다</strong><p>연결을 확인하고 ' +
        `${again}를 눌러 주세요. 아래 글과 표는 그대로 볼 수 있습니다.</p></div>`;
      throw e;
    }
  } finally {
    clearTimeout(slow);
  }
}

/* ── 1. 안 될 때 화면에 알리는 네 가지 ──────────────────────────────
   시험 주소: /?demo=empty  /?demo=slow  /?demo=api  /?demo=nocam  */
const demo = new URLSearchParams(location.search).get('demo');
const NOTICE = {
  empty: (word) => [
    '찾는 장난감이 없습니다',
    `“${word}” 이름은 색을 확인한 목록에 없습니다. 카메라로 직접 비춰 보세요.`,
  ], // 빈 검색 결과
  slow: () => [
    '연결이 느립니다',
    '3초가 넘었습니다. 지금 보이는 답은 그대로 쓸 수 있고, 새 측정이 나왔는지 확인하는 중입니다.',
  ], // 느린 응답(3초 초과)
  api: ([week, here]) =>
    here
      ? [
          '이번 주 자료를 읽지 못했습니다',
          `연결을 확인하고 새로 고치면 다시 읽습니다. 지금은 ${week} 측정 주의 저장된 답을 보여 드립니다.`,
        ]
      : [
          'GenRank.com의 새 답을 받지 못했습니다',
          `${week} 측정 주의 저장된 답으로 보여 드립니다. 내일 아침에 다시 받습니다.`,
        ], // API·네트워크 오류
  nocam: () => [
    '카메라를 켤 수 없습니다',
    '브라우저에서 카메라 권한이 꺼져 있거나 카메라가 없습니다. 사진을 고르거나 아래 보기 그림을 눌러 보세요.',
  ], // 카메라 거부
};
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
function notice(kind, arg, where = $('#state')) {
  if (!where) return;
  const [title, text] = NOTICE[kind](arg);
  where.innerHTML =
    `<div class="note" data-state="${kind}" role="status"><strong>${esc(title)}` +
    `</strong><p>${esc(text)}</p></div>`;
}
const clearNotice = (kind, where = $('#state')) => {
  if (where?.querySelector(`[data-state=${kind}]`)) where.innerHTML = '';
};

/** 화면이 쓰는 칸이 다 있는가. 하나라도 빠졌으면 첫 HTML에 든 자료를 그대로 쓴다 */
function sound(n) {
  return (
    !!n?.week &&
    !!n.status &&
    n.total > 0 &&
    [n.dogsight, n.dogOnly, n.sightDog].every(Number.isInteger) &&
    Array.isArray(n.log) &&
    n.log.length > 0 &&
    n.log.every((l) => l?.week && Number.isInteger(l.dogsight)) &&
    Array.isArray(n.toys) &&
    n.toys.length > 0 &&
    n.toys.every(
      (t) =>
        t?.id &&
        t.name &&
        t.maker &&
        t.search &&
        t.src &&
        Number.isInteger(t.count) &&
        Array.isArray(t.chew) &&
        Array.isArray(t.colors) &&
        t.colors.length &&
        t.colors.every((c) => c?.id && c.name && Array.isArray(c.hex) && c.hex.length),
    ) &&
    Array.isArray(n.picks) &&
    n.picks.every((p) => p?.text && n.toys.some((t) => t.id === p.toy))
  );
}

/** 저장된 이번 주 답(/data/now.json)을 읽는다. 3초를 넘기면 느리다고, 20초를 넘기거나 끊기면 못 받았다고 알린다 */
async function loadNow() {
  // 다른 안내가 떠 있으면 덮지 않는다
  const slow = setTimeout(() => $('#state')?.innerHTML.trim() || notice('slow'), 3000);
  const stop = new AbortController();
  const cut = setTimeout(() => stop.abort(), 20000);
  try {
    if (demo === 'slow') await new Promise((s) => setTimeout(s, 6000));
    if (demo === 'api') throw new Error('시험: API 오류');
    const r = await fetch('/data/now.json', { signal: stop.signal, cache: 'no-cache' });
    if (!r.ok) throw new Error(`응답 ${r.status}`);
    const now = await r.json();
    if (!sound(now)) throw new Error('자료 모양이 다름');
    clearNotice('slow');
    if (!now.status.ok && now.week === boot.week) notice('api', [dots(now.week)]);
    return now;
  } catch {
    clearTimeout(slow);
    notice('api', [dots(boot.now.week), demo !== 'api']);
    return boot.now;
  } finally {
    clearTimeout(slow);
    clearTimeout(cut);
  }
}

/* ── 2. 상태와 저장 ─────────────────────────────────────────────── */
const toyOf = (id) => now.toys.find((t) => t.id === id);
const colorOf = (t, id) => t.colors.find((c) => c.id === id) || t.colors[0];
const KEY = 'mureowa';
const load = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {};
  } catch {
    return {};
  }
};
const saved = tidy(load());
/** 저장값이 깨졌거나 옛것이어도 화면이 멈추지 않게 아는 것만 남긴다 */
function tidy(o) {
  const s = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');
  const ok = (k) =>
    typeof k === 'string' &&
    now.toys.some((t) => t.colors.some((c) => `${t.id}.${c.id}` === k));
  return {
    name: s(o?.name, 12),
    chew: o?.chew in CHEW ? o.chew : '',
    kg: kgOk(+o?.kg) ? String(o.kg) : '',
    floor: o?.floor in FLOORS ? o.floor : '',
    week: /^\d{4}-\d\d-\d\d$/.test(o?.week) ? o.week : '',
    box: Array.isArray(o?.box) ? [...new Set(o.box.filter(ok))] : [],
  };
}
const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...saved, week: now.week }));
    return true;
  } catch {
    return false;
  }
};
const lastWeek = saved.week;
const dogName = () => saved.name || '우리 개';

/* ── 3. 잔디밭: 톡톡 쳐서 찾고, 누르면 사람 눈 ──────────────────── */
/* 잔디밭이 없는 쪽(이름, 분류, 알아낸 것)에서도 목록과 카메라는 돌아야 한다. 그때 던지기는 첫 화면으로 간다 */
const yard = $('#yard');
const view = yard && new Yard(yard);
const S = {
  view: 'dog',
  floor: boot.floor || 'lawn',
  phase: 'fly',
  misses: 0,
  marks: [],
  x: 0.2 + Math.random() * 0.42,
  y: 0.5 + Math.random() * 0.2,
  first: null,
  turn: 0,
};
const still0 = matchMedia('(prefers-reduced-motion: reduce)').matches;
let raf = 0;
let landed = 0;
let flyFrom = 0;
const spot = () => {
  for (let i = 0; i < 30; i++) {
    const x = 0.12 + Math.random() * 0.56;
    const y = 0.44 + Math.random() * 0.28;
    if (Math.hypot(x - S.x, (y - S.y) * 1.2) > 0.2) return [x, y];
  }
  return [0.3, 0.6];
};
function paint(t = performance.now()) {
  raf = 0;
  const fly = S.phase === 'fly' ? Math.min(1, (t - flyFrom) / (still0 ? 1 : 720)) : 1;
  S.marks = S.marks.filter((m) => (m.a = 1 - (t - m.t) / 2600) > 0);
  view.draw(S.view, { ...S.look, x: S.x, y: S.y, seed: S.turn + 3 }, { fly, marks: S.marks });
  if (S.phase === 'fly' && fly >= 1) {
    S.phase = 'look';
    landed = t;
    thud();
    if (S.view === 'human') {
      done('peek');
      return S.marks.length ? ask() : undefined;
    }
    $('.hint').textContent = S.friend
      ? `${S.friend.by}의 기록은 ${S.friend.s}초`
      : '잔디를 톡톡 쳐서 찾아보세요';
    if (S.floor === 'wood')
      $('.hint').textContent = $('.hint').textContent.replace('잔디', '바닥');
  }
  if (S.nose && S.phase === 'look') view.nose(S.nose);
  if (S.phase === 'fly' || S.marks.length) ask();
}
const ask = () => {
  if (!raf) raf = requestAnimationFrame(paint);
};
function fit() {
  if (!yard) return;
  const b = yard.parentElement.getBoundingClientRect();
  if (!b.width) return;
  view.size(b.width, b.height);
  view.floor(S.floor);
  ask();
}
function throwToy(
  tid,
  cid,
  { same = false, keepFirst = false, said = null, friend = null } = {},
) {
  const t = toyOf(tid) || now.toys[0];
  const c = colorOf(t, cid);
  if (!yard) {
    location.href = `/?t=${t.id}.${c.id}&floor=${S.floor}`;
    return;
  }
  S.said = said;
  S.friend = friend;
  if (!friend && $('.one').dataset.first) $('.one').textContent = $('.one').dataset.first;
  yard.setAttribute(
    'aria-label',
    `개 눈높이의 ${FLOORS[S.floor].name}. ` +
      josa(`${t.name} ${c.name}`, '가', '이') +
      ' 떨어져 있습니다. 톡톡 치거나, 화살표로 코를 옮기고 Enter로 뭅니다.',
  );
  Object.assign(S, {
    t,
    c,
    look: { shape: t.shape, colors: c.hex },
    phase: 'fly',
    misses: 0,
    marks: [],
    turn: S.turn + 1,
  });
  if (!keepFirst) S.first = null;
  if (!same) [S.x, S.y] = spot();
  look('dog');
  $('.hint').textContent = '던졌습니다';
  document.body.dataset.phase = 'look';
  flyFrom = performance.now();
  view.floor(S.floor);
  $('#say').innerHTML = opening(t, c, said);
  ask();
}
const opening = (t, c, said) =>
  `<p class="big">${esc(t.name)} ${esc(c.name)}</p><p>` +
  (said
    ? said.color
      ? `AI가 ${esc(josa(said.told, '를', '을'))} 말한 문장에서 골랐습니다.`
      : said.told
        ? `AI가 ${esc(josa(said.told, '를', '을'))} 말한 장난감입니다. 겉이 가장 묻히는 색으로 던졌습니다.`
        : `AI는 색을 말하지 않았습니다. 이 제품에서 가장 묻히는 색으로 던졌습니다.`
    : `${dots(now.week)} 측정 주까지 AI 답 ${now.total}편 중 ${t.count}편에 등장한 장난감입니다.`) +
  '</p>' +
  sourceLine(now.week, [
    [genrankBrand(t.genrank), t.maker],
    [genrankCategory(CATEGORY), '반려동물 장난감'],
  ]);
function look(v) {
  S.view = v;
  const b = $('#eye');
  b.setAttribute('aria-pressed', v === 'human');
  b.firstElementChild.textContent =
    v === 'human' ? '강아지 눈으로 돌아가기' : '사람 눈으로 보기';
  yard.parentElement.dataset.view = v;
  $('.eyes').textContent = v === 'human' ? '사람 눈' : '강아지 눈';
  ask();
}
function done(how) {
  const ms = performance.now() - landed;
  S.phase = 'done';
  $('#paw')?.remove();
  document.body.dataset.phase = 'done';
  // 한 번 찾은 뒤로는 결과가 잔디밭에 붙고, 바닥 고르기는 그 아래에 머문다. 키보드 순서도 같다
  if (!('found' in $('.hero').dataset)) $('.hero').append($('.walk'));
  $('.hero').dataset.found = '';
  const v = verdict({ t: S.t, c: S.c, floor: S.floor, how, ms, first: S.first });
  const dogGap = gap(S.c.hex, S.floor).dog;
  $('.hint').textContent = how === 'peek' ? '여기 있었습니다' : `찾았습니다, ${secs(ms)}`;
  if (how === 'find') chomp();
  const next = dogGap < 45 && !S.first ? pickLoud() : null;
  const friend =
    S.friend && how === 'find'
      ? '<p><strong>' +
        versus(ms, S.friend) +
        '</strong></p>'
      : '';
  $('#say').innerHTML =
    `<p class="big">${esc(v.big)}</p>${duoHtml(S.t, S.c, S.floor)}` +
    `<p class="told">${esc(v.sub)}</p>${friend}<div class="go">` +
    (next
      ? `<button type="button" class="btn" data-again="${next.t.id}.${next.c.id}` +
        `">같은 자리에 ${esc(next.c.name)} 던지기</button>`
      : '') +
    `<button type="button" class="btn line" data-dare>${dareLabel()}</button></div>` +
    (next ? '' : foundLine(now) + fitAsk()) +
    (next && next.t.chew.length === 1 && next.t !== S.t
      ? '<p class="src" style="margin-top:12px">색을 견주려고 던지는 ' +
        `${esc(next.t.name)}입니다. ${CHEW[next.t.chew[0]]}` +
        '용이라 살 때는 무는 힘에 맞는 것을 고르세요.</p>'
      : '') +
    `${nearly}` +
    quoteHtml(S.said ? { ...S.t, quote: S.said } : S.t);
  S.last = { how, ms };
  if (!S.first) S.first = { name: S.c.name, ms: how === 'find' ? ms : 0 };
  else S.first = null;
  // 두 눈을 견준 칸과 다음에 누를 단추가 화면 아래에 걸리지 않게
  $(next ? '#say .go' : '.fit')?.scrollIntoView({
    behavior: still0 ? 'auto' : 'smooth',
    block: 'nearest',
  });
}
const GROUND = { lawn: '이 잔디밭', dry: '이 풀밭', wood: '이 마루', dusk: '이 공원' };
const dareLabel = () => `친구에게 ${GROUND[S.floor]} 던지기`;
/** 지금 장난감과 모양이 같고 개 눈 화면에서 가장 튀는 색. 없으면 전체에서 고른다 */
function pickLoud() {
  const chew = $('#chew')?.value || saved.chew;
  const fits = now.toys.filter((t) => !chew || t.chew.includes(chew));
  const all = (fits.length ? fits : now.toys)
    .flatMap((t) => t.colors.map((c) => ({ t, c, d: gap(c.hex, S.floor).dog })))
    .sort((a, b) => b.d - a.d);
  return (
    all.find((o) => o.t.shape === S.look.shape && o.d >= 45 && !/black/.test(o.c.id)) ||
    all.find((o) => o.t.shape === S.look.shape && o.d >= 45) ||
    all[0]
  );
}
yard?.addEventListener('pointerdown', (e) => {
  const b = yard.getBoundingClientRect();
  S.nose = null;
  paw((e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height);
});
yard?.addEventListener('keydown', (e) => {
  const step = {
    ArrowLeft: [-0.05, 0],
    ArrowRight: [0.05, 0],
    ArrowUp: [0, -0.05],
    ArrowDown: [0, 0.05],
  }[e.key];
  const n = (S.nose ||= { x: 0.5, y: 0.6 });
  if (step) {
    e.preventDefault();
    n.x = Math.min(0.96, Math.max(0.04, n.x + step[0]));
    n.y = Math.min(0.94, Math.max(HORIZON + 0.04, n.y + step[1]));
    ask();
  } else if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    paw(n.x, n.y);
  }
});
/** 앞발로 한 번 친다. x, y는 잔디밭 안의 0~1 자리 */
function paw(x, y) {
  $('#paw')?.remove(); // 칠 곳을 보여 주던 앞발 그림은 한 번 치면 거둔다
  if ((S.phase !== 'look' && S.phase !== 'done') || y < HORIZON) return;
  const b = yard.getBoundingClientRect();
  S.marks.push({ x, y, a: 1, t: performance.now(), r: (Math.random() - 0.5) * 0.9 });
  rustle();
  ask();
  if (S.phase === 'done') return;
  const reach = Math.max(30, (toyR(view.w, view.h, S.y) / view.w) * b.width * 1.5);
  const dx = (x - S.x) * b.width;
  const dy = (y - S.y) * b.height;
  if (Math.hypot(dx, dy) <= reach) return done('find');
  S.misses++;
  $('.hint').textContent =
    S.misses < 3
      ? ['거기는 풀뿐입니다', '킁킁, 다른 곳입니다'][S.misses - 1].replace(
          '풀',
          S.floor === 'wood' ? '마루' : '풀',
        )
      : S.misses < 6
        ? '킁킁, 냄새는 ' +
          (Math.abs(dx) > Math.abs(dy)
            ? dx > 0
              ? '왼쪽'
              : '오른쪽'
            : dy > 0
              ? '위쪽'
              : '아래쪽') +
          '에서 납니다'
        : '아래 단추로 사람 눈을 빌려 보세요';
}
if (yard) {
  // 짧게 누르면 바뀐 채로 있고, 길게 누르면 누르는 동안만 사람 눈
  const b = $('#eye');
  let down = 0;
  let was = '';
  const on = () => {
    down = performance.now();
    was = S.view;
    if (was === 'dog') {
      look('human');
      if (S.phase === 'look') done('peek');
    }
  };
  b.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    b.focus();
    try {
      b.setPointerCapture(e.pointerId);
    } catch {
      /* 없는 손가락 */
    }
    on();
  });
  const up = () => {
    if (!down) return;
    const long = performance.now() - down > 420;
    down = 0;
    if (was === 'human' || long) look('dog');
  }; // 길게 눌렀다 떼면 개 눈으로 돌아온다
  b.addEventListener('pointerup', up);
  b.addEventListener('pointercancel', up);
  b.addEventListener('contextmenu', (e) => e.preventDefault());
  b.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    if (!e.repeat) on();
  });
  addEventListener('keyup', (e) => {
    if (!down) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      up();
    }
  });
  b.addEventListener('click', (e) => {
    if (e.detail === 0 && performance.now() - (b.last || 0) > 400) {
      on();
      if (was === 'human') look('dog');
      down = 0;
    }
  });
  for (const k of ['pointerup', 'keydown', 'keyup'])
    b.addEventListener(k, () => {
      b.last = performance.now();
    }); // 보조기기가 보내는 누름
}

/* 소리: 손가락이 닿은 뒤에만 난다. 파일 없이 만든다 */
let ac;
const audio = () => {
  try {
    ac ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
    return ac;
  } catch {
    return null;
  }
};
function noise(len, freq, q, vol, type = 'bandpass') {
  const a = audio();
  if (!a) return;
  const n = a.createBuffer(1, a.sampleRate * len, a.sampleRate);
  const d = n.getChannelData(0);
  for (let i = 0; i < d.length; i++)
    d[i] =
      (Math.random() * 2 - 1) *
      Math.sin((Math.PI * i) / d.length) ** 0.6 *
      (0.5 + 0.5 * Math.sin(i / 260));
  const s = a.createBufferSource();
  const f = a.createBiquadFilter();
  const g = a.createGain();
  s.buffer = n;
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  g.gain.value = vol;
  s.connect(f).connect(g).connect(a.destination);
  s.start();
}
const rustle = () => {
  noise(0.16, 3400 + Math.random() * 1600, 0.8, 0.16);
  navigator.vibrate?.(9);
};
const thud = () => ac && noise(0.09, 190, 1, 0.5, 'lowpass');
function chomp() {
  const a = audio();
  navigator.vibrate?.([14, 40, 22]);
  if (!a) return;
  for (const [t, f] of [
    [0, 620],
    [0.09, 880],
  ]) {
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(f, a.currentTime + t);
    o.frequency.exponentialRampToValueAtTime(f * 1.5, a.currentTime + t + 0.09);
    g.gain.setValueAtTime(0.0001, a.currentTime + t);
    g.gain.exponentialRampToValueAtTime(0.13, a.currentTime + t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + t + 0.15);
    o.connect(g).connect(a.destination);
    o.start(a.currentTime + t);
    o.stop(a.currentTime + t + 0.17);
  }
}

/* ── 4. 색 고르기 ───────────────────────────────────────────────── */
const form = () => ({
  floor: S.floor,
  week: now.week,
  chew: $('#chew')?.value || '',
  kg: +($('#kg')?.value || 0),
  find: $('#find')?.value || '',
  box: saved.box,
  total: now.toys.length,
});
function list() {
  const L = $('#list');
  if (!L) return;
  const f = form();
  L.innerHTML = rows(
    boot.only ? now.toys.filter((t) => boot.only.includes(t.id) || f.find.trim()) : now.toys,
    f,
  );
  $$('[data-floor-name]').forEach((e) => {
    e.textContent = FLOORS[S.floor].at;
  });
}
/* 바닥을 고르는 곳은 셋이다: 잔디밭 바로 아래, 색 목록, 상자. 어디서 고르든 함께 바뀐다 */
const FLOOR_INPUTS = 'input[name=floor0],input[name=floor],input[name=floor2]';
function setFloor(k) {
  S.floor = k;
  saved.floor = k;
  $$(FLOOR_INPUTS).forEach((i) => {
    i.checked = i.value === k;
  });
  view?.floor(k);
  list();
  today();
}
document.addEventListener('change', (e) => {
  const n = e.target;
  if (n.matches(FLOOR_INPUTS)) {
    setFloor(n.value);
    const kept = S.fit && $('[data-answer]') ? S.fit : '';
    if (yard) throwToy(S.t.id, S.c.id);
    if (kept) showFit(kept);
    if (saved.box.length || saved.name) save();
  }
  if (n.id === 'chew') {
    saved.chew = n.value;
    if (saved.box.length || saved.name) save();
    list();
    weekly();
    refit();
    today();
  }
});
/* 몸무게는 넣는 동안 바로 바꾼다. 다 넣고 단추를 누르는 순간 목록이 바뀌면 누름이 사라진다 */
document.addEventListener('input', (e) => {
  const n = e.target;
  if (n.id === 'kg') {
    const bad = n.value !== '' && !kgOk(+n.value);
    $('#kg-note').textContent = bad ? '몸무게는 1kg부터 90kg까지 넣을 수 있습니다.' : '';
    saved.kg = bad ? '' : n.value;
    if (saved.box.length || saved.name) save();
    list();
    refit();
  }
});
document.addEventListener('input', (e) => {
  if (e.target.id === 'find') list();
});
const goYard = () => {
  yard?.focus({ preventScroll: true });
  $('.hero')?.scrollIntoView({ behavior: still0 ? 'auto' : 'smooth', block: 'start' });
};
/** 무는 힘, 바닥, 몸무게가 바뀌면 위의 답과 복사할 검색어도 함께 바꾼다 */
const showFit = (chew) => {
  S.fit = chew;
  $('#say').innerHTML = betterHtml(
    now.toys,
    chew,
    S.floor,
    +saved.kg || 0,
    now.week,
    saved.box,
  );
};
const refit = () => {
  if (!S.fit || !$('[data-answer]')) return;
  if (saved.chew) showFit(saved.chew);
  else {
    S.fit = '';
    $('#say').innerHTML = fitAsk();
  }
};
const say = (el, text) => {
  if (!el) return;
  el.textContent = text;
};
document.addEventListener('click', async (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if (d.again) {
    const [t, c] = d.again.split('.');
    audio();
    goYard();
    throwToy(t, c, { same: true, keepFirst: true });
  } else if (d.throw) {
    const [t, c] = d.throw.split('.');
    audio();
    goYard();
    throwToy(t, c);
  } else if (d.pick) {
    const p = now.picks[d.pick];
    const t = toyOf(p.toy);
    const c = p.color
      ? colorOf(t, p.color)
      : [...t.colors].sort((a, z) => gap(a.hex, S.floor).dog - gap(z.hex, S.floor).dog)[0];
    audio();
    goYard();
    throwToy(t.id, c.id, { said: p });
  } else if (d.fit) {
    saved.chew = d.fit;
    if ($('#chew')) {
      $('#chew').value = d.fit;
      list();
    }
    if (saved.box.length || saved.name) save();
    weekly();
    showFit(d.fit);
    $('[data-answer]')?.focus({ preventScroll: true });
  } else if (d.copy) {
    const was = (b.dataset.was ||= b.textContent);
    const ok = await copy(d.copy);
    b.textContent = ok ? `“${d.copy}” 복사함` : d.copy;
    setTimeout(() => {
      b.textContent = was;
    }, 2600);
  } else if (d.box) {
    if (!saved.box.includes(d.box)) saved.box.push(d.box);
    const ok = save();
    marks();
    if (!ok) {
      b.textContent = '저장이 막혀 있습니다';
      b.setAttribute('aria-label', '저장이 막혀 있습니다');
    }
    box();
  } else if (d.out) {
    saved.box = saved.box.filter((x) => x !== d.out);
    save();
    marks();
    box();
  } else if ('dare' in d) dare(b);
});
/** 상자 단추의 글과 이름을 실제 상자와 맞춘다 */
function marks() {
  $$('[data-box]').forEach((b) => {
    const [t, c] = b.dataset.box.split('.');
    const T = toyOf(t);
    const text = saved.box.includes(b.dataset.box) ? '상자에 있음' : '상자에 넣기';
    b.textContent = text;
    b.setAttribute('aria-label', `${T.name} ${colorOf(T, c).name} ${text}`);
  });
}
async function copy(t) {
  try {
    await navigator.clipboard.writeText(t);
    return true;
  } catch {
    const a = Object.assign(document.createElement('textarea'), { value: t });
    a.style.cssText = 'position:fixed;opacity:0';
    document.body.append(a);
    a.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      /* 복사가 막힌 브라우저 */
    }
    a.remove();
    return ok;
  }
}
/** 친구에게 던지기: 같은 바닥, 같은 장난감, 같은 자리로 열리는 주소와 두 눈의 색 차이를 보낸다 */
async function dare(b) {
  const ms = S.last?.how === 'find' ? S.last.ms : 0;
  const u = new URL('/', location.origin);
  u.search = new URLSearchParams({
    t: `${S.t.id}.${S.c.id}`,
    at: `${S.floor}.${Math.round(S.x * 100)}.${Math.round(S.y * 100)}`,
    ...(record(ms) ? { s: record(ms) } : {}),
  });
  const text = dareText(S.t, S.c, S.floor, ms);
  if (navigator.share) {
    try {
      await navigator.share({ title: '물어 와!', text, url: u.href });
      return;
    } catch (x) {
      if (x.name === 'AbortError') return;
    }
  }
  b.textContent = (await copy(`${text} ${u.href}`)) ? '링크를 복사했습니다' : u.href;
  setTimeout(() => {
    b.textContent = dareLabel();
  }, 2600);
}

/* ── 5. 빨간 속이 보이나 ─────────────────────────────────────────── */
{
  const c = $('#ring');
  if (c) {
    const R = { n: 0, view: 'dog', asked: false };
    const need = 4;
    const ring = toyOf('goughnuts-ring');
    const col = () =>
      ring.colors.find((x) => x.id === ($('input[name=ringc]:checked')?.value || 'green'));
    const draw = () => {
      const w = Math.round(c.clientWidth * Math.min(2, devicePixelRatio || 1));
      const h = Math.round(w * 0.72);
      if (!w) return;
      c.width = w;
      c.height = h;
      const x = c.getContext('2d', { willReadFrequently: true });
      x.fillStyle = '#e9e4d2';
      x.fillRect(0, 0, w, h);
      drawToy(x, 'ring', col().hex, w / 2, h * 0.5, h * 0.31, {
        core: ring.core,
        bite: Math.min(1, R.n / need) * (R.n ? 1 : 0),
      });
      if (R.view === 'dog') {
        const im = x.getImageData(0, 0, w, h);
        dogPixels(im.data);
        x.putImageData(im, 0, 0);
      }
      $('#ring-eye').textContent = R.view === 'dog' ? '강아지 눈' : '사람 눈';
    };
    const step = () => {
      const m = $('#ring-say');
      const q = $('#ring-q');
      $('#bite').hidden = R.n >= need;
      q.hidden = R.n < need || R.asked;
      m.textContent =
        R.n === 0
          ? '링을 눌러 네 번 물어뜯어 보세요.'
          : R.n < need
            ? `${R.n}번 물었습니다. 겉이 조금씩 뜯깁니다.`
            : R.asked
              ? m.textContent
              : '많이 뜯겼습니다. 지금 빨간 속이 드러났을까요?';
      draw();
    };
    const chew = () => {
      if (R.n >= need) return;
      R.n++;
      noise(0.13, 900, 1.2, 0.3);
      navigator.vibrate?.(16);
      step();
    };
    c.addEventListener('click', chew);
    $('#bite').addEventListener('click', chew);
    $('#ring-q').addEventListener('click', (e) => {
      const a = e.target.closest('[data-a]');
      if (!a) return;
      R.asked = true;
      R.view = 'human';
      const g = Math.round(
        deltaE(
          ...[col().hex[0], ring.core].map((h) => {
            const p = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
            const d = new Uint8ClampedArray([...p, 255]);
            dogPixels(d);
            return [...d.slice(0, 3)];
          }),
        ),
      );
      step();
      $('#ring-q').hidden = true;
      $('#ring-say').innerHTML =
        `<strong>드러나 있습니다.</strong> 사람 눈에는 새빨간데, 개 눈 화면에서는 ${esc(col().name)} 겉과 색 차이가 ` +
        `${g}입니다. 거둘 때를 봐 주는 것은 사람 몫입니다.`;
      $('#ring-flip').hidden = false;
    });
    $('#ring-flip').addEventListener('click', () => {
      R.view = R.view === 'dog' ? 'human' : 'dog';
      draw();
    });
    $$('input[name=ringc]').forEach((i) =>
      i.addEventListener('change', () => {
        Object.assign(R, { n: 0, view: 'dog', asked: false });
        $('#ring-flip').hidden = true;
        step();
      }),
    );
    new ResizeObserver(draw).observe(c);
    step();
  }
}

/* ── 6. 카메라로 우리 집 장난감 ─────────────────────────────────── */
{
  const c = $('#lens');
  if (c) {
    const x = c.getContext('2d', { willReadFrequently: true });
    const v = document.createElement('video');
    const C = { stream: null, want: 0, src: null, raf: 0, split: 0.5, gap: null, tick: 0 };
    v.playsInline = true;
    v.muted = true;
    const N = 480;
    c.width = c.height = N;
    const avg = (d, pts) => {
      const s = [0, 0, 0];
      let n = 0;
      for (const [px, py, r] of pts)
        for (let j = -r; j <= r; j += 2)
          for (let i = -r; i <= r; i += 2) {
            const k = ((py + j) * N + px + i) * 4;
            s[0] += d[k];
            s[1] += d[k + 1];
            s[2] += d[k + 2];
            n++;
          }
      return s.map((a) => a / n);
    };
    const frame = (src, sw, sh) => {
      const m = Math.min(sw, sh);
      x.fillStyle = '#fff';
      x.fillRect(0, 0, N, N);
      x.drawImage(src, (sw - m) / 2, (sh - m) / 2, m, m, 0, 0, N, N);
      const im = x.getImageData(0, 0, N, N);
      const d = im.data;
      const o = Math.round(N * 0.33);
      const mid = N >> 1;
      const spots = [-16, -8, 0, 8, 16].flatMap((i) =>
        [-16, -8, 0, 8, 16].map((j) => avg(d, [[mid + i, mid + j, 5]])),
      );
      const ground = avg(d, [
        [mid - o, mid, 14],
        [mid + o, mid, 14],
        [mid, mid + o, 14],
      ]);
      // 색이 여럿인 장난감은 가장 튀는 색으로 본다. 목록(vision.mjs gap)과 같은 규칙이다
      const each = spots.map((toy) => {
        const pix = new Uint8ClampedArray([...toy, 255, ...ground, 255]);
        const human = deltaE([...pix.slice(0, 3)], [...pix.slice(4, 7)]);
        dogPixels(pix);
        return { human, dog: deltaE([...pix.slice(0, 3)], [...pix.slice(4, 7)]) };
      });
      C.gap = {
        human: Math.round(Math.max(...each.map((e) => e.human))),
        dog: Math.round(Math.max(...each.map((e) => e.dog))),
      };
      const cut = Math.round(N * C.split);
      if (cut > 0) {
        const half = x.getImageData(0, 0, cut, N);
        dogPixels(half.data);
        x.putImageData(half, 0, 0);
      }
      C.clean = im;
      x.fillStyle = '#fff';
      x.fillRect(cut - 1.5, 0, 3, N);
      x.lineWidth = 3;
      x.strokeStyle = 'rgba(255,255,255,.95)';
      x.beginPath();
      x.arc(mid, mid, 26, 0, 6.3);
      x.stroke();
      x.lineWidth = 1.5;
      x.strokeStyle = 'rgba(20,18,6,.8)';
      x.beginPath();
      x.arc(mid, mid, 29, 0, 6.3);
      x.stroke();
      const told = `${C.gap.dog}.${C.gap.human}`;
      if (C.tick++ % 20 === 0 && told !== C.told && (C.told = told))
        $('#lens-say').innerHTML =
          `<strong>${level(C.gap.dog)[0]}` +
          '</strong> <span class="nb">가운데와 둘레의 색 차이,</span> <span class="nb">개 눈 화면 ' +
          `${C.gap.dog},</span> <span class="nb">사람 눈 ${C.gap.human}</span>`;
    };
    const loop = () => {
      if (!C.stream) return;
      if (v.videoWidth) frame(v, v.videoWidth, v.videoHeight);
      C.raf = requestAnimationFrame(loop);
    };
    const stop = () => {
      C.want++;
      C.stream?.getTracks().forEach((t) => t.stop());
      C.stream = null;
      cancelAnimationFrame(C.raf);
      $('#cam-on').textContent = '카메라 켜기';
      $('#cam-off').hidden = true;
    };
    const showStill = (src, w, h, name) => {
      stop();
      C.src = [src, w, h];
      C.tick = 0;
      C.name = name;
      frame(src, w, h);
    };
    const redraw = () => {
      if (!C.stream && C.src) {
        C.tick = 0;
        frame(...C.src);
      }
    };
    $('#cam-on').addEventListener('click', async () => {
      if (C.stream) {
        const s = document.createElement('canvas');
        s.width = v.videoWidth;
        s.height = v.videoHeight;
        s.getContext('2d').drawImage(v, 0, 0);
        return showStill(s, s.width, s.height, '우리 집');
      }
      clearNotice('nocam', $('#cam-state'));
      try {
        if (demo === 'nocam' || !navigator.mediaDevices?.getUserMedia)
          throw new Error('카메라 없음');
        const want = ++C.want;
        const got = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment', width: { ideal: 1280 } },
          audio: false,
        });
        if (want !== C.want || document.hidden) {
          got.getTracks().forEach((t) => t.stop());
          return;
        } // 허락을 기다리는 사이에 지나쳤으면 켜지 않는다
        C.stream = got;
        v.srcObject = C.stream;
        await v.play();
        C.name = '우리 집';
        $('#cam-on').textContent = '찍기';
        $('#cam-off').hidden = false;
        loop();
      } catch {
        stop();
        notice('nocam', null, $('#cam-state'));
      }
    });
    $('#cam-off').addEventListener('click', () => {
      stop();
      preset('a');
    });
    $('#photo').addEventListener('change', async (e) => {
      const f = e.target.files[0];
      if (!f) return;
      try {
        const b = await createImageBitmap(f);
        showStill(b, b.width, b.height, '우리 집');
        $$('[data-pre]').forEach((k) => k.setAttribute('aria-pressed', false));
        say($('#cam-note'), '사진은 이 휴대폰 안에서만 바꾸고 어디로도 보내지 않습니다.');
      } catch {
        say($('#cam-note'), '이 사진 형식은 열지 못했습니다. 다른 사진을 골라 주세요.');
      }
      e.target.value = '';
    });
    const PRE = {
      a: ['lawn', 'kong-classic', 'red'],
      b: ['lawn', 'chuckit-ultra-ball', 'orange-blue'],
      c: ['wood', 'goughnuts-ring', 'green'],
      d: ['dry', 'west-paw-hurley', 'blue'],
    };
    const preset = (k) => {
      const [f, t, id] = PRE[k];
      const T = toyOf(t);
      const s = still(N, f, { shape: T.shape, colors: colorOf(T, id).hex });
      showStill(s, N, N, `${FLOORS[f].name} 위 ${T.name}`);
      $$('[data-pre]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.pre === k));
    };
    $$('[data-pre]').forEach((b) => b.addEventListener('click', () => preset(b.dataset.pre)));
    $('#split').addEventListener('input', (e) => {
      C.split = e.target.value / 100;
      $$('.lensbox .eyes').forEach((n, i) => {
        n.hidden = i ? C.split > 0.8 : C.split < 0.2;
      });
      c.setAttribute(
        'aria-label',
        C.split > 0.97
          ? '전체가 개 눈 화면'
          : C.split < 0.03
            ? '전체가 사람 눈 화면'
            : '왼쪽은 개 눈 화면, 오른쪽은 사람 눈',
      );
      redraw();
    });
    $('#card').addEventListener('click', async () => {
      const b = $('#card');
      b.disabled = true;
      try {
        const { eyeCard } = await import('./card.mjs');
        say(
          $('#cam-note'),
          await eyeCard({
            image: C.clean,
            gap: C.gap,
            title: `${dogName()} 눈으로 본 ${C.name || '우리 집'}`,
            week: now.week,
          }),
        );
      } catch {
        say($('#cam-note'), '카드를 만들지 못했습니다. 연결을 확인하고 다시 눌러 주세요.');
      }
      b.disabled = false;
    });
    new IntersectionObserver(
      (en) => {
        if (en.at(-1).isIntersecting) {
          if (!C.src && !C.stream) preset('a');
        } else if (C.stream) {
          stop();
          preset('a');
          say($('#cam-note'), '화면에서 벗어나 카메라를 껐습니다.');
        } else C.want++;
      },
      { rootMargin: '120px' },
    ).observe(c); // 지나치면 카메라를 끈다
    addEventListener('pagehide', stop);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stop();
    });
    if (demo === 'nocam') notice('nocam', null, $('#cam-state'));
  }
}

/* ── 7. 우리 개 장난감 상자, 이번 주 기록 ───────────────────────── */
const pickWhy = (L) => {
  const n = L.filter((o) => !o.off).length;
  if (!n) return '고른 무는 힘에 맞는 장난감이 상자에 없습니다. 색만 보고 골랐습니다.';
  if (L.length < 2) return '하나 더 넣으면 어느 쪽이 튀는지 골라 드립니다.';
  if (n === L.length) return `상자에 든 ${n}개 가운데 개 눈 화면에서 가장 잘 튑니다.`;
  return n === 1
    ? '상자에서 무는 힘에 맞는 것은 이것 하나입니다.'
    : `무는 힘에 맞는 ${n}개 가운데 개 눈 화면에서 가장 잘 튑니다.`;
};
function today() {
  const b = $('#today');
  if (!b) return;
  const L = saved.box
    .map((k) => {
      const [t, c] = k.split('.');
      const T = toyOf(t);
      return (
        T && {
          k,
          T,
          c: colorOf(T, c),
          g: gap(colorOf(T, c).hex, S.floor),
          off: !!saved.chew && !T.chew.includes(saved.chew),
        }
      );
    })
    .filter(Boolean)
    .sort((a, z) => a.off - z.off || z.g.dog - a.g.dog);
  b.innerHTML = L.length
    ? `<p class="big">오늘 ${esc(FLOORS[S.floor].at)}는 ${esc(L[0].T.name)} ` +
      `${esc(L[0].c.name)}</p><p>${pickWhy(L)}</p><ul class="mine">` +
      L.map(
        (o) =>
          `<li><span>${esc(o.T.name)} ${esc(o.c.name)} ` +
          (weekChange(o.T)
            ? `<a class="src" href="${genrankBrand(o.T.genrank)}">` +
              `GenRank.com AI 답 ${weekChange(o.T)}</a>` +
              `<span class="src nb">${dots(now.week)} 측정 주</span>`
            : '') +
          '</span><span class="src">' +
          (o.off ? '무는 힘이 다름' : `${level(o.g.dog)[0]} ${o.g.dog}`) +
          `</span><button type="button" class="link" data-out="${o.k}" aria-label="` +
          `${esc(o.T.name)} ${esc(o.c.name)} 빼기">빼기</button></li>`,
      ).join('') +
      '</ul>'
    : '<p>아직 비어 있습니다. 위 목록에서 ‘상자에 넣기’를 누르면, 바닥을 바꿀 때마다 오늘 챙길 장난감을 골라 드립니다.</p>';
}
function box() {
  today();
  const n = $('#name');
  if (n && document.activeElement !== n) n.value = saved.name || '';
}
/** 첫 화면 맨 위 한 줄: 새 측정 주에 개가 보는 색을 말한 답이 나왔나, 우리 개에게 맞는 파랑·노랑이 답에 나왔나 */
const boxNews = () => {
  const ids = [...new Set(saved.box.map((k) => k.split('.')[0]))];
  const news = ids.map(toyOf).filter((t) => t && weekChange(t));
  if (!news.length) return '';
  const lines = news.map(
    (t) => `${esc(t.name)} ${weekChange(t)} ${origin(genrankBrand(t.genrank), t.maker)}`,
  );
  return `<span>상자에 담은 장난감이 나온 AI 답은 ${lines.join('. ')}.</span> `;
};
function weekly() {
  const el = $('#weekly');
  if (!el) return;
  const w = now.log.at(-1);
  const chew = $('#chew')?.value || saved.chew || '';
  const isNew = lastWeek && lastWeek < now.week;
  const fits = now.toys
    .filter(
      (t) =>
        t.now &&
        (!chew || t.chew.includes(chew)) &&
        t.colors.some((c) => /blue|yellow/.test(c.id)),
    )
    .map((t) => `${t.name} ${t.colors.find((c) => /blue|yellow/.test(c.id)).name}`);
  const news = isNew ? boxNews() : '';
  el.innerHTML =
    '<strong>' +
    (isNew ? `${esc(dogName())}, 새 측정이 나왔습니다. ` : '') +
    `${dots(now.week)} 측정 주</strong> ${news}<span>규칙으로 찾은, 개가 잘 보는 색을 설명한 답은 이번 주 ${w.dogsight}` +
    `편, 지금까지 ${now.total}편 중 ${now.dogsight}편.</span> ` +
    (!news && fits.length
      ? '<span>이번 주 AI가 부른 장난감 가운데 ' +
        (chew ? `${CHEW[chew]}에게 맞고 ` : '') +
        `파랑이나 노랑이 든 것은 ${esc(fits.join(', '))}입니다.</span> `
      : '') +
    '<a href="/found/#log">주마다 보기</a>';
}
$('#save')?.addEventListener('click', () => {
  saved.name = $('#name').value.trim().slice(0, 12);
  saved.chew = $('#chew')?.value || '';
  saved.kg = kgOk(+($('#kg')?.value || 0)) ? $('#kg').value : '';
  saved.floor = S.floor;
  say(
    $('#save-note'),
    save()
      ? `저장했습니다. 다음에 열면 ${josa(dogName(), '', '이')}의 바닥과 새 측정 소식부터 보여 드립니다.`
      : '이 브라우저는 저장이 막혀 있습니다.',
  );
  weekly();
});

/* ── 8. 시작 ────────────────────────────────────────────────────── */
if (saved.chew && $('#chew')) $('#chew').value = saved.chew;
if (saved.kg && $('#kg')) $('#kg').value = saved.kg;
{
  const p = new URLSearchParams(location.search);
  const m = (p.get('t') || '').match(/^([a-z-]+)\.([a-z-]+)$/);
  const a = (p.get('at') || '').match(/^(lawn|dry|wood|dusk)\.(\d{1,2})\.(\d{1,2})$/);
  const s =
    /^\d{1,3}(\.\d)?$/.test(p.get('s')) &&
    m &&
    a &&
    toyOf(m[1])?.colors.some((k) => k.id === m[2])
      ? Number(p.get('s'))
      : 0;
  const friend = s > 0 ? { s, by: '친구' } : null;
  if (a) S.floor = a[1];
  else if (p.get('floor') in FLOORS) S.floor = p.get('floor');
  else if (!boot.floor && saved.floor && yard) S.floor = saved.floor;
  fit();
  if (a) {
    S.x = Math.min(0.9, Math.max(0.08, a[2] / 100));
    S.y = Math.min(0.88, Math.max(0.36, a[3] / 100));
  }
  if (friend && yard) $('.one').dataset.first = $('.one').textContent;
  if (friend && yard) $('.one').textContent = `친구의 기록은 ${s}초. 같은 자리에 던졌습니다`;
  setFloor(S.floor);
  if (yard)
    throwToy(m && toyOf(m[1]) ? m[1] : boot.toy, m ? m[2] : boot.color, { same: true, friend });
  box();
  weekly();
}
if (yard) new ResizeObserver(fit).observe(yard.parentElement);
if (demo === 'empty' && $('#find')) {
  $('#find').value = '없는 장난감';
  list();
  notice('empty', '없는 장난감');
}
// 옛 판 /found/에 있던 단추. 새로 읽으면 문장이 모두 든 쪽이 온다
$('#more')?.addEventListener('click', () => location.reload());
loadNow().then((n) => {
  // 새 주가 나온 뒤 옛 HTML이 열려 있으면 한 번만 새로 읽는다. 화면의 답은 늘 이 HTML과 같은 판을 쓴다
  if (n.week > boot.week) {
    try {
      if (!sessionStorage.getItem(`mureowa-${n.week}`)) {
        sessionStorage.setItem(`mureowa-${n.week}`, '1');
        location.reload();
        return;
      }
    } catch {
      /* 저장이 막힌 브라우저 */
    }
  }
  document.documentElement.dataset.ready = '1';
});
