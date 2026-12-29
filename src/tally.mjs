// 저장된 답(data/genrank_toys.json)에서 편수와 문장을 센다. 화면과 README의 모든 수가 여기서 나온다
import crypto from 'node:crypto'
import {re, read} from './api.mjs'
import {ranked, segment} from './vision.mjs'

export const [db, official, status] = ['genrank_toys', 'official_toys', 'status'].map(read)
export const {kinds: KINDS, told: TOLD, others: OTHERS, lines: LINES} = read('color_rules')
const AI = read('ai_names')
export const hash = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 8)

/* 1. 답 한 편(질문 하나 × AI 하나 × 측정 주 하나)을 한 번씩만 센다 */
const has = kind => a => a.colors.some(c => c.kind === kind)
const count = list => ({
	total: list.length, // 2026.12.27 주까지 강아지 질문 5개의 답 359편, 전체 질문 6개의 답 431편
	colored: list.filter(a => a.colors.length).length, // 색이나 시인성을 말함: 359편 중 52편
	sight: list.filter(has('dogsight')).length, // 개가 잘 보는 색을 설명: 359편 중 0편, 전체에서 1편
	grade: list.filter(has('grade')).length, // 색을 단단함과 함께 말함: 31편
	wear: list.filter(has('wear')).length // 색을 치우거나 바꾸는 일과 함께 말함: 7편
})
export const ANSWERS = db.answers
export const DOGS = ANSWERS.filter(a => db.questions[a.q].dogOnly)
export const inWeek = (list, w) => list.filter(a => a.week === w)
export const [all, dogs] = [count(ANSWERS), count(DOGS)]
export const [before, week] = db.weeks.slice(-2)
export const questions = Object.entries(db.questions)
	.map(([slug, q]) => ({slug, ...q, ...count(ANSWERS.filter(a => a.q === slug))}))
	.sort((a, b) => b.dogOnly - a.dogOnly || b.colored - a.colored)
/** 주마다 물은 AI의 수가 달라(11월 48편, 12월 36편) 편수 옆에 늘 그 주의 답 수를 적는다 */
export const byWeek = db.weeks.map(w => {
	const list = inWeek(ANSWERS, w)
	return {w, ...count(inWeek(DOGS, w)), all: list.length, allSight: list.filter(has('dogsight')).length}
})
const dry = byWeek.length - 1 - byWeek.findLastIndex(row => row.sight)

/* 2. 문장 하나에 AI, 측정 주, 질문을 붙인다 */
export const by = a => AI[a.ai] || AI[a.ai.split('/')[0]] || a.ai
const from = (a, text) => {
	const {week, q} = a
	return {text: text.replace(/\*/g, ''), by: by(a), week, q, qText: db.questions[q].text}
}
export const cite = ({kind, quote}, a) => ({...from(a, quote), kind, label: KINDS[kind].label})
export const quotes = (kind, list = DOGS) =>
	list
		.flatMap(a => a.colors.map(c => cite(c, a)))
		.filter(c => !kind || c.kind === kind)
		.reverse()

/* 3. 색을 확인한 장난감 여섯: 나온 편수와 보일 한 문장(색을 말한 한국어부터, 새 주부터) */
function tally({match, brand, pick, ...t}) {
	const hit = a => a.toys.includes(t.id)
	const list = ANSWERS.filter(hit)
	const [was, now] = [before, week].map(w => inWeek(list, w).length)
	const makers = ANSWERS.filter(a => a.brands.includes(t.maker)).length
	const [first, own] = [new RegExp(pick || '$^'), re(match)]
	const rank = ({quote: s, kind}) => (first.test(s) ? 5 : own.test(s) && kind !== 'name' ? 1 : -1)
	const best = list
		.flatMap(a => {
			const [text, colors] = [a.say[t.id], a.colors.map(c => ({a, text: c.quote, n: rank(c)}))]
			return text ? [...colors, {a, text, n: first.test(text) ? 2 : 0}] : colors
		})
		.filter(({n, text}) => n >= 0 && text.length < 130 && /[가-힣]/.test(text))
		.filter(({text}) => !/:$|moderate|\[|보다 /.test(text))
		.sort((x, y) => y.n - x.n || y.a.week.localeCompare(x.a.week))[0]
	const more = {count: list.length, dogs: DOGS.filter(hit).length, makers, was, now}
	return {...t, ...more, quote: best && from(best.a, best.text)}
}
export const toys = official.toys.map(tally)
/** 이번 주 답에서 장난감마다 가장 짧은 한 문장 */
const shortQuote = t =>
	inWeek(ANSWERS, week)
		.map(a => ({a, text: a.say[t.id]}))
		.filter(o => o.text?.length < 130)
		.map(o => {
			const fits = ([rule, id]) =>
				new RegExp(rule).test(o.text) && (!id || t.colors.some(c => c.id === id))
			const [, color = '', told = ''] = TOLD.find(fits) || []
			return {...from(o.a, o.text), toy: t.id, color, told}
		})
		.sort((x, y) => !!y.told - !!x.told || x.text.length - y.text.length)[0]
const picks = toys.map(shortQuote).filter(Boolean).sort((x, y) => !!y.told - !!x.told).slice(0, 3)
/** 첫 화면에 던지는 것: 여섯 종 가운데 전체 답에 가장 자주 나온 장난감 */
export const LEAD = ranked([[...toys].sort((a, b) => b.count - a.count)[0]], 'lawn').at(-1)

/* 4. 브라우저가 받는 자료와, GenRank.com이 답에서 뽑은 이름(/b/<slug>/) */
const {total, sight} = byWeek.at(-1)
const n = {was: byWeek.at(-2).all, now: byWeek.at(-1).all}
export const now = {week, before, n, all, dogs, track: {dogs: total, sight, dry}, picks, toys}
export const nowFile = `/data/now-${hash(JSON.stringify(now))}.json`
export const brands = Object.entries(db.entities)
	.map(([slug, name]) => ({slug, name, L: ANSWERS.filter(a => a.names.includes(slug))}))
	.map(e => ({...e, n: e.L.length, url: `/b/${segment(e.slug)}/`}))
	.filter(e => e.n >= 6 && !/[/\\]/.test(e.slug) && !toys.some(t => t.id === e.slug))
	.sort((a, b) => b.n - a.n)
	.slice(0, 40)
/** 이름이 가리키는 장난감: 제품 이름이 맞으면 그것만, 아니면 같은 제조사 것 모두 */
export function toysOf(name) {
	const exact = official.toys.filter(t => re(t.match).test(name))
	const maker = t => name.toLowerCase().includes(t.maker.toLowerCase().replace('!', ''))
	const ids = (exact.length ? exact : official.toys.filter(maker)).map(t => t.id)
	return toys.filter(t => ids.includes(t.id))
}
/** 이 이름만 부른 색 문장 */
export function quotesOf({name, L}) {
	const words = name.toLowerCase().split(/[\s()]+/).filter(Boolean)
	const brands = official.toys.map(t => t.brand)
	const other = [OTHERS, ...brands, ...LINES].map(re).filter(r => !r.test(name))
	const only = s => words.every(w => s.toLowerCase().includes(w)) && !other.some(r => r.test(s))
	const said = L.flatMap(a => a.colors.map(c => ({...cite(c, a), quote: c.quote})))
	return said.filter(c => only(c.quote)).slice(-3)
}
