// GenRank.com 자료를 화면에 적는 구역들. 편수와 AI 문장 바로 옆에 그 자료가 나온 GenRank.com 쪽의
// 링크(genrank)와 측정 주를 함께 쓴다. /found/와 하위 쪽의 표도 여기의 genrank(), source()를 쓴다
import {rows} from './render.mjs'
import {PAINTS} from './share.mjs'
import {CHEW, FLOORS} from './vision.mjs'

/* 1. 링크. kind는 q(질문), e(브랜드와 제품), c(카테고리) */
export const segment = s => (/^[\p{L}\p{N}._~-]+$/u.test(s) ? s : encodeURIComponent(s))
export const genrank = (kind, slug, text) =>
	`<a href="https://www.genrank.com/ko-kr/${kind}/${segment(slug)}">${esc(text)}</a>`

export const source = (week, ...links) => {
	const list = [...links, genrank('c', 'products-pets-toys', '반려동물 장난감')].join(', ')
	return `<p class="src">출처: GenRank.com ${list} <span class="nb">${dots(week)} 측정 주</span></p>`
}
/** AI의 말 한 문장. brief면 질문을 다시 적지 않고 원문 링크만 단다 */
export const quoted = (q, brief) => `<blockquote>“${esc(q.text)}”</blockquote>
<p class="src">${q.label ? `${q.label}. ` : ''}${esc(q.by)}, ${dots(q.week)} 측정 주.
${brief ? genrank('q', q.q, 'GenRank.com 원문') : `출처: GenRank.com ${genrank('q', q.q, `질문 “${
	q.qText}”`)}`}</p>`
/* 2. 첫 화면 #say: 지금 던진 장난감이 나온 편수 옆에 카테고리·브랜드 링크와 측정 주 */
export const introHtml = ({t, c}, {all, dogs, toys, week}) => {
	const n = `AI 답 ${all.total}편 중 <strong>${t.count}편</strong>(강아지 질문 ${t.dogs}편)에 나왔`
	const top = t.count === Math.max(...toys.map(x => x.count))
	const what = PAINTS[c.id]
		? `지금은 ${t.name} 모양에 비교용 <strong>${josa(c.name, '를', '을')}</strong> 입혔습니다. 원제품인 ${
			josa(t.name, '는', '은')} ${n}습니다.`
		: `숨은 것은 <strong>${t.name} ${c.name}</strong>. 반려동물 장난감 ${n}고, ${top
			? `색을 확인한 ${toys.length}종 중 가장 잦습니다` : `${t.maker} 브랜드는 ${t.makers}편에 나왔습니다`}.`
	const {ask} = t
	const asked = ask?.n && !PAINTS[c.id] ? `<p class="asked">AI에게 <a href="/q/${ask.slug}/">“${
		tidy(ask.text)}”</a>라고 물은 답 ${ask.total}편 중 ${ask.n}편에 나온 장난감입니다.</p>` : ''
	return `<p class="live"><b class="badge">찾는 중</b> <span id="live">아직 두드리지 않았습니다</span></p>
${asked}
<p class="big">강아지 장난감 AI 답변 <span class="nb">${dogs.total}편 중</span></p>
<ul class="fact"><li><strong>${dogs.colored}편</strong>색을 말한 답</li>
<li class="key"><strong>${dogs.sight}편</strong>개가 잘 보는 색 설명</li></ul>
<p>${what}</p>
<p class="src">근거: ${genrank('c', 'products-pets-toys', 'GenRank.com 반려동물 장난감')}, ${
	genrank('e', t.genrank, `GenRank.com ${t.maker}`)} <span class="nb">${
	dots(week)} 측정 주</span></p>`
}
/* 3. 질문표: 질문 여섯 줄마다 그 질문의 GenRank.com 원문 링크 */
/** 질문 끝 한 글자가 혼자 다음 줄로 떨어지지 않게 묶는다 */
export const tidy = text => esc(text).replace(/ (\S+) (\S{1,4})$/, ' $1\u00a0$2')
/** 질문표: 막대는 답 전체, 짙은 칸은 색을 말한 답, 파랑은 개 눈을 설명한 답 */
export const askTable = (list, {from, week}) => `<table class="ask-table" role="table">
<caption class="src">${dots(from)}~${dots(week)} 측정 주. <b>진한 막대는 색을 말한 답, 파란 배지는
개 눈 색을 설명한 답</b>입니다. 단단함·교체도 색을 말한 답 안에서 셌습니다.</caption>
<thead><tr role="row">${['질문', 'AI 답', '색 언급', '개 눈 설명', '단단함', '교체']
	.map(name => `<th role="columnheader">${name}</th>`).join('')}</tr></thead>
<tbody>${list.map(q => `<tr role="row"${q.sum ? ' class="sum"' : ''}>
<th role="rowheader">${q.sum || `<a href="/q/${q.slug}/">${tidy(q.text)}</a>`}</th>
<td role="cell" class="bar"><i>${mark(q.colored, q)}${mark(q.sight, q, ' class="blue"')}</i>
<span>${q.total}편${q.sum ? '' : ` · ${genrank('q', q.slug, 'GenRank.com 원문')}`}</span></td>
<td role="cell">${q.colored}편</td>
<td role="cell"><b class="badge">${q.sight}편</b></td>
<td role="cell">${q.grade}편</td><td role="cell">${q.wear}편</td></tr>`)
	.join('\n')}</tbody></table>`
const mark = (n, {total}, blue = '') => n ? `<b${blue} style="width:${
	Math.round((n / total) * 100) || 1}%"></b>` : ''
/* 4. 지난주와 이번 주(.weekly): 달라진 장난감마다 브랜드 링크 */
export const whose = mine => `${mine.name ? esc(mine.name) : '우리 개'} 상자`
/** 주마다 물은 AI의 수가 다르니 그 주의 전체 답 수를 함께 적는다: 12.20 36편 중 1편 → 12.27 36편 중 3편 */
export const change = (t, {before, week, n}) => {
	const [a, b] = [before, week].map(w => dots(w).slice(5))
	return `${a} ${n.was}편 중 ${t.was}편 → ${b} ${n.now}편 중 ${t.now}편`.replace(/(?<!→) (?!→)/g, '\u00a0')
}
export const weeklyHtml = (now, mine = {box: []}, isNew = false) => {
	const own = now.toys.filter(t => mine.box.some(key => key.startsWith(`${t.id}.`)))
	const moved = now.toys.filter(t => t.was !== t.now)
	/* 모두 그대로인 주에는 가장 자주 나온 장난감 하나를 적는다 */
	const top = now.toys.filter(t => now.lead.startsWith(`${t.id}.`))
	const list = own[0] ? own : moved[0] ? moved : top
	const {dogs, sight, dry} = now.track
	return `<p><strong>${isNew ? `${whose(mine)}에 새 측정이 왔습니다. ` : ''}${
		own[0] ? '상자 속 장난감이' : moved[0] ? '지난주와 달라진 장난감이'
			: '지난주와 모두 같습니다. 가장 잦은 장난감이'} AI 답에 나온 편수</strong></p>
<ul>${list.map(t => `<li><a href="/b/${t.id}/">${t.name}</a> ${
	genrank('e', t.genrank, 'GenRank.com')} <span>${change(t, now)}</span></li>`).join('\n')}</ul>
<p>개가 잘 보는 색을 설명한 답은 이번 주 강아지 질문 ${dogs}편 중 <strong>${sight}편</strong>${
	sight ? '. 이번 주에 나왔습니다' : `, ${dry}주째 없습니다`}.</p>`
}
/* 5. 장난감 목록(#colors): 줄마다 브랜드 링크와 측정 주. 바닥, 무는 힘, 몸무게, 이름에 따라 바뀐다 */
export const floorChips = (floor, group) => `<div class="chips floors" role="radiogroup"
aria-label="바닥">
${Object.entries(FLOORS)
	.map(([key, {name}]) => `<label><input type="radio" name="${group}" value="${key}"${
		key === floor ? ' checked' : ''}><span>${name}</span></label>`)
	.join('\n')}</div>`
export const colorsHtml = (toys, week, floor = 'lawn') => `<section class="wrap" id="colors">
<h2><span data-floor-name>${FLOORS[floor].name}에서</span> 튀는 색 고르기</h2>
<p class="lead">현재 개 눈 색차(ΔE) 순 · 무는 힘을 고르면 맞는 제품만 남습니다. 그림 왼쪽이 개 눈입니다.</p>
<div data-floors="floor1"></div>
<div class="ask"><select id="chew" aria-label="무는 힘"><option value="">무는 힘 모두</option>
${Object.entries(CHEW).map(([key, name]) => `<option value="${key}">${
	name}</option>`).join('')}</select>
<input id="kg" type="number" inputmode="decimal" min="1" max="90" step="0.1" placeholder="몸무게 kg"
aria-label="몸무게(kg)"><input id="find" type="search" placeholder="이름, 색"
aria-label="장난감 이름이나 색"></div>
<p class="src" id="kg-note" role="status"></p>
<div id="list">${rows(toys, {floor, week, open: 1})}</div></section>`
/* 6. 글 도구 */
/** 꾸미는 말로 쓴 색: 빨간 장난감, 검정 장난감 */
export const tint = c => (c.id === 'red' ? '빨간' : c.name)
export const dots = week => week.replaceAll('-', '.')
export const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`)
/** 받침에 맞는 조사: josa('빨강', '를', '을') */
export const josa = (word, open, closed) => {
	const c = word.charCodeAt(word.length - 1) - 0xac00
	return word + ((c >= 0 && c < 11172 ? c % 28 : /(KONG|Chuckit!)$/.test(word)) ? closed : open)
}
