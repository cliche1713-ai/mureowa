// 저장된 자료를 읽어 세고, 화면에 보일 AI 문장과 이름을 고른다
import crypto from 'node:crypto'
import {inWeek, re, read, tally} from './api.mjs'
import {ranked} from './cam.mjs'
import {segment} from './util.mjs'

export const [db, official, status] = ['genrank_toys', 'official_toys', 'status'].map(read)
export const {kinds: KINDS, told: TOLD, others: OTHERS, lines: LINES} = read('color_rules')
const AI = read('ai_names')
export const hash = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 8)

const T = tally(db, official.toys)
export const {ANSWERS, DOGS, before, week, questions, byWeek, all, dogs} = T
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

/* 3. 장난감마다 보일 한 문장(색을 말한 한국어부터, 새 주부터) */
function best({id, match, pick}) {
	const [first, own] = [new RegExp(pick || '$^'), re(match)]
	const rank = ({quote: s, kind}) => (first.test(s) ? 5 : own.test(s) && kind !== 'name' ? 1 : -1)
	const [top] = ANSWERS.filter(a => a.toys.includes(id))
		.flatMap(a => {
			const [text, colors] = [a.say[id], a.colors.map(c => ({a, text: c.quote, n: rank(c)}))]
			return text ? [...colors, {a, text, n: first.test(text) ? 2 : 0}] : colors
		})
		.filter(({n, text}) => n >= 0 && text.length < 130 && /[가-힣]/.test(text))
		.filter(({text}) => !/:$|moderate|\[|보다 /.test(text))
		.sort((x, y) => y.n - x.n || y.a.week.localeCompare(x.a.week))
	return top && from(top.a, top.text)
}
export const toys = T.toys.map(({match, brand, pick, ...t}) => ({...t, quote: best({...t, match, pick})}))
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
/** 첫 화면에 던지는 것. 색이 여럿이면 가장 묻히는 색 */
export const LEAD = ranked([toys.find(t => t.id === T.lead.id)], 'lawn').at(-1)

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
