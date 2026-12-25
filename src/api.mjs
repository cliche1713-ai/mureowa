// GenRank.com API v2에서 답을 받아 data/genrank_toys.json에 쌓는다. 화면의 편수, 인용, 장난감은 모두 여기서 나온다.
// 키는 GENRANK_API_KEY에서만 읽는다. 부르는 곳은 tools/refresh.mjs(매일 06:35)다.
import fs from 'node:fs'
import {colorSentences, sayAbout} from './extract.mjs'
import {CATEGORY} from './view.mjs'

const BASE = 'https://www.genrank.com/api/v2'
const STORE = 'data/genrank_toys.json'
export const FROM = '2026-10-25'
/** GET /categories/{key}/questions 목록에서 고른 질문 여섯 */
export const QUESTIONS = [
	'durable-toys-dogs-chew-lot-ko',
	'pets-toys-best-rope-dental',
	'pets-toys-best-squeaky-plush',
	'pets-toys-best-interactive-electric',
	'pets-toys-best-nosework',
	'pet-toy-brands-ko'
]

/* 1. 요청 */
const wait = ms => new Promise(done => setTimeout(done, ms))
/** GET 하나. 끊김과 429, 503은 세 번까지 다시 부른다 */
export async function get(path, tries = 3) {
	const key = process.env.GENRANK_API_KEY
	if (!key) throw new Error('GENRANK_API_KEY가 없음')
	for (let i = 1; ; i++) {
		const response = await fetch(BASE + path, {
			headers: {Authorization: `Bearer ${key}`},
			signal: AbortSignal.timeout(60000)
		}).catch(() => null)
		if (response?.ok) return response.json()
		const busy = !response || [429, 503].includes(response.status)
		if (!busy || i >= tries)
			throw new Error(
				response ? `GenRank.com 응답 ${response.status}` : 'GenRank.com에 연결하지 못함'
			)
		const seconds = Number(response?.headers.get('retry-after')) || (response ? 10 : 4 * i)
		await wait(Math.min(90, seconds) * 1000)
	}
}
const segment = encodeURIComponent
export async function latestWeek() {
	const {runs} = await get('/runs?language=ko&weeks=2')
	const done = runs.filter(r => r.status === 'completed' && r.scope === 'national')
	if (!done.length) throw new Error('끝난 측정이 없음')
	return done
		.map(r => r.week_start)
		.sort()
		.at(-1)
}
export async function latestAnswers(slugs) {
	const {results} = await get(`/questions/results?language=ko&slugs=${segment(slugs.join(','))}`)
	if (!Array.isArray(results)) throw new Error('/questions/results 응답에 results 배열이 없음')
	return results
}
export const weekAnswers = (slug, week) =>
	get(`/questions/${segment(slug)}/results?language=ko&week=${week}`)
export const categoryQuestions = (key = CATEGORY) =>
	get(`/categories/${segment(key)}/questions?language=ko&limit=200`)

/* 2. 쌓기: 답 전문은 남기지 않고 색 문장과 짧은 인용, 이름만 남긴다 */
export const emptyStore = () => ({
	category: CATEGORY,
	questions: {},
	weeks: [],
	entities: {},
	answers: []
})
export const usable = (r, week = null) =>
	r?.status === 'ok' &&
	!!r.response_text?.trim?.() &&
	typeof r.model_id === 'string' &&
	/^\d{4}-\d\d-\d\d$/.test(r.week_start) &&
	(!week || r.week_start === week)
/** @param only 이 주의 답만 쌓는다. replace면 같은 주의 답을 새로 받은 것으로 바꾼다 */
export function ingest(store, {question, responses}, toys, {only = null, replace} = {}) {
	const q = question?.slug
	if (!QUESTIONS.includes(q)) return 0
	if (typeof question.text === 'string' && question.text.trim())
		store.questions[q] = {text: question.text, dogOnly: /강아지/.test(question.text)}
	else if (!store.questions[q]) return 0
	if (only && replace) store.answers = store.answers.filter(a => !(a.q === q && a.week === only))
	let added = 0
	for (const r of responses) {
		const known = a => a.q === q && a.week === r.week_start && a.ai === r.model_id
		if (!usable(r, only) || r.week_start < FROM || store.answers.some(known)) continue
		const text = r.response_text
		const names = [r.entities ?? []].flat().filter(e => e?.slug && e?.name)
		for (const e of names) store.entities[e.slug] = e.name
		const told = rule => {
			const re = new RegExp(rule, 'i')
			return re.test(text) || names.some(e => re.test(e.name))
		}
		const seen = toys.filter(t => told(t.match))
		const say = seen.map(t => [t.id, sayAbout(text, new RegExp(t.match, 'i'))])
		store.answers.push({
			q,
			week: r.week_start,
			ai: r.model_id,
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
function checkWhole(results, week) {
	return QUESTIONS.map(slug => {
		const found = results.find(r => r.question?.slug === slug)
		const whole = r => usable(r, week) && r.response_text.trim().length > 80
		const ais = new Set((found?.responses || []).filter(whole).map(r => r.model_id)).size
		if (ais < 4)
			throw new Error(`${week} 주 답이 모자람(${slug}, AI ${ais}곳). 다음 확인 때 다시 받음`)
		return found
	})
}

/* 3. 저장: 다 쓴 뒤에 이름을 바꿔, 중간에 끊겨도 지난 자료가 남는다 */
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'))
const write = (file, data) => {
	fs.writeFileSync(`${file}.new`, `${JSON.stringify(data, null, 1)}\n`)
	fs.renameSync(`${file}.new`, file)
}
/** 새 측정 주가 나왔을 때만 받는다. 실패하면 지난 자료를 두고 까닭을 적어 화면이 알리게 한다 */
export async function refresh({force = false, seed = false} = {}) {
	let store = emptyStore()
	const finish = (ok, note) => {
		const week = store?.weeks?.at(-1) ?? null
		write('data/status.json', {checked: new Date().toISOString(), week, ok, note})
		return {ok, note, week}
	}
	try {
		const {toys} = read('data/official_toys.json')
		if (!seed) store = read(STORE)
		const done = await latestWeek()
		if (store.weeks.includes(done) && !force) return finish(true, '새 측정 없음')
		if (seed)
			for (let day = Date.parse(FROM); day < Date.parse(done); day += 7 * 864e5)
				for (const slug of QUESTIONS) {
					const week = new Date(day).toISOString().slice(0, 10)
					ingest(store, await weekAnswers(slug, week), toys, {only: week})
					await wait(3400) // 1분에 20번 아래로 부른다
				}
		for (const result of checkWhole(await latestAnswers(QUESTIONS), done))
			ingest(store, result, toys, {only: done, replace: force})
		if (!store.weeks.includes(done)) throw new Error(`${done} 주 답을 쌓지 못함`)
		write(STORE, store)
		return finish(true, `${done} 주 추가`)
	} catch (e) {
		return finish(false, e.message)
	}
}
