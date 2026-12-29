// GenRank.com API v2의 답을 받아 data/genrank_toys.json에 쌓는다. 화면의 편수, 인용, 장난감이 여기서 나온다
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

/* 1. 요청: 키는 환경 변수에서만 읽고, 끊김과 429, 503은 세 번까지 다시 부른다 */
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
	r?.status === 'ok' &&
	r.week_start === week &&
	typeof r.model_id === 'string' &&
	r.response_text?.trim?.().length > min
/** 질문이 빠졌거나 AI가 4곳보다 적으면 반쪽 자료를 섞지 않는다 */
async function latestAnswers(week) {
	const slugs = encodeURIComponent(QUESTIONS.join(','))
	const {results} = await get(`/questions/results?language=ko&slugs=${slugs}`)
	if (!Array.isArray(results)) throw new Error('/questions/results 응답에 results 배열이 없음')
	return QUESTIONS.map(slug => {
		const found = results.find(r => r.question?.slug === slug)
		const whole = (found?.responses || []).filter(r => usable(r, week, 80))
		const ais = uniq(whole.map(r => r.model_id)).length
		if (ais < 4) throw new Error(`${week} 주 답이 모자람(${slug}, AI ${ais}곳). 다음에 다시 받음`)
		return found
	})
}

/* 2. 색 문장 뽑기: 규칙은 data/color_rules.json에 있고, 새로 짓는 문장은 없다 */
export const read = file => JSON.parse(fs.readFileSync(`data/${file}.json`, 'utf8'))
const {color, words, kinds, tidy} = read('color_rules')
export const uniq = list => [...new Set(list)]
export const re = rule => new RegExp(rule, 'i')
const COLOR = re(color.join('|'))
/** <DOG>, <COL>, <SEE>처럼 이름으로 적은 말을 words에서 찾아 넣는다 */
const spell = s => s.replace(/<([A-Z]+)>/g, (_, name) => spell(words[name]))
const RULES = Object.entries(kinds).map(([kind, {rule}]) => [kind, re(spell(rule.join('')))])
const [NAMED, NEXT] = ['<COL>', '<NEXT>'].map(name => re(spell(name)))
const scrub = (text, rules) =>
	rules.reduce((out, [rule, to = '']) => out.replace(new RegExp(rule, 'gm'), to), text)
const clean = text => scrub(scrub(text, tidy.links).split(/\n\s*\[1\]\s*\[/)[0], tidy.marks)
const sentences = text => text.split(/\n|(?<=[.!?])\s/).map(s => scrub(s, tidy.line).trim())
export function colorSentences(text) {
	const plain = clean(text)
	const out = sentences(plain)
		.filter(s => s.length > 5 && COLOR.test(s))
		.map(s => ({
			kind: RULES.find(([, rule]) => rule.test(s))[0],
			quote: s.length > 170 ? `${s.slice(0, 168)}…` : s
		}))
	if (out.some(c => c.kind === 'dogsight')) return out
	const [[kind, dogsight]] = RULES
	const joined = sentences(plain.replace(/\s*\n(?![\s]*[-*•|#\d])\s*/g, ' '))
	/* “이 공은 노란색입니다. 강아지도 쉽게 구별할 수 있어요.”처럼 두 문장에 나눠 말한 것 */
	const pairs = joined.flatMap((s, i) => (NAMED.test(s) && NEXT.test(joined[i + 1]) ? `${s} ${joined[i + 1]}` : []))
	const split = [...joined.filter(s => s.length > 8 && dogsight.test(s)), ...pairs]
	return [...out, ...split.map(s => ({kind, quote: s.slice(0, 170)}))]
}
const sayAbout = (text, toy) =>
	sentences(clean(text)).find(
		s => s.length > 18 && s.length < 170 && toy.test(s) && /[가-힣]{2,}[다요함임]\.?$/.test(s)
	)

/* 3. 쌓기: 답 전문은 남기지 않고 색 문장과 짧은 인용, 이름만 남긴다 */
const category = 'products-pets-toys'
export const emptyStore = () => ({category, questions: {}, weeks: [], entities: {}, answers: []})
export function ingest(store, {question, responses}, toys, {week, replace} = {}) {
	const {slug: q, text: asked} = question ?? {}
	if (!QUESTIONS.includes(q)) return 0
	if (asked?.trim?.()) store.questions[q] = {text: asked, dogOnly: /강아지/.test(asked)}
	else if (!store.questions[q]) return 0
	const same = a => a.q === q && a.week === week
	if (replace) store.answers = store.answers.filter(a => !same(a))
	const had = store.answers.length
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
	const added = store.answers.length - had
	store.weeks = uniq(store.answers.map(a => a.week)).sort()
	for (const k of ['ai', 'q', 'week']) store.answers.sort((a, b) => a[k].localeCompare(b[k]))
	return added
}

/* 4. 저장: 다 쓴 뒤에 이름을 바꿔, 끊겨도 지난 자료가 남는다 */
const write = (file, data) => {
	fs.writeFileSync(`data/${file}.new`, `${JSON.stringify(data, null, 1)}\n`)
	fs.renameSync(`data/${file}.new`, `data/${file}.json`)
}
/** 새 주가 나왔을 때만 받아 더한다(증분). 실패하면 지난 자료를 두고 까닭을 status.json에 적는다 */
async function refresh(force, seed) {
	let store = emptyStore()
	const finish = (ok, note) => {
		const now = {checked: new Date().toISOString(), week: store.weeks.at(-1) ?? null, ok, note}
		write('status', now)
		return now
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

/* 5. 집계: 답 한 편(질문 하나 × AI 하나 × 측정 주 하나)을 한 번씩만 센다. 화면과 README의 모든 수 */
const has = kind => a => a.colors.some(c => c.kind === kind)
export const count = list => ({
	total: list.length, // 2026.12.27 주까지 강아지 질문 5개의 답 359편, 전체 질문 6개의 답 431편
	colored: list.filter(a => a.colors.length).length, // 색이나 시인성을 말함: 359편 중 52편
	sight: list.filter(has('dogsight')).length, // 개가 잘 보는 색을 설명: 359편 중 0편, 전체에서 1편
	grade: list.filter(has('grade')).length, // 색을 단단함과 함께 말함: 31편
	wear: list.filter(has('wear')).length // 색을 치우거나 바꾸는 일과 함께 말함: 7편
})
export const inWeek = (list, w) => list.filter(a => a.week === w)
export function tally(db, official) {
	const [ANSWERS, [before, week]] = [db.answers, db.weeks.slice(-2)]
	const DOGS = ANSWERS.filter(a => db.questions[a.q].dogOnly)
	const questions = Object.entries(db.questions)
		.map(([slug, q]) => ({slug, ...q, ...count(ANSWERS.filter(a => a.q === slug))}))
		.sort((a, b) => b.dogOnly - a.dogOnly || b.colored - a.colored)
	/* 주마다 물은 AI의 수가 다르다(11월 48편, 12월 36편). 편수 옆에 늘 그 주의 답 수를 적는다 */
	const byWeek = db.weeks.map(w => {
		const {total: all, sight: allSight} = count(inWeek(ANSWERS, w))
		return {w, ...count(inWeek(DOGS, w)), all, allSight}
	})
	const toys = official.map(t => {
		const list = ANSWERS.filter(a => a.toys.includes(t.id))
		const [was, now] = [before, week].map(w => inWeek(list, w).length)
		const makers = ANSWERS.filter(a => a.brands.includes(t.maker)).length
		const dogs = list.filter(a => DOGS.includes(a)).length
		return {...t, count: list.length, dogs, makers, was, now}
	})
	/* 처음 던질 장난감: 색을 확인한 6종 중 전체 답에 가장 자주 나온 것(KONG 클래식 57편) */
	const lead = [...toys].sort((a, b) => b.count - a.count)[0]
	const both = {all: count(ANSWERS), dogs: count(DOGS)}
	return {ANSWERS, DOGS, before, week, questions, byWeek, toys, lead, ...both}
}

if (process.argv[1] === import.meta.filename) {
	const has = name => process.argv.includes(`--${name}`)
	const {ok, note, week} = await refresh(has('force'), has('seed'))
	console.log(ok ? `${note} (${week})` : `갱신 실패: ${note}. 지난 자료를 그대로 씁니다.`)
	if (!ok && has('strict')) process.exitCode = 1
}
