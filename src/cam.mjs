// 휴대폰으로 우리 집을 비춘다: 카메라 화면을 반반 나눠 왼쪽은 개 눈, 오른쪽은 사람 눈(#cam).
// 그리고 우리 개 장난감 상자(#box): 오늘 바닥에서 튀는 것과 주마다 바뀐 편수. 이 휴대폰에만 저장한다.
import {INK, shareCard} from './card.mjs'
import {$, $$, make, pen, still} from './scene.mjs'
import {CHEW, FLOORS, deltaE, dogRgb, dots, each, esc} from './vision.mjs'
import {genrank, keyOf, kgOk, level, ranked, toDog} from './vision.mjs'

/* 1. 카메라: 우리 집 바닥과 장난감의 색 차이를 재고, 두 눈의 경계를 손가락으로 민다. 사진은 보내지 않는다 */
const LENS = 480
const PRESETS = {
	a: ['lawn', 'kong-classic', 'red'],
	b: ['lawn', 'chuckit-ultra-ball', 'orange-blue'],
	c: ['wood', 'goughnuts-ring', 'green'],
	d: ['dry', 'west-paw-hurley', 'blue']
}
/** 가운데와 둘레의 색 차이. 색이 여럿인 장난감은 가장 튀는 색으로 본다 */
function measure({data}) {
	const average = (px, py, r) => {
		const sum = [0, 0, 0]
		for (let j = -r; j <= r; j++)
			for (let i = -r; i <= r; i++)
				for (let k = 0; k < 3; k++) sum[k] += data[((py + j) * LENS + px + i) * 4 + k]
		return sum.map(v => v / (2 * r + 1) ** 2)
	}
	const [mid, out] = [LENS / 2, 158]
	const around = [
		average(mid - out, mid, 14),
		average(mid + out, mid, 14),
		average(mid, mid + out, 14)
	]
	const ground = [0, 1, 2].map(k => around.reduce((sum, c) => sum + c[k] / 3, 0))
	const steps = [-16, -8, 0, 8, 16]
	const spots = steps.flatMap(i => steps.map(j => average(mid + i, mid + j, 5)))
	const most = see => Math.round(Math.max(...spots.map(c => deltaE(see(c), see(ground)))))
	return {human: most(c => c), dog: most(dogRgb)}
}
export function openCamera({mine, toyOf, demo, notice}) {
	const canvas = $('#lens')
	const x = pen(canvas)
	const video = Object.assign(document.createElement('video'), {playsInline: true, muted: true})
	const C = {stream: null, want: 0, split: 0.5, tick: 0}
	const note = text => ($('#cam-note').textContent = text)
	function frame(src, w, h) {
		const m = Math.min(w, h)
		x.fillStyle = '#fff'
		x.fillRect(0, 0, LENS, LENS)
		x.drawImage(src, (w - m) / 2, (h - m) / 2, m, m, 0, 0, LENS, LENS)
		C.clean = x.getImageData(0, 0, LENS, LENS)
		C.gap = measure(C.clean)
		const cut = Math.round(LENS * C.split)
		if (cut) toDog(x, cut, LENS)
		x.fillRect(cut - 1.5, 0, 3, LENS)
		for (const [width, color, r] of [
			[3, '#fff', 26],
			[1.5, INK, 29]
		]) {
			Object.assign(x, {lineWidth: width, strokeStyle: color})
			x.beginPath()
			x.arc(LENS / 2, LENS / 2, r, 0, 6.3)
			x.stroke()
		}
		if (C.tick++ % 20) return
		const {dog, human} = C.gap
		$('#lens-say').innerHTML =
			`<strong>${level(dog)[0]}</strong> 개 눈 화면 ${dog}, 사람 눈 ${human}`
	}
	const loop = () => {
		if (!C.stream) return
		if (video.videoWidth) frame(video, video.videoWidth, video.videoHeight)
		requestAnimationFrame(loop)
	}
	const end = stream => stream?.getTracks().forEach(track => track.stop())
	function stop() {
		C.want++
		end(C.stream)
		C.stream = null
		$('#cam-on').textContent = '카메라 켜기'
		$('#cam-off').hidden = true
	}
	function show(src, w, h, name, key = '') {
		stop()
		Object.assign(C, {src: [src, w, h], tick: 0, name})
		frame(src, w, h)
		for (const b of $$('[data-pre]')) b.setAttribute('aria-pressed', b.dataset.pre === key)
	}
	const preset = key => {
		const [floor, id, color] = PRESETS[key]
		const {shape, name, colors} = toyOf(id)
		const picture = still(LENS, floor, {shape, colors: colors.find(c => c.id === color).hex})
		show(picture, LENS, LENS, `${FLOORS[floor].name} 위 ${name}`, key)
	}
	async function turnOn() {
		$('#cam-state').innerHTML = ''
		stop()
		const {want} = C
		const ask = {video: {facingMode: 'environment', width: {ideal: 1280}}}
		try {
			if (demo === 'nocam') throw new Error('카메라 없음')
			const stream = await navigator.mediaDevices.getUserMedia(ask)
			// 허락을 기다리는 사이에 지나쳤으면 켜지 않는다
			if (want !== C.want || document.hidden) return end(stream)
			Object.assign(C, {stream, name: '우리 집'})
			video.srcObject = stream
			await video.play()
			$('#cam-on').textContent = '찍기'
			$('#cam-off').hidden = false
			loop()
		} catch {
			stop()
			notice('nocam', '', $('#cam-state'))
		}
	}
	$('#cam-on').addEventListener('click', () => {
		if (!C.stream) return turnOn()
		const shot = make(video.videoWidth, video.videoHeight)
		pen(shot).drawImage(video, 0, 0)
		show(shot, shot.width, shot.height, '우리 집')
	})
	$('#cam-off').addEventListener('click', () => preset('a'))
	$('#photo').addEventListener('change', async ({target}) => {
		const photo = await createImageBitmap(target.files[0]).catch(() => null)
		if (photo) show(photo, photo.width, photo.height, '우리 집')
		note(
			photo ? '사진은 이 휴대폰 안에서만 바꿉니다.' : '열지 못했습니다. 다른 사진을 골라 주세요.'
		)
		target.value = ''
	})
	for (const b of $$('[data-pre]')) b.addEventListener('click', () => preset(b.dataset.pre))
	$('#split').addEventListener('input', ({target}) => {
		Object.assign(C, {split: target.value / 100, tick: 0})
		if (!C.stream && C.src) frame(...C.src)
	})
	$('#card').addEventListener('click', async () => {
		if (!C.gap) return note('먼저 장난감을 비춰 주세요.')
		const image = make(LENS)
		pen(image).putImageData(C.clean, 0, 0)
		const {dog, human} = C.gap
		const card = {
			...{image, gap: C.gap, url: `${location.origin}/#cam`},
			title: `${mine.name || '우리 개'} 눈으로 본 ${C.name}`,
			lines: ['가운데와 둘레의 색 차이', '조명과 카메라에 따라 달라집니다.'],
			text: `사람 눈엔 색 차이 ${human}, 강아지 눈 화면에선 ${dog}. 너희 집은?`
		}
		note(await shareCard(card).catch(() => '카드를 만들지 못했습니다. 다시 눌러 주세요.'))
	})
	/* 화면에 들어오면 보기 그림을 깔고, 지나치거나 떠나면 카메라를 끈다 */
	const seen = entries => {
		if (entries.at(-1).isIntersecting) return C.src || C.stream || preset('a')
		if (C.stream) preset('a')
		C.want++
	}
	new IntersectionObserver(seen, {rootMargin: '120px'}).observe(canvas)
	addEventListener('pagehide', stop)
	document.addEventListener('visibilitychange', () => document.hidden && stop())
	if (demo === 'nocam') notice('nocam', '', $('#cam-state'))
}

/* 2. 우리 개 장난감 상자 */
/** 상자에 든 것을 오늘 바닥에서 튀는 순서로. 무는 힘이 다른 것은 뒤로 보낸다 */
const NONE = {box: [], name: '', chew: ''}
const boxOrder = (now, {box, chew}, floor) =>
	ranked(now.toys, floor)
		.filter(o => box.includes(keyOf(o)))
		.map(o => ({...o, off: !!chew && !o.t.chew.includes(chew)}))
		.sort((a, b) => a.off - b.off)
export const change = (t, {before, week}) =>
	`${dots(before).slice(5)} ${t.was}편 → ${dots(week).slice(5)} ${t.now}편`
/** 잔디밭 바로 아래 한 줄: 오늘 바닥에 챙길 것 하나 */
export const todayOne = (now, floor, mine = NONE) => {
	const [own] = boxOrder(now, mine, floor)
	const o = own || ranked(now.toys, floor)[0]
	const who = own ? `${esc(mine.name || '우리 개')} 상자에서 ` : ''
	const more = own
		? `<button type="button" class="link" data-throw="${keyOf(o)}">던져 보기</button>`
		: '<a href="#box">우리 개 장난감에서 고르기</a>'
	return `<p>오늘 ${FLOORS[floor].name}에는 ${who}<strong>${o.t.name} ${o.c.name}</strong>
<span class="nb">개 눈 ${o.d}, ${level(o.d)[0]}</span> ${more}</p>`
}
export const boxHtml = (now, floor, mine = NONE) => {
	const kept = boxOrder(now, mine, floor)
	const at = `${FLOORS[floor].name}에서`
	const add = o =>
		`<button type="button" class="btn sm line" data-box="${keyOf(o)}">
${o.t.name} ${o.c.name}</button>`
	if (!kept.length)
		return `<p>집에 있는 것을 누르세요. ${at}는 무엇이 가장 튀는지 골라 드립니다.</p>
<div class="go">${each(now.toys, t => add({t, c: t.colors[0]}))}</div>`
	const line = ({t, c, d, off}) => `<li><span>${t.name} ${c.name} <span class="nb">개 눈 ${d}</span>
<span class="src">AI 답 ${change(t, now)} <a href="${genrank('e', t.genrank)}">GenRank.com</a>${
		off ? ' 무는 힘이 다름' : ''
	}</span></span> <button type="button" class="link" data-out="${t.id}.${c.id}"
aria-label="${t.name} ${c.name} 빼기">빼기</button></li>`
	return `<p class="big">오늘 ${at}는 ${kept[0].t.name} ${kept[0].c.name}</p>
<ul class="mine">${each(kept, line)}</ul>`
}
/** 지난주와 이번 주. 상자가 비었으면 편수가 바뀐 장난감, 담았으면 담은 것만 */
export const weeklyHtml = (now, mine = NONE, isNew = false) => {
	const own = now.toys.filter(t => mine.box.some(key => key.startsWith(`${t.id}.`)))
	const list = own.length ? own : now.toys.filter(t => t.was !== t.now)
	const li = t => `<li><a href="${genrank('e', t.genrank)}">${t.name}</a> ${change(t, now)}</li>`
	const {dogs, sight, dry} = now.track
	return `<p><strong>${isNew ? `${esc(mine.name || '우리 개')} 상자에 새 측정이 왔습니다. ` : ''}${
		own.length ? '상자 속 장난감이' : '지난주와 달라진 장난감이'
	} AI 답에 나온 편수</strong></p>
${list.length ? `<ul>${each(list, li)}</ul>` : '<p>지난주와 모두 같습니다.</p>'}
<p>개가 잘 보는 색을 설명한 답은 이번 주 강아지 질문 ${dogs}편 중 <strong>${sight}편</strong>${
		sight ? '. 이번 주에 나왔습니다' : `, ${dry}주째 없습니다`
	}. ${dots(now.week)} 측정 주</p>`
}

/** 이 휴대폰에 저장된 우리 개. 저장값이 깨졌거나 옛것이면 아는 것만 남긴다 */
export function load(toys) {
	let o = null
	try {
		o = JSON.parse(localStorage.getItem('mureowa'))
	} catch {
		/* 저장이 막혔거나 깨진 값 */
	}
	const known = toys.flatMap(t => t.colors.map(c => keyOf({t, c})))
	return {
		name: typeof o?.name === 'string' ? o.name.slice(0, 12) : '',
		chew: o?.chew in CHEW ? o.chew : '',
		kg: kgOk(+o?.kg) ? String(o.kg) : '',
		floor: o?.floor in FLOORS ? o.floor : '',
		week: /^\d{4}-\d\d-\d\d$/.test(o?.week) ? o.week : '',
		box: known.filter(key => Array.isArray(o?.box) && o.box.includes(key))
	}
}

/** 저장하고, 저장됐는지 상자 아래에 적는다 */
export function save(mine, week) {
	let ok = true
	try {
		localStorage.setItem('mureowa', JSON.stringify({...mine, week}))
	} catch {
		ok = false
	}
	const saved = '이 휴대폰에 저장했습니다. 다음에 열면 이 상자부터 봅니다.'
	if ($('#save-note'))
		$('#save-note').textContent = ok ? saved : '이 브라우저는 저장이 막혀 있습니다.'
}

/* 3. 첫 HTML에 들어가는 카메라 구역. 상자 구역은 render.mjs의 box() */
export const cameraHtml = () => `<section class="wrap" id="cam">
<h2>우리 집 장난감 비춰 보기</h2>
<p class="lead">장난감을 바닥에 놓고 가운데 동그라미에 맞추세요. 사진은 휴대폰 안에서만 바꾸고 보내지 않습니다.</p>
<div class="two"><div><div class="lensbox">
<canvas id="lens" width="480" height="480" role="img"
aria-label="카메라 화면. 왼쪽은 개 눈, 오른쪽은 사람 눈"></canvas>
<span class="eyes">강아지 눈</span><span class="eyes r">사람 눈</span></div>
<input type="range" id="split" min="0" max="100" value="50" aria-label="개 눈과 사람 눈의 경계 밀기"></div>
<div><p id="lens-say" role="status">가운데와 둘레의 색 차이를 잽니다</p>
<div class="go"><button type="button" class="btn" id="cam-on">카메라 켜기</button>
<button type="button" class="btn line" id="cam-off" hidden>끄기</button>
<label class="btn line file">사진 고르기<input type="file" id="photo" accept="image/*"></label></div>
<div id="cam-state"></div>
<div class="pre" role="group" aria-label="보기 그림">
<button type="button" data-pre="a">잔디 위 빨강</button> <button type="button" data-pre="b">잔디 위 주황과
파랑</button>
<button type="button" data-pre="c">마루 위 초록 링</button> <button type="button" data-pre="d">마른 풀 위
파랑</button></div>
<div class="go"><button type="button" class="btn" id="card">두 눈 비교 카드 만들기</button></div>
<p class="src" id="cam-note" role="status">카드에는 사진 속 집 안이 들어갑니다.</p></div></div>
</section>`
