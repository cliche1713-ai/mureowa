// GenRank.com 응답 하나(질문 하나의 한 주)를 data/genrank_toys.json에 쌓는다. 답 전문은 남기지 않고 색 문장과 짧은 인용만 남긴다.
import { colorSentences, sayAbout } from './extract.mjs';
const AI = {
  'serpapi/google-ai-overview': 'Google AI 개요',
  'serpapi/google-ai-mode': 'Google AI 모드',
  'serpapi/naver-ai-mode': '네이버 AI탭',
  'serpapi/naver-ai-overview': '네이버 AI 브리핑',
  'serpapi/bing-copilot': '코파일럿',
};
export const aiName = (id) =>
  AI[id] ||
  (id.startsWith('openai/')
    ? 'ChatGPT'
    : id.startsWith('anthropic/')
      ? 'Claude'
      : id.startsWith('google/')
        ? 'Gemini'
        : id);
export const FROM = '2026-10-25',
  QUESTIONS = [
    'durable-toys-dogs-chew-lot-ko',
    'pets-toys-best-rope-dental',
    'pets-toys-best-squeaky-plush',
    'pets-toys-best-interactive-electric',
    'pets-toys-best-nosework',
    'pet-toy-brands-ko',
  ];
export const emptyStore = () => ({
  category: 'products-pets-toys',
  questions: {},
  weeks: [],
  entities: {},
  answers: [],
});
/** @param only 이 주의 답만 쌓는다(갱신할 때). replace면 같은 주의 답을 새로 받은 것으로 바꾼다 */
/** 쌓을 수 있는 답인가. 갱신할 때 수를 세는 기준과 같다 */
export const usable = (r, week = null) =>
  r?.status === 'ok' &&
  typeof r.response_text === 'string' &&
  r.response_text.trim().length > 0 &&
  typeof r.model_id === 'string' &&
  /^\d{4}-\d\d-\d\d$/.test(r.week_start) &&
  (!week || r.week_start === week);
export function ingest(store, d, toys, { only = null, replace = false } = {}) {
  const q = d.question?.slug;
  if (!QUESTIONS.includes(q)) return 0;
  if (typeof d.question.text === 'string' && d.question.text.trim())
    store.questions[q] = { text: d.question.text, dogOnly: /강아지/.test(d.question.text) };
  else if (!store.questions[q]) return 0;
  if (only && replace)
    store.answers = store.answers.filter((a) => !(a.q === q && a.week === only));
  let n = 0;
  for (const r of d.responses) {
    if (
      !usable(r, only) ||
      r.week_start < FROM ||
      store.answers.some((a) => a.q === q && a.week === r.week_start && a.ai === r.model_id)
    )
      continue;
    const names = (Array.isArray(r.entities) ? r.entities : []).filter(
      (e) => e?.slug && e?.name,
    );
    const say = {};
    for (const e of names) {
      store.entities[e.slug] = e.name;
    }
    const seen = toys.filter(
      (t) =>
        names.some((e) => new RegExp(t.match, 'i').test(e.name)) ||
        new RegExp(t.match, 'i').test(r.response_text),
    );
    for (const t of seen) {
      const s = sayAbout(r.response_text, new RegExp(t.match, 'i'));
      if (s) say[t.id] = s;
    }
    store.answers.push({
      q,
      week: r.week_start,
      ai: r.model_id,
      names: [...new Set(names.map((e) => e.slug))],
      toys: seen.map((t) => t.id),
      brands: [
        ...new Set(
          toys
            .filter(
              (t) =>
                names.some((e) => new RegExp(t.brand, 'i').test(e.name)) ||
                new RegExp(t.brand, 'i').test(r.response_text),
            )
            .map((t) => t.maker),
        ),
      ],
      say,
      colors: colorSentences(r.response_text),
    });
    n++;
  }
  store.weeks = [...new Set(store.answers.map((a) => a.week))].sort();
  store.answers.sort(
    (a, b) =>
      a.week.localeCompare(b.week) || a.q.localeCompare(b.q) || a.ai.localeCompare(b.ai),
  );
  return n;
}
