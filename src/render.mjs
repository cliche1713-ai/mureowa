// data/genrank_toys.json(GenRank.com 답)에서 편수와 문장을 세고, 그 값으로 본문을 만든다
import crypto from 'node:crypto'
import fs from 'node:fs'
import {idsIn, quotesOf, shortQuote, tally} from './api.mjs'
import {NOTICE} from './app.mjs'
import {thrown} from './card.mjs'
import {FLOORS, T, dots, esc, look, ranked, segment, tell} from './vision.mjs'
import {boxHtml, colorsHtml, floorChips, todayOne, weeklyHtml} from './webcam.mjs'
import {grass} from './yard.mjs'

const read = file => JSON.parse(fs.readFileSync(`data/${file}.json`, 'utf8'))
export const [db, official, status] = ['genrank_toys', 'official_toys', 'status'].map(read)
const [RULES, HOW, copy, shapes] = ['color_rules', 'how', 'copy', 'shapes'].map(read)
for (const part of [copy.browser, copy.pages])
	for (const key in part) T[key] = part[key] = [part[key]].flat().join('\n')
T.shapes = shapes
export const hash = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 8)

/* 1. 발견을 세는 식. 답 한 편(질문 하나 × AI 하나 × 측정 주 하나)이 한 번씩 들어간다 */
const has = kind => a => a.colors.some(c => c.kind === kind)
const count = list => ({
	total: list.length, // 2026.12.27 주까지 강아지 질문의 AI 답 359편, 전체 431편
	sight: list.filter(has('dogsight')).length, // 개가 잘 보는 색을 설명: 359편 중 0편, 전체에서 1편
	colored: list.filter(a => a.colors.length).length, // 색이나 시인성을 말함: 67편
	red: list.filter(a => a.toys.includes('kong-classic')).length, // 겉이 빨간 KONG 클래식: 57편
	grade: list.filter(has('grade')).length, // 색을 단단함과 함께 말함: 33편
	wear: list.filter(has('wear')).length // 색을 치우거나 바꾸는 일과 함께 말함: 11편
})
const ANSWERS = db.answers
const inWeek = (list, w) => list.filter(a => a.week === w)
const DOGS = ANSWERS.filter(a => db.questions[a.q].dogOnly)
export const [all, dogs] = [count(ANSWERS), count(DOGS)]
const [before, week] = db.weeks.slice(-2)
export {week}
export const questions = Object.entries(db.questions)
	.map(([slug, q]) => ({slug, ...q, ...count(ANSWERS.filter(a => a.q === slug))}))
	.sort((a, b) => b.dogOnly - a.dogOnly || b.colored - a.colored)
/** dry는 개 눈 색 설명이 없는 채로 이어진 주의 수 */
const byWeek = db.weeks.map(w => ({w, ...count(inWeek(DOGS, w)), of: count(inWeek(ANSWERS, w))}))
const dry = byWeek.length - 1 - byWeek.findLastIndex(row => row.sight)
const {total, sight} = byWeek.at(-1)
const track = {dogs: total, sight, dry}

/* 2. 색을 확인한 장난감 여섯, 그 장난감을 말한 AI 문장, 답에 자주 나온 이름 */
const AI = read('ai_names')
const by = a => AI[a.ai] || AI[a.ai.split('/')[0]] || a.ai
const from = (a, text) => {
	const {week, q} = a
	return {text: text.replace(/\*/g, ''), by: by(a), week, q, qText: db.questions[q].text}
}
export const toys = official.toys
	.map(t => tally(t, ANSWERS, [before, week]))
	.map(t => ({...t, quote: t.quote && from(t.quote.a, t.quote.text)}))
const picks = toys
	.map(t => ({toy: t.id, ...shortQuote(t, inWeek(ANSWERS, week))}))
	.filter(p => p.a)
	.map(({a, text, ...p}) => ({...p, ...from(a, text)}))
	.sort((x, y) => !!y.told - !!x.told)
	.slice(0, 3)
/** 첫 화면에 던지는 것 */
export const LEAD = ranked([[...toys].sort((a, b) => b.count - a.count)[0]], 'lawn').at(-1)
export const now = {
	...{week, before, total: all.total, dogs: dogs.total, dogSight: dogs.sight, track, picks, toys},
	...{copy: copy.browser, shapes}
}
export const nowFile = `/data/now-${hash(JSON.stringify(now))}.json`
/** GenRank.com이 답에서 뽑은 이름. /b/<slug>/ */
export const brands = Object.entries(db.entities)
	.map(([slug, name]) => ({slug, name, L: ANSWERS.filter(a => a.names.includes(slug))}))
	.map(e => ({...e, n: e.L.length, url: `/b/${segment(e.slug)}/`}))
	.filter(e => e.n >= 6 && !/[/\\]/.test(e.slug) && !toys.some(t => t.id === e.slug))
	.sort((a, b) => b.n - a.n)
	.slice(0, 40)
export const toysOf = name => toys.filter(t => idsIn(name, official.toys).includes(t.id))

/* 3. 발견: AI의 말과 제조사의 말을 한 쌍으로 놓는다 */
const cite = ({kind, quote}, a) => ({...from(a, ''), quote, kind, label: RULES.kinds[kind].label})
const quotes = (kind, list = ANSWERS) =>
	list
		.flatMap(a => a.colors.map(c => cite(c, a)))
		.filter(c => !kind || c.kind === kind)
		.map(c => (kind ? {...c, kind: ''} : c))
		.reverse()
const log = (all, open = all.length) => {
	const [list, rest] = [all.slice(0, open), all.slice(open)]
	return tell('log', {list, rest, n: rest.length})
}
export const arts = []
/** 답 한 편이 풀 한 포기. 파란 풀은 개가 보는 색을 설명한 답 */
function field(answers, file, alt) {
	const {art, ...size} = grass(answers.map(a => (has('dogsight')(a) ? 2 : a.colors.length ? 1 : 0)))
	arts.push([`art/${file}.svg`, art])
	return tell('field', {...size, url: `/art/${file}.svg?${hash(art)}`, alt})
}
const askTable = () => {
	const list = [...questions, {sum: '반려동물 장난감 전체', ...all}]
	list.splice(questions.filter(q => q.dogOnly).length, 0, {sum: '강아지 질문 합계', ...dogs})
	return tell('askTable', {from: db.weeks[0], week, n: questions.length, list})
}
/** AI의 말 한 문장과, 같은 색을 제조사가 설명한 원문 */
const against = (kind, name, {maker, quote, ko, url}) => {
	const said = quotes(kind).find(c => new RegExp(name, 'i').test(c.quote))
	return `<ul>${tell('quoted', said)}</ul>
<blockquote lang="en">“${esc(quote)}”</blockquote>
<p class="src">${maker} 제조사. ${ko} <a href="${url}">원문</a></p>`
}
const finding = () => {
	const t = toys.find(t => t.id === 'kong-puppy')
	const gaps = [LEAD, look({t, c: t.colors[0]}, 'lawn')].map(o => tell('measured', o))
	const [kong, goughnuts] = official.makerSays
	return `<section class="wrap" id="found">
<h2>강아지 장난감 AI 답 ${dogs.total}편 가운데 개가 잘 보는 색을 설명한 답 ${dogs.sight}편</h2>
<p class="lead">반려동물 장난감 전체로 넓혀도 ${all.total}편 중 ${all.sight}편입니다. 그런데 색이나 시인성을
말한 답은 <strong>${all.colored}편</strong>, 겉이 빨간 KONG 클래식이 나온 답은
<strong>${all.red}편</strong>입니다. 누구의 눈을 말했을까요?</p>
<ul class="gaps">${gaps.join('')}</ul>
${T.gapsNote}
<div class="who">
<div><h3>색을 단단함과 함께 말한 답 ${all.grade}편</h3>
${against('grade', 'kong|콩', kong)}</div>
<div><h3>색을 치우거나 바꾸는 일과 함께 말한 답 ${all.wear}편</h3>
${against('wear', 'goughnuts', goughnuts)}</div></div>
<figure>${field([...new Set([...DOGS, ...ANSWERS])], 'answers', `답 ${all.total}편`)}
${tell('fieldNote', {dark: all.colored - all.sight, blue: all.sight})}</figure>
${askTable()}
${tell('all', {week})}</section>`
}

/* 4. 쪽마다의 본문. 글은 data/copy.json에 있다 */
const hero = (o, floor, h1, one) => {
	const [chips, today] = [floorChips(floor, 'floor0'), todayOne(now, floor)]
	return tell('hero', {...o, h1, one, chips, today, first: thrown(o, now, floor)})
}
const box = (floor = 'lawn') =>
	tell('boxPart', {week, chips: floorChips(floor, 'floor2'), today: boxHtml(now, floor)})
export const homeBody = () => {
	const t = toys.find(t => t.core)
	const rings = t.colors.filter(c => c.id !== 'black').map((c, i) => ({c, on: !i}))
	const said = picks.map((q, i) => ({q, i, t: toys.find(t => t.id === q.toy)}))
	return [
		hero(LEAD, 'lawn', '지금 당신은 강아지입니다', tell('one', {red: /빨강/.test(LEAD.c.name)})),
		tell('weeklyPart', {html: weeklyHtml(now)}),
		...[finding(), colorsHtml(toys, week), said[0] ? tell('picks', {said}) : ''],
		...[box(), T.camera, tell('ring', {rings, t, week})]
	].join('\n')
}
const record = list => {
	const names = l => [...new Set(l.map(by))].join(', ')
	const row = w => ({w, n: inWeek(list, w).length, names: names(inWeek(list, w))})
	const ask = q => tell('askedLink', {q, text: db.questions[q].text})
	const asked = [...new Set(list.map(a => a.q))].map(ask).join(', ')
	return tell('record', {rows: db.weeks.map(row).filter(r => r.n).reverse(), asked})
}
export const questionListBody = (ask = askTable()) =>
	tell('questionList', {n: questions.length, ask, week})
export function questionBody(q) {
	const answers = ANSWERS.filter(a => a.q === q.slug)
	const n = {}
	for (const slug of answers.flatMap(a => a.names)) n[slug] = (n[slug] || 0) + 1
	const named = slug => brands.find(b => b.slug === slug) || {slug, name: db.entities[slug]}
	const top = Object.keys(n).sort((a, b) => n[b] - n[a]).slice(0, 8)
	const art = field(answers, `q-${q.slug}`, `이 질문의 답 ${q.total}편`)
	const said = q.colored > 0 && log(quotes('', answers), 12)
	const list = top.map(slug => ({...named(slug), n: n[slug]}))
	return tell('question', {q, week, from: db.weeks[0], art, list, said})
}
/** 이름은 잔디에서 개 눈에 튀는 색부터, 나머지는 가나다순 */
export const categoryBody = () => {
	const dog = e => e.best?.dog || 0
	const names = brands
		.map(e => ({...e, best: ranked(toysOf(e.name), 'lawn')[0], now: inWeek(e.L, week).length}))
		.sort((a, b) => dog(b) - dog(a) || a.name.localeCompare(b.name, 'ko'))
	return tell('category', {colors: colorsHtml(toys, week), all, names, week})
}
export const floorBody = (floor, o) =>
	hero(o, floor, `${o.at}에서 튀는 색`, tell('dullest', o)) + colorsHtml(toys, week, floor) + box(floor)
export function toyBody(t, o) {
	const cells = c => Object.keys(FLOORS).map(f => ({d: look({t, c}, f).dog}))
	return tell('toy', {
		...{t, week, q: t.quote, box: box(), colors: colorsHtml([t], week)},
		hero: hero(o, 'lawn', `${t.name}, 개 눈으로 찾기`, tell('toyOne', {t})),
		...{floors: Object.values(FLOORS), gaps: t.colors.map(c => ({c, cells: cells(c)}))},
		record: record(ANSWERS.filter(a => a.toys.includes(t.id)))
	})
}
export function brandBody(e) {
	const said = quotesOf(e, official.toys).map(c => cite(c, c.a))
	const kin = toysOf(e.name).map(t => tell('toyLink', {t})).join(', ')
	return tell('brand', {e, all, week, said: said[0] && log(said), record: record(e.L), kin})
}
export const foundBody = () => {
	const next = new Date(Date.parse(week) + 7 * 864e5).toISOString().slice(0, 10)
	const [a, b] = [before, week].map(w => dots(w).slice(5))
	return tell('found', {
		...{before, week, next, a, b, n: questions.length, all, HOW, finding: finding()},
		...{toys: toys.map(t => ({t})), days: [...byWeek].reverse(), eyes: ranked(toys, 'lawn')},
		...{sight: log(quotes('dogsight')), visible: log(quotes('visible'))},
		...{wear: log(quotes('wear'), 4), grade: log(quotes('grade'), 4)}
	})
}
export const howBody = () => {
	const notices = HOW.demo.map(o => {
		const [title, text] = NOTICE[o.kind](dots(week))
		return {...o, title, text}
	})
	return tell('how', {...HOW, notices, week})
}
export const lostBody = () => tell('lostPage')
