// 반반 카메라(왼쪽 개 눈, 오른쪽 사람 눈)와 물어뜯는 링
import {drawToy, still} from './canvas.mjs'
import {INK, shareCard, sound} from './card.mjs'
import {genrank, source} from './render.mjs'
import {$, $$, FLOORS, deltaE, dogRgb, level, make, pen, put, rgb, toDog} from './vision.mjs'

/* 1. 카메라: 두 눈의 경계를 손잡이로 민다. 사진은 보내지 않는다 */
const PRESETS = {
	a: ['잔디 위 빨강', 'lawn', 'kong-classic', 'red'],
	b: ['잔디 위 주황과 파랑', 'lawn', 'chuckit-ultra-ball', 'orange-blue'],
	c: ['마루 위 초록 링', 'wood', 'goughnuts-ring', 'green'],
	d: ['마른 풀 위 파랑', 'dry', 'west-paw-hurley', 'blue']
}
export const cameraHtml = () => `<section class="wrap" id="cam">
<h2>우리 집 장난감 비춰 보기</h2>
<p class="lead">바닥에 놓인 장난감을 네모 안에 맞추세요. 사진은 휴대폰 안에서만 바꾸고 보내지 않습니다.</p>
<div class="two"><div class="lensbox"><canvas id="lens" width="480" height="480" role="img"
aria-label="카메라 화면. 왼쪽은 개 눈, 오른쪽은 사람 눈"></canvas>
<span class="eyes">강아지 눈</span><span class="eyes r">사람 눈</span>
<input type="range" id="split" min="0" max="100" value="50" aria-label="개 눈과 사람 눈의 경계 밀기"></div>
<div><p id="lens-say" class="badges" role="status">네모 안과 둘레의 색 차이를 잽니다</p>
<div class="go"><button type="button" class="btn" id="cam-on">카메라 켜기</button>
<button type="button" class="btn line" id="cam-off" hidden>끄기</button>
<label class="btn line file">사진 고르기<input type="file" id="photo" accept="image/*"></label></div>
<div id="cam-state"></div>
<p class="src gap">카메라 없이 보기</p><div class="pre" role="group" aria-label="보기 그림">
${Object.entries(PRESETS)
	.map(([key, [name]]) => `<button type="button" data-pre="${key}">${name}</button>`)
	.join('\n')}</div>
<div class="go"><button type="button" class="btn line" id="card">두 눈 비교 카드 만들기</button></div>
<p class="src" id="cam-note" role="status">카드에는 화면에 비친 집 안이 들어갑니다.</p></div></div>
</section>`
export const LENS = 480
const AIM = 62 // 조준 네모의 반쪽
/** 네모 안 225점과 둘레 3곳을 잰다. 반사광 한 점에 끌리지 않게, 바닥은 가운뎃값,
    장난감은 바닥과 다른 순서로 세워 50~90% 자리의 평균을 쓴다 */
export function measure({data}) {
	const at = (x, y) => [0, 1, 2].map(k => data[(y * LENS + x) * 4 + k])
	const grid = (cx, cy, half, n) => Array.from({length: n * n}, (_, i) =>
		at(...[[cx, i % n], [cy, Math.floor(i / n)]].map(([c, k]) =>
			Math.round(c - half + (2 * half * k) / (n - 1)))))
	const middle = list => list.sort((a, b) => a - b)[list.length >> 1]
	const around = [[74, 240], [406, 240], [240, 412]].flatMap(([x, y]) => grid(x, y, 30, 9))
	const ground = [0, 1, 2].map(k => middle(around.map(c => c[k])))
	const toy = grid(240, 240, AIM - 8, 15)
	const gap = see => {
		const all = toy.map(c => deltaE(see(c), see(ground))).sort((a, b) => a - b).slice(112, 203)
		return Math.round(all.reduce((sum, v) => sum + v, 0) / all.length)
	}
	return {human: gap(c => c), dog: gap(dogRgb)}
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
		if (C.tick++ % 20 === 0) {
			const {dog, human} = (C.gap = measure(C.clean))
			$('#lens-say').innerHTML = `<b class="lv${level(dog)[1]}">개 눈 화면 ΔE ${dog}</b>
<span>사람 눈 ${human}</span> <span>${level(dog)[0]}</span>`
		}
		/* 손잡이(너비 48px)의 가운데가 늘 경계선 위에 온다 */
		const knob = 24 / (canvas.clientWidth || LENS)
		const cut = Math.round(LENS * (knob + C.split * (1 - 2 * knob)))
		toDog(x, cut, LENS)
		x.fillStyle = '#fff'
		x.fillRect(cut - 1.5, 0, 3, LENS)
		const corner = AIM * 0.45
		for (const [lineWidth, strokeStyle] of [[8, INK], [4, '#fff']]) {
			Object.assign(x, {lineWidth, strokeStyle})
			x.beginPath()
			for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
				const [cx, cy] = [LENS / 2 + i * AIM, LENS / 2 + j * AIM]
				x.moveTo(cx - i * corner, cy)
				x.lineTo(cx, cy)
				x.lineTo(cx, cy - j * corner)
			}
			x.stroke()
		}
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
		const [, floor, id, color] = PRESETS[key]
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
		put('#cam-note', photo ? '사진은 이 휴대폰 안에서만 바꿉니다.'
			: '열지 못했습니다. 다른 사진을 골라 주세요.')
		target.value = ''
	}
	for (const b of $$('[data-pre]')) b.onclick = () => preset(b.dataset.pre)
	$('#split').oninput = ({target}) => {
		C.split = target.value / 100
		if (!C.stream && C.src) frame(C.src)
	}
	$('#card').onclick = async () => {
		const image = make(LENS)
		pen(image).putImageData(C.clean, 0, 0)
		const card = {
			...{image, gap: C.gap, url: `${location.origin}/#cam`},
			title: `${mine.name || '우리 개'} 눈으로 본 ${C.name}`,
			fact: '네모 안 장난감과 둘레 바닥의 색 차이',
			record: '조명과 카메라에 따라 달라집니다.',
			text: `사람 눈엔 색 차이 ${C.gap.human}, 강아지 눈 화면에선 ${C.gap.dog}. 너희 집은?`
		}
		const failed = () => '카드를 만들지 못했습니다. 다시 눌러 주세요.'
		put('#cam-note', await shareCard(card).catch(failed))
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
export const ringHtml = (t, week) => `<section class="wrap" id="chew-test">
<h2>빨간 속이 보이면 바꾸라는데, 누가 보나요</h2>
<div class="two"><div class="ringbox"><canvas id="ring" width="1040" height="720" role="img"
aria-label="링 장난감. 누르면 물어뜯습니다"></canvas><span class="eyes" id="ring-eye">강아지 눈</span></div>
<div><div class="chips" role="radiogroup" aria-label="링 색">${t.colors.filter(c => c.id !== 'black')
	.map((c, i) => `<label><input type="radio" name="ringc" value="${c.id}"${i ? '' : ' checked'}>
<span>${c.name} 링</span></label>`).join('')}</div>
<p id="ring-say" class="gap" aria-live="polite">링을 네 번 물어뜯어 보세요.</p>
<div class="go"><button type="button" class="btn line" id="bite">물어뜯기</button>
<span id="ring-q" hidden><button type="button" class="btn line" data-seen>안 보인다</button>
<button type="button" class="btn line" data-seen>보인다</button></span>
<button type="button" class="btn line" id="ring-flip" hidden>강아지 눈과 번갈아 보기</button></div>
${source(week, genrank('e', t.genrank, t.maker))}</div></div></section>`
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
		put('#ring-say', asked
			? `드러나 있습니다. 개 눈 화면에서는 ${color.name} 겉과 색차 ΔE ${d}입니다. 거둘 때는 사람이 봅니다.`
			: over ? '많이 뜯겼습니다. 지금 빨간 속이 드러났을까요?'
				: `링을 네 번 물어뜯어 보세요. ${bites}번 물었습니다.`)
		const [x, w, h] = [pen(canvas), canvas.width, canvas.height]
		x.fillStyle = '#e9e4d2'
		x.fillRect(0, 0, w, h)
		drawToy(x, {shape: 'ring', colors: color.hex, core, bite: bites}, w / 2, h / 2, h * 0.34)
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
