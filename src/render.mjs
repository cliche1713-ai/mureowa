// data/genrank_toys.json(src/api.mjs가 쌓은 GenRank.com 답)에서 편수와 문장을 세고, 그 값으로 모든 쪽의 본문을 만든다.
import crypto from 'node:crypto'
import fs from 'node:fs'
import * as A from './app.mjs'
import {FLOORS, gap, ranked, seeded} from './vision.mjs'

const {ALL_TOYS, each, esc, genrank, josa, source} = A
const read = file => JSON.parse(fs.readFileSync(`data/${file}.json`, 'utf8'))
export const [db, official, status] = ['genrank_toys', 'official_toys', 'status'].map(read)
const [RULES, AI] = ['color_rules', 'ai_names'].map(read)
export const hash = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 8)

/* 1. 세기: 답 한 편(질문 하나 × AI 하나 × 측정 주 하나)이 한 번씩 들어간다 */
const ANSWERS = db.answers
export const [before, week] = db.weeks.slice(-2)
export const WEEK = A.dots(week)
export const next = new Date(Date.parse(week) + 7 * 864e5).toISOString().slice(0, 10)
const has = kind => a => a.colors.some(c => c.kind === kind)
const inWeek = (list, w) => list.filter(a => a.week === w)
const count = list => ({
	total: list.length,
	sight: list.filter(has('dogsight')).length, // 개가 잘 보는 색을 설명
	colored: list.filter(a => a.colors.length).length, // 색이나 시인성을 말함
	grade: list.filter(has('grade')).length, // 색을 단단함과 함께 말함
	wear: list.filter(has('wear')).length, // 색을 치우거나 바꾸는 일과 함께 말함
	red: list.filter(a => a.toys.includes('kong-classic')).length // 겉이 빨강 하나인 장난감이 나옴
})
const DOGS = ANSWERS.filter(a => db.questions[a.q].dogOnly)
export const all = count(ANSWERS)
export const dogs = count(DOGS)
export const questions = Object.entries(db.questions)
	.map(([slug, q]) => ({slug, ...q, ...count(ANSWERS.filter(a => a.q === slug))}))
	.sort((a, b) => b.dogOnly - a.dogOnly || b.colored - a.colored)
const byWeek = db.weeks.map(w => ({w, ...count(inWeek(DOGS, w)), of: count(inWeek(ANSWERS, w))}))
/** 이번 주 강아지 질문의 답, 그 가운데 개 눈 설명, 설명이 없는 채로 이어진 주의 수 */
const lastSight = byWeek.findLastIndex(row => row.sight)
const track = {
	dogs: byWeek.at(-1).total,
	sight: byWeek.at(-1).sight,
	dry: byWeek.length - 1 - lastSight
}

/* 2. 색을 확인한 장난감 여섯과 그 장난감을 말한 AI 문장 */
const aiName = a => esc(AI[a.ai] || AI[a.ai.split('/')[0]] || a.ai)
const from = (a, text) => ({
	text,
	by: aiName(a),
	week: a.week,
	q: a.q,
	qText: db.questions[a.q].text
})
function bestQuote({id, match, pick}, list) {
	const [first, own] = [new RegExp(pick || '$^'), new RegExp(match, 'i')]
	const colored = c => (first.test(c.quote) ? 5 : own.test(c.quote) && c.kind !== 'name' ? 1 : -1)
	const found = list
		.flatMap(a => [
			...a.colors.map(c => ({a, text: c.quote, rank: colored(c)})),
			...(a.say[id] ? [{a, text: a.say[id], rank: first.test(a.say[id]) ? 2 : 0}] : [])
		])
		.filter(({rank, text}) => rank >= 0 && text.length < 130 && /[가-힣]/.test(text))
		.filter(({text}) => !/:$|moderate|\[|보다 /.test(text))
		.sort((x, y) => y.rank - x.rank || y.a.week.localeCompare(x.a.week))[0]
	return found ? from(found.a, found.text.replace(/\*/g, '')) : null
}
export const toys = official.toys.map(({match, brand, pick, ...t}) => {
	const list = ANSWERS.filter(a => a.toys.includes(t.id))
	const makers = ANSWERS.filter(a => a.brands.includes(t.maker)).length
	const [was, now] = [before, week].map(w => inWeek(list, w).length)
	return {
		...t,
		count: list.length,
		makers,
		was,
		now,
		quote: bestQuote({id: t.id, match, pick}, list)
	}
})
/** 이번 주 답에서 장난감마다 한 문장. 색을 말한 문장부터 */
const pickOf = t =>
	inWeek(ANSWERS, week)
		.filter(a => a.say[t.id]?.length < 130)
		.map(a => {
			const text = a.say[t.id]
			const fits = ([re, id]) =>
				new RegExp(re).test(text) && (!id || t.colors.some(c => c.id === id))
			const [, color = '', told = ''] = RULES.told.find(fits) || []
			return {toy: t.id, color, told, ...from(a, text)}
		})
		.sort((x, y) => !!y.told - !!x.told || x.text.length - y.text.length)[0]
const picks = toys
	.map(pickOf)
	.filter(Boolean)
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
export const brandUrl = slug => `/b/${A.segment(slug)}/`
export const brands = Object.entries(db.entities)
	.map(([slug, name]) => ({slug, name, L: ANSWERS.filter(a => a.names.includes(slug))}))
	.filter(e => e.L.length >= 6 && !/[/\\]/.test(e.slug) && !toys.some(t => t.id === e.slug))
	.sort((a, b) => b.L.length - a.L.length)
	.slice(0, 40)
/** 그 이름의, 색을 확인한 장난감. 제품 이름이면 그 제품만, 제조사 이름이면 그 제조사 것 모두 */
export const toysOf = name => {
	const exact = official.toys.filter(t => new RegExp(t.match, 'i').test(name)).map(t => t.id)
	const maker = t => name.toLowerCase().includes(t.maker.toLowerCase().replace('!', ''))
	return toys.filter(t => (exact.length ? exact.includes(t.id) : maker(t)))
}
/** 이 이름만 부른 색 문장. 다른 브랜드나 같은 브랜드의 다른 제품을 함께 부른 줄은 뺀다 */
function quotesOf({name, L}) {
	const words = name
		.toLowerCase()
		.split(/[\s()]+/)
		.filter(Boolean)
	const rivals = [RULES.others, ...official.toys.map(t => t.brand), ...RULES.lines]
	const others = rivals.map(re => new RegExp(re, 'i')).filter(re => !re.test(name))
	return L.flatMap(a => a.colors.map(c => ({...c, a})))
		.filter(c => words.every(w => c.quote.toLowerCase().includes(w)))
		.filter(c => !others.some(re => re.test(c.quote)))
		.slice(-3)
}

/* 4. 여러 쪽이 함께 쓰는 구역 */
const table = (heads, rows) => `<table>
<thead><tr>${each(heads, h => `<th scope="col">${h}</th>`)}</tr></thead>
<tbody>
${each(rows, cells => `<tr>${cells.map(c => `<td>${c}</td>`).join('')}</tr>`)}</tbody></table>`
const quoted = ({a, quote, kind}) => `<li><blockquote>“${esc(quote)}”</blockquote>
<p class="src">${kind ? `${RULES.kinds[kind].label}. ` : ''}${aiName(a)}, ${A.dots(a.week)} 측정 주.
출처: GenRank.com <a href="${genrank('q', a.q)}">질문 “${esc(db.questions[a.q].text)}”</a></p></li>`
function log(quotes, open = quotes.length) {
	const rest = quotes.slice(open)
	return `<ul class="log">${each(quotes.slice(0, open), quoted)}</ul>${
		rest.length
			? `<details><summary>나머지 ${rest.length}문장 모두 보기</summary>
<ul class="log">${each(rest, quoted)}</ul></details>`
			: ''
	}`
}
const quotes = (kind, list = ANSWERS) =>
	list
		.flatMap(a => a.colors.map(c => ({quote: c.quote, k: c.kind, a})))
		.filter(c => c.k === kind)
		.reverse()
const hero = ({h1, one, t, c, floor = 'lawn'}) => {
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
<div class="wrap walk"><p>오늘 갈 바닥</p>${A.floorChips(floor, 'floor0')}
<div id="today-one">${A.todayOne(now, floor)}</div></div>
<div class="wrap"><div class="say" id="say" aria-live="polite">${A.thrown({t, c}, now)}</div>
<div id="state"></div></div>
</div>`
}
const colors = ({only, floor = 'lawn'} = {}) => `<section class="wrap" id="colors">
<h2><span data-floor-name>${FLOORS[floor].name}에서</span> 튀는 색 고르기</h2>
<p class="lead">왼쪽 칸이 개 눈 화면, 오른쪽 칸이 사람 눈입니다. 숫자는 바닥과의 색 차이(ΔE)이고 클수록 튑니다.</p>
${A.floorChips(floor, 'floor1')}
<div class="ask">
<label>무는 힘 <select id="chew"><option value="">모두</option><option value="puppy">9개월이 안 된
강아지</option>
<option value="mid">보통으로 무는 개</option><option value="hard">세게 무는 개</option></select></label>
<label>몸무게(kg) <input id="kg" type="number" inputmode="decimal" min="1" max="90" step="0.1"
placeholder="예: 7"></label>
<label class="w">장난감 이름 <input id="find" type="search" placeholder="KONG, 링, 파랑"></label>
</div>
<p class="src" id="kg-note" role="status"></p>
<div id="list">
${A.rows(only ? toys.filter(t => t.id === only) : toys, {floor, week, open: 2})}</div>
${source(week, ALL_TOYS)}
</section>`
const box = (floor = 'lawn') => `<section class="wrap" id="box">
<h2>우리 개 장난감 상자</h2>
<p class="lead">담아 두면 산책 나갈 때마다 오늘 바닥에서 가장 잘 튀는 것을 골라 줍니다.
무는 힘을 골랐으면 그에 맞는 것부터 봅니다. 일요일마다 새로 재는 AI 답에 그 장난감이 몇 편
나왔는지도 이어서 적습니다.</p>
<div class="mybox"><label class="src">개 이름
<input data-name maxlength="12" autocomplete="off" placeholder="예: 몽이"></label>
${A.floorChips(floor, 'floor2')}
<div id="today" aria-live="polite">${A.boxHtml(now, floor)}</div>
<p class="src" id="save-note" role="status">이 휴대폰에만 저장됩니다.</p></div>
${source(week, ALL_TOYS)}
</section>`
const camera = () => `<section class="wrap" id="cam">
<h2>우리 집 장난감 비춰 보기</h2>
<p class="lead">장난감을 바닥에 놓고 가운데 동그라미에 맞추세요. 사진은 휴대폰 안에서만 바꾸고 보내지 않습니다.</p>
<div class="two"><div><div class="lensbox">
<canvas id="lens" width="480" height="480" role="img"
aria-label="카메라 화면. 왼쪽은 개 눈, 오른쪽은 사람 눈"></canvas>
<span class="eyes">강아지 눈</span><span class="eyes r">사람 눈</span></div>
<input type="range" id="split" min="0" max="100" value="50" aria-label="개 눈과 사람 눈의 경계 밀기"></div>
<div><p id="lens-say" role="status">가운데와 둘레의 색 차이를 잽니다</p>
<div class="go"><button type="button" class="btn" id="cam-on">카메라 켜기</button>
<button type="button" class="btn line" id="cam-off" hidden>끄기</button>
<label class="btn line file">사진 고르기<input type="file" id="photo" accept="image/*"></label></div>
<div id="cam-state"></div>
<div class="pre" role="group" aria-label="보기 그림">
<button type="button" data-pre="a">잔디 위 빨강</button> <button type="button" data-pre="b">잔디 위 주황과
파랑</button>
<button type="button" data-pre="c">마루 위 초록 링</button> <button type="button" data-pre="d">마른 풀 위
파랑</button></div>
<div class="go"><button type="button" class="btn" id="card">두 눈 비교 카드 만들기</button></div>
<p class="src" id="cam-note" role="status">카드에는 사진 속 집 안이 들어갑니다.</p></div></div>
</section>`
const item = (url, name) => `<li><a href="${url}">${esc(name)}</a></li>`
const index = () => `<section class="wrap" id="index">
<h2>장난감, 브랜드, 바닥마다 따로 보기</h2>
<div class="idx">
<div><h3>장난감</h3><ul>
${each(toys, t => item(`/b/${t.id}/`, t.name))}</ul></div>
<div><h3>브랜드</h3><ul>
${each(brands.slice(0, 5), e => item(brandUrl(e.slug), e.name))}
${item('/c/products-pets-toys/', `이름 ${brands.length}개 모두`)}</ul></div>
<div><h3>바닥과 질문</h3><ul>
${each(Object.entries(FLOORS), ([key, f]) => item(`/floor/${key}/`, f.name))}
${item('/q/', `질문 ${questions.length}개`)}</ul></div>
</div>
${source(week, ALL_TOYS)}
</section>`

/* 5. 발견: AI의 색 이야기는 누구의 눈을 말했나 */
export const arts = []
/** 답 한 편이 풀 한 포기. 짙은 풀은 색을 말한 답, 파란 풀은 개가 보는 색을 설명한 답 */
function field(answers, file, alt) {
	const r = seeded(5)
	const [cols, step] = [34, 13]
	const blades = answers.map((a, i) => {
		const [x, y] = [(i % cols) * step + 4, Math.floor(i / cols) * step + 15]
		const k = ((r() - 0.5) * 6).toFixed(1)
		const tint = has('dogsight')(a) ? '#174a96' : a.colors.length ? '#6d632d' : '#c3b77e'
		return `<path d="M${x} ${y}q0 -6 ${k} -11q3 5 3 11z" fill="${tint}"/>`
	})
	const size = [cols * step, Math.ceil(answers.length / cols) * step + 6]
	const head = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size.join(' ')}">`
	const art = `${head}\n${blades.join('\n')}\n</svg>\n`
	arts.push([`art/${file}.svg`, art])
	const url = `/art/${file}.svg?${hash(art)}`
	return `<img class="field" src="${url}" width="${size[0]}" height="${size[1]}"
loading="lazy" alt="${alt}">`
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
<caption class="src">${A.dots(db.weeks[0])}~${WEEK} 측정 주, 질문 ${questions.length}개. 문장은 규칙으로 찾았습니다.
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
		return `<li>${A.pair(c.hex, 'lawn')}<p>${c.name} <span class="nb">사람 눈 ${human} →</span>
<strong class="nb">개 눈 ${dog}</strong></p></li>`
	}
	return `<section class="wrap" id="found">
<h2>강아지 장난감 AI 답 ${dogs.total}편 가운데 개가 잘 보는 색을 설명한 답 ${dogs.sight}편</h2>
<p class="lead">반려동물 장난감 전체로 넓혀도 ${all.total}편 중 ${all.sight}편입니다. 그런데 색이나 시인성을 말한 답은
<strong>${all.colored}편</strong>, 겉이 빨간 KONG 클래식이 나온 답은 <strong>${all.red}편</strong>입니다. 누구의 눈을
말했을까요?</p>
<ul class="gaps">${each([LEAD, {t: sky, c: sky.colors[0]}], measured)}</ul>
<p class="src">초록 잔디와의 색 차이(ΔE). 왼쪽 칸이 개 눈 화면입니다. <a href="/how/">계산한 방법</a>.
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
${A.toySource(t, week)}</div></div>
</section>`
}
const pickItem = (p, i) => {
	const t = toys.find(t => t.id === p.toy)
	return `<li>${A.quoteHtml(t, p)}
<button type="button" class="btn sm" data-pick="${i}">${t.name} 던지기</button></li>`
}
export const homeBody = () =>
	[
		hero({
			h1: '지금 당신은 강아지입니다',
			one: `AI가 고른 ${/빨강/.test(LEAD.c.name) ? '빨간 ' : ''}장난감, 잔디를 톡 쳐서 물어 오세요`,
			...LEAD
		}),
		`<div class="weekly"><div class="wrap"><div id="weekly">${A.weeklyHtml(now)}</div>
<p>출처: GenRank.com <a href="${ALL_TOYS[0]}">반려동물 장난감</a></p></div></div>`,
		finding(),
		colors(),
		picks.length &&
			`<section class="wrap" id="week"><h2>이번 주 AI의 말을 골라 던지기</h2>
<ul class="picks">${each(picks, pickItem)}</ul></section>`,
		...[box(), camera(), ring(), index()]
	]
		.filter(Boolean)
		.join('\n')

/* 7. 따로 열리는 쪽 */
const link = e => {
	const own = brands.some(b => b.slug === e.slug)
	const name = own ? `<a href="${brandUrl(e.slug)}">${esc(e.name)}</a>` : esc(e.name)
	return `${name} <a class="src nb" href="${genrank('e', e.slug)}">GenRank.com 원문</a>`
}
const record = list => {
	const rows = [...db.weeks]
		.reverse()
		.map(w => [w, inWeek(list, w)])
		.filter(([, l]) => l.length)
	const names = l => [...new Set(l.map(aiName))].join(', ')
	const asked = [...new Set(list.map(a => a.q))]
	return `${table(
		['측정 주', '답', '말한 AI'],
		rows.map(([w, l]) => [A.dots(w), `${l.length}편`, names(l)])
	)}
<p class="src gap">나온 질문:
${asked.map(q => `<a href="/q/${q}/">${esc(db.questions[q].text)}</a>`).join(', ')}</p>`
}
const back = '<p class="more"><a class="btn" href="/">잔디에서 직접 찾아보기</a></p>'
export const questionListBody =
	() => `<div class="wrap"><h1>AI에게 물은 질문 ${questions.length}개</h1>
<p class="lead">질문을 누르면 그 답에 나온 이름과 색을 말한 문장이 나옵니다.</p>
${askTable()}${source(week, ALL_TOYS)}${back}</div>`
export function questionBody(q) {
	const answers = ANSWERS.filter(a => a.q === q.slug)
	const tally = {}
	for (const slug of answers.flatMap(a => a.names)) tally[slug] = (tally[slug] || 0) + 1
	const top = Object.entries(tally)
		.sort((a, b) => b[1] - a[1])
		.slice(0, 8)
	const said = answers.flatMap(a => a.colors.map(c => ({...c, a}))).reverse()
	const cite = source(week, [genrank('q', q.slug), `질문 “${q.text}”`])
	return `<div class="wrap"><h1>${esc(q.text)}</h1>
<p class="lead">${A.dots(db.weeks[0])}~${WEEK} 측정 주의 AI 답 <strong>${q.total}편</strong> 가운데 색을 말한 답
${q.colored}편, 개가 잘 보는 색을 설명한 답 ${q.sight}편.</p>
${field(answers, `q-${q.slug}`, `이 질문의 답 ${q.total}편`)}${cite}</div>
<section class="wrap"><h2>자주 나온 이름</h2>
${table(
	['이름', '답'],
	top.map(([slug, n]) => [link({slug, name: db.entities[slug]}), `${n}편`])
)}${cite}</section>
<section class="wrap"><h2>색을 말한 문장</h2>
${said.length ? log(said, 12) : '<p class="lead">이 질문의 답에는 색 이야기가 없습니다.</p>'}${back}</section>`
}
export const categoryBody =
	() => `<div class="wrap"><h1>반려동물 장난감, 개 눈에 튀는 색부터</h1></div>
${colors()}
<section class="wrap"><h2>답에 자주 나온 이름</h2>
<p class="lead">GenRank.com이 AI 답 ${all.total}편에서 뽑은 이름이고 많이 나온 순서입니다. 품질 순위가 아닙니다.</p>
${table(
	['이름', '답', '이번 주'],
	brands.map(e => [link(e), `${e.L.length}편`, `${inWeek(e.L, week).length}편`])
)}
${source(week, ALL_TOYS)}</section>
${index()}`
export const floorBody = (floor, {t, c}) =>
	hero({
		...{t, c, floor, h1: `${FLOORS[floor].name}에서 튀는 색`},
		one: `가장 묻히는 ${t.name} ${c.name}부터 찾아보세요`
	}) +
	colors({floor}) +
	box(floor)
export function toyBody(t, dull) {
	const floors = Object.entries(FLOORS)
	const gaps = t.colors.map(c => [c.name, ...floors.map(([key]) => gap(c.hex, key).dog)])
	return `${hero({
		...{t, c: dull, h1: `${t.name}, 개 눈으로 찾기`},
		one: `AI 답 ${t.count}편에 나왔습니다. ${t.maker} 브랜드가 나온 답은 ${t.makers}편`
	})}
<section class="wrap"><h2>바닥마다 색이 얼마나 튀나</h2>
${table(['색', ...floors.map(([, f]) => f.name)], gaps)}
<p class="src gap">개 눈 화면에서 잰 색 차이(ΔE). ${t.srcKind}가 적은 색: “${esc(t.srcText)}”
<a href="${t.src}">${t.srcKind} 페이지</a>. 그림의 색은 우리가 정한 대표 색입니다.</p>
${t.note ? `<div class="note"><p>${t.note}</p></div>` : ''}</section>
${colors({only: t.id})}
<section class="wrap"><h2>AI가 ${josa(t.name, '를', '을')} 말한 기록</h2>
${A.quoteHtml(t)}${record(ANSWERS.filter(a => a.toys.includes(t.id)))}
${A.toySource(t, week)}</section>
${box()}`
}
export function brandBody(e) {
	const said = quotesOf(e)
	const unknown = '이 이름의 제품 색은 아직 확인하지 못했습니다. 아래에서 직접 비춰 보세요.'
	const kin = toysOf(e.name).map(t => `<a href="/b/${t.id}/">${t.name}</a>`)
	return `<div class="wrap"><h1>${esc(e.name)}</h1>
<p class="lead">AI 답 ${all.total}편 중 GenRank.com이 이 이름으로 뽑은 답은 <strong>${e.L.length}편</strong>입니다.
${
	said.length
		? '색을 말한 문장도 있습니다.'
		: '이 이름의 색이 개에게 어떻게 보이는지 말한 답은 없습니다.'
}</p>
${said.length ? log(said) : ''}${record(e.L)}
${source(week, [genrank('e', e.slug), e.name], ALL_TOYS)}
<p class="gap">${kin.length ? `색을 확인한 제품: ${kin.join(', ')}` : unknown}</p></div>
${camera()}`
}
export function foundBody() {
	const cite = source(week, ALL_TOYS)
	const toyCell = t =>
		`<a href="/b/${t.id}/">${t.name}</a>
<a class="src nb" href="${genrank('e', t.genrank)}">GenRank.com 원문</a>`
	const eye = ({t, c, d}) => [
		`${toyCell(t)} ${c.name}`,
		A.pair(c.hex, 'lawn'),
		d,
		gap(c.hex, 'lawn').human
	]
	const days = byWeek.map(({w, sight, total, of}) => [
		...[A.dots(w), `${total}편`, `${sight}편`, `${of.total}편`, `${of.sight}편`, `${of.colored}편`]
	])
	const heads = ['측정 주', '강아지 질문', '개 눈 설명', '전체', '개 눈 설명', '색 언급']
	return `<div class="wrap"><h1>AI의 색 이야기는 누구의 눈을 말했나</h1></div>
${finding()}
<section class="wrap" id="change"><h2>${A.dots(before)}에서 ${WEEK}로</h2>
${table(
	['장난감', A.dots(before).slice(5), WEEK.slice(5)],
	toys.map(t => [toyCell(t), `${t.was}편`, `${t.now}편`])
)}
<p class="src gap">두 주 모두 같은 질문 ${questions.length}개입니다. 한 주의 답이 적어 한두 편은 우연일 수
있습니다.</p>${cite}</section>
<section class="wrap" id="log"><h2>개 눈 설명은 언제 나올까, 주마다 센 기록</h2>
${table(heads, days.reverse())}
<p class="src gap">다음 측정 주는 ${A.dots(next)}입니다.</p>${cite}</section>
<section class="wrap"><h2>초록 잔디 위 색을 두 눈으로 재면</h2>
${table(['장난감', '두 눈', '개', '사람'], ranked(toys, 'lawn').map(eye))}${cite}</section>
<section class="wrap"><h2>개가 잘 보는 색을 설명한 답 ${all.sight}편</h2>${log(quotes('dogsight'))}
<p class="lead">잘 보인다고만 하고 누구 눈인지 말하지 않은 문장은 따로 셌습니다.</p>${log(quotes('visible'))}</section>
<section class="wrap"><h2>색을, 치우거나 바꾸는 일과 함께 말한 답
${all.wear}편</h2>${log(quotes('wear'), 4)}</section>
<section class="wrap"><h2>색을 단단함과 함께 말한 답 ${all.grade}편</h2>${log(quotes('grade'), 4)}</section>
<section class="wrap"><h2>세는 방법</h2>
<p class="lead">답을 문장으로 나눠 색 이름과 ‘색감’, ‘시인성’ 같은 말이 든 문장을 규칙으로 뽑고 한 번만 분류했습니다. 규칙이 놓친 문장이 있을 수 있습니다.
상품명에 붙은 색은 셌고, 솜 색과 불빛, 오렌지처럼 색이 아닌 이름은 뺐습니다. 이름이 나온 답을 셌고, 권했는지는 가리지 않았습니다. 질문은 좋은 장난감을 물은 것이고 색을
묻지는 않았습니다.</p>
<p class="lead"><a href="${REPO}/blob/main/data/color_rules.json">분류 규칙</a>과
<a href="/data/genrank_toys.json">뽑은 문장 전부</a>를 열어 두었습니다.</p>${cite}</section>`
}
export const REPO = 'https://github.com/cliche1713-ai/mureowa'
export function howBody() {
	const checks = JSON.parse(fs.readFileSync('docs/phone-check.json', 'utf8'))
	const sum = (...keys) =>
		checks.reduce((n, row) => n + keys.reduce((m, key) => m + row[key], 0), 0)
	const widths = [...new Set(checks.map(row => row.w))].join(', ')
	const shot = (
		file,
		title,
		why
	) => `<figure><img src="/phone/${file}.png" loading="lazy" alt="${title}">
<figcaption><strong>${title}.</strong> ${why}</figcaption></figure>`
	return `<div class="wrap how"><h1>개 눈에 가까운 색으로 바꾼 방법</h1>
<p>개는 색을 느끼는 세포가 두 가지입니다(약 429nm, 555nm). 사람은 세 가지라 빨강과 초록을 쉽게 가르지만, 두 가지로는 비슷하게 보입니다. Neitz, Geist,
Jacobs, <a href="https://www.cambridge.org/core/product/5A30E35A384D10B6A2B46B01C896D3D5">
Color vision in the dog</a>, 1989.</p>
<h2>쓴 식과 숫자</h2>
<p>개의 눈을 그대로 옮긴 공개 변환식은 찾지 못해, 사람의 적록 색각 변환식을 빌렸습니다. Machado, Oliveira, Fernandes,
<a href="https://pubmed.ncbi.nlm.nih.gov/19834201/">A physiologically-based model for simulation of
color vision deficiency</a>, 2009, 녹색형 1.0.
코드는 <a href="${REPO}/blob/main/src/vision.mjs">src/vision.mjs</a>에 있습니다.</p>
<p>색 차이는 ΔE(CIE 1976)입니다. 30 미만은 ‘바닥에 묻힘’, 30 이상 50 미만은 ‘조금 튐’, 50 이상은 ‘또렷하게 튐’이고, 이 구간은 우리가
정했습니다.</p>
<h2>한계</h2>
<ul class="log"><li>식과 ΔE 모두 사람을 기준으로 만든 것이라, 개가 느끼는 차이의 크기는 아닙니다.</li>
<li>개는 냄새, 소리, 움직임으로도 찾습니다. 색이 묻힌다고 못 찾는다는 뜻이 아닙니다.</li>
<li>걸린 시간과 친 횟수는 이 화면을 만진 사람의 기록입니다. 두 번째에는 요령이 생깁니다.</li>
<li>바닥과 장난감의 색은 우리가 고른 대표 색입니다. 카메라 색은 조명에 따라 달라집니다.</li></ul>
<h2>안 될 때 보이는 화면</h2>
<ul class="log"><li><a href="/?demo=empty#colors">찾는 장난감이 없을 때</a></li><li><a href="/?demo=slow">연결이
느릴 때</a></li>
<li><a href="/?demo=api">GenRank.com의 새 답을 받지 못했을 때</a></li><li><a href="/?demo=nocam#cam">카메라를 켤 수
없을 때</a></li></ul>
<h2 id="phone">휴대폰 화면을 이렇게 짠 까닭</h2>
<p>산책 나가는 문 앞에서 한 손으로 여는 쪽이라, 세로로 든 휴대폰을 먼저 정하고 넓은 화면은 거기서 늘렸습니다. 바탕은 마른 풀 종이(#f3edd2), 글자는
먹(#25230f), 누를 것과 개 눈 쪽 숫자만 파랑(#174a96)입니다. 셋 다 개 눈 화면에 남는 색입니다. 빨강은 사람 눈으로 본 장난감에서만 나타나, 그 순간이 발견이
되게 했습니다.</p>
<div class="shots">${shot('home-390', '열자마자', '시작 단추와 설명 창이 없습니다. 앞발 그림이 칠 곳을 보여 줍니다.')}
${shot('both-390', '두 색의 기록', '왼쪽은 늘 개 눈, 오른쪽은 늘 사람 눈입니다. 두 숫자만 크게 씁니다.')}
${shot('table-390', '질문마다 센 표', '옆으로 밀지 않게, 질문이 한 줄을 다 쓰고 숫자 다섯이 그 아래 섭니다.')}</div>
<p>폭 ${widths}px에서 ${checks.length}번 쟀습니다. 가로로 넘친 것 ${sum('over')}곳, 높이 44px보다 낮은 단추 ${sum('tap')}개,
15px보다 작은 글자 ${sum('small')}곳, 잘리거나 갈라진 글자 ${sum('cut', 'wrap')}곳입니다.</p>
<h2>자료를 새로 받는 때</h2>
<p>매일 아침 GenRank.com에 새 측정이 끝났는지 묻고, 끝났을 때만 답을 받아 저장한 기록에 더합니다.</p>
${source(week, ALL_TOYS)}</div>`
}
export const lostBody = () => `<div class="wrap"><h1>여기는 풀뿐입니다</h1>
<p class="lead">주소가 바뀌었거나 없는 쪽입니다.</p>${back}</div>`
