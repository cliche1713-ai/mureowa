// 친구에게 보내는 실험: 주소에 담기는 것, 겨루는 기록과 겨루지 않는 기록
import assert from 'node:assert/strict'
import test from 'node:test'
import {FLOORS, PAINTS} from '../src/cam.mjs'
import {oneOf, resultHtml} from '../src/render.mjs'
import * as card from '../src/share.mjs'
import {now} from '../src/site.mjs'

test('도전장은 눈으로 찾은 기록만 겨루고, 화면에 보이는 0.1초로 가른다', () => {
	const [t] = now.toys
	const r = {t, c: t.colors[0], x: 0.3, y: 0.55, ms: 4600, taps: 1, hits: [4600], peeks: 0}
	const foul = [{peeks: 1}, {taps: 4, hits: [0, 200, 400, 600]}, {ms: 0}]
	const url = more => card.dareUrl({...r, ...more}, 'lawn', '')
	assert.equal(url({}), '/b/kong-classic/?c=kong-classic.red.lawn.30.55.46')
	for (const more of foul) {
		assert.equal(url(more), '/b/kong-classic/?c=kong-classic.red.lawn.30.55')
		assert.equal(card.readDare(url(more).split('/').at(-1)).friend, 0)
	}
	const told = (more, friend) => resultHtml({r: {...r, ...more}, first: null, floor: 'lawn', friend}, now, {name: ''})
	for (const ms of [4551, 4600, 4649]) assert.match(told({ms}, 4.6), /친구와 같은 기록\(4\.6초\)입니다/)
	assert.match(told({ms: 4100}, 4.6), /친구\(4\.6초\)보다 0\.5초 빨랐습니다/)
	assert.match(told({ms: 4700}, 4.6), /친구가 0\.1초 더 빨랐습니다/)
	for (const more of foul) assert.ok(!/친구와|친구\(|친구가/.test(told(more, 4.6)))
	assert.ok(!/친구와|친구\(|친구가/.test(told({}, 0)))
	/* 보이는 초, 주소의 초, 승패가 어느 밀리초에서도 갈라지지 않는다 */
	for (let ms = 50; ms < 9000; ms += 7) {
		const {friend} = card.readDare(url({ms}).split('/').at(-1))
		assert.equal(`${friend.toFixed(1)}초`, card.secs(ms))
		assert.match(card.versus({...r, ms}, friend), /같은 기록/)
	}
})

test('두 색 실험은 장난감, 바닥, 두 자리, 순서, 두 기록이 주소 하나로 그대로 되살아난다', () => {
	let n = 0
	for (const floor in FLOORS)
		for (const t of now.toys)
			for (const c of t.colors) {
				const r = {t, c, x: 0.3, y: 0.55, ms: 4600, taps: 1, hits: [4600], peeks: 0}
				const then = {...r, c: card.rival(r, floor), x: 0.7, ms: 1230, hits: [1230]}
				const url = card.dareUrl(r, floor, '', then)
				assert.ok(url.startsWith(`/b/${t.id}/?c=`), url)
				const back = card.readDare(url.split('/').at(-1))
				assert.deepEqual(back, {id: t.id, color: c.id, floor, at: {x: 0.3, y: 0.55}, friend: 4.6,
					next: {color: then.c.id, at: {x: 0.7, y: 0.55}, friend: 1.2}})
				/* 겨루지 않는 기록은 0으로 가고, 자리는 남는다 */
				const peeked = card.readDare(card.dareUrl({...r, peeks: 1}, floor, '', then).split('/').at(-1))
				assert.deepEqual([peeked.friend, peeked.next.friend, peeked.at.x], [0, 1.2, 0.3])
				n++
			}
	assert.equal(n, 48)
	for (const broken of ['.~blue', '.~blue.70', '.~blue.x.55.12', '.~blue.700.55.12'])
		assert.ok(!('next' in card.readDare(`?c=kong-classic.red.lawn.30.55.46${broken}`)), broken)
})
test('친구의 두 기록과는 방향만 견주고, 눈으로 찾은 기록 넷이 다 있을 때만 말한다', () => {
	const [t] = now.toys
	const red = {t, c: t.colors[0], ms: 4600, taps: 1, hits: [4600], peeks: 0}
	const blue = {...red, c: PAINTS['~blue'], ms: 1200}
	const two = [red, blue]
	assert.match(card.echo(two, [5, 2]), /^친구도 파랑을 3\.0초 더 빨리 찾았습니다\. 두 사람뿐이라 우연일 수 있습니다\.$/)
	assert.match(card.echo(two, [2, 2.5]), /^친구는 반대로 빨강을 0\.5초 더 빨리 찾았습니다\./)
	assert.match(card.echo(two, [2, 2]), /^친구는 두 색을 똑같이 2\.0초 만에 찾았습니다\./)
	assert.match(card.echo([red, {...blue, ms: 4620}], [2, 2]), /^친구도 두 색을 똑같이/)
	assert.match(card.echo([red, {...blue, ms: 4620}], [5, 2]), /^친구는 파랑을 3\.0초/)
	for (const theirs of [null, undefined, [0, 2], [2, 0]]) assert.equal(card.echo(two, theirs), '')
	for (const foul of [{peeks: 1}, {ms: 0}, {hits: [0, 200, 400, 600]}])
		assert.equal(card.echo([red, {...blue, ...foul}], [5, 2]), '')
	const html = resultHtml({r: blue, first: red, pair: [red.c, blue.c], floor: 'lawn', theirs: [5, 2]}, now, {name: ''})
	assert.ok(html.indexOf('class="echo"') > html.indexOf('class="verdict"') && html.includes('친구도 파랑을'))
	const next = {c: blue.c, friend: 1.2}
	assert.equal(oneOf(red, {dare: true, friend: 4.6, next}), '친구는 빨강 4.6초, 파랑 1.2초. 나는 몇 초일까요?')
	assert.equal(oneOf(red, {dare: true, friend: 0, next}), '친구가 견준 빨강과 파랑, 같은 자리입니다')
	assert.match(card.dareText(red, 'lawn', blue), /빨강 15, 파랑 94\. 나는 빨강 4\.6초, 파랑 1\.2초 걸렸어/)
	assert.ok(!/초 걸렸어/.test(card.dareText({...red, peeks: 1}, 'lawn', blue)))
})
