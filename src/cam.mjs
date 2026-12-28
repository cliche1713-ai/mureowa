// 카메라와 사진으로 우리 집 장난감의 색 차이를 잰다. 사진은 어디로도 보내지 않는다.
import {shareCard, source} from './after.mjs'
import {$, $$, colorOf} from './box.mjs'
import {still} from './scene.mjs'
import {make, pen, toDog} from './toys.mjs'
import {part} from './view.mjs'
import {FLOORS, deltaE, dogRgb, level} from './vision.mjs'

const N = 480
const PRESETS = {
	a: 'lawn kong-classic red',
	b: 'lawn chuckit-ultra-ball orange-blue',
	c: 'wood goughnuts-ring green',
	d: 'dry west-paw-hurley blue'
}
const average = (data, points) => {
	const sum = [0, 0, 0]
	let n = 0
	for (const [px, py, r] of points)
		for (let j = -r; j <= r; j += 2)
			for (let i = -r; i <= r; i += 2, n++)
				for (let k = 0; k < 3; k++) sum[k] += data[((py + j) * N + px + i) * 4 + k]
	return [...Uint8ClampedArray.from(sum, v => v / n)]
}
/** 가운데와 둘레의 색 차이. 색이 여럿인 장난감은 목록(vision.mjs gap)처럼 가장 튀는 색으로 본다 */
function measure(data) {
	const mid = N / 2
	const out = Math.round(N * 0.33)
	const around = [-1, 0, 1].map(i => [mid + i * out, i ? mid : mid + out, 14])
	const ground = average(data, around)
	const steps = [-16, -8, 0, 8, 16]
	const spots = steps.flatMap(i => steps.map(j => average(data, [[mid + i, mid + j, 5]])))
	const most = see => Math.round(Math.max(...spots.map(c => deltaE(see(c), see(ground)))))
	return {human: most(c => c), dog: most(dogRgb)}
}

export function startCam({toyOf, dogName, week, notice, clearNotice, demo}) {
	const canvas = $('#lens')
	if (!canvas) return
	const x = pen(canvas)
	const video = Object.assign(document.createElement('video'), {playsInline: true, muted: true})
	const C = {stream: null, want: 0, src: null, raf: 0, split: 0.5, gap: null, tick: 0}
	const note = text => ($('#cam-note').textContent = text)
	const press = key =>
		$$('[data-pre]').forEach(b => b.setAttribute('aria-pressed', b.dataset.pre === key))
	const ring = (width, color, r) => {
		x.lineWidth = width
		x.strokeStyle = color
		x.beginPath()
		x.arc(N / 2, N / 2, r, 0, 6.3)
		x.stroke()
	}
	function frame(src, w, h) {
		const m = Math.min(w, h)
		x.fillStyle = '#fff'
		x.fillRect(0, 0, N, N)
		x.drawImage(src, (w - m) / 2, (h - m) / 2, m, m, 0, 0, N, N)
		C.clean = x.getImageData(0, 0, N, N)
		C.gap = measure(C.clean.data)
		const cut = Math.round(N * C.split)
		if (cut > 0) toDog(x, cut, N)
		x.fillStyle = '#fff'
		x.fillRect(cut - 1.5, 0, 3, N)
		ring(3, 'rgba(255,255,255,.95)', 26)
		ring(1.5, 'rgba(20,18,6,.8)', 29)
		const told = `${C.gap.dog}.${C.gap.human}`
		if (C.tick++ % 20 || told === C.told) return
		C.told = told
		$('#lens-say').innerHTML = part('lens', {word: level(C.gap.dog)[0], ...C.gap})
	}
	const loop = () => {
		if (!C.stream) return
		if (video.videoWidth) frame(video, video.videoWidth, video.videoHeight)
		C.raf = requestAnimationFrame(loop)
	}
	const off = stream => stream?.getTracks().forEach(track => track.stop())
	const stop = () => {
		C.want++
		off(C.stream)
		C.stream = null
		cancelAnimationFrame(C.raf)
		$('#cam-on').textContent = '카메라 켜기'
		$('#cam-off').hidden = true
	}
	const show = (src, w, h, name) => {
		stop()
		Object.assign(C, {src: [src, w, h], tick: 0, name})
		frame(src, w, h)
	}
	const preset = key => {
		const [floor, id, color] = PRESETS[key].split(' ')
		const t = toyOf(id)
		const picture = still(N, floor, {shape: t.shape, colors: colorOf(t, color).hex})
		show(picture, N, N, `${FLOORS[floor].name} 위 ${t.name}`)
		press(key)
	}
	const leave = () => {
		stop()
		preset('a')
	}
	async function turnOn() {
		clearNotice('nocam', $('#cam-state'))
		try {
			if (demo === 'nocam' || !navigator.mediaDevices?.getUserMedia) throw new Error('카메라 없음')
			const want = ++C.want
			const stream = await navigator.mediaDevices.getUserMedia({
				video: {facingMode: 'environment', width: {ideal: 1280}},
				audio: false
			})
			// 허락을 기다리는 사이에 지나쳤으면 켜지 않는다
			if (want !== C.want || document.hidden) return off(stream)
			C.stream = stream
			C.name = '우리 집'
			video.srcObject = stream
			await video.play()
			$('#cam-on').textContent = '찍기'
			$('#cam-off').hidden = false
			loop()
		} catch {
			stop()
			notice('nocam', null, $('#cam-state'))
		}
	}
	$('#cam-on').addEventListener('click', () => {
		if (!C.stream) return turnOn()
		const shot = make(video.videoWidth, video.videoHeight)
		shot.getContext('2d').drawImage(video, 0, 0)
		show(shot, shot.width, shot.height, '우리 집')
	})
	$('#cam-off').addEventListener('click', leave)
	$('#photo').addEventListener('change', async ({target}) => {
		if (!target.files[0]) return
		try {
			const photo = await createImageBitmap(target.files[0])
			show(photo, photo.width, photo.height, '우리 집')
			press('')
			note('사진은 이 휴대폰 안에서만 바꾸고 어디로도 보내지 않습니다.')
		} catch {
			note('이 사진 형식은 열지 못했습니다. 다른 사진을 골라 주세요.')
		}
		target.value = ''
	})
	$$('[data-pre]').forEach(b => b.addEventListener('click', () => preset(b.dataset.pre)))
	$('#split').addEventListener('input', ({target}) => {
		C.split = target.value / 100
		$$('.lensbox .eyes').forEach((el, i) => (el.hidden = i ? C.split > 0.8 : C.split < 0.2))
		const whole = C.split > 0.97 ? '전체가 개 눈 화면' : C.split < 0.03 && '전체가 사람 눈 화면'
		canvas.setAttribute('aria-label', whole || '왼쪽은 개 눈 화면, 오른쪽은 사람 눈')
		if (C.stream || !C.src) return
		C.tick = 0
		frame(...C.src)
	})
	$('#card').addEventListener('click', async ({currentTarget: button}) => {
		button.disabled = true
		const title = `${dogName()} 눈으로 본 ${C.name || '우리 집'}`
		const image = make(N, N)
		if (C.clean) pen(image).putImageData(C.clean, 0, 0)
		const lines = [C.name === '우리 집' ? '사진 가운데와 둘레의 색 차이' : '보기 그림에서 잰 색 차이']
		lines.push('조명과 카메라에 따라 달라집니다.', source(week))
		const text = `사람 눈엔 색 차이 ${C.gap?.human}, 강아지 눈 화면에선 ${C.gap?.dog}. 너희 집은?`
		const card = {image, gap: C.gap, title, lines, text, url: `${location.origin}/#cam`}
		const fail = '카드를 만들지 못했습니다. 다시 눌러 주세요.'
		note(await (C.gap ? shareCard(card).catch(() => fail) : '먼저 장난감을 비춰 주세요.'))
		button.disabled = false
	})
	const seen = entries => {
		if (entries.at(-1).isIntersecting) {
			if (!C.src && !C.stream) preset('a')
		} else if (C.stream) {
			leave()
			note('화면에서 벗어나 카메라를 껐습니다.')
		} else C.want++
	}
	new IntersectionObserver(seen, {rootMargin: '120px'}).observe(canvas)
	addEventListener('pagehide', stop)
	document.addEventListener('visibilitychange', () => document.hidden && stop())
	if (demo === 'nocam') notice('nocam', null, $('#cam-state'))
}
