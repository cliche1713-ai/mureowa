// 따로 열리는 쪽의 본문: /q/ 질문, /c/ 카테고리, /floor/ 바닥, /b/ 제품과 브랜드, /found/, /how/
import fs from 'node:fs'
import * as R from './render.mjs'
import * as D from './stats.mjs'
import * as V from './view.mjs'
import {FLOORS, gap, ranked} from './vision.mjs'

const {ANSWERS, DOG_ANSWERS, WEEK, RULES, toys, week} = D
const {dots, esc, genrankBrand, genrankQuestion, josa} = V
const {fill} = R

/* 1. docs/<이름>.md의 글. ## 하나가 구역 하나다 */
const inline = s =>
	s
		.replace(/!\[([^\]]*)\]\((\S+)\)/g, '<img src="/$2" loading="lazy" alt="$1">')
		.replace(/\[([^\]]+)\]\((\S+)\)/g, '<a href="$2">$1</a>')
		.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
const block = text => {
	if (/^(<|\{\{\{)/.test(text)) return text
	const [, mark, title] = text.match(/^(#+) (.*)$/) || []
	if (mark) return `<h${mark.length}>${title}</h${mark.length}>`
	if (!text.startsWith('- ')) return `<p>${inline(text)}</p>`
	return `<ul class="log">${text.replace(/^- (.*)$/gm, (_, s) => `<li>${inline(s)}</li>`)}</ul>`
}
const article = (name, values) => {
	const blocks = fs.readFileSync(`docs/${name}.md`, 'utf8').trim().split(/\n{2,}/)
	const html = blocks.map(block).join('\n').replace(/<!--.*?-->/g, '')
	const parts = html.split(/(?=<h2)/).map(part => `<section class="wrap how">${part}</section>`)
	return V.mustache(parts.join('\n'), {...R.COMMON, ...values})
}

/* 2. 표와 문장 목록 */
const table = (heads, rows) =>
	fill('table', {
		heads: heads.map(head => ({head})),
		rows: rows.map(cells => ({cells: cells.map(cell => ({cell: String(cell)}))}))
	})
const origin = (url, name) => `<a class="src" href="${url}">GenRank.com ${esc(name)}</a>`
const link = e => `<a href="${D.brandUrl(e.slug)}">${esc(e.name)}</a>`
const own = slug => D.brands.some(e => e.slug === slug)
const nameCell = e => `${own(e.slug) ? link(e) : esc(e.name)} ${origin(genrankBrand(e.slug), '원문')}`
const quoted = (c, kind = '') => ({quote: c.quote, kind, cite: D.cite(c.a, c.quote)})
const said = (all, cut = all.length) => {
	const [list, rest] = [all.slice(0, cut), all.slice(cut)]
	return fill('said', {list, rest, more: rest.length > 0, moreCount: rest.length})
}
const labelOf = c => RULES.kinds[c.kind].label

/* 3. 질문, 카테고리, 바닥 */
export const questionListBody = () => fill('questions', {table: R.questionTable()})
export function questionBody(q) {
	const answers = ANSWERS.filter(a => a.q === q.slug)
	const count = {}
	for (const slug of answers.flatMap(a => a.names)) count[slug] = (count[slug] || 0) + 1
	const names = Object.entries(count).sort((a, b) => b[1] - a[1])
	const cell = slug => nameCell({slug, name: D.db.entities[slug]})
	const top = names.slice(0, 8).map(([slug, n]) => [cell(slug), `${n}편`])
	const lines = answers.flatMap(a => a.colors.map(c => quoted({...c, a}, labelOf(c)))).reverse()
	return fill('question', {
		...{...q, ...R.field(answers, `q-${q.slug}`), names: table(['이름', '답'], top)},
		from: V.sourceLine(week, [[genrankQuestion(q.slug), `질문 “${q.text}”`]]),
		said: said(lines, 12)
	})
}
export const categoryBody = () => {
	const now = e => (e.L.some(a => a.week === week) ? '나옴' : '없음')
	const rows = D.brands.map(e => [nameCell(e), `${e.L.length}편`, now(e)])
	return fill('category', {
		...{colors: R.colors(), names: table(['이름', '답', `${WEEK} 측정 주`], rows), index: R.index()}
	})
}
export const floorBody = (floor, dull) => {
	const {name} = FLOORS[floor]
	const one = `가장 묻히는 ${dull.t.name} ${dull.c.name}부터 찾아보세요`
	const top = R.hero({h1: `${name}에서 튀는 색`, one, ...dull, floor, ground: name})
	return top + R.colors({floor}) + R.mybox(floor)
}

/* 4. 제품과 브랜드 */
const record = list => {
	const days = [...D.db.weeks].reverse().map(w => [w, list.filter(a => a.week === w)])
	const ais = those => [...new Set(those.map(D.aiLabel))].join(', ')
	const rows = days.filter(([, l]) => l.length).map(([w, l]) => [dots(w), `${l.length}편`, ais(l)])
	const asked = [...new Set(list.map(a => a.q))].map(q => `<a href="/q/${q}/">${D.qText(q)}</a>`)
	const from = `<p class="src gap">나온 질문: ${asked.join(', ')}</p>`
	return table(['측정 주', '답', '말한 AI'], rows) + from
}
export function toyBody(t, dull) {
	const one = `${WEEK} 측정 주까지 AI 답변 ${t.count}편에 등장했습니다`
	const brand = t.makerCount > t.count ? `. ${t.maker} 브랜드가 언급된 답은 ${t.makerCount}편` : ''
	const gaps = t.colors.map(c => [c.name, ...Object.keys(FLOORS).map(f => gap(c.hex, f).dog)])
	return fill('toy', {
		...{...t, note: t.note || '', toyObject: josa(t.name, '를', '을')},
		hero: R.hero({h1: `${t.name}, 개 눈으로 찾기`, one: one + brand, t, c: dull}),
		gaps: table(['색', ...Object.values(FLOORS).map(f => f.name)], gaps),
		...{colors: R.colors({only: t.id}), quote: V.quoteHtml(t), box: R.mybox()},
		record: record(ANSWERS.filter(a => a.toys.includes(t.id))),
		toySource: V.toySource(t, week)
	})
}
export const brandBody = e => {
	const lines = R.colorQuotes(e).map(c => ({...quoted(c, labelOf(c)), cite: D.cite(c.a)}))
	const kin = R.toysOf(e.name).map(t => `<a href="/b/${t.id}/">${t.name}</a>`)
	return fill('brand', {
		...{name: e.name, count: e.L.length, said: said(lines), hasSaid: lines.length > 0},
		...{record: record(e.L), kin: kin.join(', '), cam: fill('cam')},
		from: V.sourceLine(week, [[genrankBrand(e.slug), e.name], V.ALL_TOYS])
	})
}

/* 5. 발견: 글은 docs/found.md, 표는 여기 */
export const foundBody = () => {
	const of = kind => D.quotes(kind).map(c => quoted(c))
	const [w, n] = [D.weekWas, D.weekNow]
	const move = (name, m) => [name, `${m.was}편`, `${m.now}편`]
	const from = t => origin(genrankBrand(t.genrank), t.maker)
	const toyCell = t => `<a href="/b/${t.id}/">${t.name}</a> ${from(t)}`
	const moved = [
		...toys.map(t => move(toyCell(t), t)),
		...[...D.risen, ...D.fallen].map(m => move(nameCell(m), m))
	]
	const eye = ({t, c, d}) => {
		const maker = `<a class="src" href="${t.src}">${t.srcKind} 색 안내</a>`
		const {human} = gap(c.hex, 'lawn')
		return [`${toyCell(t)} ${c.name} ${maker}`, V.pair(c.hex, 'lawn'), d, human]
	}
	const day = l => [l.day, ...[l.total, l.colored, l.sight, l.wear].map(v => `${v}편`)]
	const visibles = of('visible')
	const maker = m =>
		`<blockquote lang="en">“${esc(m.quote)}”</blockquote><p>${m.ko} ` +
		`<a class="src" href="${m.url}">${m.maker} 제조사 페이지</a></p>`
	return article('found', {
		finding: R.finding(true),
		...{wasTotal: w.total, nowTotal: n.total, wasColored: w.colored, nowColored: n.colored},
		...{wasRed: w.red, nowRed: n.red, makers: D.official.makerSays.map(maker)},
		moveTable: table(['이름', ...[D.before, week].map(w => dots(w).slice(5))], moved),
		eyeTable: table(['장난감', '두 눈', '개', '사람'], ranked(toys, 'lawn').map(eye)),
		...{sights: said(of('dogsight')), visibles: said(visibles), visibleCount: visibles.length},
		...{wears: said(of('wear')), grades: said(of('grade'), 4)},
		logTable: table(['측정 주', '답', '색 언급', '개가 보는 색', '치우거나 바꾸기'], D.log.map(day)),
		rest: ANSWERS.length - DOG_ANSWERS.length
	})
}

/* 6. 방법: 글은 docs/how.md, 잰 값은 docs/phone-check.json */
export function howBody() {
	const checks = JSON.parse(fs.readFileSync('docs/phone-check.json', 'utf8'))
	const sum = (...keys) => keys.reduce((n, key) => n + checks.reduce((m, row) => m + row[key], 0), 0)
	const widths = [...new Set(checks.map(row => row.w))].join(', ')
	const measured =
		`폭 ${widths}px에서 모두 ${checks.length}번 쟀습니다. 가로로 넘친 것 ${sum('over')}곳, 높이 44px보다 낮은 단추 ` +
		`${sum('tap')}개, 15px보다 작은 글자 ${sum('small')}곳, 잘리거나 갈라진 글자 ${sum('cut', 'wrap')}곳입니다.`
	return `${article('how', {measured})}<div class="wrap">${R.COMMON.source}</div>`
}
export const lostBody = () => fill('lost')
