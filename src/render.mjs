// data/genrank_toys.json(src/api.mjs가 쌓은 GenRank.com 답)에서 편수와 문장을 세고, 그 값으로 본문과 첫 화면을 만든다.
import crypto from 'node:crypto'
import fs from 'node:fs'
import {count, has, idsIn, shortQuote, tally, weekly} from './api.mjs'
import {boxHtml, cameraHtml, todayOne, weeklyHtml} from './cam.mjs'
import {thrown} from './card.mjs'
import {seeded} from './scene.mjs'
import {ALL_TOYS, FLOORS, colorsHtml, dots, each, esc, floorChips, gap, grass} from './vision.mjs'
import {genrank, josa, pair, quoteHtml, ranked, segment, source, toySource} from './vision.mjs'

const read = file => JSON.parse(fs.readFileSync(`data/${file}.json`, 'utf8'))
export const [db, official, status] = ['genrank_toys', 'official_toys', 'status'].map(read)
export const [RULES, AI] = ['color_rules', 'ai_names'].map(read)
export const REPO = 'https://github.com/cliche1713-ai/mureowa'
export const hash = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 8)

/* 1. 세기: 답 한 편(질문 하나 × AI 하나 × 측정 주 하나)이 한 번씩 들어간다 */
export const ANSWERS = db.answers
export const [before, week] = db.weeks.slice(-2)
export const WEEK = dots(week)
export const next = new Date(Date.parse(week) + 7 * 864e5).toISOString().slice(0, 10)
export const inWeek = (list, w) => list.filter(a => a.week === w)
const DOGS = ANSWERS.filter(a => db.questions[a.q].dogOnly)
export const all = count(ANSWERS)
export const dogs = count(DOGS)
export const questions = Object.entries(db.questions)
	.map(([slug, q]) => ({slug, ...q, ...count(ANSWERS.filter(a => a.q === slug))}))
	.sort((a, b) => b.dogOnly - a.dogOnly || b.colored - a.colored)
export const {byWeek, track} = weekly(db.weeks, DOGS, ANSWERS)

/* 2. 색을 확인한 장난감 여섯과 그 장난감을 말한 AI 문장 */
export const aiName = a => esc(AI[a.ai] || AI[a.ai.split('/')[0]] || a.ai)
const from = (a, text) => ({
	text,
	by: aiName(a),
	week: a.week,
	q: a.q,
	qText: db.questions[a.q].text
})
export const toys = official.toys
	.map(t => tally(t, ANSWERS, before, week))
	.map(t => ({...t, quote: t.quote && from(t.quote.a, t.quote.text)}))
/** 이번 주 답에서 장난감마다 한 문장. 색을 말한 것부터 셋 */
const picks = toys
	.map(t => ({toy: t.id, ...shortQuote(t, inWeek(ANSWERS, week))}))
	.filter(p => p.a)
	.map(({a, text, ...p}) => ({...p, ...from(a, text)}))
	.sort((x, y) => !!y.told - !!x.told)
	.slice(0, 3)
/** 첫 화면에 던지는 것: 답에 가장 많이 나온 장난감의, 잔디에 가장 묻히는 색 */
const classic = [...toys].sort((a, b) => b.count - a.count)[0]
export const LEAD = {t: classic, c: ranked([classic], 'lawn').at(-1).c}
/** 브라우저가 읽는 답 한 묶음 /data/now-<판>.json */
export const now = {
	...{week, before, total: all.total, dogs: dogs.total, dogSight: dogs.sight, track, picks, toys}
}
export const nowFile = `/data/now-${hash(JSON.stringify(now))}.json`

/* 3. 답에 자주 나온 이름. GenRank.com이 답에서 뽑은 것이고 /b/<slug>/ 쪽이 된다 */
export const brandUrl = slug => `/b/${segment(slug)}/`
export const brands = Object.entries(db.entities)
	.map(([slug, name]) => ({slug, name, L: ANSWERS.filter(a => a.names.includes(slug))}))
	.filter(e => e.L.length >= 6 && !/[/\\]/.test(e.slug) && !toys.some(t => t.id === e.slug))
	.sort((a, b) => b.L.length - a.L.length)
	.slice(0, 40)
/** 그 이름의, 색을 확인한 장난감. 제품 이름이면 그 제품만, 제조사 이름이면 그 제조사 것 모두 */
export const toysOf = name => {
	const ids = idsIn(name, official.toys)
	return toys.filter(t => ids.includes(t.id))
}

/* 4. 여러 쪽이 함께 쓰는 구역 */
const quoted = ({a, quote, kind}) => `<li><blockquote>“${esc(quote)}”</blockquote>
<p class="src">${kind ? `${RULES.kinds[kind].label}. ` : ''}${aiName(a)}, ${dots(a.week)} 측정 주.
출처: GenRank.com <a href="${genrank('q', a.q)}">질문 “${esc(db.questions[a.q].text)}”</a></p></li>`
export function log(quotes, open = quotes.length) {
	const rest = quotes.slice(open)
	return `<ul class="log">${each(quotes.slice(0, open), quoted)}</ul>${
		rest.length
			? `<details><summary>나머지 ${rest.length}문장 모두 보기</summary>
<ul class="log">${each(rest, quoted)}</ul></details>`
			: ''
	}`
}
export const quotes = (kind, list = ANSWERS) =>
	list
		.flatMap(a => a.colors.map(c => ({quote: c.quote, k: c.kind, a})))
		.filter(c => c.k === kind)
		.reverse()

export const hero = ({h1, one, t, c, floor = 'lawn'}) => {
	const about = `개 눈높이의 ${FLOORS[floor].name}. ${josa(t.name, '가', '이')} 떨어져 있습니다.`
	return `<div id="hero">
<div class="wrap head"><h1>${h1}</h1><p class="one">${one}</p></div>
<div class="yard">
<canvas id="yard" role="application" tabindex="0" aria-label="${about}"></canvas>
<span class="eyes">강아지 눈</span>
<svg class="paw" id="paw" viewBox="0 0 64 64" aria-hidden="true">
<ellipse cx="32" cy="42" rx="15" ry="12"/><ellipse cx="12" cy="29" rx="6" ry="8"/>
<ellipse cx="25" cy="16" rx="6" ry="9"/><ellipse cx="41" cy="16" rx="6" ry="9"/>
<ellipse cx="53" cy="29" rx="6" ry="8"/></svg>
<p class="hint" role="status">톡 쳐서 물어 오세요</p>
<button type="button" class="eye" id="eye" aria-pressed="false">사람 눈으로 보기</button>
</div>
<div class="wrap walk"><p>오늘 갈 바닥</p>${floorChips(floor, 'floor0')}
<div id="today-one">${todayOne(now, floor)}</div></div>
<div class="wrap"><div class="say" id="say" aria-live="polite">${thrown({t, c}, now, floor)}</div>
<div id="state"></div></div>
</div>`
}

export const box = (floor = 'lawn') => `<section class="wrap" id="box">
<h2>우리 개 장난감 상자</h2>
<p class="lead">담아 두면 산책 나갈 때마다 오늘 바닥에서 가장 잘 튀는 것을 골라 줍니다.
무는 힘을 골랐으면 그에 맞는 것부터 봅니다. 일요일마다 새로 재는 AI 답에 그 장난감이 몇 편
나왔는지도 이어서 적습니다.</p>
<div class="mybox"><label class="src">개 이름
<input data-name maxlength="12" autocomplete="off" placeholder="예: 몽이"></label>
${floorChips(floor, 'floor2')}
<div id="today" aria-live="polite">${boxHtml(now, floor)}</div>
<p class="src" id="save-note" role="status">이 휴대폰에만 저장됩니다.</p></div>
${source(week, ALL_TOYS)}
</section>`

/* 5. 발견: AI의 색 이야기는 누구의 눈을 말했나 */
export const arts = []
/** 답 한 편이 풀 한 포기. 짙은 풀은 색을 말한 답, 파란 풀은 개가 보는 색을 설명한 답 */
export function field(answers, file, alt) {
	const tints = answers.map(a => (has('dogsight')(a) ? 2 : a.colors.length ? 1 : 0))
	const {art, w, h} = grass(tints, seeded(5))
	arts.push([`art/${file}.svg`, art])
	const url = `/art/${file}.svg?${hash(art)}`
	return `<img class="field" src="${url}" width="${w}" height="${h}" loading="lazy" alt="${alt}">`
}
/** 좁은 화면에서는 표의 줄이 카드처럼 접혀서, role로 표라는 것을 남긴다 */
export function askTable() {
	const cells = [
		['AI 답', 'total'],
		['개 눈 설명', 'sight'],
		['색 언급', 'colored'],
		['단단함', 'grade'],
		['치우기', 'wear']
	]
	const line = (name, row, sum) => `<tr role="row"${sum ? ' class="sum"' : ''}>
<th role="rowheader" scope="row">${name}</th>
${each(cells, ([label, key]) => `<td role="cell" data-label="${label}">${row[key]}편</td>`)}</tr>`
	const asked = q => {
		const page = `<a href="/q/${q.slug}/">${esc(q.text)}</a>`
		return line(`${page} <a class="src nb" href="${genrank('q', q.slug)}">GenRank.com 질문</a>`, q)
	}
	return `<table class="ask-table" role="table">
<caption class="src">${dots(db.weeks[0])}~${WEEK} 측정 주, 질문 ${questions.length}개. 문장은 규칙으로 찾았습니다.
단단함과 치우기는 색과 함께 말한 답이고, 한 답이 여러 칸에 들 수 있습니다.</caption>
<thead role="rowgroup"><tr role="row"><th role="columnheader">질문</th>${cells
		.map(([label]) => `<th role="columnheader">${label}</th>`)
		.join('')}</tr></thead>
<tbody role="rowgroup">
${each(
	questions.filter(q => q.dogOnly),
	asked
)}
${line('강아지 질문 합계', dogs, true)}
${each(
	questions.filter(q => !q.dogOnly),
	asked
)}
${line('반려동물 장난감 전체', all, true)}
</tbody></table>`
}
const makerSay = ({maker, quote, ko, url}) => `<blockquote lang="en">“${esc(quote)}”</blockquote>
<p class="src">${maker} 제조사. ${ko} <a href="${url}">원문</a></p>`
const [kongSays, goughnutsSays] = official.makerSays
const latest = (kind, name) => quotes(kind).find(c => new RegExp(name, 'i').test(c.quote))
export function finding() {
	const sky = toys.find(t => t.id === 'kong-puppy')
	const measured = ({t, c}) => {
		const {dog, human} = gap(c.hex, 'lawn')
		return `<li>${pair(c.hex, 'lawn')}<p>${c.name} <span class="nb">사람 눈 ${human} →</span>
<strong class="nb">개 눈 ${dog}</strong></p></li>`
	}
	return `<section class="wrap" id="found">
<h2>강아지 장난감 AI 답 ${dogs.total}편 가운데 개가 잘 보는 색을 설명한 답 ${dogs.sight}편</h2>
<p class="lead">반려동물 장난감 전체로 넓혀도 ${all.total}편 중 ${all.sight}편입니다. 그런데 색이나 시인성을 말한 답은
<strong>${all.colored}편</strong>, 겉이 빨간 KONG 클래식이 나온 답은 <strong>${all.red}편</strong>입니다. 누구의 눈을
말했을까요?</p>
<ul class="gaps">${each([LEAD, {t: sky, c: sky.colors[0]}], measured)}</ul>
<p class="src">초록 잔디와의 색 차이(ΔE). 왼쪽 칸이 개 눈 화면입니다. <a href="/how/#color">계산한 방법</a>.
편수는 문장을 규칙으로 찾아 셌습니다.</p>
<div class="who">
<div><h3>색을 단단함과 함께 말한 답 ${all.grade}편</h3>
<ul>${quoted(latest('grade', 'kong|콩'))}</ul>${makerSay(kongSays)}</div>
<div><h3>색을 치우거나 바꾸는 일과 함께 말한 답 ${all.wear}편</h3>
<ul>${quoted(latest('wear', 'goughnuts'))}</ul>${makerSay(goughnutsSays)}</div>
</div>
<figure>${field([...DOGS, ...ANSWERS.filter(a => !DOGS.includes(a))], 'answers', `답 ${all.total}편`)}
<figcaption class="src">풀 한 포기가 답 한 편. 짙은 풀 ${all.colored - all.sight}포기는 색을 말한 답, 파란 풀
${all.sight}포기는 개가 보는 색을 설명한 답입니다.</figcaption></figure>
${askTable()}
${source(week, ALL_TOYS)}
</section>`
}

/* 6. 첫 화면 /: 찾고, 이번 주 변화를 보고, 근거를 읽고, 고르고, 챙긴다 */
const ring = () => {
	const t = toys.find(t => t.core)
	const chip = (c, i) =>
		`<label><input type="radio" name="ringc" value="${c.id}"${i ? '' : ' checked'}>
<span>${c.name} 링</span></label>`
	return `<section class="wrap" id="chew-test">
<h2>빨간 속이 보이면 바꾸라는데, 누가 보나요</h2>
<div class="two"><div class="ringbox">
<canvas id="ring" width="1040" height="748" role="img" aria-label="링 장난감. 누르면 물어뜯습니다"></canvas>
<span class="eyes" id="ring-eye">강아지 눈</span></div>
<div><div class="chips" role="radiogroup" aria-label="링 색">${each(
		t.colors.filter(c => c.id !== 'black'),
		chip
	)}</div>
<p id="ring-say" class="gap" aria-live="polite">링을 네 번 물어뜯어 보세요.</p>
<div class="go"><button type="button" class="btn" id="bite">물어뜯기</button>
<span id="ring-q" hidden><button type="button" class="btn" data-seen>안 보인다</button>
<button type="button" class="btn line" data-seen>보인다</button></span>
<button type="button" class="btn line" id="ring-flip" hidden>강아지 눈과 번갈아 보기</button></div>
${toySource(t, week)}</div></div>
</section>`
}
const pickItem = (p, i) => {
	const t = toys.find(t => t.id === p.toy)
	return `<li>${quoteHtml(t, p)}
<button type="button" class="btn sm" data-pick="${i}">${t.name} 던지기</button></li>`
}
export const homeBody = () =>
	[
		hero({
			h1: '지금 당신은 강아지입니다',
			one: `AI가 고른 ${/빨강/.test(LEAD.c.name) ? '빨간 ' : ''}장난감, 잔디를 톡 쳐서 물어 오세요`,
			...LEAD
		}),
		`<div class="weekly"><div class="wrap"><div id="weekly">${weeklyHtml(now)}</div>
<p>출처: GenRank.com <a href="${ALL_TOYS[0]}">반려동물 장난감</a></p></div></div>`,
		finding(),
		colorsHtml(toys, week),
		picks.length &&
			`<section class="wrap" id="week"><h2>이번 주 AI의 말을 골라 던지기</h2>
<ul class="picks">${each(picks, pickItem)}</ul></section>`,
		...[box(), cameraHtml(), ring()]
	]
		.filter(Boolean)
		.join('\n')
