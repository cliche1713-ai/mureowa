// 두 눈 비교 카드(PNG 1080 × 1350): 같은 그림을 두 눈으로 놓고 색 차이를 크게 적어 보낸다
import {level, look, toDog} from './cam.mjs'
import {still} from './canvas.mjs'
import {copy, dareText, dareUrl, score, share} from './card.mjs'
import {dots, make, pen} from './util.mjs'

export const [INK, SOFT, BLUE] = ['#25230f', '#5a5534', '#174a96']
async function shareCard({image, gap, title, record, fact, text, url}) {
	const card = make(1080, 1350)
	const x = card.getContext('2d')
	const fonts = ['60px Jua', '400 30px Plex', '600 30px Plex']
	await Promise.allSettled(fonts.map(font => document.fonts.load(font, '물')))
	x.fillStyle = '#f3edd2'
	x.fillRect(0, 0, 1080, 1350)
	const write = (words, left, top, size, font = 'Jua', color = INK) => {
		x.fillStyle = color
		do x.font = `${font.replace(/(\S+)$/, `${size--}px $1`)}, sans-serif`
		while (x.measureText(words).width > 1032 - left && size > 20)
		x.fillText(words, left, top)
	}
	write(title, 48, 104, 66)
	const N = image.width
	for (const [i, eye] of ['human', 'dog'].entries()) {
		const [top, color, half] = [146 + i * 452, i ? BLUE : INK, make(N)]
		pen(half).drawImage(image, 0, 0)
		if (i) toDog(pen(half), N, N)
		x.drawImage(half, 0, N * 0.17, N, N * 0.66, 48, top, 666, 440)
		write(i ? '강아지 눈' : '사람 눈', 750, top + 76, 46, 'Jua', color)
		write(i ? '근사 색차 ΔE' : '색차 ΔE', 750, top + 128, 32, '400 Plex', SOFT)
		write(String(gap[eye]), 744, top + 300, 190, 'Jua', color)
		write(level(gap[eye])[0], 750, top + 372, 38, '600 Plex', color)
	}
	write(fact, 48, 1112, 40, '600 Plex')
	write(record, 48, 1170, 30, '400 Plex')
	write('사람의 적록 색각 변환식을 빌린 근사입니다. 개는 냄새와 움직임으로도 찾습니다.',
		48, 1214, 28, '400 Plex', SOFT)
	write(`물어 와!  ${url.replace(/^https?:\/\//, '')}`, 48, 1300, 34)
	const blob = await new Promise(done => card.toBlob(done, 'image/png'))
	const file = new File([blob], 'mureowa.png', {type: 'image/png'})
	if (await share({files: [file], text: `${text} ${url}`})) return ''
	const href = URL.createObjectURL(blob)
	Object.assign(document.createElement('a'), {href, download: file.name}).click()
	setTimeout(() => URL.revokeObjectURL(href), 9000)
	const copied = await copy(`${text} ${url}`)
	return copied ? '카드를 저장하고 도전장을 복사했습니다' : `카드를 저장했습니다 ${url}`
}
/** 풀밭에서 찾은 것으로 */
export function sendCard({first, r, floor}, name, {dogs, week}) {
	const quiz = first || r
	const {t, c} = quiz
	const records = [first, r].filter(Boolean).map(o => `${o.c.name} ${score(o)}`)
	return shareCard({
		image: still(720, floor, {shape: t.shape, colors: c.hex}),
		gap: look(quiz, floor),
		title: `${name || '우리 개'} 눈으로 본 ${t.name} ${c.name}`,
		fact: `강아지 장난감 AI 답변 ${dogs.total}편 중 개가 잘 보는 색 설명 ${dogs.sight}편`,
		record: `내 기록: ${records.join(' / ')} (GenRank.com ${dots(week)} 측정 주)`,
		...{text: dareText(quiz, floor), url: dareUrl(quiz, floor)}
	})
}
/** 카메라에 비친 것으로. clean은 바꾸기 전의 화면 */
export function camCard({clean, gap, name}, owner) {
	const image = make(clean.width)
	pen(image).putImageData(clean, 0, 0)
	return shareCard({
		...{image, gap, url: `${location.origin}/#cam`},
		title: `${owner || '우리 개'} 눈으로 본 ${name}`,
		fact: '네모 안 장난감과 둘레 바닥의 색 차이',
		record: '조명과 카메라에 따라 달라집니다.',
		text: `사람 눈엔 색 차이 ${gap.human}, 강아지 눈 화면에선 ${gap.dog}. 너희 집은?`
	})
}
