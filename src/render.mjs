// 쪽마다 다른 본문. 글과 틀은 templates/에 있고, 여기서는 GenRank.com 답으로 센 값만 만든다.
import fs from 'node:fs'
import {KINDS} from './extract.mjs'
import {seeded} from './scene.mjs'
import * as D from './stats.mjs'
import * as V from './view.mjs'
import {FLOORS, gap, level} from './vision.mjs'

const {ANSWERS, DOG_ANSWERS, LOUD, WEEK, allStats, dogStats, toys, week} = D
const {dots, floorChips, genrankBrand, genrankQuestion, josa} = V
export const SITE = (process.env.SITE_URL || 'https://mureowa.kms.hertalab.com').replace(/\/$/, '')
const asQuestion = q => [genrankQuestion(q.slug), `질문 “${q.text}”`]
const dogQuestions = D.questionStats.filter(q => q.dogOnly)
const COMMON = {
	site: SITE,
	repo: 'https://github.com/cliche1713-ai/mureowa',
	category: V.genrankCategory(V.CATEGORY),
	source: V.sourceLine(week, [V.ALL_TOYS]),
	week: WEEK,
	first: dots(D.db.weeks[0]),
	next: dots(D.next),
	questions: D.questionStats.length,
	dogQuestions: dogQuestions.length,
	all: ANSWERS.length,
	dogs: DOG_ANSWERS.length,
	dogSight: dogStats.sight,
	...allStats
}
const read = file => fs.readFileSync(`templates/${file}`, 'utf8')
export const fill = (file, values = {}) => V.mustache(read(file), {...COMMON, ...values})

/* 1. 여러 쪽이 함께 쓰는 구역 */
const hero = ({h1, one, t, c, floor = 'lawn', ground = '잔디밭'}) =>
	fill('hero.html', {
		h1,
		one,
		ground,
		toyIs: josa(t.name, '가', '이'),
		floors: floorChips(floor, 'floor0'),
		toy: `${t.name} ${c.name}`,
		count: t.count,
		toySource: V.toySource(t, week)
	})
const colors = ({only, floor = 'lawn'} = {}) =>
	fill('colors.html', {
		only: !!only,
		at: `${FLOORS[floor].name}에서`,
		floors: floorChips(floor),
		rows: V.rows(only ? toys.filter(t => t.id === only) : toys, {floor, week}),
		toys: toys.length
	})
const mybox = (floor = 'lawn') => fill('box.html', {floors: floorChips(floor, 'floor2')})
export const arts = []
/** 답 한 편이 풀 한 포기. 짙은 풀은 색을 말한 답, 파란 풀은 개가 보는 색을 설명한 답 */
const field = (answers, file) => {
	const cols = 34
	const r = seeded(5)
	const [width, height] = [cols * 13, Math.ceil(answers.length / cols) * 13 + 6]
	const f = n => n.toFixed(1)
	const blades = answers.map((a, i) => {
		const [x, y] = [(i % cols) * 13 + 6, Math.floor(i / cols) * 13 + 15]
		const k = (r() - 0.5) * 6
		const tint = D.hasKind(a, 'dogsight') ? '#174a96' : a.colors.length ? '#6d632d' : '#c3b77e'
		return (
			`<path d="M${x - 2.4} ${y}q${f(k * 0.4)} -6 ${f(k + 1.6)} -11` +
			`q${f(-k * 0.3 + 2.6)} 5 ${f(3.2 - k)} 11z" fill="${tint}"/>\n`
		)
	})
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">\n`
	const art = `${svg}${blades.join('')}</svg>\n`
	arts.push([file, art])
	return {width, height, art: `/art/${file}.svg?${D.hash(art)}`}
}
const quoted = c => ({quote: c.quote, kind: KINDS[c.kind], cite: D.cite(c.a, c.quote)})

/* 2. 발견: 색을 무엇과 함께 말했나 */
const questionTable = () => {
	const row = q => ({...q, sum: '', link: true, url: genrankQuestion(q.slug)})
	const sum = (text, stats) => ({...stats, text, sum: 'class="sum"', link: false})
	return fill('question-table.html', {
		weeks: D.db.weeks.length,
		rows: [
			...dogQuestions.map(row),
			sum('강아지 질문 합계', dogStats),
			...D.questionStats.filter(q => !q.dogOnly).map(row),
			sum('반려동물 장난감 전체', allStats)
		]
	})
}
const colorsOf = test => ANSWERS.filter(a => a.colors.length && test(a.colors)).length
const redWear = colorsOf(all => all.some(c => c.kind === 'wear' && /빨간|붉은/.test(c.quote)))
const nameOnly = colorsOf(all => all.every(c => c.kind === 'name'))
const LEAD = {t: D.classic, c: D.lead}
const finding = (full = false) => {
	const kindRow = ([kind, count, more = '']) => {
		const first = D.quotes(kind).slice(0, 1).map(quoted)
		for (const q of first) if (q.quote.length > 96) q.quote = `${q.quote.slice(0, 95)}…`
		return {count, label: KINDS[kind] + more, first}
	}
	return fill('finding.html', {
		full,
		dark: allStats.colored - allStats.sight,
		...field([...DOG_ANSWERS, ...ANSWERS.filter(a => !D.isDog(a))], 'answers'),
		questionTable: questionTable(),
		eyeRows: [LEAD, LOUD].map(o => V.facts(o.t, o.c)),
		classicIs: josa(LEAD.t.name, '는', '은'),
		classicCount: LEAD.t.count,
		loudIs: josa(LOUD.t.name, '는', '은'),
		loudCount: LOUD.t.count,
		kinds: [
			['grade', allStats.grade],
			['wear', allStats.wear, `. 그중 ${redWear}편이 빨간색이라고 말함`],
			['name', nameOnly, '만 있음'],
			['dogsight', allStats.sight]
		].map(kindRow),
		makers: D.official.makerSays
	})
}
export const foundBody = () => {
	const [sights, visibles, wears, grades] = ['dogsight', 'visible', 'wear', 'grade'].map(kind =>
		D.quotes(kind).map(quoted)
	)
	const blueRow = t => {
		const best = Math.max(...t.colors.map(c => gap(c.hex, 'lawn').dog))
		const blue = t.colors.find(c => /blue|yellow/.test(c.id))?.name || '없음'
		return {...V.facts(t, t.colors[0]), blue, best, level: level(best)[0]}
	}
	return fill('found.html', {
		finding: finding(true),
		...{sights, visibles, wears},
		visibleCount: visibles.length,
		grades: grades.slice(0, 4),
		moreGrades: grades.slice(4),
		moreCount: grades.length - 4,
		blueRows: [...toys].sort((a, b) => b.count - a.count).map(blueRow),
		log: [...D.log]
			.reverse()
			.map(l => ({
				...{day: dots(l.week), n: l.n, sight: l.dogsight, wear: l.wear},
				fresh: l.fresh === null ? '첫 주' : `${l.fresh}개`
			})),
		rest: ANSWERS.length - DOG_ANSWERS.length
	})
}

/* 3. 첫 화면 / : 겪고(잔디밭), 근거를 보고(발견), 고르고(색), 챙긴다(상자) */
const picks = () => {
	const toy = p => toys.find(t => t.id === p.toy)
	return fill('picks.html', {picks: D.picks.map((p, i) => V.pickHtml(p, i, toy(p)))})
}
const chew = () => {
	const ring = toys.find(t => t.core)
	return fill('chew.html', {
		asked: V.sourceLine(week, D.questionStats.filter(q => q.wear).map(asQuestion)),
		ringColors: ring.colors
			.filter(c => c.id !== 'black')
			.map(({id, name}, i) => ({id, name, checked: i ? '' : ' checked'})),
		quote: V.quoteHtml(ring)
	})
}
const index = () => {
	const all = Object.entries(D.db.questions)
	return fill('index.html', {
		questionLinks: all.map(([slug, {text}]) => ({slug, text, url: genrankQuestion(slug)})),
		toys: toys.map(t => ({id: t.id, name: t.name, url: genrankBrand(t.genrank)})),
		brands: D.brands.slice(0, 8).map(brandLink),
		brandCount: D.brands.length,
		floors: Object.entries(FLOORS).map(([key, {name}]) => ({key, name}))
	})
}
const brandLink = e => ({name: e.name, link: D.brandUrl(e.slug), url: genrankBrand(e.slug)})
export const homeBody = () =>
	[
		hero({h1: '지금 당신은 강아지입니다', one: 'AI가 고른 장난감을 물어 오세요', ...LEAD}),
		fill('weekly.html', {sightNow: D.log.at(-1).dogsight}),
		finding(),
		D.picks.length ? picks() : '',
		colors(),
		chew(),
		fill('cam.html'),
		mybox(),
		index()
	].join('')

/* 4. 질문 /q/, 카테고리 /c/, 바닥 /floor/ */
export const questionListBody = () => fill('questions.html', {table: questionTable()})
export function questionBody(q) {
	const answers = ANSWERS.filter(a => a.q === q.slug)
	const count = {}
	for (const name of answers.flatMap(a => a.names)) count[name] = (count[name] || 0) + 1
	const names = Object.entries(count).sort((a, b) => b[1] - a[1])
	const said = answers
		.flatMap(a => a.colors.map(c => ({...quoted({...c, a}), ai: D.aiLabel(a), day: dots(a.week)})))
		.reverse()
	return fill('question.html', {
		...q,
		url: genrankQuestion(q.slug),
		...field(answers, `q-${q.slug}`),
		names: names
			.slice(0, 8)
			.map(([slug, n]) => ({
				...brandLink({slug, name: D.db.entities[slug]}),
				own: D.brands.some(e => e.slug === slug),
				n
			})),
		from: V.sourceLine(week, [asQuestion(q)]),
		hasSaid: !!said.length,
		hasMore: said.length > 12,
		said: said.slice(0, 12),
		moreSaid: said.slice(12),
		moreCount: said.length - 12
	})
}
export const categoryBody = () => {
	const now = e => (e.L.some(a => a.week === week) ? '나옴' : '없음')
	const brands = D.brands.map(e => ({...brandLink(e), n: e.L.length, now: now(e)}))
	return fill('category.html', {colors: colors(), brands, index: index()})
}
export const floorBody = (floor, dull) => {
	const {name} = FLOORS[floor]
	const one = `가장 묻히는 ${dull.t.name} ${dull.c.name}부터 찾아보세요`
	const top = hero({h1: `${name}에서 튀는 색`, one, ...dull, floor, ground: name})
	return top + colors({floor}) + mybox(floor)
}

/* 5. 제품과 브랜드 /b/<slug>/ */
const record = list => {
	const days = [...D.db.weeks].reverse().map(w => {
		const those = list.filter(a => a.week === w)
		return {day: dots(w), n: those.length, ais: [...new Set(those.map(D.aiLabel))].join(', ')}
	})
	const asked = [...new Set(list.map(a => a.q))].map(q => `<a href="/q/${q}/">${D.qText(q)}</a>`)
	return fill('record.html', {days: days.filter(d => d.n), asked: asked.join(', ')})
}
export function toyBody(t, dull) {
	const brand = `. ${t.maker} 브랜드가 언급된 답은 ${t.makerCount}편`
	const one = `${WEEK} 측정 주까지 AI 답변 ${t.count}편에 등장했습니다`
	return fill('toy.html', {
		...t,
		note: t.note || '',
		hero: hero({
			h1: `${t.name}, 개 눈으로 찾기`,
			one: t.makerCount > t.count ? one + brand : one,
			...{t, c: dull}
		}),
		floors: Object.values(FLOORS).map(({name}) => ({floor: name})),
		gaps: t.colors.map(c => ({
			color: c.name,
			cells: Object.keys(FLOORS).map(f => `<td>${gap(c.hex, f).dog}</td>`)
		})),
		colors: colors({only: t.id}),
		toyObject: josa(t.name, '를', '을'),
		quote: V.quoteHtml(t),
		record: record(ANSWERS.filter(a => a.toys.includes(t.id))),
		toySource: V.toySource(t, week),
		box: mybox()
	})
}
export const brandBody = e => {
	const said = D.colorQuotes(e).map(c => ({...quoted(c), cite: D.cite(c.a)}))
	return fill('brand.html', {
		name: e.name,
		count: e.L.length,
		said,
		hasSaid: said.length > 0,
		record: record(e.L),
		from: V.sourceLine(week, [[genrankBrand(e.slug), e.name], V.ALL_TOYS]),
		kin: D.toysOf(e.name)
			.map(t => `<a href="/b/${t.id}/">${t.name}</a>`)
			.join(', '),
		cam: fill('cam.html')
	})
}

/* 6. 바꾼 방법 /how/. 휴대폰 화면 값은 tools/phone-check.cjs가 잰 것이다 */
export function howBody() {
	const checks = JSON.parse(fs.readFileSync('docs/phone-check.json', 'utf8'))
	const sum = key => checks.reduce((n, row) => n + row[key], 0)
	const only = key => [...new Set(checks.map(row => row[key]))]
	const [first, , last] = toys[3].colors
	return fill('how.html', {
		samples: [LEAD, LOUD, {t: toys[3], c: first}, {t: toys[3], c: last}].map(o =>
			V.facts(o.t, o.c)
		),
		widths: only('w').join(', '),
		paths: only('p').filter(p => !p.includes(' ')).length,
		checks: checks.length,
		...{over: sum('over'), tap: sum('tap'), small: sum('small'), cut: sum('cut') + sum('wrap')}
	})
}
