// 반반 카메라(왼쪽 개 눈, 오른쪽 사람 눈), 물어뜯는 링, 색 목록, 장난감 상자
import {INK, shareCard, sound} from './card.mjs'
import {$, $$, CHEW, FLOORS, T, deltaE, dogRgb, dots, keyOf, level} from './vision.mjs'
import {look, onlyFor, put, ranked, rgb, tell, toDog} from './vision.mjs'
import {LENS, drawToy, make, measure, pen, still} from './yard.mjs'

/* 1. 카메라: 두 눈의 경계를 손가락으로 민다. 사진은 보내지 않는다 */
const PRESETS = {
	a: ['lawn', 'kong-classic', 'red'],
	b: ['lawn', 'chuckit-ultra-ball', 'orange-blue'],
	c: ['wood', 'goughnuts-ring', 'green'],
	d: ['dry', 'west-paw-hurley', 'blue']
}
export function openCamera({mine, toyOf, demo, notice}) {
	const canvas = $('#lens')
	const x = pen(canvas)
	const video = Object.assign(document.createElement('video'), {playsInline: true, muted: true})
	const C = {want: 0, split: 0.5, tick: 0}
	const refuse = () => notice('nocam', '', $('#cam-state'))
	function frame(src, w = src.width, h = src.height) {
		const m = Math.min(w, h)
		x.fillStyle = '#fff'
		x.fillRect(0, 0, LENS, LENS)
		x.drawImage(src, (w - m) / 2, (h - m) / 2, m, m, 0, 0, LENS, LENS)
		C.clean = x.getImageData(0, 0, LENS, LENS)
		C.gap = measure(C.clean)
		const cut = Math.round(LENS * C.split)
		if (cut) toDog(x, cut, LENS)
		x.fillRect(cut - 1.5, 0, 3, LENS)
		for (const [lineWidth, strokeStyle, r] of [[3, '#fff', 26], [1.5, INK, 29]]) {
			Object.assign(x, {lineWidth, strokeStyle})
			x.beginPath()
			x.arc(LENS / 2, LENS / 2, r, 0, 6.3)
			x.stroke()
		}
		if (C.tick++ % 20 === 0)
			$('#lens-say').innerHTML = tell('lens', {...C.gap, word: level(C.gap.dog)[0]})
	}
	const loop = () => {
		if (!C.stream) return
		if (video.videoWidth) frame(video, video.videoWidth, video.videoHeight)
		requestAnimationFrame(loop)
	}
	const end = stream => stream?.getTracks().forEach(track => track.stop())
	const stop = () => {
		C.want++
		end(C.stream)
		C.stream = null
		put('#cam-on', '카메라 켜기')
		$('#cam-off').hidden = true
	}
	function show(src, name = '우리 집', key = '') {
		stop()
		Object.assign(C, {src, tick: 0, name})
		frame(src)
		for (const b of $$('[data-pre]')) b.setAttribute('aria-pressed', b.dataset.pre === key)
	}
	const preset = key => {
		const [floor, id, color] = PRESETS[key]
		const {shape, name, colors} = toyOf(id)
		const toy = {shape, colors: colors.find(c => c.id === color).hex}
		show(still(LENS, floor, toy), `${FLOORS[floor].name} 위 ${name}`, key)
	}
	async function turnOn() {
		$('#cam-state').innerHTML = ''
		stop()
		const {want} = C
		try {
			if (demo === 'nocam') throw 0
			const ask = {video: {facingMode: 'environment', width: {ideal: 1280}}}
			const stream = await navigator.mediaDevices.getUserMedia(ask)
			if (want !== C.want || document.hidden) return end(stream)
			Object.assign(C, {stream, name: '우리 집'})
			video.srcObject = stream
			await video.play()
			put('#cam-on', '찍기')
			$('#cam-off').hidden = false
			loop()
		} catch {
			stop()
			refuse()
		}
	}
	$('#cam-on').onclick = () => {
		if (!C.stream) return turnOn()
		const shot = make(video.videoWidth, video.videoHeight)
		pen(shot).drawImage(video, 0, 0)
		show(shot)
	}
	$('#cam-off').onclick = () => preset('a')
	$('#photo').onchange = async ({target}) => {
		const photo = await createImageBitmap(target.files[0]).catch(() => null)
		if (photo) show(photo)
		put('#cam-note', T[photo ? 'photo' : 'noPhoto'])
		target.value = ''
	}
	for (const b of $$('[data-pre]')) b.onclick = () => preset(b.dataset.pre)
	$('#split').oninput = ({target}) => {
		Object.assign(C, {split: target.value / 100, tick: 0})
		if (!C.stream && C.src) frame(C.src)
	}
	$('#card').onclick = async () => {
		const image = make(LENS)
		pen(image).putImageData(C.clean, 0, 0)
		const title = `${mine.name || '우리 개'} 눈으로 본 ${C.name}`
		const [lines, text] = [T.camLines.split('\n'), tell('camDare', C.gap)]
		const card = {image, gap: C.gap, url: `${location.origin}/#cam`, title, lines, text}
		put('#cam-note', await shareCard(card).catch(() => T.noCard))
	}
	const seen = entries => {
		if (entries.at(-1).isIntersecting) return C.src || C.stream || preset('a')
		if (C.stream) preset('a')
		C.want++
	}
	new IntersectionObserver(seen, {rootMargin: '120px'}).observe(canvas)
	addEventListener('pagehide', stop)
	document.addEventListener('visibilitychange', () => document.hidden && stop())
	if (demo === 'nocam') refuse()
}

/* 2. 링: 네 번 물면 드러나는 빨간 속이 개 눈에도 보이는지 묻는다 */
export function openRing({colors, core}) {
	const canvas = $('#ring')
	const R = {}
	const set = more => {
		const {bites, asked, color, dog} = Object.assign(R, more)
		const over = bites > 3
		$('#bite').hidden = over
		$('#ring-q').hidden = !over || asked
		$('#ring-flip').hidden = !asked
		put('#ring-eye', dog ? '강아지 눈' : '사람 눈')
		const d = Math.round(deltaE(...[color.hex[0], core].map(h => dogRgb(rgb(h)))))
		const said = asked ? 'ringSeen' : over ? 'ringAsk' : 'ringBite'
		put('#ring-say', tell(said, {c: color.name, d, bites}))
		const [x, w, h] = [pen(canvas), canvas.width, canvas.height]
		x.fillStyle = '#e9e4d2'
		x.fillRect(0, 0, w, h)
		drawToy(x, {shape: 'ring', colors: color.hex, core, bite: bites}, w / 2, h / 2, h * 0.31)
		if (dog) toDog(x, w, h)
	}
	const fresh = () => {
		const {value} = $('input[name=ringc]:checked')
		set({color: colors.find(c => c.id === value), bites: 0, dog: true, asked: false})
	}
	canvas.onclick = $('#bite').onclick = () => {
		if (R.bites > 3) return
		set({bites: R.bites + 1})
		sound('bite')
	}
	for (const b of $$('[data-seen]')) b.onclick = () => set({asked: true, dog: false})
	$('#ring-flip').onclick = () => set({dog: !R.dog})
	for (const input of $$('input[name=ringc]')) input.onchange = fresh
	fresh()
}

/* 3. 색 목록: 바닥, 무는 힘, 몸무게, 이름에 따라 바뀐다 */
export const kgOk = kg => kg >= 1 && kg <= 90
export const sizeFor = (t, kg) =>
	(kgOk(kg) && t.sizes?.filter(([min, max]) => kg >= min && kg <= max).at(-1)?.[2]) || ''
/** 첫 HTML은 open만큼만 펼친다 */
export function rows(toys, {floor, week, chew = '', kg = 0, find = '', box = [], open = 0}) {
	const named = find.trim()
	const words = find.toLowerCase().replace(/[^0-9a-z가-힣]+/g, ' ').trim().split(' ')
	const told = ({t, c}) => [t.name, t.maker, t.also, c.name, c.why, c.also].join(' ').toLowerCase()
	const hit = o => !named || (words[0] && words.every(w => told(o).includes(w)))
	const row = o => {
		const size = sizeFor(o.t, kg)
		const search = [o.c.search, size].filter(Boolean).join(' ')
		const more = {fetch: o.t.use === '던지기', odd: !size && kg && o.t.sizes, only: onlyFor(o.t)}
		return {...o, ...more, size, search, on: box.includes(o.key)}
	}
	const fit = toys.filter(t => !chew || t.chew.includes(chew))
	const list = ranked(fit, floor).filter(hit).map(row)
	if (!list.length) return tell('none', {named, who: CHEW[chew]})
	const cut = open || (named || list.length < 8 ? list.length : 5)
	const rest = list.slice(cut)
	const once = (o, i) => list.findIndex(other => other.t === o.t) === i + cut
	const brief = open ? rest.filter(once) : []
	return tell('rows', {week, list: list.slice(0, cut), brief, n: !open && rest.length, rest})
}
export const floorChips = (floor, group) => {
	const chips = Object.keys(FLOORS).map(f => ({value: f, name: FLOORS[f].name, on: f === floor}))
	return tell('floors', {group, chips})
}
export const colorsHtml = (toys, week, floor = 'lawn') => {
	const list = rows(toys, {floor, week, open: 2})
	return tell('colors', {at: FLOORS[floor].name, chips: floorChips(floor, 'floor1'), list, week})
}

/* 4. 우리 개 장난감 상자: 이 휴대폰에만 저장한다 */
const NONE = {box: []}
const boxOrder = (now, {box, chew}, floor) =>
	ranked(now.toys, floor)
		.filter(o => box.includes(o.key))
		.map(o => ({...o, off: !!chew && !o.t.chew.includes(chew)}))
		.sort((a, b) => a.off - b.off)
const days = ({before, week}) => ({was: dots(before).slice(5), now: dots(week).slice(5)})
export const change = (t, now) => tell('change', {t, day: days(now)})
export const todayOne = (now, floor, mine = NONE) => {
	const [own] = boxOrder(now, mine, floor)
	return tell('todayOne', {...(own || ranked(now.toys, floor)[0]), own, mine})
}
export const boxHtml = (now, floor, mine = NONE) => {
	const kept = boxOrder(now, mine, floor)
	const all = now.toys.map(t => look({t, c: t.colors[0]}, floor))
	return tell(kept[0] ? 'box' : 'boxEmpty', {...(kept[0] || all[0]), kept, all, day: days(now)})
}
export const weeklyHtml = (now, mine = NONE, isNew = false) => {
	const own = now.toys.filter(t => mine.box.some(key => key.startsWith(`${t.id}.`)))
	const some = own[0] ? own : now.toys.filter(t => t.was !== t.now)
	const more = {own: own[0], some: some[0], list: some.map(t => ({t})), day: days(now), mine, isNew}
	return tell('weekly', {...now, ...now.track, ...more})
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
	let told = T.unsaved
	try {
		localStorage.setItem('mureowa', JSON.stringify({...mine, week}))
		told = T.saved
	} catch {}
	if ($('#save-note')) put('#save-note', told)
}
