// 찾은 뒤의 화면과 카메라 재기를 본다
import assert from 'node:assert/strict'
import test from 'node:test'
import * as card from '../src/card.mjs'
import {FLOORS, LENS, measure} from '../src/cam.mjs'
import {hintOf, introHtml, resultHtml, verdict} from '../src/render.mjs'
import {now} from '../src/site.mjs'
import {rgb} from '../src/util.mjs'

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
	const r = {t, c: t.colors[0], x: 0.3, y: 0.6, ms: 4600, taps: 4, hits: [0, 1500, 3000, 4500], peeks: 0}
	const one = resultHtml({r, first: null, floor: 'lawn'}, now, {name: ''})
	const order = ['4.6초 · 3번 헛짚음', 'ΔE 15', 'ΔE 86', '방금 풀에 묻힌 빨강', 'data-again', 'data-dare', 'data-name']
	const at = order.map(s => one.indexOf(s))
	assert.ok(at.every((v, i) => v >= 0 && (!i || v > at[i - 1])), at.join())
	const {total, colored, sight} = now.dogs
	assert.ok(one.replace(/\s+/g, ' ').includes(`${total}편 중 색을 말한 답은 ${colored}편이었지만, 개가 잘 보는 색을 ` +
		`설명한 답은 <strong>${sight}편`))
	const blue = {...r, c: card.rival(r, 'lawn'), ms: 1000, taps: 1}
	const S = {r: blue, first: r, pair: [r.c, blue.c], floor: 'lawn'}
	const two = resultHtml(S, now, {name: ''})
	const steps = ['두 색의 기록', '파랑을 3.6초 더 빨리 찾았습니다 <span>(빨강 3번 헛짚음 · 파랑 한 번에 찾음)</span>', 'class="duo"',
		'class="punch"', '같은 모양 가상 색상 비교입니다', 'data-card', 'data-again', '색각 근사 방식과 한계']
	const where = steps.map(s => two.indexOf(s))
	assert.ok(where.every((v, i) => v >= 0 && (!i || v > where[i - 1])), where.join())
	assert.equal(two.match(/class="btn"/g).length, 1)
	assert.match(two, /class="btn" data-card/)
	assert.match(two, /풀에 묻힌 빨강/)
	const hits = [0, 200, 400, 600]
	const fast = resultHtml({...S, r: {...blue, taps: 4, hits}}, now, {name: ''})
	assert.match(fast, /3번 헛짚음\(연타\)/)
	for (const [more, why] of [[{hits}, /연타한 기록/], [{peeks: 1}, /엿본 기록/], [{ms: 0}, /정답을 본/]]) {
		assert.match(verdict([r, {...blue, ...more}]), why)
		assert.ok(!/더 빨리/.test(verdict([r, {...blue, ...more}])))
	}
	assert.match(verdict([r, {...blue, ms: 4640}]), /두 색 모두 4\.6초/)
	assert.match(card.score({...r, ms: 0}), /정답을 봄/)
})
test('장난감 색 12가지 × 바닥 4가지, 48가지 모두 견주는 두 색이 다르고, 순서를 뒤집어도 같은 두 색이다', () => {
	let n = 0
	for (const floor in FLOORS)
		for (const t of now.toys)
			for (const c of t.colors) {
				const A = {r: {t, c}, first: null, pair: null}
				const throwNext = S => {
					const {c, first, pair} = card.nextThrow(S, floor)
					return {r: {t, c}, first, pair}
				}
				const B = throwNext(A)
				const name = `${t.id}.${c.id} ${floor}`
				const [a, b] = B.pair
				assert.ok(a === c && b === B.r.c && a.id !== b.id && a.name !== b.name && a.hex[0] !== b.hex[0], name)
				assert.ok(!/파랑|하늘색/.test(c.name) || c.name.includes('주황') || b.id === '~red', name)
				/* 두 번째까지 찾고 순서를 바꾸면 (B, A), 한 번 더 바꾸면 (A, B) */
				const B1 = throwNext(B)
				const A1 = throwNext(B1)
				assert.ok(B1.r.c === b && B1.first === null && A1.r.c === a && A1.first.c === b, name)
				assert.deepEqual(A1.pair, [b, a], name)
				const A2 = throwNext(A1)
				assert.ok(A2.r.c === a && throwNext(A2).r.c === b, name)
				n++
			}
	assert.equal(n, 48)
})
test('연타는 친 횟수가 아니라 간격으로 가르고, 새로 던지면 앞 게임의 결과가 지워진다', () => {
	const at = (...hits) => card.wild({hits})
	assert.ok(at(0, 300, 600, 900) && at(0, 200, 400) && at(0, 5000, 5300, 5600, 5900))
	assert.ok(!at() && !at(0, 150) && !at(0, 400, 800, 1200, 1600, 2000, 2400, 2800, 3200, 3600))
	const [t] = now.toys
	const intro = introHtml({t, c: t.colors[0]}, now).replace(/\s+/g, ' ')
	assert.ok(intro.includes('GenRank.com KONG</a>') && intro.includes('측정 주') && !/duo|더 빨리/.test(intro))
	assert.equal(hintOf('wood'), '마루를 톡톡 두드려 찾아보세요')
	assert.equal(new Set(Object.keys(FLOORS).map(hintOf)).size, 3)
})
