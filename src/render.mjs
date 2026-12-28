// 첫 화면의 본문과 여러 쪽이 함께 쓰는 구역. 글과 틀은 templates/에 있고, 여기서는 GenRank.com 답으로 센 값만 넣는다.
import fs from 'node:fs'
import * as D from './stats.mjs'
import {seeded} from './toys.mjs'
import * as V from './view.mjs'
import {FLOORS} from './vision.mjs'

const {ANSWERS, DOG_ANSWERS, WEEK, allStats, dogStats, red, toys, week} = D
const {dots, floorChips, genrankBrand, genrankQuestion, josa} = V

/* 1. 틀: templates/*.html을 <!-- @이름 -->마다 나눈다. notice까지는 브라우저도 쓴다 */
const T = {}
/* 여러 줄로 적은 틀을 한 줄로 잇는다. 글과 링크, span 앞의 줄바꿈만 빈칸이 된다 */
const oneLine = text =>
	text
		.replace(/(>|\}\})\s*\n\s*(?=<(?!a\b|span)|\{\{)/g, '$1')
		.replace(/\s*\n\s*/g, ' ')
		.trim()
for (const file of ['home', 'parts']) {
	const text = fs.readFileSync(`templates/${file}.html`, 'utf8')
	for (const [, name, body] of text.matchAll(/<!-- @([\w-]+).*-->\n([\s\S]*?)(?=\n<!-- @|$)/g)) {
		T[name] = body
		if (file === 'parts' && !T.said) V.parts[name] = oneLine(body)
	}
}
export const SITE = (process.env.SITE_URL || 'https://mureowa.kms.hertalab.com').replace(/\/$/, '')
export const now = D.makeNow()
const dogQuestions = D.questionStats.filter(q => q.dogOnly)
export const COMMON = {
	...{site: SITE, repo: 'https://github.com/cliche1713-ai/mureowa', category: V.genrankCategory},
	...{source: V.sourceLine(week, [V.ALL_TOYS]), week: WEEK, from: dots(D.before)},
	...{first: dots(D.db.weeks[0]), next: dots(D.next), weeks: D.db.weeks.length},
	...{questions: D.questionStats.length, dogQuestions: dogQuestions.length},
	...{all: ANSWERS.length, dogs: DOG_ANSWERS.length, dogSight: dogStats.sight},
	...{...allStats, red: red.red, redSight: red.redSight}
}
export const fill = (name, values = {}) => V.mustache(T[name], {...COMMON, ...values})

/* 2. 여러 쪽이 함께 쓰는 구역 */
export const hero = ({h1, one, t, c, floor = 'lawn', ground = '잔디밭'}) => {
	const toy = {toy: `${t.name} ${c.name}`, count: t.count, source: V.toySource(t, week)}
	const plain = {day: WEEK, total: ANSWERS.length, said: false, color: '', told: ''}
	return fill('hero', {
		...{h1, one, ground, toyIs: josa(t.name, '가', '이'), floors: floorChips(floor, 'floor0')},
		thrown: V.part('thrown', {...toy, ...plain})
	})
}
/** 첫 HTML에는 가장 튀는 둘만 펼치고 나머지는 한 줄씩 적는다. 화면이 켜지면 모두 펼친다 */
export const colors = ({only, floor = 'lawn'} = {}) =>
	fill('colors', {
		...{only: !!only, at: `${FLOORS[floor].name}에서`, floors: floorChips(floor)},
		rows: V.rows(only ? toys.filter(t => t.id === only) : toys, {floor, week, open: 2}),
		toys: toys.length
	})
export const mybox = (floor = 'lawn') =>
	fill('box', {
		floors: floorChips(floor, 'floor2'),
		today: V.part('today', {kept: [], top: '', at: '', why: '', ...V.sample(now)})
	})
export const arts = []
/** 답 한 편이 풀 한 포기. 짙은 풀은 색을 말한 답, 파란 풀은 개가 보는 색을 설명한 답 */
export const field = (answers, file) => {
	const cols = 34
	const r = seeded(5)
	const [width, height] = [cols * 13, Math.ceil(answers.length / cols) * 13 + 6]
	const f = n => n.toFixed(1)
	const blades = answers.map((a, i) => {
		const [x, y] = [(i % cols) * 13 + 6, Math.floor(i / cols) * 13 + 15]
		const k = (r() - 0.5) * 6
		const tint = D.hasKind(a, 'dogsight') ? '#174a96' : a.colors.length ? '#6d632d' : '#c3b77e'
		const up = `M${x - 2.4} ${y}q${f(k * 0.4)} -6 ${f(k + 1.6)} -11`
		return `<path d="${up}q${f(-k * 0.3 + 2.6)} 5 ${f(3.2 - k)} 11z" fill="${tint}"/>\n`
	})
	const box = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">\n`
	const art = `${box}${blades.join('')}</svg>\n`
	arts.push([file, art])
	return {width, height, art: `/art/${file}.svg?${D.hash(art)}`}
}
const SUM = {sum: 'class="sum"', link: false}
export const questionTable = () => {
	const row = q => ({...q, sum: '', link: true, url: genrankQuestion(q.slug)})
	const rows = [
		...dogQuestions.map(row),
		{...dogStats, text: '강아지 질문 합계', ...SUM},
		...D.questionStats.filter(q => !q.dogOnly).map(row),
		{...allStats, text: '반려동물 장난감 전체', ...SUM}
	]
	return fill('question-table', {rows})
}
/** 발견: 빨간 장난감이 나온 답을 AI마다 세고, 개가 보는 색을 설명한 답과 나란히 놓는다 */
export const finding = (full = false) => {
	const out = toys.find(t => t.colors.every(c => c.id === 'red'))
	const core = toys.find(t => t.core)
	const links = [out, core].map(t => [genrankBrand(t.genrank), t.maker])
	const others = ANSWERS.filter(a => !D.isDog(a))
	return fill('finding', {
		...{full, redName: out.name, coreName: core.name, redIn: core.count},
		...{wide: D.withCore.red, wideSight: D.withCore.redSight},
		sightBy: D.byAi.filter(a => a.sight).map(a => a.ai).join(', '), // prettier-ignore
		aiRows: [...D.byAi.map(a => ({...a, sum: ''})), {...red, ...SUM}],
		redSource: V.sourceLine(week, [...links, V.ALL_TOYS]),
		dark: allStats.colored - allStats.sight,
		...field([...DOG_ANSWERS, ...others], 'answers'),
		questionTable: questionTable()
	})
}
export const brandLink = e => ({name: e.name, link: D.brandUrl(e.slug), url: genrankBrand(e.slug)})
export const index = () =>
	fill('index', {
		questionLinks: D.questionStats,
		...{toys, brands: D.brands.slice(0, 6).map(brandLink), brandCount: D.brands.length},
		floors: Object.entries(FLOORS).map(([key, {name}]) => ({key, name}))
	})

/* 이름 하나에 딸린 장난감과 색 문장 */
/** 그 이름에 해당하는, 색을 확인한 장난감. 제품 이름이면 그 제품만, 제조사 이름이면 그 제조사 것 모두 */
export const toysOf = name => {
	const exact = D.official.toys.filter(t => new RegExp(t.match, 'i').test(name))
	const maker = t => name.toLowerCase().includes(t.maker.toLowerCase().replace('!', ''))
	return toys.filter(t => (exact.length ? exact.some(e => e.id === t.id) : maker(t)))
}
const LINES = D.RULES.lines.map(re => new RegExp(re, 'i'))
const BRANDS = [D.RULES.others, ...D.official.toys.map(t => t.brand)].map(re => new RegExp(re, 'i'))
/** 이 이름만 부른 색 문장. 다른 브랜드나 같은 브랜드의 다른 제품을 함께 부른 줄은 뺀다 */
export const colorQuotes = ({name, L}) => {
	const words = name.toLowerCase().split(/[\s()]+/).filter(Boolean) // prettier-ignore
	const line = LINES.find(re => re.test(name))
	const lines = line ? LINES.filter(re => re !== line) : []
	const others = [...BRANDS.filter(re => !re.test(name)), ...lines]
	return L.flatMap(a => a.colors.map(c => ({...c, a})))
		.filter(c => words.every(w => c.quote.toLowerCase().includes(w)))
		.filter(c => !others.some(re => re.test(c.quote)))
		.slice(-3)
		.reverse()
}

/* 3. 첫 화면 /: 찾고(잔디밭), 이번 주 변화와 근거를 보고(발견), 고르고(색), 챙긴다(상자) */
export const LEAD = {t: D.classic, c: D.lead}
const chew = () => {
	const ring = toys.find(t => t.core)
	const solid = ring.colors.filter(c => c.id !== 'black')
	const ringColors = solid.map((c, i) => ({...c, checked: i ? '' : ' checked'}))
	return fill('chew', {ringColors, quote: V.quoteHtml(ring)})
}
export const homeBody = () => {
	const pick = (p, i) => V.pickHtml(p, i, toys.find(t => t.id === p.toy)) // prettier-ignore
	return [
		hero({h1: '지금 당신은 강아지입니다', one: 'AI 답에 나온 장난감을 10초 안에 물어 오세요', ...LEAD}),
		fill('week', {weekly: V.weeklyHtml(now, toys)}),
		finding(),
		D.picks.length ? fill('picks', {picks: D.picks.map(pick)}) : '',
		...[colors(), chew(), fill('cam'), mybox(), index()]
	].join('\n')
}
