// 따로 열리는 쪽의 본문: /how/, /c/, /q/, /b/, /floor/, /found/. 제목과 설명은 pages.mjs.
import fs from 'node:fs'
import {quotesOf} from './api.mjs'
import {NOTICE} from './app.mjs'
import {cameraHtml} from './cam.mjs'
import {ANSWERS, WEEK, aiName, all, askTable, before, box, brandUrl, brands} from './render.mjs'
import {byWeek, db, dogs, field, finding, hero, inWeek, log} from './render.mjs'
import {next, official, questions, quotes, toys, toysOf, week} from './render.mjs'
import {ALL_TOYS, FLOORS, colorsHtml, dots, each, esc, gap, genrank, josa, pair} from './vision.mjs'
import {quoteHtml, ranked, source, toySource} from './vision.mjs'

/* 1. /how/: 휴대폰 화면을 짠 까닭과 잰 값, 안 될 때의 안내, 색을 바꾼 식 */
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'))
const shot = (file, title, why) =>
	`<figure><img src="/phone/${file}.png" loading="lazy" alt="${title}">
<figcaption><strong>${title}.</strong> ${why}</figcaption></figure>`
export function howBody() {
	const checks = read('docs/phone-check.json')
	const {color, limits} = read('data/how.json')
	const sum = (...keys) =>
		checks.reduce((n, row) => n + keys.reduce((m, key) => m + row[key], 0), 0)
	const widths = [...new Set(checks.map(row => row.w))].join(', ')
	const fit = checks
		.filter(row => row.p === '/' && row.w < 700)
		.map(({w, h, floors}) => [
			`<span class="nb">${w} × ${h}</span>`,
			`${floors}px`,
			w < 360 ? '두 줄, 16px' : '한 줄, 20px'
		])
	const demo = {empty: '#colors', slow: '', api: '', nocam: '#cam'}
	const notices = Object.entries(demo).map(([kind, at]) => {
		const [title, text] = NOTICE[kind](WEEK)
		return `<li><a href="/?demo=${kind}${at}">${title}</a>. ${text}</li>`
	})
	return `<div class="wrap how"><h1>휴대폰에서 개 눈으로 찾게 만든 방법</h1>
<h2 id="phone">휴대폰 한 화면에 담은 것과 그 까닭</h2>
<p>산책 나가는 문 앞에서 한 손으로 여는 쪽입니다. 그래서 제목, 잔디밭, ‘사람 눈으로 보기’ 단추, 오늘 갈 바닥 네 칸이 스크롤
없이 한 화면에 들어옵니다(아래 네 화면에서 잼). 잔디밭 높이는 화면에서 330px을 뺀 값(100svh - 330px)이고, 300~560px
안에서만 변합니다.</p>
${table(['화면', '바닥 칸 끝', '바닥 칸과 옆 여백'], fit)}
<ul class="log"><li><strong>엄지.</strong> 단추와 고르는 칸은 높이 48px부터, 잔디밭 위 ‘사람 눈’ 단추는 58px이고 잔디밭
아래쪽에 둡니다.</li>
<li><strong>표.</strong> 폭 699px까지는 옆으로 밀지 않게, 질문이 한 줄을 다 쓰고 숫자 다섯이 그 아래 섭니다.</li>
<li><strong>색 셋.</strong> 바탕은 마른 풀 종이(#f3edd2), 글자는 먹(#25230f), 누를 것과 개 눈 쪽 숫자는
파랑(#174a96)입니다. 셋 다 개 눈 화면에 남습니다. 빨강은 사람 눈으로 본 장난감에서만 나타나, 그 순간이 발견이 됩니다.</li>
<li><strong>글자.</strong> 가장 작은 글자가 15px입니다. 제목은 부르는 말처럼 둥근 Jua, 숫자와 영문 이름은 획이 고른 Plex입니다.</li></ul>
<div class="shots">${[
		shot('home-320', '폭 320px', '바닥 네 칸이 두 줄이 되고 잔디밭이 그만큼 낮아집니다.'),
		shot('home-390', '폭 390px', '바닥 네 칸이 한 줄입니다. 앞발 그림이 칠 곳을 보여 줍니다.'),
		shot('home-414', '폭 414px', '잔디밭이 가장 높은 560px까지 자랍니다.'),
		shot('both-390', '두 색의 기록', '왼쪽은 늘 개 눈, 오른쪽은 늘 사람 눈입니다.'),
		shot('cam-390', '반반 카메라', '두 눈의 경계를 손가락으로 밉니다.'),
		shot('table-390', '질문마다 센 표', '숫자마다 이름이 위에 붙습니다.')
	].join('\n')}</div>
<p>폭 ${widths}px에서 ${checks.length}번 쟀습니다. 가로로 넘친 것 ${sum('over')}곳, 높이 44px보다 낮은 단추 ${sum('tap')}개,
15px보다 작은 글자 ${sum('small')}곳, 잘리거나 갈라진 글자 ${sum('cut', 'wrap')}곳입니다.</p>
<h2 id="trouble">안 될 때 화면에 뜨는 말</h2>
<ul class="log">${notices.join('\n')}</ul>
<h2 id="color">개 눈에 가까운 색으로 바꾼 식</h2>
${color.join('\n')}
<h2>한계</h2>
<ul class="log">${each(limits, text => `<li>${text}</li>`)}</ul>
<h2>자료를 새로 받는 때</h2>
<p>매일 아침 GenRank.com에 새 측정이 끝났는지 묻고, 끝났을 때만 답을 받아 저장한 기록에 더합니다.</p>
${source(week, ALL_TOYS)}</div>`
}

/* 2. 함께 쓰는 조각 */
const table = (heads, rows) => `<table>
<thead><tr>${each(heads, h => `<th scope="col">${h}</th>`)}</tr></thead>
<tbody>
${each(rows, cells => `<tr>${cells.map(c => `<td>${c}</td>`).join('')}</tr>`)}</tbody></table>`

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
		rows.map(([w, l]) => [dots(w), `${l.length}편`, names(l)])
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
<p class="lead">${dots(db.weeks[0])}~${WEEK} 측정 주의 AI 답 <strong>${q.total}편</strong> 가운데 색을 말한 답
${q.colored}편, 개가 잘 보는 색을 설명한 답 ${q.sight}편.</p>
${field(answers, `q-${q.slug}`, `이 질문의 답 ${q.total}편`)}${cite}</div>
<section class="wrap"><h2>이 답에 나온 이름</h2>
${table(
	['이름', '답'],
	top.map(([slug, n]) => [link({slug, name: db.entities[slug]}), `${n}편`])
)}${cite}</section>
<section class="wrap"><h2>색을 말한 문장</h2>
${said.length ? log(said, 12) : '<p class="lead">이 질문의 답에는 색 이야기가 없습니다.</p>'}${back}</section>`
}
/** 색을 확인한 제품이 있으면 잔디에서 가장 튀는 색을, 없으면 비춰 보기를 놓는다 */
const nameRows = () =>
	brands
		.map(e => ({e, best: ranked(toysOf(e.name), 'lawn')[0]}))
		.sort((a, b) => (b.best?.d || 0) - (a.best?.d || 0) || a.e.name.localeCompare(b.e.name, 'ko'))
		.map(({e, best}) => [
			link(e),
			best
				? `${best.t.name} ${best.c.name} <span class="nb">개 눈 ${best.d}</span>`
				: `색 확인 전. <a class="nb" href="${brandUrl(e.slug)}#cam">비춰 보기</a>`,
			`${e.L.length}편 <span class="src nb">이번 주 ${inWeek(e.L, week).length}</span>`
		])
export const categoryBody =
	() => `<div class="wrap"><h1>반려동물 장난감, 개 눈에 튀는 색부터</h1></div>
${colorsHtml(toys, week)}
<section class="wrap"><h2>브랜드마다, 잔디에서 개 눈에 튀는 색</h2>
<p class="lead">GenRank.com이 AI 답 ${all.total}편에서 뽑은 이름입니다. 색을 확인한 제품이 있는 이름은 초록 잔디와의 개 눈 색
차이(ΔE)가 큰 것부터, 나머지는 가나다순으로 놓았습니다.</p>
${table(['이름', '가장 튀는 색', '<span class="nb">AI 답</span>'], nameRows())}
${source(week, ALL_TOYS)}</section>`
export const floorBody = (floor, {t, c}) =>
	hero({
		...{t, c, floor, h1: `${FLOORS[floor].name}에서 튀는 색`},
		one: `가장 묻히는 ${t.name} ${c.name}부터 찾아보세요`
	}) +
	colorsHtml(toys, week, floor) +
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
${colorsHtml([t], week)}
<section class="wrap"><h2>AI가 ${josa(t.name, '를', '을')} 말한 기록</h2>
${quoteHtml(t)}${record(ANSWERS.filter(a => a.toys.includes(t.id)))}
${toySource(t, week)}</section>
${box()}`
}
export function brandBody(e) {
	const said = quotesOf(e, official.toys)
	const unknown = '이 이름의 제품 색은 아직 확인하지 못했습니다. 아래에서 직접 비춰 보세요.'
	const kin = toysOf(e.name).map(t => `<a href="/b/${t.id}/">${t.name}</a>`)
	return `<div class="wrap"><h1>${esc(e.name)}</h1>
<p class="lead">AI 답 ${all.total}편 중 GenRank.com이 이 이름으로 뽑은 답은 <strong>${e.L.length}편</strong>입니다.
${
	said.length
		? '색을 말한 문장도 있습니다.'
		: '저장한 색 문장 가운데 이 이름만 말한 것은 찾지 못했습니다.'
}</p>
${said.length ? log(said) : ''}${record(e.L)}
${source(week, [genrank('e', e.slug), e.name], ALL_TOYS)}
<p class="gap">${kin.length ? `색을 확인한 제품: ${kin.join(', ')}` : unknown}</p></div>
${cameraHtml()}`
}
export function foundBody() {
	const cite = source(week, ALL_TOYS)
	const toyCell = t =>
		`<a href="/b/${t.id}/">${t.name}</a>
<a class="src nb" href="${genrank('e', t.genrank)}">GenRank.com 원문</a>`
	const eye = ({t, c, d}) => [
		`${toyCell(t)} ${c.name}`,
		pair(c.hex, 'lawn'),
		d,
		gap(c.hex, 'lawn').human
	]
	const days = byWeek.map(({w, sight, total, of}) => [
		...[dots(w), `${total}편`, `${sight}편`, `${of.total}편`, `${of.sight}편`, `${of.colored}편`]
	])
	const heads = ['측정 주', '강아지 질문', '개 눈 설명', '전체', '개 눈 설명', '색 언급']
	return `<div class="wrap"><h1>AI의 색 이야기는 누구의 눈을 말했나</h1></div>
${finding()}
<section class="wrap" id="change"><h2>${dots(before)}에서 ${WEEK}로</h2>
${table(
	['장난감', dots(before).slice(5), WEEK.slice(5)],
	toys.map(t => [toyCell(t), `${t.was}편`, `${t.now}편`])
)}
<p class="src gap">두 주 모두 같은 질문 ${questions.length}개입니다. 한 주의 답이 적어 한두 편은 우연일 수
있습니다.</p>${cite}</section>
<section class="wrap" id="log"><h2>개 눈 설명은 언제 나올까, 주마다 센 기록</h2>
${table(heads, days.reverse())}
<p class="src gap">다음 측정 주는 ${dots(next)}입니다.</p>${cite}</section>
<section class="wrap"><h2>초록 잔디 위 색을 두 눈으로 재면</h2>
${table(['장난감', '두 눈', '개', '사람'], ranked(toys, 'lawn').map(eye))}${cite}</section>
<section class="wrap"><h2>개가 잘 보는 색을 설명한 답 ${all.sight}편</h2>${log(quotes('dogsight'))}
<p class="lead">잘 보인다고만 하고 누구 눈인지 말하지 않은 문장은 따로 셌습니다.</p>${log(quotes('visible'))}</section>
<section class="wrap"><h2>색을, 치우거나 바꾸는 일과 함께 말한 답
${all.wear}편</h2>${log(quotes('wear'), 4)}</section>
<section class="wrap"><h2>색을 단단함과 함께 말한 답 ${all.grade}편</h2>${log(quotes('grade'), 4)}</section>
<section class="wrap"><h2>세는 방법</h2>
${each(read('data/how.json').counting, text => `<p class="lead">${text}</p>`)}${cite}</section>`
}
export const lostBody = () => `<div class="wrap"><h1>여기는 풀뿐입니다</h1>
<p class="lead">주소가 바뀌었거나 없는 쪽입니다.</p>${back}</div>`
