// GenRank.com API v2의 답을 받아 web/data/genrank_toys.json에 쌓는다. 화면의 편수, 인용, 장난감이 여기서 나온다
import fs from 'node:fs'

const BASE = 'https://www.genrank.com/api/v2'
export const QUESTIONS = [
	'durable-toys-dogs-chew-lot-ko',
	'pets-toys-best-rope-dental',
	'pets-toys-best-squeaky-plush',
	'pets-toys-best-interactive-electric',
	'pets-toys-best-nosework',
	'pet-toy-brands-ko'
]

/* 1. 요청: 키는 환경 변수에서만 읽고, 끊김과 429, 503은 세 번까지 부른다 */
const wait = seconds => new Promise(done => setTimeout(done, seconds * 1000))
export async function get(path) {
	const key = process.env.GENRANK_API_KEY
	if (!key) throw new Error('GENRANK_API_KEY가 없음')
	const headers = {Authorization: `Bearer ${key}`}
	for (let i = 1; ; i++) {
		const signal = AbortSignal.timeout(60000)
		const got = await fetch(BASE + path, {headers, signal}).catch(() => null)
		if (got?.ok) return got.json()
		if (i > 2 || (got && ![429, 503].includes(got.status)))
			throw new Error(got ? `GenRank.com 응답 ${got.status}` : 'GenRank.com에 연결하지 못함')
		await wait(Math.min(90, Number(got?.headers.get('retry-after')) || (got ? 10 : 4 * i)))
	}
}
export async function latestWeek() {
	const {runs} = await get('/runs?language=ko&weeks=2')
	const done = runs.filter(r => r.status === 'completed' && r.scope === 'national')
	if (!done.length) throw new Error('끝난 측정이 없음')
	return done.map(r => r.week_start).sort().at(-1)
}
const usable = (r, week, min = 0) =>
	r?.status === 'ok' && r.week_start === week && typeof r.model_id === 'string' &&
	r.response_text?.trim?.().length > min
/** 질문마다 AI가 4곳 이상 답했을 때만 쓴다 */
async function latestAnswers(week) {
	const {results} = await get(`/questions/results?language=ko&slugs=${QUESTIONS.join('%2C')}`)
	return QUESTIONS.map(slug => {
		const found = results?.find?.(r => r.question?.slug === slug)
		const whole = found?.responses?.filter(r => usable(r, week, 80)) ?? []
		const ais = uniq(whole.map(r => r.model_id)).length
		if (ais < 4) throw new Error(`${week} 주 답이 모자람(${slug}, AI ${ais}곳)`)
		return found
	})
}

/* 2. 색을 말한 문장만 뽑아, 색을 왜 말했는지로 나눈다. 정규식은 web/data/color_rules.json
   dogsight 개 눈에 보이는 색 “강아지는 파란색을 잘 봅니다”
   wear     마모·회수의 표시 “빨간 속이 보이면 교체”
   grade    단단함의 구분   “검은색은 더 단단한 고무”
   name     단순한 색 이름  “주황색 공” (색감 look, 눈에 띔 visible은 따로) */
export const read = file => JSON.parse(fs.readFileSync(`web/data/${file}.json`, 'utf8'))
const {color, words, kinds, tidy} = read('color_rules')
export const uniq = list => [...new Set(list)]
export const re = rule => new RegExp(rule, 'i')
const COLOR = re(color.join('|'))
const spell = s => s.replace(/<([A-Z]+)>/g, (_, name) => spell(words[name])) // <DOG> → 강아지|…
const RULES = Object.entries(kinds).map(([kind, {rule}]) => [kind, re(spell(rule.join('')))])
const [NAMED, NEXT] = ['<COL>', '<NEXT>'].map(name => re(spell(name)))
const scrub = (text, rules) =>
	rules.reduce((out, [rule, to = '']) => out.replace(new RegExp(rule, 'gm'), to), text)
const clean = s => scrub(scrub(s, tidy.links).split(/\n\s*\[1\]\s*\[/)[0], tidy.marks)
const sentences = text => text.split(/\n|(?<=[.!?])\s/).map(s => scrub(s, tidy.line).trim())
export function colorSentences(text) {
	const plain = clean(text)
	const out = sentences(plain).filter(s => s.length > 5 && COLOR.test(s)).map(s => ({
		kind: RULES.find(([, rule]) => rule.test(s))[0],
		quote: s.length > 170 ? `${s.slice(0, 168)}…` : s
	}))
	if (out.some(c => c.kind === 'dogsight')) return out
	const [[kind, dogsight]] = RULES
	const joined = sentences(plain.replace(/\s*\n(?![\s]*[-*•|#\d])\s*/g, ' '))
	/* “노란색입니다. 강아지도 쉽게 구별해요.”처럼 두 문장에 나눠 말한 것 */
	const pairs = joined.flatMap((s, i) =>
		NAMED.test(s) && NEXT.test(joined[i + 1]) ? `${s} ${joined[i + 1]}` : [])
	const split = [...joined.filter(s => s.length > 8 && dogsight.test(s)), ...pairs]
	return [...out, ...split.map(s => ({kind, quote: s.slice(0, 170)}))]
}
const sayAbout = (text, toy) => sentences(clean(text)).find(s =>
	s.length > 18 && s.length < 170 && toy.test(s) && /[가-힣]{2,}[다요함임]\.?$/.test(s))

/* 3. 쌓기: 답 전문은 버리고 색 문장, 짧은 인용, 이름만 남긴다 */
export const emptyStore = () =>
	({category: 'products-pets-toys', questions: {}, weeks: [], entities: {}, answers: []})
export function ingest(store, {question, responses}, toys, {week, replace} = {}) {
	const {slug: q, text: asked} = question ?? {}
	if (!QUESTIONS.includes(q) || !(asked?.trim?.() || store.questions[q])) return 0
	if (asked?.trim?.()) store.questions[q] = {text: asked, dogOnly: /강아지/.test(asked)}
	const same = a => a.q === q && a.week === week
	if (replace) store.answers = store.answers.filter(a => !same(a))
	const {length: had} = store.answers
	for (const r of responses) {
		const {response_text: text, entities, model_id: ai} = r ?? {}
		if (!usable(r, week) || store.answers.some(a => same(a) && a.ai === ai)) continue
		const names = [entities ?? []].flat().filter(e => e?.slug && e?.name)
		for (const e of names) store.entities[e.slug] = e.name
		const told = rule => [text, ...names.map(e => e.name)].some(s => re(rule).test(s))
		const seen = toys.filter(t => told(t.match))
		const say = seen.map(t => [t.id, sayAbout(text, re(t.match))]).filter(([, s]) => s)
		store.answers.push({
			...{q, week, ai, names: uniq(names.map(e => e.slug)), toys: seen.map(t => t.id)},
			brands: uniq(toys.filter(t => told(t.brand)).map(t => t.maker)),
			...{say: Object.fromEntries(say), colors: colorSentences(text)}
		})
	}
	store.weeks = uniq(store.answers.map(a => a.week)).sort()
	for (const k of ['ai', 'q', 'week']) store.answers.sort((a, b) => a[k].localeCompare(b[k]))
	return store.answers.length - had
}

/* 4. 저장: 다 쓴 뒤에 이름을 바꿔, 끊겨도 지난 자료가 남는다 */
const write = (name, data) => {
	const file = `web/data/${name}`
	fs.writeFileSync(`${file}.new`, `${JSON.stringify(data, null, 1)}\n`)
	fs.renameSync(`${file}.new`, `${file}.json`)
}
/** 새 주가 나왔을 때만 더한다(증분). 실패하면 까닭만 status.json에 적는다 */
async function refresh(force, seed) {
	let store = emptyStore()
	const finish = (ok, note) => {
		const [checked, week] = [new Date().toISOString(), store.weeks.at(-1) ?? null]
		write('status', {checked, week, ok, note})
		return {ok, note, week}
	}
	try {
		const {toys} = read('official_toys')
		if (!seed) store = read('genrank_toys')
		const done = await latestWeek()
		if (store.weeks.includes(done) && !force) return finish(true, '새 측정 없음')
		for (let t = Date.parse('2026-10-25'); seed && t < Date.parse(done); t += 7 * 864e5)
			for (const slug of QUESTIONS) {
				const week = new Date(t).toISOString().slice(0, 10)
				const old = await get(`/questions/${slug}/results?language=ko&week=${week}`)
				ingest(store, old, toys, {week})
				await wait(3.4)
			}
		for (const result of await latestAnswers(done))
			ingest(store, result, toys, {week: done, replace: force})
		write('genrank_toys', store)
		return finish(true, `${done} 주 추가`)
	} catch (e) {
		return finish(false, e.message)
	}
}

/* 5. 집계: 답 한 편(질문 × AI × 측정 주)을 한 번씩만 센다. 2026.12.27까지 강아지 질문의 답은
   359편, 색을 말함 52편, 단단함과 함께 31편, 교체와 함께 7편, 개 눈 설명 0편 */
const has = kind => a => a.colors.some(c => c.kind === kind)
export const count = list => {
	const n = test => list.filter(test).length
	const [sight, grade, wear] = ['dogsight', 'grade', 'wear'].map(kind => n(has(kind)))
	return {total: list.length, colored: n(a => a.colors.length), sight, grade, wear}
}
export const inWeek = (list, w) => list.filter(a => a.week === w)
export function tally({answers, weeks, questions}) {
	const dogs = answers.filter(a => questions[a.q].dogOnly)
	const byQuestion = Object.entries(questions)
		.map(([slug, q]) => ({slug, ...q, ...count(answers.filter(a => a.q === slug))}))
		.sort((a, b) => b.dogOnly - a.dogOnly || b.colored - a.colored)
	const byWeek = weeks.map(w => {
		const {total: all, sight: allSight} = count(inWeek(answers, w))
		return {w, ...count(inWeek(dogs, w)), all, allSight}
	})
	return {all: count(answers), dogs: count(dogs), DOGS: dogs, questions: byQuestion, byWeek}
}

if (process.argv[1] === import.meta.filename) {
	const has = name => process.argv.includes(`--${name}`)
	const {ok, note, week} = await refresh(has('force'), has('seed'))
	console.log(ok ? `${note} (${week})` : `갱신 실패: ${note}. 지난 자료를 씁니다.`)
	if (!ok && has('strict')) process.exitCode = 1
}
