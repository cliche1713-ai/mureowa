// 우리 개 장난감 상자와 이번 주 소식. 상자는 이 휴대폰에만 저장한다
import {floorChips, genrank, kgOk, source} from './render.mjs'
import {$, $$, CHEW, FLOORS, dots, esc, keyOf, look, put, ranked} from './vision.mjs'

const NONE = {box: []}
const order = (now, {box, chew}, floor) =>
	ranked(now.toys, floor)
		.filter(o => box.includes(o.key))
		.map(o => ({...o, off: !!chew && !o.t.chew.includes(chew)}))
		.sort((a, b) => a.off - b.off)
const whose = mine => `${mine.name ? esc(mine.name) : '우리 개'} 상자`
/** 주마다 물은 AI의 수가 다르니 그 주의 전체 답 수를 함께 적는다: 12.20 36편 중 1편 → 12.27 36편 중 3편 */
export const change = (t, {before, week, n}) => {
	const [a, b] = [before, week].map(w => dots(w).slice(5))
	return `<span class="nb">${a} ${n.was}편 중 ${t.was}편</span> →
<span class="nb">${b} ${n.now}편 중 ${t.now}편</span>`
}
export const todayOne = (now, floor, mine = NONE) => {
	const [own] = order(now, mine, floor)
	const {t, c, at, dog, word, key} = own || ranked(now.toys, floor)[0]
	return `<p>오늘 ${at}에는 ${own ? `${whose(mine)}에서 ` : ''}<strong>${t.name} ${c.name}</strong>
<span class="nb">개 눈 ΔE ${dog}, ${word}</span> ${own
		? `<button type="button" class="link" data-throw="${key}">던져 보기</button>`
		: '<a href="#box">우리 개 장난감에서 고르기</a>'}</p>`
}
export const boxHtml = (now, floor, mine = NONE) => {
	const kept = order(now, mine, floor)
	if (!kept[0]) return `<p>집에 있는 것을 누르세요. ${FLOORS[floor].name}에서는 무엇이 가장 튀는지 골라 드립니다.</p>
<div class="go">${now.toys
		.map(t => look({t, c: t.colors[0]}, floor))
		.map(({t, c, key}) => `<button type="button" class="btn sm line" data-box="${key}">${t.name} ${c.name}</button>`)
		.join('\n')}</div>`
	const item = ({t, c, key, dog, off}) => `<li><span>${t.name} ${c.name} <span class="nb">개 눈 ΔE ${dog}</span>
<span class="src">AI 답 ${change(t, now)} ${genrank('e', t.genrank, 'GenRank.com')}${off ? ' 무는 힘이 다름' : ''}</span></span>
<button type="button" class="link" data-out="${key}" aria-label="${t.name} ${c.name} 빼기">빼기</button></li>`
	const [{t, c, at}] = kept
	return `<p class="big">오늘 ${at}에서는 ${t.name} ${c.name}</p><ul class="mine">${kept.map(item).join('\n')}</ul>`
}
export const boxPart = (now, floor = 'lawn') => `<section class="wrap" id="box">
<h2>우리 개 장난감 상자</h2>
<p class="lead">담아 두면 산책 나갈 때마다 오늘 바닥에서 가장 잘 튀는 것을 골라 줍니다. 무는 힘을 골랐으면
그에 맞는 것부터 봅니다. 일요일마다 새로 재는 AI 답에 몇 편 나왔는지도 이어서 적습니다.</p>
<div class="mybox"><input data-name maxlength="12" autocomplete="off" placeholder="강아지 이름. 예: 몽이"
aria-label="강아지 이름">${floorChips(floor, 'floor2')}
<div id="today" aria-live="polite">${boxHtml(now, floor)}</div>
<p class="src" id="save-note" role="status">이 휴대폰에만 저장됩니다.</p></div>
${source(now.week)}</section>`
export const weeklyHtml = (now, mine = NONE, isNew = false) => {
	const own = now.toys.filter(t => mine.box.some(key => key.startsWith(`${t.id}.`)))
	const list = own[0] ? own : now.toys.filter(t => t.was !== t.now)
	const {dogs, sight, dry} = now.track
	return `<p><strong>${isNew ? `${whose(mine)}에 새 측정이 왔습니다. ` : ''}${
		own[0] ? '상자 속 장난감이' : '지난주와 달라진 장난감이'} AI 답에 나온 편수</strong></p>
${list[0] ? `<ul>${list.map(t => `<li>${genrank('e', t.genrank, t.name)} ${change(t, now)}</li>`).join('\n')}</ul>`
		: '<p>지난주와 모두 같습니다.</p>'}
<p>개가 잘 보는 색을 설명한 답은 이번 주 강아지 질문 ${dogs}편 중 <strong>${sight}편</strong>${
	sight ? '. 이번 주에 나왔습니다' : `, ${dry}주째 없습니다`}. ${dots(now.week)} 측정 주</p>`
}
/** 저장값이 깨졌으면 아는 것만 남긴다 */
export function load(toys) {
	let o
	try {
		o = JSON.parse(localStorage.getItem('mureowa'))
	} catch {}
	const known = toys.flatMap(t => t.colors.map(c => keyOf({t, c})))
	const kept = (key, ok) => (typeof o?.[key] === 'string' && ok(o[key]) ? o[key] : '')
	return {
		name: kept('name', v => v).slice(0, 12),
		chew: kept('chew', v => Object.hasOwn(CHEW, v)),
		kg: kept('kg', kgOk),
		floor: kept('floor', v => Object.hasOwn(FLOORS, v)),
		week: kept('week', v => /^\d{4}-\d\d-\d\d$/.test(v)),
		box: known.filter(key => Array.isArray(o?.box) && o.box.includes(key))
	}
}
export function save(mine, week) {
	let told = '이 브라우저는 저장이 막혀 있습니다.'
	try {
		localStorage.setItem('mureowa', JSON.stringify({...mine, week}))
		told = '이 휴대폰에 저장했습니다. 다음에 열면 이 상자부터 봅니다.'
	} catch {}
	if ($('#save-note')) put('#save-note', told)
}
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
