// 화면의 글과 틀. 서버와 브라우저가 같은 함수를 쓴다
import {FLOORS, dogHex, look} from './cam.mjs'
import {PAINTS, nextThrow, score, secs, versus, wild} from './card.mjs'
import {floorChips} from './shelf.mjs'
import {dots, esc, josa, segment} from './util.mjs'

/* 1. 되풀이해 쓰는 조각 */
export const genrank = (kind, slug, text) =>
	`<a href="https://www.genrank.com/ko-kr/${kind}/${segment(slug)}">${esc(text)}</a>`

export const source = (week, ...links) => {
	const list = [...links, genrank('c', 'products-pets-toys', '반려동물 장난감')].join(', ')
	return `<p class="src">출처: GenRank.com ${list} <span class="nb">${dots(week)} 측정 주</span></p>`
}
const tile = (shape, floor, hex, see = h => h) => {
	const [a, b] = [hex[0], hex.at(-1)].map(see)
	const style = `background:${see(FLOORS[floor].color)};color:${a}${a === b ? '' : `;--b:${b}`}`
	return `<svg class="tile" viewBox="-32 -26 64 52" style="${style}"><use href="#t-${shape}"/></svg>`
}
/** 왼쪽 개 눈, 오른쪽 사람 눈 */
export const pair = ({t, c, floor}) => `<span class="pair" role="img"
aria-label="개 눈과 사람 눈">${tile(t.shape, floor, c.hex, dogHex)}${tile(t.shape, floor, c.hex)}</span>`

/* 2. 첫 화면. #say는 찾기 전에는 근거를, 찾으면 결과를 보인다 */
export const hintOf = floor => `${{wood: '마루를', dry: '마른 풀을'}[floor] || '잔디를'} 톡톡 두드려 찾아보세요`
/** 제목 아래 한 줄은 늘 지금 던진 것. dare는 친구가 보낸 자리, friend는 겨룰 초 */
export const oneOf = ({t, c}, {dare, friend} = {}) => {
	const what = `${t.name} ${c.name}`
	if (dare) return `${friend ? `친구는 ${friend.toFixed(1)}초.` : '친구가 던진'} ${what}입니다`
	if (PAINTS[c.id]) return `같은 모양에 비교용 ${c.name}만 입혔습니다`
	if (`${t.id}.${c.id}` === 'kong-classic.red') return 'AI가 고른 빨간 장난감이 숨었습니다'
	return `고른 ${josa(what, '가', '이')} 숨었습니다`
}
export const introHtml = ({t, c}, {all, dogs, toys, week}) => {
	const n = `AI 답 ${all.total}편 중 <strong>${t.count}편</strong>(강아지 질문 ${t.dogs}편)에 나왔`
	const top = t.count === Math.max(...toys.map(x => x.count))
	const what = PAINTS[c.id]
		? `지금은 ${t.name} 모양에 비교용 <strong>${josa(c.name, '를', '을')}</strong> 입혔습니다. 원제품인 ${josa(t.name, '는', '은')} ${n}습니다.`
		: `숨은 것은 <strong>${t.name} ${c.name}</strong>. 반려동물 장난감 ${n}고, ${top
			? `색을 확인한 ${toys.length}종 중 가장 잦습니다` : `${t.maker} 브랜드는 ${t.makers}편에 나왔습니다`}.`
	return `<p class="live"><b class="badge">찾는 중</b> <span id="live">아직 두드리지 않았습니다</span></p>
<p class="big">강아지 장난감 AI 답변 <span class="nb">${dogs.total}편 중</span></p>
<ul class="fact"><li><strong>${dogs.colored}편</strong>색을 말한 답</li>
<li class="key"><strong>${dogs.sight}편</strong>개가 잘 보는 색 설명</li></ul>
<p>${what}</p>
<p class="src">근거: ${genrank('e', t.genrank, `GenRank.com ${t.maker}`)} <span class="nb">${dots(week)} 측정 주</span></p>`
}
export function heroHtml({o, floor, h1, one, now}) {
	return `<div class="wrap" id="hero">
<div class="head"><h1>${h1}</h1><p class="one">${one}</p></div>
<div class="yard"><canvas id="yard" role="application" tabindex="0"
aria-label="개 눈높이의 ${o.at}. ${josa(o.t.name, '가', '이')} 떨어져 있습니다."></canvas>
<span class="eyes">강아지 눈</span><p class="hint" role="status">${hintOf(floor)}</p>
<button class="cap" id="give" hidden>정답 보기</button>
<button class="cap" id="eye" aria-pressed="false">꾹 눌러 사람 눈 엿보기</button></div>
<div class="walk"><p>오늘 갈 바닥</p>${floorChips(floor, 'floor0')}
<div id="today-one" hidden></div></div>
<a class="btn line tocam" href="#cam">내 집 장난감 카메라로 비춰 보기</a>
<div class="say" id="say" aria-live="polite">${introHtml(o, now)}</div>
<div id="state"></div></div>`
}
/* 3. 찾은 뒤: 숫자 둘, 바로 아래 발견 한 문장, 그다음이 누를 것 */
function duo(o, head) {
	const eye = (mine, name, n, word) => `<li${mine ? ' class="key"' : ''}>${
		tile(o.t.shape, o.floor, o.c.hex, mine ? dogHex : undefined)}
<p>${name} <span class="nb">색차</span><strong>ΔE ${n}</strong>${word}</p></li>`
	const parts = o.parts.map(p => `${p.name} 개 ${p.dog}, 사람 ${p.human}`).join(' / ')
	return `${head ? `<h3>${head}</h3>` : ''}<ul class="duo">${eye(1, '개 눈 근사', o.dog, o.word)}
${eye(0, '사람 눈', o.human, o.humanWord)}</ul>${parts && `<p class="src">색마다 ΔE: ${parts}. 큰 숫자는 넓이로 섞은 값</p>`}`
}
export const punch = (r, floor, {dogs}) => {
	const how = look(r, floor).n ? '찾은' : floor === 'wood' ? '마루에 묻힌' : '풀에 묻힌'
	return `<p class="punch">방금 ${how} ${r.c.name} — 강아지 장난감 AI 답변 ${dogs.total}편 중 색을 말한
답은 ${dogs.colored}편이었지만, 개가 잘 보는 색을 설명한 답은 <strong>${dogs.sight}편</strong>이었습니다.</p>`
}
/** 두 기록의 결론 한 줄. 화면에 적힌 초로 견주고, 눈으로 찾지 않은 기록은 승패를 가르지 않는다 */
export function verdict(two) {
	const [a, b] = two
	const why = two.some(r => !r.ms) ? '정답을 본 색이 있어'
		: two.some(wild) ? '연타한 기록이 있어' : two.some(r => r.peeks) ? '사람 눈을 엿본 기록이 있어' : ''
	if (why) return `${why} 두 색의 시간은 견주지 않았습니다`
	const gap = Math.round(10 * (parseFloat(secs(a.ms)) - parseFloat(secs(b.ms))))
	const told = two.map(r => `${r.c.name} ${score(r).split(' · ')[1]}`).join(' · ')
	return `${gap ? `${josa((gap > 0 ? b : a).c.name, '를', '을')} ${secs(Math.abs(gap) * 100)} 더 빨리 찾았습니다`
		: `두 색 모두 ${secs(a.ms)} 만에 찾았습니다`} (${told})`
}
const APPROX = `개 눈 색차는 사람의 적록 색각 변환식과 대표 색으로 계산한 근사입니다. 30과 50은 화면 색차를 나눈
기준일 뿐입니다. <a href="/found/">세어 본 문장</a>`
export function resultHtml({r, first, pair, floor, friend}, now, mine) {
	const two = first ? [first, r] : [r]
	const own = [...two].sort((a, b) => look(a, floor).dog - look(b, floor).dog)[0]
	const won = versus(r, friend)
	const beat = won && `<p>${won}.</p>`
	const duos = two.map(o => duo(look(o, floor), first && `${o.c.name} <span class="nb">${score(o)}</span>`))
	const next = nextThrow({r, first, pair}, floor).c.name
	const press = (name, text, line) => `<button class="btn${line ? ' line' : ''}" data-${name}>${text}</button>`
	const dare = press('dare', `친구에게 같은 ${FLOORS[floor].ground} 도전장 보내기`, 1)
	const card = `<div class="card"><input data-name maxlength="12" autocomplete="off" placeholder="강아지 이름(선택)"
aria-label="카드에 넣을 강아지 이름" value="${esc(mine.name)}">${press('card', '비교 카드 보내기', !first)}</div>`
	const cite = source(now.week, genrank('e', r.t.genrank, r.t.maker))
	if (!first) return `<p class="big">${r.ms ? score(r) : `${josa(r.c.name, '가', '이')} 여기 있었습니다`}</p>
${duos[0]}${punch(own, floor, now)}${beat}
<div class="go">${press('again', `같은 모양 ${next} 던져 비교하기`)}${dare}</div>${card}<p class="src">${APPROX}</p>${cite}`
	return `<p class="big">같은 모양, 두 색의 기록</p><p class="verdict">${verdict(two).replace(/\(.*/, '<span>$&</span>')}</p>
${duos.join('\n')}${punch(own, floor, now)}
<p class="gap">같은 모양 가상 색상 비교입니다 · 무는 힘에 맞는 실물 파랑·노랑 장난감은
<a class="nb" href="#colors">아래에서</a> 고르세요</p>${card}
<div class="go">${press('again', `${next}부터 순서 바꿔 다시`, 1)}${dare}</div>
<details><summary>색각 근사 방식과 한계</summary><p class="src">${APPROX} 두 번째에는 요령이 생기니 순서를 바꿔서도 해
보세요. 파는 KONG의 파랑은 퍼피처럼 재질이 다른 제품입니다.</p></details>${cite}`
}
