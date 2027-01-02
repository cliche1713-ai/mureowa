// 물어뜯는 링: 네 번 물면 드러나는 빨간 속이 개 눈에도 보이는지 묻는다
import {deltaE, dogRgb, rgb, toDog} from './cam.mjs'
import {drawToy} from './canvas.mjs'
import {dots, genrank} from './links.mjs'
import {$, $$, pen, put, sound} from './screen.mjs'

/** 구역의 틀. 누를 것은 브라우저가 openRing()으로 채운다 */
export const ringPart = (t, week) => `<section class="wrap" id="chew-test">
<h2>빨간 속이 보이면 바꾸라는데, 누가 보나요</h2>
<div class="two"></div>
<p class="src">근거: ${genrank('e', t.genrank, `GenRank.com ${t.maker}`)} ${
	dots(week)} 측정 주</p></section>`
const ringHtml = colors => `<div class="ringbox"><canvas id="ring" width="1040" height="720"
role="img" aria-label="링 장난감. 누르면 물어뜯습니다"></canvas><span
class="eyes" id="ring-eye">강아지 눈</span></div>
<div><div class="chips" role="radiogroup" aria-label="링 색">${colors.filter(c => c.id !== 'black')
	.map((c, i) => `<label><input type="radio" name="ringc" value="${c.id}"${i ? '' : ' checked'}>
<span>${c.name} 링</span></label>`).join('')}</div>
<p id="ring-say" class="gap" aria-live="polite">링을 네 번 물어뜯어 보세요.</p>
<div class="go"><button class="btn line" id="bite">물어뜯기</button>
<span id="ring-q" hidden><button class="btn line" data-seen>안 보인다</button>
<button class="btn line" data-seen>보인다</button></span>
<button class="btn line" id="ring-flip" hidden>강아지 눈과 번갈아 보기</button></div></div>`
export function openRing({colors, core}) {
	$('#chew-test .two').innerHTML = ringHtml(colors)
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
