// 반반 카메라: 색 차이 재기, 경계 왼쪽만 바꾸기, 켜고 끄기
import assert from 'node:assert/strict'
import test from 'node:test'
import {LENS, dogRgb, measure, rgb, splitCamera} from '../src/cam.mjs'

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
test('반반 카메라는 경계 왼쪽만 개 눈의 색으로 바꾸고, 밀면 경계가 따라오고, 끄면 카메라를 놓는다', async t => {
	const red = rgb('#c82828')
	const data = new Uint8ClampedArray(LENS * LENS * 4)
	/* 픽셀만 있는 캔버스: 잔디 가운데 빨강 */
	const photo = {width: LENS, height: LENS, data: data.map((_, i) => {
		const [x, y] = [(i >> 2) % LENS, Math.floor((i >> 2) / LENS)]
		const toy = Math.abs(x - 240) < 56 && Math.abs(y - 240) < 56
		return i % 4 === 3 ? 255 : (toy ? red : rgb('#557832'))[i % 4]
	})}
	const x = {
		fillRect() {}, strokeRect() {}, setLineDash() {},
		drawImage: src => data.set(src.data),
		getImageData: (_x, _y, w, h) => ({w, data: Uint8ClampedArray.from({length: w * h * 4}, (_, i) =>
			data[(Math.floor(i / 4 / w) * LENS + (i >> 2) % w) * 4 + i % 4])}),
		putImageData: image => image.data.forEach((v, i) => {
			data[(Math.floor(i / 4 / image.w) * LENS + (i >> 2) % image.w) * 4 + i % 4] = v
		})
	}
	const tracks = [{stop: t.mock.fn()}]
	const video = {play: async () => {}}
	const fake = {document: {createElement: () => video}, requestAnimationFrame: () => {},
		navigator: {mediaDevices: {getUserMedia: async () => ({getTracks: () => tracks})}}}
	for (const [name, value] of Object.entries(fake)) {
		const was = Object.getOwnPropertyDescriptor(globalThis, name)
		Object.defineProperty(globalThis, name, {value, configurable: true, writable: true})
		t.after(() => (was ? Object.defineProperty(globalThis, name, was) : delete globalThis[name]))
	}
	const told = []
	const lens = splitCamera({clientWidth: LENS, getContext: () => x}, gap => told.push(gap))
	const at = (px, py = 240) => [...data.slice((py * LENS + px) * 4, (py * LENS + px) * 4 + 3)]
	lens.show(photo, '빨강', 'a')
	assert.deepEqual([at(200), at(280)], [dogRgb(red), red])
	assert.ok(Math.abs(told[0].dog - 15) < 2 && Math.abs(told[0].human - 86) < 2, JSON.stringify(told))
	Object.assign(lens.C, {split: 1})
	lens.frame()
	assert.deepEqual([at(200), at(280)], [dogRgb(red), dogRgb(red)])
	assert.equal(await lens.turnOn('우리 집'), true)
	lens.stop()
	assert.equal(tracks[0].stop.mock.callCount(), 1)
	assert.equal(lens.C.stream, null)
	/* 켜기를 기다리는 사이에 끄면 켜지지 않는다 */
	const late = lens.turnOn('우리 집')
	lens.stop()
	assert.ok(!(await late) && !lens.C.stream && tracks[0].stop.mock.callCount() === 2)
})
