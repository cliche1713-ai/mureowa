// 고무 장난감을 빚고, 찾은 뒤의 결과와 상자를 적는다. 서버와 브라우저가 같은 함수를 쓴다
import {FLOORS, dogHex, keyOf, look, ranked, rgb} from './cam.mjs'
import {change, esc, floorChips, genrank, josa, source, tint, whose} from './links.mjs'
import {clamp} from './scene.mjs'
import {PAINTS, make, nextThrow, score, secs, versus, wild} from './share.mjs'
/* 1. 장난감: 모양마다 높이(z)를 식으로 만들고, 점마다 빛을 계산해 고무처럼 칠한다.
   KONG은 돌려 깎은 모양: 넓은 아래 링, 잘록한 허리, 가운데 링, 작은 꼭지. [가운데, 반높이, 반지름] */
const RINGS = [[0.5, 0.56, 0.86], [-0.28, 0.44, 0.67], [-0.88, 0.33, 0.47]]
const LOBES = [[-0.98, -0.25], [-0.98, 0.25], [0.98, -0.25], [0.98, 0.25]]
const TILT = {kong: 1.85, ball: 0.4, bone: -0.24, ring: 0}
const dome = (...parts) => Math.sqrt(Math.max(0, 1 - Math.hypot(...parts) ** 2))
const join = (list, p) => list.reduce((sum, z) => sum + z ** p, 0) ** (1 / p)
const FORMS = {
	kong: (u, v) => {
		if (v > 0.96) return 0
		const waist = v > -1.05 ? 0.54 + 0.17 * v : 0
		const radius = join([waist, ...RINGS.map(([c, h, w]) => w * dome((v - c) / h) ** 0.8)], 8)
		return Math.sqrt(Math.max(0, radius ** 2 - u ** 2))
	},
	ball: (u, v) => 0.9 * dome(u / 0.9, v / 0.9),
	bone: (u, v) =>
		join([0.32 * dome(u / 1.3, v / 0.34),
			...LOBES.map(([x, y]) => 0.42 * dome((u - x) / 0.44, (v - y) / 0.4))], 5),
	ring: (u, v) => Math.sqrt(Math.max(0, 0.085 - (Math.hypot(u, v / 0.72) - 0.95) ** 2))
}
/** 반지름 r인 장난감의 픽셀. bite(0~4)는 링을 문 횟수이고, 세 번째부터 빨간 속(core)이 드러난다 */
export function sculpt({shape, colors, core, bite = 0}, r) {
	const [size, tilt, height] = [Math.ceil(r * 3.1), TILT[shape], FORMS[shape]]
	const data = new Uint8ClampedArray(size * size * 4)
	const [main, band, red] = [colors[0], colors.at(-1), core || colors[0]].map(rgb)
	const [cos, sin, e] = [Math.cos(tilt), Math.sin(tilt), 0.02]
	for (let k = 0; k < size * size; k++) {
		const [i, j] = [((k % size) - size / 2) / r, (Math.floor(k / size) - size / 2) / r]
		const [u, v] = [i * cos + j * sin, j * cos - i * sin]
		const z = height(u, v)
		if (!z) continue
		const [du, dv] = [z - height(u + e, v), z - height(u, v + e)].map(d => d / e)
		const [nx, ny] = [du * cos - dv * sin, du * sin + dv * cos]
		const n = Math.hypot(nx, ny, 1)
		const lit = Math.max(0, (-0.45 * nx - 0.68 * ny + 0.58) / n)
		const shine = Math.max(0, (-0.26 * nx - 0.4 * ny + 0.88) / n) ** 34
		let c = shape === 'ball' && Math.abs(v + 0.16 * u) < 0.24 ? band : main
		let k1 = 0.48 + 0.74 * lit
		if (shape === 'kong' && (u / 0.15) ** 2 + ((v + 1.12) / 0.07) ** 2 < 1) k1 *= 0.4
		const from = Math.abs(Math.atan2(v / 0.72, u) - 0.95) - 0.02 * Math.sin(u * 40)
		if (bite && from < 0.1 + bite * 0.11) {
			const inside = bite > 2 && from < bite * 0.09 && z > 0.12
			c = inside ? red : c
			k1 *= inside ? 0.95 : 0.6
		}
		for (let q = 0; q < 3; q++) data[k * 4 + q] = c[q] * k1 + 72 * shine
		data[k * 4 + 3] = 255 * clamp((z * r) / 4, 0, 1)
	}
	return {size, data}
}
const kept = new Map()
function sprite(toy, r) {
	const key = [toy.shape, toy.colors, toy.bite, Math.round(r)].join()
	if (!kept.has(key)) {
		const {size, data} = sculpt(toy, Math.round(r))
		kept.set(key, make(size)).get(key).getContext('2d').putImageData(new ImageData(data, size), 0, 0)
	}
	return kept.get(key)
}
export function drawToy(x, toy, cx, cy, r, {dim = 1, turn = 0} = {}) {
	const s = sprite(toy, r)
	x.save()
	x.translate(cx, cy)
	x.rotate(turn)
	x.filter = dim < 1 ? `brightness(${dim})` : 'none'
	x.drawImage(s, -s.width / 2, -s.height / 2)
	x.restore()
}
/* 2. 목록의 작은 그림. 모양은 web/assets/toys.svg */
const tile = (shape, floor, hex, see = h => h) => {
	const [a, b] = [hex[0], hex.at(-1)].map(see)
	const style = `background:${see(FLOORS[floor].color)};color:${a}${a === b ? '' : `;--b:${b}`}`
	return `<svg class="tile" viewBox="-32 -26 64 52" style="${style}"><use href="#t-${shape}"/></svg>`
}
/** 왼쪽 개 눈, 오른쪽 사람 눈 */
export const pair = ({t, c, floor}) => `<span class="pair" role="img"
aria-label="개 눈과 사람 눈">${tile(t.shape, floor, c.hex, dogHex)}${tile(t.shape, floor, c.hex)}</span>`
/* 3. 제목 아래 한 줄은 늘 지금 던진 것을 말한다 */
export const hintOf = floor => `${{wood: '마루를', dry: '마른 풀을'}[floor] || '잔디를'} 톡톡 두드려 찾아보세요`
/** dare는 친구가 보낸 자리, friend는 겨룰 초, lead는 AI 답에 가장 자주 나온 장난감과 색 */
export const oneOf = ({t, c}, {dare, friend, lead} = {}) => {
	const what = `${t.name} ${c.name}`
	if (dare) return `${friend ? `친구는 ${friend.toFixed(1)}초.` : '친구가 던진'} ${what}입니다`
	if (PAINTS[c.id]) return `같은 모양에 비교용 ${c.name}만 입혔습니다`
	if (keyOf({t, c}) === lead) return `AI가 고른 ${tint(c)} 장난감이 숨었습니다`
	return `고른 ${josa(what, '가', '이')} 숨었습니다`
}
/* 4. 찾은 뒤: 숫자 둘, 바로 아래 발견 한 문장, 그다음이 누를 것 */
function duo(o, head) {
	const eye = (mine, name, n, word) => `<li${mine ? ' class="key"' : ''}>${
		tile(o.t.shape, o.floor, o.c.hex, mine ? dogHex : undefined)}
<p>${name} <span class="nb">색차</span><strong>ΔE ${n}</strong>${word}</p></li>`
	const parts = o.parts.map(p => `${p.name} 개 ${p.dog}, 사람 ${p.human}`).join(' / ')
	return `${head ? `<h3>${head}</h3>` : ''}<ul class="duo">${eye(1, '개 눈 근사', o.dog, o.word)}
${eye(0, '사람 눈', o.human, o.humanWord)}</ul>${parts && `<p class="src">색마다 ΔE: ${
	parts}. 큰 숫자는 넓이로 섞은 값</p>`}`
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
	return `${gap ? `${josa((gap > 0 ? b : a).c.name, '를', '을')} ${
		secs(Math.abs(gap) * 100)} 더 빨리 찾았습니다`
		: `두 색 모두 ${secs(a.ms)} 만에 찾았습니다`} (${told})`
}
const APPROX = `개 눈 색차는 사람의 적록 색각 변환식과 대표 색으로 계산한 근사입니다. 30과 50은 화면 색차를 나눈
기준일 뿐입니다. <a href="/found/">세어 본 문장</a>`
export function resultHtml({r, first, pair, floor, friend}, now, mine) {
	const two = first ? [first, r] : [r]
	const own = [...two].sort((a, b) => look(a, floor).dog - look(b, floor).dog)[0]
	const won = versus(r, friend)
	const beat = won && `<p>${won}.</p>`
	const duos = two.map(o => duo(look(o, floor), first && `${o.c.name} <span class="nb">${
		score(o)}</span>`))
	const next = nextThrow({r, first, pair}, floor).c.name
	const press = (name, text, line) => `<button class="btn${line ? ' line' : ''}" data-${name}>${
		text}</button>`
	const dare = press('dare', `친구에게 같은 ${FLOORS[floor].ground} 도전장 보내기`, 1)
	const card = `<div class="card"><input data-name maxlength="12" autocomplete="off"
placeholder="강아지 이름(선택)"
aria-label="카드에 넣을 강아지 이름" value="${esc(mine.name)}">${press('card', '비교 카드 보내기', !first)}</div>`
	const cite = source(now.week, genrank('e', r.t.genrank, r.t.maker))
	if (!first) return `<p class="big">${r.ms ? score(r) : `${josa(r.c.name, '가', '이')} 여기 있었습니다`}</p>
${duos[0]}${punch(own, floor, now)}${beat}
<div class="go">${press('again', `같은 모양 ${next} 던져 비교하기`)}${dare}</div>${card}<p class="src">${
	APPROX}</p>${cite}`
	return `<p class="big">같은 모양, 두 색의 기록</p><p class="verdict">${
		verdict(two).replace(/\(.*/, '<span>$&</span>')}</p>
${duos.join('\n')}${punch(own, floor, now)}
<p class="gap">같은 모양 가상 색상 비교입니다 · 무는 힘에 맞는 실물 파랑·노랑 장난감은
<a class="nb" href="#colors">아래에서</a> 고르세요</p>${card}
<div class="go">${press('again', `${next}부터 순서 바꿔 다시`, 1)}${dare}</div>
<details><summary>색각 근사 방식과 한계</summary><p class="src">${APPROX} 두 번째에는 요령이 생기니 순서를 바꿔서도 해
보세요. 파는 KONG의 파랑은 퍼피처럼 재질이 다른 제품입니다.</p></details>${cite}`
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
export const boxPart = (now, floor = 'lawn') => `<section class="wrap" id="box">
<h2>우리 개 장난감 상자</h2>
<p class="lead">담아 두면 오늘 바닥에서 가장 튀고 무는 힘에 맞는 것을 골라 줍니다.</p>
<div class="mybox"><input data-name maxlength="12" autocomplete="off" placeholder="강아지 이름. 예: 몽이"
aria-label="강아지 이름">${floorChips(floor, 'floor2')}
<div id="today" aria-live="polite">${boxHtml(now, floor)}</div>
<p class="src" id="save-note" role="status">이 휴대폰에만 저장됩니다.</p></div>
${source(now.week)}</section>`
