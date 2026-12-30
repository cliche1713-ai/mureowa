// 저장된 자료를 읽어 세고, 화면에 보일 AI 문장과 이름을 고른다. 여러 쪽이 함께 쓰는 구역도 여기 있다
import crypto from 'node:crypto'
import fs from 'node:fs'
import {inWeek, re, read, tally} from './api.mjs'
import {PRESETS, keyOf, ranked} from './cam.mjs'
import * as R from './links.mjs'
import {hintOf} from './render.mjs'
import {seeded} from './scene.mjs'

const {esc, josa, quoted, segment, source} = R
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
/** 견줄 상대로만 나온 말은 뺀다: “일반 빨간 콩보다 단단한 검은 고무”는 검은 쪽을 말한 문장이다 */
export const subject = text => text.replace(/[^.,:]*?(?:보다|대신|비해)(?:는|서)?(?=[\s,])/g, '')
function best({id, match, pick}) {
	const [first, own] = [new RegExp(pick || '$^'), re(match)]
	const rank = ({quote: s, kind}) =>
		(first.test(s) ? 5 : own.test(subject(s)) && kind !== 'name' ? 1 : -1)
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
export const toys = T.toys.map(({match, brand, pick, ...t}) =>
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
/** 첫 화면에 던지는 것. 색이 여럿이면 가장 묻히는 색 */
export const LEAD = ranked([toys.find(t => t.id === T.lead.id)], 'lawn').at(-1)

/* 4. 브라우저가 받는 자료와, GenRank.com이 답에서 뽑은 이름(/b/<slug>/) */
const {total, sight} = byWeek.at(-1)
const n = {was: byWeek.at(-2).all, now: byWeek.at(-1).all}
export const now = {week, before, n, all, dogs, track: {dogs: total, sight, dry}, picks, toys,
	lead: keyOf(LEAD)}
export const nowFile = `/data/now-${hash(JSON.stringify(now))}.json`
/** 답 5편부터 쪽을 만든다. 쌓인 편수는 줄지 않아, 한 번 연 주소가 사라지지 않는다 */
export const brands = Object.entries(db.entities)
	.map(([slug, name]) => ({slug, name, L: ANSWERS.filter(a => a.names.includes(slug))}))
	.map(e => ({...e, n: e.L.length, url: `/b/${segment(e.slug)}/`}))
	.filter(e => e.n >= 5 && !/[/\\]/.test(e.slug) && !toys.some(t => t.id === e.slug))
	.sort((a, b) => b.n - a.n)
const bare = s => s.toLowerCase().replace(/!/g, '')
export const sameMaker = name => toys.filter(t => bare(name).includes(bare(t.maker)))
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
const against = (kind, name, {maker, quote, ko, url}) =>
	`<div>${quoted({...quotes(kind).find(c => new RegExp(name, 'i').test(c.text)), label: ''}, 1)}
<blockquote lang="en">“${esc(quote)}”</blockquote>
<p class="src">${maker} 제조사. ${ko} <a href="${url}">원문</a></p></div>`
export const finding = () => `<section class="wrap" id="found">
<h2>강아지 장난감 AI 답변 ${dogs.total}편, 색은 ${dogs.colored}편이 말했고 개 눈은 ${dogs.sight}편</h2>
<p class="lead">색을 말한 <strong>${dogs.colored}편</strong> 가운데 ${dogs.grade}편은 단단함과, ${dogs.wear}편은
치우거나 바꾸는 일과 함께 말했습니다. 반려동물 전체 ${all.total}편으로 넓혀도 ${all.sight}편입니다.</p>
<figure>${field(DOGS, 'answers', `강아지 질문의 답 ${dogs.total}편`)}
<figcaption class="src">풀 한 포기가 답 한 편. 짙은 풀 ${dogs.colored - dogs.sight}포기는 색을 말한 답이고,
개가 보는 색을 설명한 파란 풀은 ${dogs.sight ? `${dogs.sight}포기입니다` : '한 포기도 없습니다'}.</figcaption></figure>
<div class="who">${against('grade', 'kong|콩', official.makerSays[0])}
${against('wear', 'goughnuts', official.makerSays[1])}</div>
${asked()}
${source(week)}</section>`
/* 6. 첫 화면과 카메라 구역, 쪽마다 쓰는 조각 */
export function heroHtml({o, floor, h1, one, now}) {
	return `<div class="wrap" id="hero">
<div class="head"><h1>${h1}</h1><p class="one">${one}</p></div>
<div class="yard"><canvas id="yard" role="application" tabindex="0"
aria-label="개 눈높이의 ${o.at}. ${josa(o.t.name, '가', '이')} 떨어져 있습니다."></canvas>
<span class="eyes">강아지 눈</span><p class="hint" role="status">${hintOf(floor)}</p>
<button class="cap" id="give" hidden>정답 보기</button>
<button class="cap" id="eye" aria-pressed="false">꾹 눌러 사람 눈 엿보기</button></div>
<div class="walk"><p>오늘 갈 바닥</p>${R.floorChips(floor, 'floor0')}
<div id="today-one" hidden></div></div>
<a class="btn line tocam" href="#cam">내 집 장난감 카메라로 비춰 보기</a>
<div class="say" id="say" aria-live="polite">${R.introHtml(o, now)}</div>
<div id="state"></div></div>`
}
export const cameraHtml = () => `<section class="wrap" id="cam">
<h2>우리 집 장난감 비춰 보기</h2>
<p class="lead">네모 안을 장난감으로 채워 가까이 비추세요. 사진은 휴대폰 안에서만 바꾸고 보내지 않습니다.</p>
<div class="two"><div class="lensbox"><canvas id="lens" width="480" height="480" role="img"
aria-label="카메라 화면. 왼쪽은 개 눈, 오른쪽은 사람 눈"></canvas>
<span class="eyes">강아지 눈</span><span class="eyes r">사람 눈</span><span
class="eyes demo" id="lens-demo">예시 화면</span>
<input type="range" id="split" min="0" max="100" value="50" aria-label="개 눈과 사람 눈의 경계 밀기"></div>
<div><p id="lens-say" class="badges" role="status">네모 안과 둘레의 색 차이를 잽니다</p>
<p class="src">조명과 그림자에 따라 달라지며, 반사광을 뺀 중상위 색차 평균을 잽니다.</p>
<div class="go"><button class="btn" id="cam-on">카메라 켜기</button>
<button class="btn line" id="cam-off" hidden>끄기</button>
<label class="btn line file">사진 고르기<input type="file" id="photo" accept="image/*"></label></div>
<div id="cam-state"></div>
<p class="src gap">카메라 없이 보기</p><div class="pre" role="group" aria-label="보기 그림">
${Object.entries(PRESETS)
	.map(([key, [name]]) => `<button data-pre="${key}">${name}</button>`)
	.join('\n')}</div>
<div class="go"><button class="btn line" id="card">두 눈 비교 카드 만들기</button></div>
<p class="src" id="cam-note" role="status">카드에는 화면에 비친 집 안이 들어갑니다.</p></div></div>
</section>`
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

/* 7. 첫 HTML에 넣는 스타일과, 판마다 다른 폴더(/js/<version>/)에 두는 브라우저 모듈 */
const text = file => fs.readFileSync(file, 'utf8')
const NAMES = ['app', 'cam', 'links', 'render', 'scene', 'share']
export const CODE = NAMES.map(name => [`${name}.mjs`, text(`src/${name}.mjs`)])
export const codeText = CODE.join('')
export const version = hash(codeText)
export const STYLE = text('src/design.css')
	.replace(/\/\*[^]*?\*\/\n?/g, '')
	.replace(/\s*([{};,>]|: )\s*/g, (_, mark) => mark.trim())
	.replace(/;?}(?=[^}])/g, '}\n')
	.replaceAll('?v', `?${hash(codeText + nowFile)}`)
	.trim()
