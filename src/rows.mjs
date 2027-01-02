// 장난감 목록: 두 눈의 작은 그림, 바닥·무는 힘·몸무게·이름에 따라 바뀌는 줄. 서버와 브라우저가 함께 쓴다
import {FLOORS, dogHex, ranked} from './cam.mjs'
import {dots, esc, genrank} from './links.mjs'

export const CHEW = {puppy: '9개월 미만', mid: '보통으로 무는 개', hard: '세게 무는 개'}
export const kgOk = kg => kg >= 1 && kg <= 90
/* 1. 목록의 작은 그림. 모양은 web/assets/toys.svg */
export const tile = (shape, floor, hex, see = h => h) => {
	const [a, b] = [hex[0], hex.at(-1)].map(see)
	const style = `background:${see(FLOORS[floor].color)};color:${a}${a === b ? '' : `;--b:${b}`}`
	return `<svg class="tile" viewBox="-32 -26 64 52" style="${style}"><use
href="/toys.svg#t-${shape}"/></svg>`
}
/** 왼쪽 개 눈, 오른쪽 사람 눈 */
export const pair = ({t, c, floor}) => `<span class="pair" role="img"
aria-label="개 눈과 사람 눈">${tile(t.shape, floor, c.hex, dogHex)}${tile(t.shape, floor, c.hex)}</span>`
/* 2. 장난감 목록의 줄: 바닥, 무는 힘, 몸무게, 이름에 따라 바뀐다. 줄마다 브랜드 링크와 측정 주 */
export const sizeFor = (t, kg) =>
	(kgOk(kg) && t.sizes?.filter(([min, max]) => kg >= min && kg <= max).at(-1)?.[2]) || ''
const badges = o => `<p class="badges"><b class="lv${o.n}">개 눈 ΔE ${o.dog}</b> <span>사람 눈 ${
	o.human}</span></p>`
/** quiet는 첫 HTML의 줄: 누를 것은 브라우저가 목록을 채울 때 붙는다 */
function row(o, {kg, box, week, quiet}) {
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
	dots(week)} 측정 주</span></p></div>${quiet ? '' : `
<div class="opt-b"><button class="btn sm line" data-throw="${key}">던져 보기</button>
<button class="btn sm line" data-box="${key}">${on ? '상자에 있음' : '상자에 넣기'}</button>
<details><summary>살 때 보기</summary><p class="src"><button class="link"
data-copy="${esc([c.search, size].filter(Boolean).join(' '))}">검색어 복사</button>
<a href="${t.src}">${t.srcKind} 색 안내</a></p></details></div>`}</li>`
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
	const full = part => part.map(o => row(o, {kg, box, week, quiet: open})).join('\n')
	const more = `<details><summary>덜 튀는 색 ${rest.length}개 더 보기</summary><ul class="opts">${
			full(rest)}</ul></details>`
	/* 첫 HTML에는 나머지 색의 순위를 한 줄로 적는다 */
	const brief = o => `${o.t.name} ${o.c.name} ${o.dog}`.replaceAll(' ', '\u00a0')
	const line = `<p class="src gap">이어서 개 눈 ΔE: ${rest.map(brief).join(', ')}</p>`
	return `<ul class="opts">${full(list.slice(0, cut))}</ul>${rest.length ? open ? line : more : ''}`
}
/* 3. 바닥 네 칸과 목록 구역(#colors) */
export const floorChips = (floor, group) => `<div class="chips floors" role="radiogroup"
aria-label="바닥">
${Object.entries(FLOORS)
	.map(([key, {name}]) => `<label><input type="radio" name="${group}" value="${key}"${
		key === floor ? ' checked' : ''}><span>${name}</span></label>`)
	.join('\n')}</div>`
export const colorsHtml = (toys, week, floor = 'lawn') => `<section class="wrap" id="colors">
<h2><span data-floor-name>${FLOORS[floor].name}에서</span> 튀는 색 고르기</h2>
<p class="lead">개 눈 색차(ΔE) 순. 그림 왼쪽이 개 눈입니다.</p>
<div data-floors="floor1"></div>
<div class="ask"><select id="chew" aria-label="무는 힘"><option value="">무는 힘 모두</option>
${Object.entries(CHEW).map(([key, name]) => `<option value="${key}">${
	name}</option>`).join('')}</select>
<input id="kg" type="number" inputmode="decimal" min="1" max="90" step="0.1" placeholder="몸무게 kg"
aria-label="몸무게(kg)"><input id="find" type="search" placeholder="이름, 색"
aria-label="장난감 이름이나 색"></div>
<p class="src" id="kg-note" role="status"></p>
<div id="list">${rows(toys, {floor, week, open: 1})}</div></section>`
