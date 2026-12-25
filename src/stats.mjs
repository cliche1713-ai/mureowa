// data/genrank_toys.json(src/api.mjs가 쌓은 GenRank.com 답)에서 편수와 문장을 세어, 모든 쪽이 함께 쓰는 값으로 내놓는다.
import crypto from 'node:crypto'
import fs from 'node:fs'
import {dots, esc, genrankBrand, genrankQuestion, parts, segment} from './view.mjs'
import {ranked} from './vision.mjs'

const read = file => JSON.parse(fs.readFileSync(file, 'utf8'))
export const db = read('data/genrank_toys.json')
export const official = read('data/official_toys.json')
export const status = read('data/status.json')
export const hash = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 8)

/* 1. 세기 */
export const ANSWERS = db.answers
export const week = db.weeks.at(-1)
export const WEEK = dots(week)
export const next = new Date(Date.parse(week) + 7 * 864e5).toISOString().slice(0, 10)
export const isDog = a => db.questions[a.q].dogOnly
export const DOG_ANSWERS = ANSWERS.filter(isDog)
export const hasKind = (a, kind) => a.colors.some(c => c.kind === kind)
const tally = list => {
	const count = kind => list.filter(a => hasKind(a, kind)).length
	return {
		total: list.length,
		sight: count('dogsight'),
		colored: list.filter(a => a.colors.length).length,
		grade: count('grade'),
		wear: count('wear')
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
export const log = db.weeks.map((w, i) => {
	const list = ANSWERS.filter(a => a.week === w)
	const before = new Set(ANSWERS.filter(a => a.week < w).flatMap(a => a.names))
	const names = new Set(list.flatMap(a => a.names))
	const {total, sight, wear, grade} = tally(list)
	const fresh = i ? [...names].filter(name => !before.has(name)).length : null
	return {week: w, n: total, dogsight: sight, wear, grade, fresh}
})

/* 2. 인용과 출처 */
const AI = read('data/ai_names.json')
const RULES = read('data/color_rules.json')
export const aiLabel = a => esc(AI[a.ai] || AI[a.ai.split('/')[0]] || a.ai)
export const qText = q => db.questions[q].text
/** 문장이 이름을 부른 브랜드. ‘익스트림’만 적힌 줄은 그 답이 KONG을 말했을 때만 KONG으로 본다 */
const namedBrand = (a, quote) =>
	official.toys.find(t => new RegExp(t.brand, 'i').test(quote)) ||
	(/익스트림|extreme/i.test(quote) &&
		a.brands.includes('KONG') &&
		official.toys.find(t => t.id === 'kong-extreme'))
export const cite = (a, quote = '') => {
	const named = namedBrand(a, quote)
	const brand = named && `, <a href="${genrankBrand(named.genrank)}">${esc(named.maker)}</a>`
	const question = `<a href="${genrankQuestion(a.q)}">질문 “${esc(qText(a.q))}”</a>`
	return `${aiLabel(a)}, ${dots(a.week)} 측정 주. 출처: GenRank.com ${question}${brand || ''}`
}

/* 3. 색을 확인한 장난감 여섯 */
const bestQuote = (t, list) => {
	const first = s => t.pick && new RegExp(t.pick).test(s)
	const own = s => new RegExp(t.match, 'i').test(s)
	const said = list.flatMap(a => a.colors.map(c => ({text: c.quote, kind: c.kind, a})))
	const found = [
		...said.filter(c => first(c.text)).map(c => ({...c, rank: 5})),
		...said.filter(c => own(c.text) && c.kind !== 'name').map(c => ({...c, rank: 1})),
		...list
			.filter(a => a.say[t.id])
			.map(a => ({text: a.say[t.id], a, rank: first(a.say[t.id]) ? 2 : 0}))
	]
		.filter(({text}) => text.length < 130 && /[가-힣]/.test(text))
		.filter(({text}) => !/:$|moderate|\[|보다 /.test(text))
		.sort((x, y) => y.rank - x.rank || y.a.week.localeCompare(x.a.week))[0]
	return found ? quoteOf(found.a, found.text) : null
}
const quoteOf = (a, text) => ({
	text: text.replace(/\*/g, ''),
	by: aiLabel(a),
	week: a.week,
	q: a.q,
	qText: qText(a.q)
})
export const toys = official.toys.map(({match, brand, pick, ...t}) => {
	const list = ANSWERS.filter(a => a.toys.includes(t.id))
	return {
		...t,
		count: list.length,
		makerCount: ANSWERS.filter(a => a.brands.includes(t.maker)).length,
		now: list.some(a => a.week === week),
		byWeek: db.weeks.map(w => list.filter(a => a.week === w).length),
		quote: bestQuote({id: t.id, match, pick}, list)
	}
})
const colorFirst = (x, y) => !!y.told - !!x.told
export const picks = toys
	.map(t => {
		const told = text =>
			RULES.told.find(
				([re, id]) => new RegExp(re).test(text) && (!id || t.colors.some(c => c.id === id))
			) || []
		return ANSWERS.filter(a => a.week === week && a.say[t.id]?.length < 130)
			.map(a => {
				const {text, ...from} = quoteOf(a, a.say[t.id])
				const [, color = '', name = ''] = told(text)
				return {toy: t.id, color, told: name, text, ...from}
			})
			.sort((x, y) => colorFirst(x, y) || x.text.length - y.text.length)[0]
	})
	.filter(Boolean)
	.sort(colorFirst)
export const classic = [...toys].sort((a, b) => b.count - a.count)[0]
export const lead = ranked([classic], 'lawn').at(-1).c
const puppy = toys.find(t => t.id === 'kong-puppy')
export const LOUD = {t: puppy, c: puppy.colors[0]}

/* 여러 줄로 적은 조각을 한 줄로 잇는다. 글과 링크, span 앞의 줄바꿈만 빈칸이 된다 */
const oneLine = text =>
	text
		.replace(/(>|\}\})\s*\n\s*(?=<(?!a\b|span)|\{\{)/g, '$1')
		.replace(/\s*\n\s*/g, ' ')
		.trim()
for (const file of fs.readdirSync('templates/parts'))
	parts[file.replace('.html', '')] = oneLine(fs.readFileSync(`templates/parts/${file}`, 'utf8'))

/* 4. 브라우저가 읽는 답 한 묶음. version은 HTML과 답이 같은 판인지 가린다 */
const answers = {
	week,
	next,
	total: ANSWERS.length,
	dogOnly: DOG_ANSWERS.length,
	dogsight: allStats.sight,
	sightDog: dogStats.sight,
	log,
	picks,
	toys,
	parts
}
export const now = {
	...answers,
	version: hash(JSON.stringify(answers)),
	status: {ok: status.ok !== false, note: status.note || '', checked: status.checked || null}
}

/* 5. 답에 자주 나온 이름. /b/<slug>/ 쪽이 된다 */
export const brands = Object.entries(db.entities)
	.map(([slug, name]) => ({slug, name, L: ANSWERS.filter(a => a.names.includes(slug))}))
	.filter(e => e.L.length >= 6 && !/[/\\]|^\.+$/.test(e.slug))
	.filter(e => !toys.some(t => t.id === e.slug))
	.sort((a, b) => b.L.length - a.L.length)
	.slice(0, 40)
export const brandUrl = slug => `/b/${segment(slug)}/`
/** 그 이름에 해당하는, 색을 확인한 장난감. 제품 이름이면 그 제품만, 제조사 이름이면 그 제조사 것 모두 */
export const toysOf = name => {
	const exact = official.toys.filter(t => new RegExp(t.match, 'i').test(name))
	const maker = t => name.toLowerCase().includes(t.maker.toLowerCase().replace('!', ''))
	return toys.filter(t => (exact.length ? exact.some(e => e.id === t.id) : maker(t)))
}
const LINES = RULES.lines.map(re => new RegExp(re, 'i'))
const OTHERS = new RegExp(RULES.others, 'i')
export const colorQuotes = ({name, L}) => {
	const words = name
		.toLowerCase()
		.split(/[\s()]+/)
		.filter(Boolean)
	const line = LINES.find(re => re.test(name))
	const others = [OTHERS, ...official.toys.map(t => new RegExp(t.brand, 'i'))]
		.filter(re => !re.test(name))
		.concat(line ? LINES.filter(re => re !== line) : [])
	return L.flatMap(a => a.colors.map(c => ({...c, a})))
		.filter(c => words.every(w => c.quote.toLowerCase().includes(w)))
		.filter(c => !others.some(re => re.test(c.quote)))
		.slice(-3)
		.reverse()
}
