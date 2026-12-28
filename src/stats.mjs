// data/genrank_toys.json(src/api.mjs가 쌓은 GenRank.com 답)에서 편수와 문장을 세어, 모든 쪽이 함께 쓰는 값으로 내놓는다.
import crypto from 'node:crypto'
import fs from 'node:fs'
import {dots, esc, genrankBrand, genrankQuestion, parts, segment} from './view.mjs'
import {ranked} from './vision.mjs'

const read = file => JSON.parse(fs.readFileSync(file, 'utf8'))
export const db = read('data/genrank_toys.json')
export const official = read('data/official_toys.json')
export const status = read('data/status.json')
export const RULES = read('data/color_rules.json')
const AI = read('data/ai_names.json')
export const hash = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 8)

/* 1. 세기 */
export const ANSWERS = db.answers
export const [before, week] = db.weeks.slice(-2)
export const WEEK = dots(week)
export const next = new Date(Date.parse(week) + 7 * 864e5).toISOString().slice(0, 10)
export const isDog = a => db.questions[a.q].dogOnly
export const DOG_ANSWERS = ANSWERS.filter(isDog)
export const hasKind = (a, kind) => a.colors.some(c => c.kind === kind)
const inWeek = (list, w) => list.filter(a => a.week === w)
const tally = list => {
	const count = kind => list.filter(a => hasKind(a, kind)).length
	const colored = list.filter(a => a.colors.length).length
	return {
		...{total: list.length, sight: count('dogsight'), colored},
		...{grade: count('grade'), wear: count('wear')}
	}
}
export const allStats = tally(ANSWERS)
export const dogStats = tally(DOG_ANSWERS)
export const questionStats = Object.entries(db.questions)
	.map(([slug, q]) => ({slug, ...q, ...tally(ANSWERS.filter(a => a.q === slug))}))
	.sort((a, b) => b.dogOnly - a.dogOnly || b.colored - a.colored)
export const quotes = kind =>
	ANSWERS.flatMap(a => a.colors.map(c => ({...c, a})))
		.filter(c => c.kind === kind)
		.reverse()
export const log = db.weeks.map(w => ({day: dots(w), ...tally(inWeek(ANSWERS, w))})).reverse()

/* 2. AI마다: 빨간 장난감(제조사 색이 빨강 하나인 것)이 나온 답과 개 눈을 설명한 답 */
export const aiLabel = a => esc(AI[a.ai] || AI[a.ai.split('/')[0]] || a.ai)
const redToy = official.toys.find(t => t.colors.every(c => c.id === 'red'))
const coreToy = official.toys.find(t => t.core)
const hasRed = a => a.toys.includes(redToy.id)
const redTally = (ai, list, test = hasRed) => {
	const reds = list.filter(test)
	const redSight = reds.filter(a => hasKind(a, 'dogsight')).length
	return {ai, ...tally(list), red: reds.length, redSight}
}
export const red = redTally('모두', ANSWERS)
/** 빨간 속이 든 링이 있는 제품까지 더한 수. 빨간 속이 없는 색의 링을 말한 답도 섞여 있어 따로 적는다 */
export const withCore = redTally('', ANSWERS, a => hasRed(a) || a.toys.includes(coreToy.id))
export const byAi = [...new Set(ANSWERS.map(aiLabel))]
	.map(ai => redTally(ai, ANSWERS.filter(a => aiLabel(a) === ai))) // prettier-ignore
	.sort((a, b) => b.red - a.red || b.total - a.total)

/* 3. 지난주와 이번 주: GenRank.com이 답에서 뽑은 이름의 편수가 얼마나 움직였나 */
const named = (slug, w) => inWeek(ANSWERS, w).filter(a => a.names.includes(slug)).length
const moves = Object.entries(db.entities)
	.map(([slug, name]) => ({slug, name, was: named(slug, before), now: named(slug, week)}))
	.sort((a, b) => b.now - b.was - (a.now - a.was) || b.now - a.now)
export const risen = moves.filter(m => m.now - m.was > 1).slice(0, 6)
export const fallen = moves.filter(m => m.was - m.now > 1).slice(-6)
export const [weekWas, weekNow] = [before, week].map(w => redTally(w, inWeek(ANSWERS, w)))

/* 4. 인용과 출처 */
export const qText = q => db.questions[q].text
/** 문장이 이름을 부른 브랜드. ‘익스트림’만 적힌 줄은 그 답이 KONG을 말했을 때만 KONG으로 본다 */
const namedBrand = (a, quote) =>
	official.toys.find(t => new RegExp(t.brand, 'i').test(quote)) ||
	(/익스트림|extreme/i.test(quote) &&
		a.brands.includes('KONG') &&
		official.toys.find(t => t.id === 'kong-extreme'))
export const cite = (a, quote = '') => {
	const t = namedBrand(a, quote)
	const brand = t ? `, <a href="${genrankBrand(t.genrank)}">${esc(t.maker)}</a>` : ''
	const question = `<a href="${genrankQuestion(a.q)}">질문 “${esc(qText(a.q))}”</a>`
	return `${aiLabel(a)}, ${dots(a.week)} 측정 주. 출처: GenRank.com ${question}${brand}`
}

/* 5. 색을 확인한 장난감 여섯 */
const quoteOf = (a, text) => ({
	...{text: text.replace(/\*/g, ''), by: aiLabel(a)},
	...{week: a.week, q: a.q, qText: qText(a.q)}
})
const bestQuote = ({id, match, pick}, list) => {
	const first = s => !!pick && new RegExp(pick).test(s)
	const own = s => new RegExp(match, 'i').test(s)
	const said = list.flatMap(a => a.colors.map(c => ({text: c.quote, kind: c.kind, a})))
	const rank = c => (first(c.text) ? 5 : own(c.text) && c.kind !== 'name' ? 1 : -1)
	const found = [
		...said.map(c => ({...c, rank: rank(c)})).filter(c => c.rank > 0),
		...list
			.filter(a => a.say[id])
			.map(a => ({text: a.say[id], a, rank: first(a.say[id]) ? 2 : 0}))
	]
		.filter(({text}) => text.length < 130 && /[가-힣]/.test(text))
		.filter(({text}) => !/:$|moderate|\[|보다 /.test(text))
		.sort((x, y) => y.rank - x.rank || y.a.week.localeCompare(x.a.week))[0]
	return found ? quoteOf(found.a, found.text) : null
}
export const toys = official.toys.map(({match, brand, pick, ...t}) => {
	const list = ANSWERS.filter(a => a.toys.includes(t.id))
	return {
		...t,
		count: list.length,
		makerCount: ANSWERS.filter(a => a.brands.includes(t.maker)).length,
		...{was: inWeek(list, before).length, now: inWeek(list, week).length},
		quote: bestQuote({id: t.id, match, pick}, list)
	}
})
const colorFirst = (x, y) => !!y.told - !!x.told
const pickOf = t => {
	const fits = text => ([re, id]) =>
		new RegExp(re).test(text) && (!id || t.colors.some(c => c.id === id)) // prettier-ignore
	return inWeek(ANSWERS, week)
		.filter(a => a.say[t.id]?.length < 130)
		.map(a => {
			const {text, ...from} = quoteOf(a, a.say[t.id])
			const [, color = '', told = ''] = RULES.told.find(fits(text)) || []
			return {toy: t.id, color, told, text, ...from}
		})
		.sort((x, y) => colorFirst(x, y) || x.text.length - y.text.length)[0]
}
export const picks = toys.map(pickOf).filter(Boolean).sort(colorFirst)
export const classic = [...toys].sort((a, b) => b.count - a.count)[0]
export const lead = ranked([classic], 'lawn').at(-1).c

/* 6. 브라우저가 읽는 답 한 묶음 /data/now.json. version은 HTML과 답이 같은 판인지 가린다 */
export const makeNow = () => {
	const {total, sight} = allStats
	const dogs = {dogOnly: dogStats.total, sightDog: dogStats.sight}
	const answers = {week, before, next, total, dogsight: sight, ...dogs, picks, toys, parts}
	const {ok, note, checked} = status
	return {...answers, version: hash(JSON.stringify(answers)), status: {ok, note, checked}}
}

/* 7. 답에 자주 나온 이름. /b/<slug>/ 쪽이 된다 */
export const brandUrl = slug => `/b/${segment(slug)}/`
export const brands = Object.entries(db.entities)
	.map(([slug, name]) => ({slug, name, L: ANSWERS.filter(a => a.names.includes(slug))}))
	.filter(e => e.L.length >= 6 && !/[/\\]|^\.+$/.test(e.slug))
	.filter(e => !toys.some(t => t.id === e.slug))
	.sort((a, b) => b.L.length - a.L.length)
	.slice(0, 40)
