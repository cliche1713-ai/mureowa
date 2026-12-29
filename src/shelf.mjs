// 장난감 목록(#colors)과 상자(#box), 카메라(#cam)의 화면
import {change, kgOk, save, whose} from './box.mjs'
import {CHEW, FLOORS, PRESETS, look, ranked} from './cam.mjs'
import {genrank, pair, source} from './render.mjs'
import {$, $$, dots, esc, put} from './util.mjs'

export const floorChips = (floor, group) => `<div class="chips floors" role="radiogroup" aria-label="바닥">
${Object.entries(FLOORS)
	.map(([key, {name}]) => `<label><input type="radio" name="${group}" value="${key}"${
		key === floor ? ' checked' : ''}><span>${name}</span></label>`)
	.join('\n')}</div>`

/* 1. 장난감 목록: 바닥, 무는 힘, 몸무게, 이름에 따라 바뀐다. 첫 HTML은 open만큼만 펼친다 */
export const sizeFor = (t, kg) =>
	(kgOk(kg) && t.sizes?.filter(([min, max]) => kg >= min && kg <= max).at(-1)?.[2]) || ''
const badges = o => `<p class="badges"><b class="lv${o.n}">개 눈 ΔE ${o.dog}</b> <span>사람 눈 ${o.human}</span></p>`
function row(o, {kg, box, week}) {
	const {t, c, key} = o
	const [size, on] = [sizeFor(t, kg), box.includes(key)]
	const area = c.parts && `${c.parts.map((name, i) => `${name} ${Math.round(c.area[i] * 100)}`).join(' : ')} 대표 면적 비율`
	const facts = [
		o.word, area, t.chew.map(k => CHEW[k]).join(', '), t.use === '던지기' && '던지기용',
		size ? `이 몸무게는 ${size} 크기` : kg > 0 && t.sizes && '이 몸무게는 크기표에 없음', `AI 답 ${t.count}편`]
	return `<li class="opt">${pair(o)}<div><h3><a href="/b/${t.id}/">${t.name}</a> ${c.name}</h3>${badges(o)}
<p class="src facts">${facts.filter(Boolean).map(s => `<span>${s}</span>`).join(' ')}
<span>${genrank('e', t.genrank, `GenRank.com ${t.maker}`)}</span> <span>${dots(week)} 측정 주</span></p></div>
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
		: `<details><summary>덜 튀는 색 ${rest.length}개 더 보기</summary><ul class="opts">${full(rest)}</ul></details>`
	return `<ul class="opts">${full(list.slice(0, cut))}</ul>${rest.length ? more : ''}`
}
export const colorsHtml = (toys, week, floor = 'lawn') => `<section class="wrap" id="colors">
<h2><span data-floor-name>${FLOORS[floor].name}에서</span> 튀는 색 고르기</h2>
<p class="lead">현재 개 눈 색차(ΔE) 순 · 무는 힘을 고르면 맞는 제품만 남습니다. 그림 왼쪽이 개 눈입니다.</p>
${floorChips(floor, 'floor1')}
<div class="ask"><select id="chew" aria-label="무는 힘"><option value="">무는 힘 모두</option>
${Object.entries(CHEW).map(([key, name]) => `<option value="${key}">${name}</option>`).join('')}</select>
<input id="kg" type="number" inputmode="decimal" min="1" max="90" step="0.1" placeholder="몸무게 kg"
aria-label="몸무게(kg)"><input id="find" type="search" placeholder="이름, 색" aria-label="장난감 이름이나 색"></div>
<p class="src" id="kg-note" role="status"></p>
<div id="list">${rows(toys, {floor, week, open: 2})}</div></section>`

/* 2. 상자 */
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
		.map(({t, c, key}) => `<button class="btn sm line" data-box="${key}">${t.name} ${c.name}</button>`)
		.join('\n')}</div>`
	const item = ({t, c, key, dog, off}) => `<li><span>${t.name} ${c.name} <span class="nb">개 눈 ΔE ${dog}</span>
<span class="src">AI 답 ${change(t, now)} ${genrank('e', t.genrank, 'GenRank.com')}${off ? ' 무는 힘이 다름' : ''}</span></span>
<button class="link" data-out="${key}" aria-label="${t.name} ${c.name} 빼기">빼기</button></li>`
	const [{t, c, at}] = kept
	return `<p class="big">오늘 ${at}에서는 ${t.name} ${c.name}</p><ul class="mine">${kept.map(item).join('\n')}</ul>`
}
export const boxPart = (now, floor = 'lawn') => `<section class="wrap" id="box">
<h2>우리 개 장난감 상자</h2>
<p class="lead">담아 두면 오늘 바닥에서 가장 튀고 무는 힘에 맞는 것을 골라 줍니다.</p>
<div class="mybox"><input data-name maxlength="12" autocomplete="off" placeholder="강아지 이름. 예: 몽이"
aria-label="강아지 이름">${floorChips(floor, 'floor2')}
<div id="today" aria-live="polite">${boxHtml(now, floor)}</div>
<p class="src" id="save-note" role="status">이 휴대폰에만 저장됩니다.</p></div>
${source(now.week)}</section>`
/** 바닥, 무는 힘, 몸무게, 강아지 이름, 찾는 말이 바뀔 때 */
export function listen({mine, now, keep, list, onFloor}) {
	document.addEventListener('change', ({target}) => {
		if (target.id === 'chew') keep({chew: target.value})
		if (!target.matches('input[name^=floor]')) return
		onFloor(target.value)
		keep({floor: target.value})
	})
	document.addEventListener('input', ({target}) => {
		if (target.id === 'kg') {
			const bad = target.value !== '' && !kgOk(+target.value)
			put('#kg-note', bad ? '몸무게는 1kg부터 90kg까지 넣을 수 있습니다.' : '')
			mine.kg = bad ? '' : target.value
		} else if (target.matches('[data-name]')) {
			mine.name = target.value.trim().slice(0, 12)
			for (const i of $$('[data-name]')) if (i !== target) i.value = mine.name
		} else if (target.id !== 'find') return
		if (target.id !== 'find') save(mine, now.week)
		list()
	})
	for (const i of $$('[data-name]')) i.value = mine.name
	for (const id of ['chew', 'kg']) if ($(`#${id}`)) $(`#${id}`).value = mine[id]
}

/* 3. 카메라 */
export const cameraHtml = () => `<section class="wrap" id="cam">
<h2>우리 집 장난감 비춰 보기</h2>
<p class="lead">네모 안을 장난감으로 채워 가까이 비추세요. 사진은 휴대폰 안에서만 바꾸고 보내지 않습니다.</p>
<div class="two"><div class="lensbox"><canvas id="lens" width="480" height="480" role="img"
aria-label="카메라 화면. 왼쪽은 개 눈, 오른쪽은 사람 눈"></canvas>
<span class="eyes">강아지 눈</span><span class="eyes r">사람 눈</span><span class="eyes demo" id="lens-demo">예시 화면</span>
<input type="range" id="split" min="0" max="100" value="50" aria-label="개 눈과 사람 눈의 경계 밀기"></div>
<div><p id="lens-say" class="badges" role="status">네모 안과 둘레의 색 차이를 잽니다</p>
<p class="src">조명과 그림자에 따라 달라지며, 반사광을 뺀 중상위 색차 평균을 잽니다.</p>
<div class="go"><button class="btn" id="cam-on">카메라 켜기</button>
<button class="btn line" id="cam-off" hidden>끄기</button>
<label class="btn line file">사진 고르기<input type="file" id="photo" accept="image/*"></label></div>
<div id="cam-state"></div>
<p class="src gap">카메라 없이 보기</p><div class="pre" role="group" aria-label="보기 그림">
${Object.entries(PRESETS)
	.map(([key, [name]]) => `<button data-pre="${key}">${name}</button>`)
	.join('\n')}</div>
<div class="go"><button class="btn line" id="card">두 눈 비교 카드 만들기</button></div>
<p class="src" id="cam-note" role="status">카드에는 화면에 비친 집 안이 들어갑니다.</p></div></div>
</section>`
