// 찾은 뒤: 두 눈을 견준 두 칸, 두 색의 기록, 친구에게 보낼 주소, 저장하고 공유하는 비교 카드(PNG)
import {make, pen, toDog} from './toys.mjs'
import {dots, josa, onFloor, part, plain} from './view.mjs'
import {FLOORS, dogHex, gap, level} from './vision.mjs'

/* 1. 기록과 말 */
export const secs = ms => `${(Math.max(100, ms) / 1000).toFixed(1)}초`
export const record = ms => {
	const shown = ms ? parseFloat(secs(ms)) : 0
	return shown < 1000 ? shown : 0
}
/** 8.2초 5번. 사람 눈을 빌렸으면 기록이 없다 */
export const score = r => (r.ms ? `${secs(r.ms)} ${r.taps}번` : '사람 눈을 빌림')
const seenBy = (t, c, floor) => {
	const g = gap(c.hex, floor)
	const [dog, human] = [level(g.dog)[1], level(g.human)[1]]
	const at = FLOORS[floor].name
	if (dog !== human && Math.abs(g.dog - g.human) < 5) return '두 눈에 거의 비슷하게 보입니다.'
	if (!dog && human)
		return `사람 눈에는 ${human > 1 ? '또렷하게' : '조금'} 튀는데, 개 눈 화면에서는 ${at} 색에 묻혔습니다.`
	if (dog > human) return '사람 눈보다 개 눈 화면에서 더 튀는 색입니다.'
	if (dog < human) return '사람 눈에 튀는 만큼 개 눈 화면에서 튀지는 않습니다.'
	return dog ? '두 눈에 모두 보이는 색입니다.' : `${at}에서는 두 눈에 모두 묻힙니다.`
}
export const duoHtml = (t, c, floor, note = '') => {
	const {dog, human} = gap(c.hex, floor)
	const spot = see => onFloor(c.hex, floor, see)
	return part('duo', {
		...{toy: `${t.name} ${c.name}`, note},
		...{dog, dogSpot: spot(dogHex), dogWord: level(dog)[0]},
		...{human, humanSpot: spot(plain), humanWord: level(human)[0]}
	})
}
/** r은 이번 기록, first는 같은 바닥, 같은 거리에서 먼저 찾은 장난감의 기록 */
export function verdict(r, floor, first) {
	const {t, c} = r
	if (first && !first.ms && !r.ms)
		return {big: '두 번 모두 사람 눈을 빌렸습니다', sub: '개 눈 화면에서 톡톡 쳐서 찾으면 기록이 남습니다.'}
	if (first)
		return {
			big: `${first.c.name} ${score(first)}, ${c.name} ${score(r)}`,
			sub:
				'같은 바닥, 같은 거리에 던졌습니다. 두 번째는 요령이 생긴 뒤라, ' +
				'걸린 시간만으로 색 때문이라고 할 수는 없습니다. 위의 색 차이를 함께 보세요.'
		}
	const sub = seenBy(t, c, floor)
	const name = `${t.name} ${c.name}`
	if (r.ms) return {big: `${secs(r.ms)}, ${r.taps}번 만에 물었습니다`, sub: `${name}입니다. ${sub}`}
	const near = level(gap(c.hex, floor).dog)[1]
	const there = `${josa(c.name, '가', '이')} 코앞에 있었습니다`
	return {big: near ? `${name}, 거기 있었습니다` : there, sub}
}
export const versus = (ms, {s, by}) => {
	const mine = parseFloat(secs(ms))
	if (mine === s) return `${by}와 같은 기록입니다`
	return mine < s ? `${by}보다 빨랐습니다` : `${josa(by, '가', '이')} 더 빨랐습니다`
}

/* 2. 친구에게: 같은 바닥, 같은 장난감, 같은 자리로 열리는 주소 */
const GROUND = {lawn: '이 잔디밭', dry: '이 풀밭', wood: '이 마루', dusk: '이 공원'}
export const dareLabel = floor => `친구에게 ${GROUND[floor]} 던지기`
export const dareUrl = ({t, c, x, y, ms}, floor) => {
	const at = [floor, Math.round(x * 100), Math.round(y * 100)].join('.')
	const s = record(ms) ? `&s=${record(ms)}` : ''
	return `${location.origin}/?t=${t.id}.${c.id}&at=${at}${s}`
}
export const dareText = ({t, c, ms}, floor) => {
	const g = gap(c.hex, floor)
	const mine = record(ms) ? `나는 ${secs(ms)} 걸렸어.` : '나는 사람 눈을 빌렸어.'
	return (
		`사람 눈엔 색 차이 ${g.human}, 강아지 눈 화면에선 ${g.dog}. ` +
		`${FLOORS[floor].name}에서 ${t.name} ${josa(c.name, '를', '을')} 찾아봐. ${mine}`
	)
}
export async function copy(text) {
	try {
		await navigator.clipboard.writeText(text)
		return true
	} catch {
		const area = Object.assign(document.createElement('textarea'), {value: text})
		area.style.cssText = 'position:fixed;opacity:0'
		document.body.append(area)
		area.select()
		const ok = document.execCommand('copy')
		area.remove()
		return ok
	}
}
/** 휴대폰의 공유 창을 연다. 없으면 false, 닫으면 true */
const share = async data => {
	try {
		if (!navigator.share || (data.files && !navigator.canShare?.(data))) return false
		await navigator.share({title: '물어 와!', ...data})
		return true
	} catch (e) {
		return e.name === 'AbortError'
	}
}
export async function dare(r, floor) {
	const [text, url] = [dareText(r, floor), dareUrl(r, floor)]
	if (await share({text, url})) return ''
	return (await copy(`${text} ${url}`)) ? '링크를 복사했습니다' : url
}

/* 3. 비교 카드: 위는 사람 눈, 아래는 강아지 눈. 같은 그림을 두 색으로 놓고 색 차이를 크게 적는다 */
const [W, H, INK, PAPER] = [1080, 1350, '#25230f', '#f3edd2']
/** @param image 정사각 그림(잔디밭을 다시 그린 것 또는 카메라 사진), lines 기록과 출처, url 도전 주소 */
export async function shareCard({image, gap: g, title, lines, text, url}) {
	const card = make(W, H)
	const x = card.getContext('2d')
	const fonts = ['60px Jua', '400 30px Plex', '600 30px Plex']
	await Promise.allSettled(fonts.map(font => document.fonts.load(font, '물')))
	x.fillStyle = PAPER
	x.fillRect(0, 0, W, H)
	const write = (words, left, top, font, color = INK, most = W - left - 48) => {
		let size = parseInt(font.match(/(\d+)px/)[1], 10)
		do x.font = `${font.replace(/\d+px/, `${size--}px`)}, sans-serif`
		while (x.measureText(words).width > most && size > 20)
		x.fillStyle = color
		x.fillText(words, left, top)
	}
	write(title, 48, 104, '66px Jua')
	const N = image.width
	const eyes = [
		['사람 눈', g.human, INK, false],
		['강아지 눈', g.dog, '#174a96', true]
	]
	for (const [i, [eye, delta, color, dog]] of eyes.entries()) {
		const top = 146 + i * 452
		const half = make(N, N)
		pen(half).drawImage(image, 0, 0)
		if (dog) toDog(pen(half), N, N)
		x.drawImage(half, 0, N * 0.22, N, N * 0.66, 48, top, 666, 440)
		write(eye, 750, top + 76, '46px Jua', color)
		write(String(delta), 744, top + 262, '190px Jua', color)
		write('색 차이 ΔE', 750, top + 330, '400 32px Plex', '#5a5534')
		write(level(delta)[0], 750, top + 388, '600 38px Plex', color)
	}
	const small = ['개 눈에 가깝게 바꾼 근사입니다. 개는 냄새와 움직임으로도 찾습니다.', ...lines.slice(1)]
	write(lines[0], 48, 1112, '600 40px Plex')
	small.forEach((words, i) => write(words, 48, 1170 + i * 42, '400 28px Plex', '#5a5534'))
	write(`물어 와!  ${url.replace(/^https?:\/\//, '')}`, 48, 1306, '34px Jua')
	const blob = await new Promise(done => card.toBlob(done, 'image/png'))
	if (!blob) return '그림을 만들지 못했습니다.'
	const file = new File([blob], 'mureowa.png', {type: 'image/png'})
	if (await share({files: [file], text: `${text} ${url}`})) return ''
	const href = URL.createObjectURL(blob)
	Object.assign(document.createElement('a'), {href, download: file.name}).click()
	setTimeout(() => URL.revokeObjectURL(href), 9000)
	const copied = await copy(`${text} ${url}`)
	return copied ? '카드를 저장하고 도전 링크를 복사했습니다.' : '카드를 저장했습니다.'
}
export const source = week => `장난감 자료 출처: GenRank.com ${dots(week)} 측정 주`
