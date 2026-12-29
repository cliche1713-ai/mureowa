// 첫 화면과 하위 쪽(/q/, /c/, /b/, /floor/)의 본문, 질문 목록·브랜드·바닥 쪽의 주소
import {inWeek} from './api.mjs'
import {change, weeklyHtml} from './box.mjs'
import {FLOORS, look, ranked} from './cam.mjs'
import * as R from './render.mjs'
import {ringHtml} from './ring.mjs'
import {asked, back, field, finding, list, log, part, quoted, table, tidy} from './sections.mjs'
import {colorsHtml, boxPart, cameraHtml} from './shelf.mjs'
import * as T from './site.mjs'
import {dots, esc, josa} from './util.mjs'

const {all, dogs, week, toys, now, questions, brands} = T
const {genrank, source} = R
const first = T.db.weeks[0]
/* 1. 첫 화면과 장난감·바닥 쪽 */
const hero = (o, floor, h1, one) => R.heroHtml({o, floor, h1, one, now})
const picked = () => part('이번 주 AI의 말을 골라 던지기', `<ul class="picks">${list(now.picks, q => `<li>${quoted(q, 1)}
<button class="btn sm line" data-pick="${now.picks.indexOf(q)}">${
	toys.find(t => t.id === q.toy).name} 던지기</button></li>`)}</ul>`, 'week')
export const homeBody = () => [
	hero(T.LEAD, 'lawn', '지금 당신은 강아지입니다', 'AI가 고른 빨간 장난감이 숨었습니다'),
	`<div class="weekly"><div class="wrap"><div id="weekly">${weeklyHtml(now)}</div>${source(week)}</div></div>`,
	finding(), cameraHtml(), colorsHtml(toys, week), boxPart(now),
	now.picks[0] ? picked() : '', ringHtml(toys.find(t => t.core), week)
].join('\n')
export const floorBody = (floor, o) =>
	hero(o, floor, `${o.at}에서 튀는 색`, `가장 묻히는 ${o.t.name} ${o.c.name}부터 찾아보세요`) +
	colorsHtml(toys, week, floor) + cameraHtml() + boxPart(now, floor)
const record = answers => {
	const names = l => [...new Set(l.map(T.by))].join(', ')
	const rows = T.byWeek.map(({w, all}) => ({w, all, L: inWeek(answers, w)})).filter(r => r.L.length)
	const q = [...new Set(answers.map(a => a.q))]
	return table(['측정 주', '나온 답', '말한 AI'],
		rows.reverse().map(({w, all, L}) => [dots(w), `${all}편 중 ${L.length}편`, esc(names(L))]),
		`나온 질문: ${q.map(s => `<a href="/q/${s}/">${tidy(T.db.questions[s].text)}</a>`).join(', ')}`)
}
export function toyBody(t, o) {
	const cells = c => Object.keys(FLOORS).map(f => look({t, c}, f).dog)
	const floors = table(['색', ...Object.values(FLOORS).map(f => f.name)],
		t.colors.map(c => [c.name, ...cells(c)]),
		`개 눈 화면에서 잰 색 차이(ΔE). ${t.srcKind}가 적은 색: “${esc(t.srcText)}”
<a href="${t.src}">${t.srcKind} 페이지</a>. 그림의 색은 우리가 정한 대표 색입니다.`)
	return [
		hero(o, 'lawn', `${t.name}, 개 눈으로 찾기`,
			`AI 답 ${t.count}편에 나왔습니다. ${t.maker} 브랜드가 나온 답은 ${t.makers}편`),
		part('바닥마다 색이 얼마나 튀나', floors + (t.note ? `<p class="note">${t.note}</p>` : '')),
		colorsHtml([t], week), cameraHtml(),
		part(`AI가 ${josa(t.name, '를', '을')} 말한 기록`, (t.quote ? quoted(t.quote) : '') +
			record(T.ANSWERS.filter(a => a.toys.includes(t.id))) + source(week, genrank('e', t.genrank, t.maker))),
		boxPart(now)
	].join('\n')
}

/* 2. 질문, 카테고리, 브랜드 */
const nameOf = ({url, name, slug}) => `${url ? `<a href="${url}">${esc(name)}</a>` : esc(name)}
${genrank('e', slug, 'GenRank.com').replace('<a', '<a class="src nb"')}`
export const questionListBody = () => `<div class="wrap"><h1>AI에게 물은 질문 ${questions.length}개</h1>
<p class="lead">질문을 누르면 그 답에 나온 이름과 색을 말한 문장이 나옵니다.</p>
${asked()}${source(week)}${back}</div>`
export function questionBody(q) {
	const answers = T.ANSWERS.filter(a => a.q === q.slug)
	const n = {}
	for (const slug of answers.flatMap(a => a.names)) n[slug] = (n[slug] || 0) + 1
	const named = slug => brands.find(b => b.slug === slug) || {slug, name: T.db.entities[slug]}
	const top = Object.keys(n).sort((a, b) => n[b] - n[a]).slice(0, 8)
	const cite = source(week, genrank('q', q.slug, `질문 “${q.text}”`))
	return `<div class="wrap"><h1>${tidy(q.text)}</h1>
<p class="lead">${dots(first)}~${dots(week)} 측정 주의 AI 답 <strong>${q.total}편</strong> 가운데 색을 말한 답
${q.colored}편, 개가 잘 보는 색을 설명한 답 ${q.sight}편.</p>
<div class="gap">${field(answers, `q-${q.slug}`, `이 질문의 답 ${q.total}편`)}</div>${cite}</div>
${part('이 답에 나온 이름', table(['이름', '답'], top.map(s => [nameOf(named(s)), `${n[s]}편`])) + cite)}
${part('색을 말한 문장', (q.colored ? log(T.quotes('', answers), 12)
		: '<p class="lead">이 질문의 답에는 색 이야기가 없습니다.</p>') + back)}`
}
/** 이름은 잔디에서 개 눈에 튀는 색부터, 나머지는 가나다순 */
export const categoryBody = () => {
	const names = brands
		.map(e => ({...e, best: ranked(T.toysOf(e.name), 'lawn')[0], late: inWeek(e.L, week).length}))
		.sort((a, b) => (b.best?.dog || 0) - (a.best?.dog || 0) || a.name.localeCompare(b.name, 'ko'))
	const best = ({best: o, url}) => o ? `${o.t.name} ${o.c.name} <span class="nb">개 눈 ΔE ${o.dog}</span>`
		: `색 확인 전. <a class="nb" href="${url}#cam">비춰 보기</a>`
	return `<div class="wrap"><h1>반려동물 장난감, 개 눈에 튀는 색부터</h1></div>
${colorsHtml(toys, week)}
${part('브랜드마다, 잔디에서 개 눈에 튀는 색', `<p class="lead">GenRank.com이 AI 답 ${all.total}편에서 뽑은 이름입니다.
색을 확인한 제품이 있는 이름은 개 눈 색차(ΔE)가 큰 것부터, 나머지는 가나다순입니다.</p>
${table(['이름', '가장 튀는 색', 'AI 답'], names.map(e =>
		[nameOf(e), best(e), `${e.n}편 <span class="src nb">이번 주 ${e.late}</span>`]))}${source(week)}`)}`
}
export function brandBody(e) {
	const said = T.quotesOf(e)
	const kin = T.toysOf(e.name).map(t => `<a href="/b/${t.id}/">${t.name}</a>`).join(', ')
	return `<div class="wrap"><h1>${esc(e.name)}</h1>
<p class="lead">AI 답 ${all.total}편 중 GenRank.com이 이 이름으로 뽑은 답은 <strong>${e.n}편</strong>입니다.
${said[0] ? '색을 말한 문장도 있습니다.' : '저장한 색 문장 가운데 이 이름만 말한 것은 찾지 못했습니다.'}</p>
${said[0] ? log(said) : ''}${record(e.L)}${source(week, genrank('e', e.slug, e.name))}
<p class="gap">${kin ? `색을 확인한 제품: ${kin}`
		: '이 이름의 제품 색은 아직 확인하지 못했습니다. 아래에서 직접 비춰 보세요.'}</p></div>
${cameraHtml()}`
}

/* 3. 주소, 제목, 설명. 나머지는 src/pages.mjs와 src/story.mjs에 있다 */
export function questionList() {
	const n = questions.length
	return {
		url: '/q/',
		name: '질문',
		title: `AI에게 물은 장난감 질문 ${n}개, 색 이야기는 몇 편`,
		desc: `강아지 질문의 AI 답 ${dogs.total}편 중 색을 말한 답 ${dogs.colored}편, 개 눈 색을 설명한 답
${dogs.sight}편. 질문마다 나눠 셌습니다.`,
		og: {file: 'questions', floor: 'dry', line: `질문 ${n}개의 색 이야기`},
		body: questionListBody
	}
}
export function brand(e) {
	const best = ranked(T.toysOf(e.name), 'lawn')[0]
	const said = best
		? `${best.t.name} ${josa(best.c.name, '는', '은')} 초록 잔디에서 개 눈 색 차이가 ${best.dog}입니다.`
		: '색을 아직 확인하지 못해, 우리 집 바닥에서 카메라로 비춰 보게 했습니다.'
	return {
		url: e.url,
		name: e.name,
		title: `${e.name}, 우리 개 바닥에서 개 눈에 튈까`,
		desc: `${e.name}. ${said} GenRank.com이 이 이름을 뽑은 AI 답은 ${all.total}편 중 ${e.n}편입니다.`,
		og: {t: toys.at(-1), c: toys.at(-1).colors[0], ...best, file: `n-${T.hash(e.slug)}`, line: e.name},
		boot: {},
		body: () => brandBody(e)
	}
}
export function floor(key) {
	const {name} = FLOORS[key]
	const list = ranked(toys, key)
	const [best, dull] = [list[0], list.at(-1)]
	return {
		url: `/floor/${key}/`,
		name,
		title: `${name}에서 개 눈에 튀는 장난감 색`,
		desc: `개 눈 화면에서 잰 ${name} 위 색 차이는 ${best.t.name} ${josa(best.c.name, '가', '이')} ${best.dog}로
가장 크고, ${dull.t.name} ${josa(dull.c.name, '가', '이')} ${dull.dog}로 가장 작습니다.`,
		og: {...dull, file: `f-${key}`, floor: key, line: `${name}에서 튀는 색`},
		boot: {toy: dull.t.id, color: dull.c.id, floor: key},
		body: () => floorBody(key, dull)
	}
}
const links = list => `<ul>${list.map(([url, name]) => `<li><a href="${url}">${name}</a></li>`).join('')}</ul>`
export const index = () => `<section class="wrap" id="index"><h2>장난감, 브랜드, 바닥마다 보기</h2><div class="idx">
<div><h3>장난감</h3>${links(toys.map(t => [`/b/${t.id}/`, t.name]))}</div>
<div><h3>브랜드</h3>${links([...brands.slice(0, 5).map(e => [e.url, esc(e.name)]),
	['/c/products-pets-toys/', `이름 ${brands.length}개, 튀는 색부터`]])}</div>
<div><h3>바닥과 질문</h3>${links([...Object.entries(FLOORS).map(([key, f]) => [`/floor/${key}/`, f.name]),
	['/q/', `질문 ${questions.length}개`]])}</div></div>${source(week)}</section>`
