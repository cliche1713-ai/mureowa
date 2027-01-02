// GenRank.com 자료를 화면에 적는 구역들. 편수와 AI 문장 바로 옆에 그 자료가 나온 GenRank.com 쪽의
// 링크(genrank)와 측정 주를 함께 쓴다. /found/와 하위 쪽의 표도 여기의 genrank(), source()를 쓴다
import {PAINTS} from './cam.mjs'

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
/* 2. 첫 화면 #say: 지금 던진 장난감에서 질문, 장난감, 브랜드, 카테고리 쪽으로 이어지는 한 문단.
   편수 옆에는 GenRank.com 원문과 측정 주 */
const here = (url, text) => `<a href="${url}">${text}</a>`
export const introHtml = ({t, c}, {all, dogs, toys, week}) => {
	const n = `AI 답 ${all.total}편 중 <strong>${t.count}편</strong>(강아지 질문 ${t.dogs}편)에 나왔`
	const top = t.count === Math.max(...toys.map(x => x.count))
	const toy = here(`/b/${t.id}/`, t.name)
	const what = PAINTS[c.id]
		? `지금은 ${t.name} 모양에 비교용 <strong>${josa(c.name, '를', '을')}</strong> 입혔습니다.
원제품인 ${here(`/b/${t.id}/`, josa(t.name, '는', '은'))} ${n}습니다.`
		: `숨은 것은 <strong>${toy} ${c.name}</strong>. 반려동물 장난감 ${n}고, ${top
			? `색을 확인한 ${toys.length}종 중 가장 잦습니다` : `제품까지 합쳐 ${
			t.maker} 브랜드가 나온 답은 ${t.makers}편입니다`}.`
	const {ask} = t
	const asked = ask?.n && !PAINTS[c.id] ? `<p class="asked">AI에게 ${
		here(`/q/${ask.slug}/`, `“${tidy(ask.text)}”`)}라고 물은 답 ${
		ask.total}편 중 ${ask.n}편에 나온 장난감입니다.</p>` : ''
	return `<p class="live"><b class="badge">찾는 중</b> <span id="live">아직 두드리지 않았습니다</span></p>
${asked}
<p class="big">강아지 장난감 AI 답변 <span class="nb">${dogs.total}편 중</span></p>
<ul class="fact"><li><strong>${dogs.colored}편</strong>색을 말한 답</li>
<li class="key"><strong>${dogs.sight}편</strong>개가 잘 보는 색 설명</li></ul>
<p>${what} ${here(t.brandUrl, `${t.maker} 브랜드`)}나 ${
	here('/c/products-pets-toys/', '반려동물 장난감 전체')}와도 견줘 보세요.</p>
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
개 눈 색을 설명한 답</b>.</caption>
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
/** 주마다 물은 AI의 수가 다르니 그 주의 전체 답 수를 함께 적는다: 12.20 36편 중 1편 → 12.27 36편 중 3편 */
export const change = (t, {before, week, n}) => {
	const [a, b] = [before, week].map(w => dots(w).slice(5))
	return `${a} ${n.was}편 중 ${t.was}편 → ${b} ${n.now}편 중 ${t.now}편`.replace(/(?<!→) (?!→)/g, '\u00a0')
}
/* 4. 글 도구 */
/** 꾸미는 말로 쓴 색: 빨간 장난감, 검정 장난감 */
export const tint = c => (c.id === 'red' ? '빨간' : c.name)
export const dots = week => week.replaceAll('-', '.')
export const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`)
/** 받침에 맞는 조사: josa('빨강', '를', '을') */
export const josa = (word, open, closed) => {
	const c = word.charCodeAt(word.length - 1) - 0xac00
	return word + ((c >= 0 && c < 11172 ? c % 28 : /(KONG|Chuckit!)$/.test(word)) ? closed : open)
}
