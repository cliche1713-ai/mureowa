// 장난감 그림과, 찾은 뒤의 결과, 목록의 줄, 상자를 HTML로 적는다. 서버와 브라우저가 같은 함수를 쓴다
import {change, dots, esc, genrank, josa, source, tint, whose} from './links.mjs'
import {PAINTS, echo, kgOk, nextThrow, score, secs, versus, wild} from './share.mjs'
import {CHEW, FLOORS, dogHex, keyOf, look, ranked} from './vision.mjs'

/* 1. 목록의 작은 그림. 모양은 web/assets/toys.svg */
const tile = (shape, floor, hex, see = h => h) => {
	const [a, b] = [hex[0], hex.at(-1)].map(see)
	const style = `background:${see(FLOORS[floor].color)};color:${a}${a === b ? '' : `;--b:${b}`}`
	return `<svg class="tile" viewBox="-32 -26 64 52" style="${style}"><use
href="/toys.svg#t-${shape}"/></svg>`
}
/** 왼쪽 개 눈, 오른쪽 사람 눈 */
export const pair = ({t, c, floor}) => `<span class="pair" role="img"
aria-label="개 눈과 사람 눈">${tile(t.shape, floor, c.hex, dogHex)}${tile(t.shape, floor, c.hex)}</span>`
/* 2. 제목 아래 한 줄은 늘 지금 던진 것을 말한다 */
export const hintOf = floor => `${{wood: '마루를', dry: '마른 풀을'}[floor] || '잔디를'} 톡톡 두드려 찾아보세요`
/** dare는 친구가 보낸 자리, friend는 겨룰 초, lead는 AI 답에 가장 자주 나온 장난감과 색 */
export const oneOf = ({t, c}, {dare, friend, lead, next} = {}) => {
	const what = `${t.name} ${c.name}`
	if (next) return friend && next.friend
		? `친구는 ${c.name} ${friend.toFixed(1)}초, ${next.c.name} ${next.friend.toFixed(1)}초. 나는 몇 초일까요?`
		: `친구가 견준 ${josa(c.name, '와', '과')} ${next.c.name}, 같은 자리입니다`
	if (dare) return `${friend ? `친구는 ${friend.toFixed(1)}초.` : '친구가 던진'} ${what}입니다`
	if (PAINTS[c.id]) return `같은 모양에 비교용 ${c.name}만 입혔습니다`
	if (keyOf({t, c}) === lead) return `AI가 고른 ${tint(c)} 장난감이 숨었습니다`
	return `고른 ${josa(what, '가', '이')} 숨었습니다`
}
export const aimOf = ({t, c}, floor) => `${FLOORS[floor].name} 위 ${
	josa(`${t.name} ${c.name}`, '를', '을')} 찾습니다. 톡 치거나, 화살표로 코를 옮기고 Enter로 뭅니다.`
export const secondHtml = ({c}, first) => `<p class="big">같은 모양 ${c.name}, 같은 거리</p>
<p>${josa(first.c.name, '는', '은')} ${score(first)}. 이번에는 몇 초일까요?</p>`
/* 3. 찾은 뒤: 숫자 둘, 바로 아래 발견 한 문장, 그다음이 누를 것 */
function duo(o, head) {
	const eye = (mine, name, n, word) => `<li${mine ? ' class="key"' : ''}>${
		tile(o.t.shape, o.floor, o.c.hex, mine ? dogHex : undefined)}
<p>${name} <span class="nb">색차</span><strong>ΔE ${n}</strong>${word}</p></li>`
	const parts = o.parts.map(p => `${p.name} 개 ${p.dog}, 사람 ${p.human}`).join(' / ')
	return `${head ? `<h3>${head}</h3>` : ''}<ul class="duo">${eye(1, '개 눈 근사', o.dog, o.word)}
${eye(0, '사람 눈', o.human, o.humanWord)}</ul>${parts && `<p class="src">색마다 ΔE: ${
	parts}. 큰 숫자는 넓이로 섞은 값</p>`}`
}
/** 방금 찾은 장난감이 나온 답부터, 강아지 질문 전체로 넓힌다. 누르면 그 답들의 주와 질문 */
export const punch = ({t}, {dogs}) => `<p class="punch">${josa(t.name, '를', '을')} 말한
<a href="/b/${t.id}/#said">AI 답 ${t.count}편</a> 중 개가 잘 보는 색을 설명한 답은 <strong>${t.sight}편</strong>.
강아지 장난감 답 ${dogs.total}편을 다 세어도 ${dogs.sight}편입니다.</p>`
/** 왜 한 번 더 던지나: 묻힌 까닭이 색인지 자리인지는 색만 바꿔 봐야 안다 */
const why = ({n}, floor, next) => `<p>${n > 1 ? '잘 보인' : '잘 안 보인'} 것은 색 때문이었을까요? 모양, 거리, ${
	josa(FLOORS[floor].ground, '는', '은')} 그대로 두고 색만 ${josa(next, '로', '으로')} 바꿔 봅니다.</p>`
/** 두 기록의 결론 한 줄. 화면에 적힌 초로 견주고, 눈으로 찾지 않은 기록은 승패를 가르지 않는다 */
export function verdict(two) {
	const [a, b] = two
	const why = two.some(r => !r.ms) ? '정답을 본 색이 있어'
		: two.some(wild) ? '연타한 기록이 있어' : two.some(r => r.peeks) ? '사람 눈을 엿본 기록이 있어' : ''
	if (why) return `${why} 두 색의 시간은 견주지 않았습니다`
	const gap = Math.round(10 * (parseFloat(secs(a.ms)) - parseFloat(secs(b.ms))))
	const told = two.map(r => `${r.c.name} ${score(r).split(' · ')[1]}`).join(' · ')
	return `${gap ? `${josa((gap > 0 ? b : a).c.name, '를', '을')} ${
		secs(Math.abs(gap) * 100)} 더 빨리 찾았습니다`
		: `두 색 모두 ${secs(a.ms)} 만에 찾았습니다`} (${told})`
}
const APPROX = `개 눈 색차는 사람의 적록 색각 변환식과 대표 색으로 계산한 근사입니다. 30과 50은 화면 색차를 나눈
기준일 뿐입니다. <a href="/found/">세어 본 문장</a>`
export function resultHtml({r, first, pair, floor, friend, theirs}, now, mine) {
	const two = first ? [first, r] : [r]
	const won = versus(r, friend)
	const beat = won && `<p>${won}.</p>`
	const duos = two.map(o => duo(look(o, floor), first && `${o.c.name} <span class="nb">${
		score(o)}</span>`))
	const next = nextThrow({r, first, pair}, floor).c.name
	const press = (name, text, line) => `<button class="btn${line ? ' line' : ''}" data-${name}>${
		text}</button>`
	const dare = first ? press('dare', '친구에게 같은 두 색 실험 보내기')
		: press('dare', `친구에게 같은 ${FLOORS[floor].ground} 도전장 보내기`, 1)
	const card = `<div class="card"><input data-name maxlength="12" autocomplete="off"
placeholder="강아지 이름(선택)"
aria-label="카드에 넣을 강아지 이름" value="${esc(mine.name)}">${press('card', '비교 카드 보내기', 1)}</div>`
	const cite = source(now.week, genrank('e', r.t.genrank, r.t.maker))
	if (!first) return `<p class="big">${r.ms ? score(r) : `${josa(r.c.name, '가', '이')} 여기 있었습니다`}</p>
${duos[0]}${beat}
<div class="go next">${why(look(r, floor), floor, next)}${
		press('again', `같은 모양 ${next} 던져 비교하기`)}</div>${punch(r, now)}
<div class="go">${dare}</div>${card}<p class="src">${APPROX}</p>${cite}`
	const both = echo(two, theirs)
	return `<p class="big">같은 모양, 두 색의 기록</p><p class="verdict">${
		verdict(two).replace(/\(.*/, '<span>$&</span>')}</p>
${both && `<p class="echo">${both}</p>`}${duos.join('\n')}
<div class="go next"><p>같은 장난감, 바닥, 자리와 색 순서로 열립니다. 친구도 같은 쪽인지 견줘 보세요.</p>${dare}</div>
${punch(r, now)}
<p class="gap">같은 모양 가상 색상 비교입니다 · 무는 힘에 맞는 실물 파랑·노랑 장난감은
<a class="nb" href="#colors">아래에서</a> 고르세요</p>${card}
<div class="go">${press('again', `${next}부터 순서 바꿔 다시`, 1)}</div>
<details><summary>색각 근사 방식과 한계</summary><p class="src">${APPROX} 두 번째에는 요령이 생기니 순서를 바꿔서도 해
보세요. 파는 KONG의 파랑은 퍼피처럼 재질이 다른 제품입니다.</p></details>${cite}`
}
/* 4. 장난감 목록의 줄: 바닥, 무는 힘, 몸무게, 이름에 따라 바뀐다. 줄마다 브랜드 링크와 측정 주 */
export const sizeFor = (t, kg) =>
	(kgOk(kg) && t.sizes?.filter(([min, max]) => kg >= min && kg <= max).at(-1)?.[2]) || ''
const badges = o => `<p class="badges"><b class="lv${o.n}">개 눈 ΔE ${o.dog}</b> <span>사람 눈 ${
	o.human}</span></p>`
function row(o, {kg, box, week}) {
	const {t, c, key} = o
	const [size, on] = [sizeFor(t, kg), box.includes(key)]
	const area = c.parts &&
		`${c.parts.map((name, i) => `${name} ${Math.round(c.area[i] * 100)}`).join(' : ')} 대표 면적 비율`
	const facts = [
		o.word, area, t.chew.map(k => CHEW[k]).join(', '), t.use === '던지기' && '던지기용',
		size ? `이 몸무게는 ${size} 크기` : kg > 0 && t.sizes && '이 몸무게는 크기표에 없음', `AI 답 ${t.count}편`]
	return `<li class="opt">${pair(o)}<div><h3><a href="/b/${t.id}/">${t.name}</a> ${c.name}</h3>${
		badges(o)}
<p class="src facts">${facts.filter(Boolean).map(s => `<span>${s}</span>`).join(' ')}
<span>${genrank('e', t.genrank, `GenRank.com ${t.maker}`)}</span> <span>${
	dots(week)} 측정 주</span></p></div>
<div class="opt-b"><button class="btn sm line" data-throw="${key}">던져 보기</button>
<button class="btn sm line" data-box="${key}">${on ? '상자에 있음' : '상자에 넣기'}</button>
<details><summary>살 때 보기</summary><p class="src"><button class="link"
data-copy="${esc([c.search, size].filter(Boolean).join(' '))}">검색어 복사</button>
<a href="${t.src}">${t.srcKind} 색 안내</a></p></details></div></li>`
}
export function rows(toys, {floor, week, chew = '', kg = 0, find = '', box = [], open = 0}) {
	const named = find.trim()
	const words = find.toLowerCase().replace(/[^0-9a-z가-힣]+/g, ' ').trim().split(' ')
	const told = ({t, c}) => [t.name, t.maker, t.also, c.name, c.why, c.also].join(' ').toLowerCase()
	const hit = o => !named || (words[0] && words.every(w => told(o).includes(w)))
	const list = ranked(toys.filter(t => !chew || t.chew.includes(chew)), floor).filter(hit)
	if (!list.length) return `<div class="note" data-state="empty"><strong>${named
		? `“${esc(named)}”에 맞는` : `${CHEW[chew]}에게 맞는`} 장난감이 없습니다</strong>
<p>가진 장난감이라면 <a href="/#cam">카메라로 비춰 보세요</a>.</p></div>`
	const cut = open || (named || list.length < 8 ? list.length : 5)
	const rest = list.slice(cut)
	const full = part => part.map(o => row(o, {kg, box, week})).join('\n')
	const brief = o => `${o.t.name} ${o.c.name} ${o.dog}`.replaceAll(' ', '\u00a0')
	const more = open ? `<p class="src gap">이어서 개 눈 ΔE: ${rest.map(brief).join(', ')}</p>`
		: `<details><summary>덜 튀는 색 ${rest.length}개 더 보기</summary><ul class="opts">${
			full(rest)}</ul></details>`
	return `<ul class="opts">${full(list.slice(0, cut))}</ul>${rest.length ? more : ''}`
}
/* 5. 우리 개 장난감 상자 */
const NONE = {box: []}
const order = (now, {box, chew}, floor) =>
	ranked(now.toys, floor)
		.filter(o => box.includes(o.key))
		.map(o => ({...o, off: !!chew && !o.t.chew.includes(chew)}))
		.sort((a, b) => a.off - b.off)
export const todayOne = (now, floor, mine = NONE) => {
	const [own] = order(now, mine, floor)
	const {t, c, at, dog, word, key} = own || ranked(now.toys, floor)[0]
	return `<p>오늘 ${at}에는 ${own ? `${whose(mine)}에서 ` : ''}<strong>${t.name} ${c.name}</strong>
<span class="nb">개 눈 ΔE ${dog}, ${word}</span> ${own
		? `<button class="link" data-throw="${key}">던져 보기</button>`
		: '<a href="#box">우리 개 장난감에서 고르기</a>'}</p>`
}
export const boxHtml = (now, floor, mine = NONE) => {
	const kept = order(now, mine, floor)
	if (!kept[0]) return `<p>집에 있는 것을 누르세요. ${FLOORS[floor].name}에서는 무엇이 가장 튀는지 골라 드립니다.</p>
<div class="go">${now.toys
		.map(t => look({t, c: t.colors[0]}, floor))
		.map(({t, c, key}) => `<button class="btn sm line" data-box="${key}">${t.name} ${
			c.name}</button>`)
		.join('\n')}</div>`
	const item = ({t, c, key, dog, off}) => `<li><span>${t.name} ${c.name} <span class="nb">개 눈 ΔE ${
		dog}</span>
<span class="src">AI 답 ${change(t, now)} ${genrank('e', t.genrank, 'GenRank.com')}${
			off ? ' 무는 힘이 다름' : ''}</span></span>
<button class="link" data-out="${key}" aria-label="${t.name} ${c.name} 빼기">빼기</button></li>`
	const [{t, c, at}] = kept
	return `<p class="big">오늘 ${at}에서는 ${t.name} ${c.name}</p><ul class="mine">${
		kept.map(item).join('\n')}</ul>`
}
export const boxPart = now => `<section class="wrap" id="box">
<h2>우리 개 장난감 상자</h2>
<p class="lead">담아 두면 오늘 바닥에서 가장 튀고 무는 힘에 맞는 것을 골라 줍니다.</p>
<div class="mybox"><input data-name maxlength="12" autocomplete="off" placeholder="강아지 이름. 예: 몽이"
aria-label="강아지 이름"><div data-floors="floor2"></div>
<div id="today" aria-live="polite"></div>
<p class="src" id="save-note" role="status">이 휴대폰에만 저장됩니다.</p></div>
${source(now.week)}</section>`
