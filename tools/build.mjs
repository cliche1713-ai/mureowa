// data/ → dist/ 정적 사이트. 아래 표가 이 사이트의 모든 주소다.
// 한 줄이 쪽 하나이고, 쪽마다 제목(title), 설명(desc), 공유 그림(og)을 따로 정한다.
// 본문은 tools/pages/의 파일이, HTML 틀은 tools/site/layout.mjs가 만든다.
import { josa } from '../src/view.mjs';
import { FLOORS, gap } from '../src/vision.mjs';
import { brandBody } from './pages/brand.mjs';
import { categoryBody } from './pages/category.mjs';
import { floorBody } from './pages/floor.mjs';
import { foundBody } from './pages/found.mjs';
import { homeBody } from './pages/home.mjs';
import { howBody, notFoundBody } from './pages/how.mjs';
import { questionBody } from './pages/question.mjs';
import { questionListBody } from './pages/questions.mjs';
import { toyBody } from './pages/toy.mjs';
import * as D from './site/data.mjs';
import { hash, page, pages } from './site/layout.mjs';
import { writeSite } from './site/output.mjs';

const { ANSWERS, CAT, DOG_ANSWERS, QUESTIONS, WEEK, allStats, classic, lead, toys } = D;
const N = ANSWERS.length;
const TOYS = ['반려동물 장난감', `/c/${CAT}/`];

/* ── 첫 화면 / ─────────────────────────────────────────────────── */
const home = {
  url: '/',
  title: '물어 와! AI가 고른 강아지 장난감을 개 눈으로 찾기',
  desc:
    `${classic.name} ${josa(lead.name, '를', '을')} 잔디에서 개 눈에 가까운 색으로 찾아보고, ` +
    `우리 집 바닥에서 튀는 색을 고르세요. 강아지 장난감 AI 답 ${DOG_ANSWERS.length}편으로 만들었습니다.`,
  og: {
    file: 'home',
    t: classic,
    c: lead,
    floor: 'lawn',
    line: `${classic.name} ${josa(lead.name, '는', '은')} 어디 있을까요`,
  },
  boot: { toy: classic.id, color: lead.id },
  app: true,
  body: homeBody(),
};

/* ── 카테고리 /c/products-pets-toys/ ───────────────────────────── */
const category = {
  url: TOYS[1],
  crumbs: [TOYS],
  title: `반려동물 장난감 ${toys.length}종의 개 눈 색, AI가 부른 이름 ${D.brands.length}개`,
  desc:
    `장난감 ${toys.length}종의 색은 잔디에서 개 눈에 튀는 순서로, AI 답 ${N}편에 자주 나온 ` +
    `이름 ${D.brands.length}개는 많이 나온 순서로 적었습니다.`,
  og: {
    file: 'toys',
    t: toys.at(-1),
    c: toys.at(-1).colors[0],
    floor: 'lawn',
    line: '개 눈에 튀는 색부터',
  },
  boot: { toy: 'chuckit-ultra-ball', color: 'orange-blue' },
  body: categoryBody(),
};

/* ── 질문 /q/ 와 /q/<slug>/ 여섯 쪽 ────────────────────────────── */
const questionList = {
  url: '/q/',
  crumbs: [TOYS, ['질문', '/q/']],
  title: `AI에게 물은 장난감 질문 ${QUESTIONS.length}개, 색 이야기는 몇 편`,
  desc:
    `질문 ${QUESTIONS.length}개의 AI 답 ${N}편 중 색을 말한 답 ${allStats.colored}편, 규칙으로 찾은 ` +
    `개 눈 색 설명 ${allStats.sight}편. 질문마다 나눠 셌습니다. ${WEEK} 측정 주까지.`,
  og: {
    file: 'questions',
    t: classic,
    c: lead,
    floor: 'dry',
    line: `질문 ${QUESTIONS.length}개의 색 이야기`,
  },
  body: questionListBody(),
};
const question = (q) => {
  const short = q.text.replace(/ 추천해 줘$/, '').replace(/\?$/, '');
  return {
    url: `/q/${q.slug}/`,
    crumbs: [TOYS, ['질문', '/q/'], [q.text, `/q/${q.slug}/`]],
    title:
      `“${q.text}” AI 답 ${q.total}편` +
      (q.colored ? `, 색을 말한 답 ${q.colored}편` : '에는 색 이야기가 없습니다'),
    desc:
      `${short}: AI 답 ${q.total}편 중 색을 말한 답 ${q.colored}편, 규칙으로 찾은 개 눈 색 설명 ` +
      `${q.sight}편.${q.colored ? ' 문장마다 측정 주를 적었습니다.' : ' 자주 나온 이름을 적었습니다.'}`,
    og: { file: `q-${hash(q.slug)}`, t: classic, c: lead, floor: 'lawn', line: short },
    body: questionBody(q),
  };
};

/* ── 색을 확인한 제품 /b/kong-classic/ … 여섯 쪽 ───────────────── */
const toy = (t) => {
  const byGap = [...t.colors].sort((a, b) => gap(a.hex, 'lawn').dog - gap(b.hex, 'lawn').dog);
  const dull = byGap[0];
  const best = byGap.at(-1);
  const g = gap(best.hex, 'lawn');
  const url = `/b/${t.id}/`;
  return {
    url,
    crumbs: [TOYS, [t.name, url]],
    title:
      `${t.name} 색, 개 눈에는 ${josa(best.name, '가', '이')} ` +
      (t.colors.length > 1 ? '가장 튑니다' : '어떻게 보일까'),
    desc:
      `${t.name} ${best.name}의 색 차이는 잔디 위에서 개 눈 화면 ${g.dog}, 사람 눈 ${g.human}입니다. ` +
      `AI 답 ${t.count}편에 나왔고, 색은 ${t.srcKind}에서 확인했습니다.`,
    og: { file: t.id, t, c: dull, floor: 'lawn', line: `${t.name}, 개 눈에는` },
    boot: { toy: t.id, color: dull.id, only: [t.id] },
    body: toyBody(t, dull),
  };
};

/* ── 답에 자주 나온 브랜드·제품 이름 /b/kong/ … ────────────────── */
const brand = (e) => {
  const url = D.brandUrl(e.slug);
  return {
    url,
    crumbs: [TOYS, [e.name, url]],
    title: `${e.name}: GenRank.com이 AI 답 ${e.L.length}편에서 뽑은 이름`,
    desc:
      `GenRank.com이 AI 답 ${N}편 중 ${e.L.length}편에서 ${e.name} 이름을 뽑았습니다. ` +
      '어느 주에 어떤 AI가 말했는지 볼 수 있습니다.',
    og: {
      file: `n-${hash(e.slug)}`,
      t: { shape: 'ball', name: e.name },
      c: { hex: ['#1f5fc4'] },
      floor: 'lawn',
      line: e.name,
    },
    boot: { toy: D.toysOf(e.name)[0]?.id || 'kong-classic', color: '', lite: true },
    body: brandBody(e),
  };
};

/* ── 바닥 /floor/lawn/ /floor/dry/ /floor/wood/ /floor/dusk/ ───── */
const floor = ([key, f]) => {
  const all = toys
    .flatMap((t) => t.colors.map((c) => ({ t, c, d: gap(c.hex, key).dog })))
    .sort((a, b) => b.d - a.d);
  const best = all[0];
  const dull = all.at(-1);
  const url = `/floor/${key}/`;
  return {
    url,
    crumbs: [[f.name, url]],
    title: `${f.name}에서 개 눈에 튀는 장난감 색`,
    desc:
      `개 눈 화면에서 잰 ${f.name} 위 색 차이는 ${best.t.name} ${josa(best.c.name, '가', '이')} ` +
      `${best.d}로 가장 크고, ${dull.t.name} ${josa(dull.c.name, '가', '이')} ${dull.d}로 가장 작습니다.`,
    og: { file: `f-${key}`, t: dull.t, c: dull.c, floor: key, line: `${f.name}에서 튀는 색` },
    boot: { toy: dull.t.id, color: dull.c.id, floor: key },
    body: floorBody(key, dull),
  };
};

/* ── 알아낸 것 /found/, 바꾼 방법 /how/, 없는 주소 /404.html ───── */
const ring = toys.find((t) => t.core);
const found = {
  url: '/found/',
  crumbs: [['알아낸 것', '/found/']],
  title: `강아지 장난감 AI 답 ${DOG_ANSWERS.length}편, 규칙으로 찾은 개 눈 설명 ${D.sightDog}편`,
  desc:
    `AI 답 ${N}편의 색 문장을 규칙으로 나눴습니다. 단단함과 함께 말한 답 ${D.grade}편, 치우거나 바꾸는 ` +
    `일과 함께 말한 답 ${D.wear}편, 개가 잘 보는 색 ${D.sightAll}편.`,
  og: {
    file: 'found',
    t: ring,
    c: ring.colors[0],
    floor: 'wood',
    line: `답 ${DOG_ANSWERS.length}편, 규칙으로 찾은 설명 ${D.sightDog}편`,
  },
  boot: { toy: 'kong-classic', color: 'red' },
  body: foundBody(),
};
const how = {
  url: '/how/',
  crumbs: [['바꾼 방법', '/how/']],
  title: '개 눈에 가까운 색으로 바꾼 방법과 한계',
  desc:
    '개는 빨강과 초록을 가르기 어렵다고 알려져 있습니다. 사람의 적록 색각 변환식을 빌려 바꿨고, ' +
    '개의 눈을 그대로 옮긴 것은 아닙니다.',
  og: { file: 'how', t: classic, c: lead, floor: 'lawn', line: '개 눈에 가까운 색' },
  body: howBody(),
};
const notFound = {
  url: '/404.html',
  hidden: true,
  title: '물고 올 것이 없습니다',
  desc: '주소가 바뀌었거나 없는 쪽입니다. 처음으로 돌아가 잔디밭에서 장난감을 찾아보세요.',
  og: { file: 'lost', t: ring, c: ring.colors[0], floor: 'lawn', line: '여기는 풀뿐입니다' },
  body: notFoundBody(),
};

const ROUTES = [
  home,
  category,
  questionList,
  ...D.questionStats.map(question), // /q/durable-toys-dogs-chew-lot-ko/ …
  ...toys.map(toy), // /b/kong-classic/ …
  ...D.brands.map(brand), // /b/kong/ …
  ...Object.entries(FLOORS).map(floor), // /floor/lawn/ …
  found,
  how,
  notFound,
];
for (const route of ROUTES) page(route);
const images = await writeSite('dist');
console.log(
  `${pages.length}쪽, 공유 그림 ${images}장, 답 ${N}편(강아지 ${DOG_ANSWERS.length}), ` +
    `개가 보는 색 ${D.sightAll}편, 잔디 빨강 ${D.red.human}→${D.red.dog}, ` +
    `하늘색 ${D.blue.human}→${D.blue.dog}`,
);
