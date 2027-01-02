// 저장된 자료를 읽어 세고, 화면에 보일 AI 문장과 이름을 고른다. 여러 쪽이 함께 쓰는 구역도 여기 있다
import crypto from 'node:crypto'
import fs from 'node:fs'
import {inWeek, tally} from './api.mjs'
import {keyOf, ranked} from './cam.mjs'
import * as R from './links.mjs'
import {seeded} from './screen.mjs'
import {re, read} from './text.mjs'

const {esc, quoted, segment, source} = R
export const [db, official, status] = ['genrank_toys', 'official_toys', 'status'].map(read)
export const {kinds: KINDS, told: TOLD, others: OTHERS, lines: LINES} = read('color_rules')
const AI = read('ai_names')
export const hash = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 8)

/* 1. 모든 답(ANSWERS)과 강아지 질문의 답(DOGS). 장난감마다 나온 편수, 지난주(was)와 이번 주(now) */
export const ANSWERS = db.answers
export const {DOGS, questions, byWeek, all, dogs, makers} = tally(db, official.makerSays)
export const [before, week] = db.weeks.slice(-2)
/** 답 5편부터 쪽을 만든다. 쌓인 편수는 줄지 않아, 한 번 연 주소가 사라지지 않는다 */
export const brands = Object.entries(db.entities)
	.map(([slug, name]) => ({slug, name, L: ANSWERS.filter(a => a.names.includes(slug))}))
	.map(e => ({...e, n: e.L.length, url: `/b/${segment(e.slug)}/`}))
	.filter(e => e.n >= 5 && !/[/\\]/.test(e.slug) && !official.toys.some(t => t.id === e.slug))
	.sort((a, b) => b.n - a.n)
/** 장난감의 브랜드 쪽: GenRank.com의 그 이름, 없으면 제조사 이름, 그것도 없으면 카테고리 */
const brandUrl = ({genrank, maker}) => (brands.find(b => b.slug === genrank)
	|| brands.find(b => b.name === maker))?.url || '/c/products-pets-toys/'
const dry = byWeek.length - 1 - byWeek.findLastIndex(row => row.sight)
const counted = official.toys.map(t => {
	const list = ANSWERS.filter(a => a.toys.includes(t.id))
	const [was, now] = [before, week].map(w => inWeek(list, w).length)
	const makers = ANSWERS.filter(a => a.brands.includes(t.maker)).length
	const dogs = list.filter(a => DOGS.includes(a)).length
	const sight = list.filter(a => a.colors.some(c => c.kind === 'dogsight')).length
	/* 이 장난감이 가장 자주 나온 강아지 질문 */
	const [ask] = questions.filter(q => q.dogOnly)
		.map(({slug, text, total}) => ({slug, text, total, n: list.filter(a => a.q === slug).length}))
		.sort((a, b) => b.n - a.n)
	return {...t, brandUrl: brandUrl(t), count: list.length, dogs, makers, was, now, sight, ask}
})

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
/** 견줄 상대로만 나온 말은 뺀다: “일반 빨간 콩보다 단단한 검은 고무”는 검은 쪽을 말한 문장이다 */
export const subject = text =>
	text.replace(/[^.,:]*?(?:보다|보단|대신|비해)[에서는도선엔]*(?=[\s,])/g, '')
export function best({id, match, pick}, answers = ANSWERS) {
	const [first, own] = [new RegExp(pick || '$^'), re(match)]
	/* 고른 문장(pick)도, 이름이 나온 문장(say)도 견줄 상대를 뺀 나머지에서 찾는다 */
	const rank = (text, [picked, named]) =>
		first.test(subject(text)) ? picked : own.test(subject(text)) ? named : -1
	const [top] = answers.filter(a => a.toys.includes(id))
		.flatMap(a => {
			const colors = a.colors.map(({quote: text, kind}) =>
				({a, text, n: rank(text, [5, kind === 'name' ? -1 : 1])}))
			const text = a.say[id]
			return text ? [...colors, {a, text, n: rank(text, [2, 0])}] : colors
		})
		.filter(({n, text}) => n >= 0 && text.length < 130 && /[가-힣]/.test(text))
		.filter(({text}) => !/:$|moderate|\[|보다 /.test(text))
		.sort((x, y) => y.n - x.n || y.a.week.localeCompare(x.a.week))
	return top && from(top.a, top.text)
}
export const toys = counted.map(({match, brand, pick, ...t}) =>
	({...t, quote: best({...t, match, pick})}))
/** 이번 주 답에서 장난감마다 가장 짧은 한 문장과 그 문장이 말한 색 */
export function shortQuote(t, answers = inWeek(ANSWERS, week)) {
	const own = re(official.toys.find(o => o.id === t.id).match)
	return answers
		.map(a => ({a, text: a.say[t.id]}))
		.filter(o => o.text?.length < 130 && own.test(subject(o.text)))
		.map(o => {
			const fits = ([rule, id]) =>
				new RegExp(rule).test(subject(o.text)) && (!id || t.colors.some(c => c.id === id))
			const [, color = '', told = ''] = TOLD.find(fits) || []
			return {...from(o.a, o.text), toy: t.id, color, told}
		})
		.sort((x, y) => !!y.told - !!x.told || x.text.length - y.text.length)[0]
}
const picks = toys.map(t => shortQuote(t)).filter(Boolean)
	.sort((x, y) => !!y.told - !!x.told).slice(0, 3)
/** 첫 화면에 던지는 것: 전체 답에 가장 자주 나온 장난감의, 잔디에 가장 묻히는 색 */
export const LEAD = ranked([[...toys].sort((a, b) => b.count - a.count)[0]], 'lawn').at(-1)

/* 4. 브라우저가 받는 자료와, 이름이 가리키는 장난감 */
const {total, sight} = byWeek.at(-1)
const n = {was: byWeek.at(-2).all, now: byWeek.at(-1).all}
export const now = {week, before, n, all, dogs, track: {dogs: total, sight, dry}, picks, toys,
	lead: keyOf(LEAD)}
export const nowFile = `/data/now-${hash(JSON.stringify(now))}.json`
const bare = s => s.toLowerCase().replace(/!/g, '')
export const sameMaker = name => toys.filter(t => bare(name).includes(bare(t.maker)))
/** 장난감 쪽의 편수(makers)는 글에 제조사나 제품 이름이 나온 답이라, GenRank.com이 이 이름으로 뽑은
    답보다 많다. 브랜드 쪽에는 두 수를 기준과 함께 적는다 */
export const wider = name => {
	const [t] = sameMaker(name)
	return t ? `제품 이름까지 합쳐 ${R.josa(t.maker, '가', '이')} 나온 답은 ${t.makers}편이고, 그중 ` : ''
}
/** 이름이 가리키는 장난감: 그 제품, 또는 제조사 이름이면 그 제조사 것 모두 */
export function toysOf(name) {
	const exact = official.toys.filter(t => re(t.match).test(name)).map(t => t.id)
	if (exact.length) return toys.filter(t => exact.includes(t.id))
	return toys.filter(t => bare(name).replace(/ 장난감$/, '') === bare(t.maker))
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
/* 5. 발견(#found): 강아지 장난감 질문의 답만 센다. 답 한 편이 풀 한 포기 */
export const arts = []
export function field(answers, file, alt) {
	const [r, w] = [seeded(3), 442]
	const h = Math.ceil(answers.length / 34) * 13 + 6
	const tuft = (a, i) => {
		const kind = a.colors.some(c => c.kind === 'dogsight') ? 2 : a.colors.length ? 1 : 0
		const [x, y, lean] = [(i % 34) * 13 + 4, Math.floor(i / 34) * 13 + 15, (r() * 6 - 3).toFixed(1)]
		return `<path d="M${x} ${y}q0 -6 ${lean} -11q3 5 3 11z" fill="${
			['#c3b77e', '#6d632d', '#174a96'][kind]}"/>`
	}
	const art = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">\n${
		answers.map(tuft).join('\n')}\n</svg>\n`
	arts.push([`art/${file}.svg`, art])
	const src = `/art/${file}.svg?${hash(art)}`
	return `<img class="field" src="${src}" width="${w}" height="${h}" loading="lazy" alt="${alt}">`
}
export const asked = () => {
	const rows = [...questions, {sum: '반려동물 장난감 전체', ...all}]
	rows.splice(questions.filter(q => q.dogOnly).length, 0, {sum: '강아지 질문 합계', ...dogs})
	return R.askTable(rows, {from: db.weeks[0], week})
}
/** AI의 말 한 문장과, 같은 색을 제조사가 설명한 원문 */
const against = ({kind, maker, quote, ko, url, of, n}, brief) => {
	const {brand} = official.toys.find(t => t.maker === maker)
	const said = quotes(kind).find(c => re(brand).test(c.text))
	return `<div>${quoted({...said, label: ''}, 1)}</div>
<div><blockquote lang="en">“${esc(quote)}”</blockquote>
<p class="src">${maker} 제조사. ${ko} <a href="${url}">원문</a>${brief ? '' : `.
같은 뜻으로 색을 말한 답 ${of}편 중 ${n}편에 ${maker} 브랜드가 나왔습니다.`}</p></div>`
}
/** 첫 화면에는 견준 문장 한 짝, /found/에는 두 짝 */
export const finding = brief => `<section class="wrap" id="found">
<h2>강아지 장난감 AI 답변 ${dogs.total}편, 색은 ${dogs.colored}편이 말했고 개 눈은 ${dogs.sight}편</h2>
<p class="lead">색을 말한 ${dogs.colored}편 가운데 ${dogs.grade}편은 단단함과, ${dogs.wear}편은
교체와 함께 말했습니다. 반려동물 전체 ${all.total}편으로 넓혀도 ${all.sight}편입니다.</p>
<figure>${field(DOGS, 'answers', `강아지 질문의 답 ${dogs.total}편`)}
<figcaption class="src">풀 한 포기가 답 한 편. 짙은 풀 ${dogs.colored - dogs.sight}포기는 색을 말했고,
개 눈을 설명한 파란 풀은 ${dogs.sight ? `${dogs.sight}포기입니다` : '한 포기도 없습니다'}.</figcaption></figure>
<div class="who" id="makers">${brief ? '' : against(makers[0])}
${against(makers[1], brief)}</div>
${asked()}
${source(week)}</section>`
/* 6. 쪽마다 쓰는 조각 */
export const list = (items, made) => items.map(made).join('\n')
export const table = (heads, rows, note = '') => `<table><thead><tr>${heads
	.map(h => `<th scope="col">${h}</th>`)
	.join('')}</tr></thead><tbody>${list(rows, r => `<tr>${r.map(c => `<td>${
		c}</td>`).join('')}</tr>`)}
</tbody></table>${note && `<p class="src gap">${note}</p>`}`
export const back = '<p class="gap"><a class="btn line" href="/">잔디에서 직접 찾아보기</a></p>'
export const part = (title, body, id = '') =>
	`<section class="wrap"${id && ` id="${id}"`}><h2>${title}</h2>${body}</section>`
export const log = (said, open = said.length) => {
	const ul = part => `<ul class="opts">${list(part, q => `<li>${quoted(q)}</li>`)}</ul>`
	const rest = said.slice(open)
	return ul(said.slice(0, open)) + (rest.length
		? `<details><summary>나머지 ${rest.length}문장 모두 보기</summary>${ul(rest)}</details>` : '')
}
