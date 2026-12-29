// 찾은 뒤의 화면과 카메라 재기를 본다
import assert from 'node:assert/strict'
import test from 'node:test'
import * as card from '../src/card.mjs'
import {resultHtml} from '../src/render.mjs'
import {now} from '../src/tally.mjs'
import {rgb} from '../src/vision.mjs'
import {LENS, measure} from '../src/webcam.mjs'

test('카메라는 반사광 한 점이 아니라 네모 안 색의 가운데 무리를 잰다', () => {
	const data = new Uint8ClampedArray(LENS * LENS * 4)
	const fill = (x0, y0, x1, y1, c) => {
		for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) data.set([...c, 255], (y * LENS + x) * 4)
	}
	fill(0, 0, LENS, LENS, rgb('#557832'))
	fill(190, 190, 290, 290, rgb('#c82828'))
	const clean = measure({data})
	fill(225, 225, 237, 237, [255, 255, 255])
	const glare = measure({data})
	assert.ok(Math.abs(clean.human - 86) < 2 && Math.abs(clean.dog - 15) < 2, JSON.stringify(clean))
	assert.ok(Math.abs(glare.human - clean.human) < 3 && Math.abs(glare.dog - clean.dog) < 3)
})
test('찾은 뒤에는 숫자, 발견 한 문장, 누를 것 순서이고, 두 색 비교는 같은 모양이다', () => {
	const t = now.toys.find(t => t.id === 'kong-classic')
	const r = {t, c: t.colors[0], x: 0.3, y: 0.6, ms: 4600, taps: 4, peeks: 0}
	const one = resultHtml({r, first: null, floor: 'lawn'}, now, {name: ''})
	const order = ['4.6초 · 3번 헛짚음', 'ΔE 15', 'ΔE 86', '방금 풀에 묻힌 빨강', 'data-again', 'data-dare', 'data-name']
	const at = order.map(s => one.indexOf(s))
	assert.ok(at.every((v, i) => v >= 0 && (!i || v > at[i - 1])), at.join())
	const {total, colored, sight} = now.dogs
	assert.ok(one.replace(/\s+/g, ' ').includes(`${total}편 중 색을 말한 답은 ${colored}편이었지만, 개가 잘 보는 색을 ` +
		`설명한 답은 <strong>${sight}편`))
	const blue = {...r, c: card.rival(r, 'lawn'), ms: 1200, taps: 1}
	const two = resultHtml({r: blue, first: r, floor: 'lawn'}, now, {name: ''})
	assert.match(two, /1\.2초 · 한 번에 찾음/)
	assert.match(two, /같은 모양 색상 비교입니다/)
	assert.match(two, /풀에 묻힌 빨강/)
	const wild = resultHtml({r: {...blue, taps: 13}, first: r, floor: 'lawn'}, now, {name: ''})
	assert.match(wild, /12번 헛짚음\(연타\)/)
	assert.match(wild, /연타한 기록은/)
	assert.match(card.score({...r, ms: 0}), /정답을 봄/)
})
