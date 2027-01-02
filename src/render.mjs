// 던질 때의 안내와, 찾은 뒤의 결과를 HTML로 적는다: 숫자 둘, 누를 것, AI 답의 근거. 서버와 브라우저가 함께 쓴다
import {FLOORS, PAINTS, dogHex, keyOf, look} from './cam.mjs'
import {esc, genrank, josa, source, tint} from './links.mjs'
import {tile} from './rows.mjs'
import {echo, nextThrow, score, secs, versus, wild} from './share.mjs'

/* 1. 제목 아래 한 줄은 늘 지금 던진 것을 말한다 */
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
/* 2. 찾은 뒤: 숫자 둘, 바로 아래 발견 한 문장, 그다음이 누를 것 */
function duo(o, head) {
	const eye = (mine, name, n, word) => `<li${mine ? ' class="key"' : ''}>${
		tile(o.t.shape, o.floor, o.c.hex, mine ? dogHex : undefined)}
<p>${name} <span class="nb">색차</span><strong>ΔE ${n}</strong>${word}</p></li>`
	const parts = o.parts.map(p => `${p.name} 개 ${p.dog}, 사람 ${p.human}`).join(' / ')
	return `${head ? `<h3>${head}</h3>` : ''}<ul class="duo">${eye(1, '개 눈 근사', o.dog, o.word)}
${eye(0, '사람 눈', o.human, o.humanWord)}</ul>${parts && `<p class="src">색마다 ΔE: ${
	parts}. 큰 숫자는 넓이로 섞은 값</p>`}`
}
/** 방금 찾은 장난감이 나온 답부터, 강아지 질문 전체로 넓힌다. 누르면 그 답들의 주와 질문.
    이어서 AI가 말한 색의 뜻을 세어 둔 /found/의 자리로 바로 간다 */
export const punch = ({t}, {dogs}) => `<p class="punch">${josa(t.name, '를', '을')} 말한
<a href="/b/${t.id}/#said">AI 답 ${t.count}편</a> 중 개가 잘 보는 색을 설명한 답은 <strong>${t.sight}편</strong>.
강아지 장난감 답 ${dogs.total}편을 다 세어도 ${dogs.sight}편입니다.</p>
<div class="meant"><p>그럼 AI는 색을 무슨 뜻으로 말했을까요?</p>
<a class="link" href="/found/#grade">단단함 ${dogs.grade}편</a>
<a class="link" href="/found/#wear">교체할 때 ${dogs.wear}편</a>
<a class="link" href="/found/#makers">제조사 원문과 대조</a></div>`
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
