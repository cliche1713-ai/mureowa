// 집 장난감을 비춰 보는 구역(#cam): 카메라 켜기, 사진 고르기, 보기 그림, 비교 카드.
// 색을 바꾸고 재는 일은 src/cam.mjs의 splitCamera()가 한다
import {FLOORS, LENS, level, splitCamera} from './cam.mjs'
import {$, $$, put} from './screen.mjs'
import {camCard} from './share.mjs'
import {still} from './yard.mjs'

/** 카메라 없이 보는 그림: 이름, 바닥, 장난감, 색 */
export const PRESETS = {
	a: ['잔디 위 빨강', 'lawn', 'kong-classic', 'red'],
	b: ['잔디 위 주황과 파랑', 'lawn', 'chuckit-ultra-ball', 'orange-blue'],
	c: ['마루 위 초록 링', 'wood', 'goughnuts-ring', 'green'],
	d: ['마른 풀 위 파랑', 'dry', 'west-paw-hurley', 'blue']
}
/** 누르고 미는 것. 자리(#cam .two)는 src/shell.mjs의 cameraHtml() */
const lensHtml = () => `<div class="lensbox"><canvas id="lens" width="480" height="480" role="img"
aria-label="카메라 화면. 왼쪽은 개 눈, 오른쪽은 사람 눈"></canvas>
<span class="eyes">강아지 눈</span><span class="eyes r">사람 눈</span><span
class="eyes demo" id="lens-demo">예시 화면</span>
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
<p class="src" id="cam-note" role="status">카드에는 화면에 비친 집 안이 들어갑니다.</p></div>`
const HOME = '우리 집'

export function openCamera({mine, toyOf, demo, notice}) {
	$('#cam .two').innerHTML = lensHtml()
	const canvas = $('#lens')
	const lens = splitCamera(canvas, ({dog, human}) => {
		$('#lens-say').innerHTML = `<b class="lv${level(dog)[1]}">개 눈 화면 ΔE ${dog}</b>
<span>사람 눈 ${human}</span> <span>${level(dog)[0]}</span>`
	})
	const {C} = lens
	const refuse = () => notice('nocam', '', $('#cam-state'))
	/** 단추와 ‘예시 화면’ 딱지를 지금 상태에 맞춘다. key는 보기 그림 */
	const mark = (on, key = '') => {
		put('#cam-on', on ? '찍기' : '카메라 켜기')
		$('#cam-off').hidden = !on
		$('#lens-demo').hidden = !key
		for (const b of $$('[data-pre]')) b.setAttribute('aria-pressed', b.dataset.pre === key)
	}
	const stop = () => {
		lens.stop()
		mark(false, C.key)
	}
	function show(src, name = HOME, key = '') {
		lens.show(src, name, key)
		mark(false, key)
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
		try {
			if (demo === 'nocam') throw 0
			if (await lens.turnOn(HOME)) mark(true)
		} catch {
			stop()
			refuse()
		}
	}
	$('#cam-on').onclick = () => (C.stream ? show(lens.snap()) : turnOn())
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
		if (!C.stream && C.src) lens.frame()
	}
	$('#card').onclick = async () => {
		const failed = () => '카드를 만들지 못했습니다. 다시 눌러 주세요.'
		put('#cam-note', await camCard(C, mine.name).catch(failed))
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
