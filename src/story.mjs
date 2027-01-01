// 쪽마다의 본문. 주소와 제목은 src/pages.mjs가 정하고, 긴 해설은 web/data/how.json에 있다
import {inWeek, read} from './api.mjs'
import {NOTICE} from './app.mjs'
import * as R from './links.mjs'
import {boxPart, oneOf, pair} from './render.mjs'
import {cameraHtml, heroHtml} from './shell.mjs'
import * as T from './site.mjs'
import {FLOORS, look, ranked} from './vision.mjs'

const {all, dogs, week, toys, now, questions, brands} = T
const {asked, back, field, finding, list, log, part, table} = T
const {change, colorsHtml, dots, esc, genrank, josa, quoted, source, tidy} = R
const first = T.db.weeks[0]
const HOW = read('how')
/* 1. 첫 화면과 장난감·바닥 쪽 */
const hero = (o, floor, h1, one) => heroHtml({o, floor, h1, one, now})
const picked = () => part('이번 주 AI의 말을 골라 던지기', `<ul class="picks">${list(now.picks, q => `<li>${
	quoted(q, 1)}
<button class="btn sm line" data-pick="${now.picks.indexOf(q)}">${
	toys.find(t => t.id === q.toy).name} 던지기</button></li>`)}</ul>`, 'week')
/** 물어뜯는 링. 움직임은 src/yard.mjs의 openRing() */
const ringHtml = (t, week) => `<section class="wrap" id="chew-test">
<h2>빨간 속이 보이면 바꾸라는데, 누가 보나요</h2>
<div class="two"></div>
<p class="src">근거: ${genrank('e', t.genrank, `GenRank.com ${t.maker}`)} ${
	dots(week)} 측정 주</p></section>`
export const homeBody = (lead = T.LEAD) => [
	hero(lead, 'lawn', '지금 당신은 강아지입니다', oneOf(lead, {lead: lead.key})),
	`<div class="weekly"><div class="wrap"><div id="weekly">${R.weeklyHtml(now)}</div>${
		source(week)}</div></div>`,
	finding(true), cameraHtml(), colorsHtml(toys, week), boxPart(now),
	now.picks[0] ? picked() : '', ringHtml(toys.find(t => t.core), week)
].join('\n')
export const floorBody = (floor, o) =>
	hero(o, floor, `${o.at}에서 튀는 색`, `가장 묻히는 ${o.t.name} ${o.c.name}부터 찾아보세요`) +
	colorsHtml(toys, week, floor) + cameraHtml() + boxPart(now)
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
			record(T.ANSWERS.filter(a => a.toys.includes(t.id))) +
			source(week, genrank('e', t.genrank, t.maker)), 'said'),
		boxPart(now)
	].join('\n')
}

/* 2. 질문, 카테고리, 브랜드 */
/** 이 질문의 답에 나온 장난감마다, 개 눈으로 찾아보는 /b/<장난감>/로 잇는다 */
const tryToys = (answers, cite) => {
	const list = toys.map(t => ({t, n: answers.filter(a => a.toys.includes(t.id)).length}))
		.filter(o => o.n).sort((a, b) => b.n - a.n)
	const row = ({t, n}) => {
		const o = ranked([t], 'lawn').at(-1)
		return `<li class="opt">${pair(o)}<div><h3>${t.name} ${o.c.name}</h3>
<p>이 질문의 답 ${answers.length}편 중 ${n}편 <span>· 잔디에서
<span class="nb">개 눈 ΔE ${o.dog}</span>, ${o.word}</span></p></div>
<div class="opt-b"><a class="btn sm line" href="/b/${t.id}/">개 눈으로 찾아보기</a></div></li>`
	}
	return list[0] ? part('AI가 말한 장난감, 개 눈에도 보일까',
		`<ul class="opts">${list.map(row).join('\n')}</ul>${cite}`, 'try') : ''
}
const nameOf = ({url, name, slug}) => `${url ? `<a href="${url}">${esc(name)}</a>` : esc(name)}
${genrank('e', slug, 'GenRank.com').replace('<a', '<a class="src nb"')}`
export const questionListBody = () => `<div class="wrap"><h1>AI에게 물은 질문 ${questions.length}개</h1>
<p class="lead">질문을 누르면 그 답에 나온 이름과 색을 말한 문장이 나옵니다.</p>
${asked()}${source(week)}${back}</div>`
export function questionBody(q) {
	const answers = T.ANSWERS.filter(a => a.q === q.slug)
	const n = {}
	for (const slug of answers.flatMap(a => a.names)) n[slug] = (n[slug] || 0) + 1
	const named = slug => brands.find(b => b.slug === slug) ||
		{slug, name: T.db.entities[slug], url: toys.some(t => t.id === slug) && `/b/${slug}/`}
	const top = Object.keys(n).sort((a, b) => n[b] - n[a]).slice(0, 8)
	const cite = source(week, genrank('q', q.slug, `질문 “${q.text}”`))
	return `<div class="wrap"><h1>${tidy(q.text)}</h1>
<p class="lead">${dots(first)}~${dots(week)} 측정 주의 AI 답 <strong>${q.total}편</strong> 가운데 색을 말한 답
${q.colored}편, 개가 잘 보는 색을 설명한 답 ${q.sight}편.</p>
<div class="gap">${field(answers, `q-${q.slug}`, `이 질문의 답 ${q.total}편`)}</div>${cite}</div>
${tryToys(answers, cite)}
${part('이 답에 나온 이름', table(['이름', '답'], top.map(s => [nameOf(named(s)), `${n[s]}편`])) + cite)}
${part('색을 말한 문장', (q.colored ? log(T.quotes('', answers), 12)
		: '<p class="lead">이 질문의 답에는 색 이야기가 없습니다.</p>') + back)}`
}
/** 이름은 잔디에서 개 눈에 튀는 색부터, 나머지는 가나다순 */
export const categoryBody = () => {
	const names = brands
		.map(e => ({...e, best: ranked(T.toysOf(e.name), 'lawn')[0], late: inWeek(e.L, week).length}))
		.sort((a, b) => (b.best?.dog || 0) - (a.best?.dog || 0) || a.name.localeCompare(b.name, 'ko'))
	const best = ({best: o, url}) => o ? `${o.t.name} ${o.c.name} <span class="nb">개 눈 ΔE ${
		o.dog}</span>`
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
	const links = list => list.map(t => `<a href="/b/${t.id}/">${t.name}</a>`).join(', ')
	const [kin, near] = [T.toysOf(e.name), T.sameMaker(e.name)].map(links)
	return `<div class="wrap"><h1>${esc(e.name)}</h1>
<p class="lead">AI 답 ${all.total}편 중 GenRank.com이 이 이름으로 뽑은 답은 <strong>${e.n}편</strong>입니다.
${said[0] ? '색을 말한 문장도 있습니다.' : '저장한 색 문장 가운데 이 이름만 말한 것은 찾지 못했습니다.'}</p>
${said[0] ? log(said) : ''}${record(e.L)}${source(week, genrank('e', e.slug, e.name))}
<p class="gap">${kin ? `색을 확인한 제품: ${kin}`
		: '이 이름의 제품 색은 아직 확인하지 못했습니다. 아래에서 직접 비춰 보세요.'}${
	!kin && near ? ` 같은 제조사에서 색을 확인한 것: ${near}` : ''}</p></div>
${cameraHtml()}`
}
/* 3. 발견, 방법, 없는 쪽 */
export const foundBody = () => {
	const next = new Date(Date.parse(week) + 7 * 864e5).toISOString().slice(0, 10)
	const toy = t => `<a href="/b/${t.id}/">${t.name}</a> ${genrank('e', t.genrank, 'GenRank.com')}`
	const cite = source(week)
	return `<div class="wrap"><h1>AI의 색 이야기는 누구의 눈을 말했나</h1></div>
${finding()}
${part('지난주와 이번 주', table(['장난감', '나온 편수'], toys.map(t => [toy(t), change(t, now)]),
		'한 주의 답이 적어 한두 편은 우연일 수 있습니다.') + cite, 'change')}
${part('개 눈 설명은 언제 나올까, 주마다 센 기록', table(['측정 주', '강아지 질문', '색 언급', '개 눈 설명', '전체의 개 눈 설명'],
		[...T.byWeek].reverse().map(d =>
			[dots(d.w), `${d.total}편`, `${d.colored}편`, `${d.sight}편`, `${d.all}편 중 ${d.allSight}편`]),
		`주마다 물은 AI의 수가 달라 답의 수도 다릅니다(11월 말까지 48편 안팎, 12월 36편).
다음 측정 주는 ${dots(next)}입니다.`) + cite, 'log')}
${part('초록 잔디 위 색을 두 눈으로 재면', table(['장난감', '두 눈', '개 ΔE', '사람 ΔE'],
		ranked(toys, 'lawn').map(o => [`<a href="/b/${o.t.id}/">${o.t.name}</a> ${
			o.c.name}`, pair(o), o.dog, o.human])) + cite)}
${part(`색을 단단함과 함께 말한 강아지 답 ${dogs.grade}편`, log(T.quotes('grade'), 4))}
${part(`색을 치우거나 바꾸는 일과 함께 말한 강아지 답 ${dogs.wear}편`, log(T.quotes('wear'), 4))}
${part(`반려동물 전체에서 개 눈을 설명한 답 ${all.sight}편`, log(T.quotes('dogsight', T.ANSWERS)) +
		`<p class="lead">잘 보인다고만 하고 누구 눈인지 말하지 않은 문장은 따로 셌습니다.</p>${
			log(T.quotes('visible', T.ANSWERS))}`)}
${part('세는 방법', HOW.counting.map(p => `<p class="lead">${p}</p>`).join('') + cite)}`
}
export const howBody = () => {
	const notices = HOW.demo.map(({kind, at = ''}) => {
		const [title, text] = NOTICE[kind](dots(week))
		return `<li><a href="/?demo=${kind}${at}">${title}</a>. ${text}</li>`
	})
	const {fit, widths, checks, bad, pages, all} = HOW.phone
	const shot = ({file, title, why}) => `<figure><img src="/phone/${file}.png" loading="lazy" alt="${
		title}">
<figcaption><strong>${title}.</strong> ${why}</figcaption></figure>`
	return `<div class="wrap how"><h1>휴대폰에서 개 눈으로 찾게 만든 방법</h1>
<h2 id="phone">휴대폰 한 화면에 담은 것과 그 까닭</h2>
${HOW.why.map(p => `<p class="lead">${p}</p>`).join('\n')}
${table(['화면', '바닥 칸 끝'], fit.map(f => [`${f.w} × ${f.h}`, `${f.floors}px`]))}
<div class="picks">${list(HOW.shots, shot)}</div>
<p class="lead">위 표와 그림은 대표 화면 ${pages}가지를 폭 ${widths}px에서 ${checks}번 잰 것입니다. 모든 쪽과 안내
화면 ${all.pages}쪽도 같은 여섯 폭에서 ${all.checks}번 쟀습니다. 가로 넘침, 44px보다 낮은 단추, 15px보다 작은 글자, 잘린 글자가
있던 것은 모두 ${bad + all.bad}번입니다.</p>
<h2 id="trouble">안 될 때 화면에 뜨는 말</h2><ul class="opts">${notices.join('\n')}</ul>
<h2 id="color">개 눈에 가까운 색으로 바꾼 식</h2>${HOW.color.map(p => `<p class="lead">${p}</p>`).join('\n')}
<h2>한계</h2><ul class="opts">${HOW.limits.map(p => `<li>${p}</li>`).join('\n')}</ul>
<h2>자료를 새로 받는 때</h2>
<p class="lead">매일 아침 GenRank.com에 새 측정이 끝났는지 묻고, 끝났을 때만 답을 받아 저장한 기록에 더합니다.</p>
${source(week)}</div>`
}
export const lostBody = () => `<div class="wrap"><h1>여기는 풀뿐입니다</h1>
<p class="lead">주소가 바뀌었거나 없는 쪽입니다.</p>${back}</div>`
