// GenRank.com API v2에서 답을 받아 data/genrank_toys.json에 쌓는다. 화면의 편수, 인용, 장난감은 모두 여기서 나온다.
// 사용: npm run refresh (--force 이번 주 다시, --seed 첫 주부터, --strict 실패하면 1로 끝)
import fs from 'node:fs'

const BASE = 'https://www.genrank.com/api/v2'
const STORE = 'data/genrank_toys.json'
const FROM = '2026-10-25'
/** GET /categories/products-pets-toys/questions 목록에서 고른 질문 여섯 */
export const QUESTIONS = [
	'durable-toys-dogs-chew-lot-ko',
	'pets-toys-best-rope-dental',
	'pets-toys-best-squeaky-plush',
	'pets-toys-best-interactive-electric',
	'pets-toys-best-nosework',
	'pet-toy-brands-ko'
]

/* 1. 요청: 키는 환경 변수에서만 읽고, 끊김과 429, 503은 세 번까지 다시 부른다 */
const wait = ms => new Promise(done => setTimeout(done, ms))
export async function get(path, tries = 3) {
	const key = process.env.GENRANK_API_KEY
	if (!key) throw new Error('GENRANK_API_KEY가 없음')
	for (let i = 1; ; i++) {
		const response = await fetch(BASE + path, {
			headers: {Authorization: `Bearer ${key}`},
			signal: AbortSignal.timeout(60000)
		}).catch(() => null)
		if (response?.ok) return response.json()
		const why = response ? `GenRank.com 응답 ${response.status}` : 'GenRank.com에 연결하지 못함'
		if ((response && ![429, 503].includes(response.status)) || i >= tries) throw new Error(why)
		const seconds = Number(response?.headers.get('retry-after')) || (response ? 10 : 4 * i)
		await wait(Math.min(90, seconds) * 1000)
	}
}
export async function latestWeek() {
	const {runs} = await get('/runs?language=ko&weeks=2')
	const done = runs.filter(r => r.status === 'completed' && r.scope === 'national')
	if (!done.length) throw new Error('끝난 측정이 없음')
	return done
		.map(r => r.week_start)
		.sort()
		.at(-1)
}
async function latestAnswers() {
	const slugs = encodeURIComponent(QUESTIONS.join(','))
	const {results} = await get(`/questions/results?language=ko&slugs=${slugs}`)
	if (!Array.isArray(results)) throw new Error('/questions/results 응답에 results 배열이 없음')
	return results
}
const weekAnswers = (slug, week) => get(`/questions/${slug}/results?language=ko&week=${week}`)

/* 2. 색 문장 뽑기: 규칙은 data/color_rules.json에 있고, 새로 짓는 문장은 없다 */
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'))
const {color, kinds} = read('data/color_rules.json')
const COLOR = new RegExp(color.join('|'), 'i')
const RULES = Object.entries(kinds).map(([kind, {rule}]) => [kind, new RegExp(rule.join(''), 'i')])
const clean = text =>
	text
		.replace(/\(?https?:\/\/[^\s)\]]+\)?/g, '')
		.split(/\n\s*\[1\]\s*\[/)[0]
		.replace(/\\/g, '')
		.replace(/\*\*|^#+\s*|\[\d+(?:,\s*\d+)*\]/gm, '')
const sentences = text =>
	text.split(/\n|(?<=[.!?])\s/).map(raw =>
		raw
			.replace(/^[\s\-*•>|]+|[\s|]+$/g, '')
			.replace(/\s+/g, ' ')
			.replace(/\s*\(\[[^\]]*\]\)|\s\d(?=\s*(?:$|\.$))/g, '')
			.trim()
	)
export function colorSentences(text) {
	const plain = clean(text)
	const out = sentences(plain)
		.filter(s => s.length > 5 && COLOR.test(s))
		.map(s => ({
			kind: RULES.find(([, rule]) => rule.test(s))[0],
			quote: s.length > 170 ? `${s.slice(0, 168)}…` : s
		}))
	if (out.some(c => c.kind === 'dogsight')) return out
	// 줄이 바뀌어 갈라진 문장은 이어서 한 번 더 본다
	const [[kind, dogsight]] = RULES
	const joined = sentences(plain.replace(/\s*\n(?![\s]*[-*•|#\d])\s*/g, ' '))
	const split = joined.filter(s => s.length > 8 && dogsight.test(s))
	return [...out, ...split.map(s => ({kind, quote: s.slice(0, 170)}))]
}
const sayAbout = (text, toy) =>
	sentences(clean(text))
		.filter(s => s.length > 18 && s.length < 170)
		.find(s => toy.test(s) && /[가-힣]{2,}(?:다|요|함|임)\.?$/.test(s)) || null

/* 3. 쌓기: 답 전문은 남기지 않고 색 문장과 짧은 인용, 이름만 남긴다 */
export const emptyStore = () => ({
	...{category: 'products-pets-toys', questions: {}, weeks: [], entities: {}, answers: []}
})
const usable = (r, week) =>
	r?.status === 'ok' &&
	!!r.response_text?.trim?.() &&
	typeof r.model_id === 'string' &&
	r.week_start === week
/** week의 답만 쌓는다. replace면 같은 주의 답을 새로 받은 것으로 바꾼다 */
export function ingest(store, {question, responses}, toys, {week, replace} = {}) {
	const q = question?.slug
	if (!QUESTIONS.includes(q)) return 0
	if (question.text?.trim?.())
		store.questions[q] = {text: question.text, dogOnly: /강아지/.test(question.text)}
	else if (!store.questions[q]) return 0
	if (replace) store.answers = store.answers.filter(a => !(a.q === q && a.week === week))
	let added = 0
	for (const r of responses) {
		const known = a => a.q === q && a.week === week && a.ai === r.model_id
		if (!usable(r, week) || store.answers.some(known)) continue
		const text = r.response_text
		const names = [r.entities ?? []].flat().filter(e => e?.slug && e?.name)
		for (const e of names) store.entities[e.slug] = e.name
		const told = rule => [text, ...names.map(e => e.name)].some(s => new RegExp(rule, 'i').test(s))
		const seen = toys.filter(t => told(t.match))
		const say = seen.map(t => [t.id, sayAbout(text, new RegExp(t.match, 'i'))])
		store.answers.push({
			...{q, week, ai: r.model_id},
			names: [...new Set(names.map(e => e.slug))],
			toys: seen.map(t => t.id),
			brands: [...new Set(toys.filter(t => told(t.brand)).map(t => t.maker))],
			say: Object.fromEntries(say.filter(([, sentence]) => sentence)),
			colors: colorSentences(text)
		})
		added++
	}
	store.weeks = [...new Set(store.answers.map(a => a.week))].sort()
	const by = key => (a, b) => a[key].localeCompare(b[key])
	store.answers.sort(by('ai')).sort(by('q')).sort(by('week'))
	return added
}
/** 질문이 빠졌거나 답이 모자라면 반쪽 자료를 섞지 않는다 */
const checkWhole = (results, week) =>
	QUESTIONS.map(slug => {
		const found = results.find(r => r.question?.slug === slug)
		const whole = r => usable(r, week) && r.response_text.trim().length > 80
		const ais = new Set((found?.responses || []).filter(whole).map(r => r.model_id)).size
		if (ais < 4) throw new Error(`${week} 주 답이 모자람(${slug}, AI ${ais}곳). 다음에 다시 받음`)
		return found
	})

/* 4. 저장: 다 쓴 뒤에 이름을 바꿔, 중간에 끊겨도 지난 자료가 남는다 */
const write = (file, data) => {
	fs.writeFileSync(`${file}.new`, `${JSON.stringify(data, null, 1)}\n`)
	fs.renameSync(`${file}.new`, file)
}
/** 새 측정 주가 나왔을 때만 받는다. 실패하면 지난 자료를 두고 까닭을 적어 화면이 알리게 한다 */
async function refresh({force, seed}) {
	let store = emptyStore()
	const finish = (ok, note) => {
		const week = store.weeks.at(-1) ?? null
		write('data/status.json', {checked: new Date().toISOString(), week, ok, note})
		return {ok, note, week}
	}
	try {
		const {toys} = read('data/official_toys.json')
		if (!seed) store = read(STORE)
		const done = await latestWeek()
		if (store.weeks.includes(done) && !force) return finish(true, '새 측정 없음')
		for (let t = Date.parse(FROM); seed && t < Date.parse(done); t += 7 * 864e5)
			for (const slug of QUESTIONS) {
				const week = new Date(t).toISOString().slice(0, 10)
				ingest(store, await weekAnswers(slug, week), toys, {week})
				await wait(3400) // 1분에 20번 아래로 부른다
			}
		for (const result of checkWhole(await latestAnswers(), done))
			ingest(store, result, toys, {week: done, replace: force})
		write(STORE, store)
		return finish(true, `${done} 주 추가`)
	} catch (e) {
		return finish(false, e.message)
	}
}
if (process.argv[1] === import.meta.filename) {
	const has = name => process.argv.includes(`--${name}`)
	const {ok, note, week} = await refresh({force: has('force'), seed: has('seed')})
	console.log(ok ? `${note} (${week})` : `갱신 실패: ${note}. 지난 자료를 그대로 씁니다.`)
	process.exitCode = !ok && has('strict') ? 1 : 0
}
