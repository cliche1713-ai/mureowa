// 규칙과 계산: 색 문장 나누기, 답 쌓기, 색 차이, 화면의 말. 사례는 tests/cases.json에 있다.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {QUESTIONS, emptyStore, get, ingest, latestWeek} from '../src/api.mjs'
import {colorSentences} from '../src/extract.mjs'
import {toys as now} from '../src/stats.mjs'
import * as V from '../src/view.mjs'
import {FLOORS, deltaE, dogPixels, dogRgb, gap, level} from '../src/vision.mjs'

const read = file => JSON.parse(fs.readFileSync(file, 'utf8'))
const cases = read('tests/cases.json')
const {toys} = read('data/official_toys.json')
const toy = id => toys.find(t => t.id === id)
const eachColor = look => {
	for (const floor in FLOORS)
		for (const t of toys)
			for (const c of t.colors) look(t, c, floor, gap(c.hex, floor), `${t.id}.${c.id}@${floor}`)
}

test('색 문장이 누구에게 하는 말인지 나눈다', () => {
	for (const [text, kind] of cases.colors)
		assert.equal(
			colorSentences(text)
				.map(c => c.kind)
				.join(),
			kind,
			text
		)
	assert.match(colorSentences('12 kg과 9 kg 개는 파란색을 잘 봅니다.')[0].quote, /9 kg/)
})
const answer = (week_start, model_id, response_text, more) => ({
	...{status: 'ok', week_start, model_id, response_text},
	...more
})
const reply = (...responses) => ({question: {slug: QUESTIONS[1], text: '이갈이 강아지'}, responses})
test('끝난 주의 답만 쌓고, 다시 받으면 바꾸고, 전문은 남기지 않는다', () => {
	const store = emptyStore()
	const only = '2026-12-27'
	const first = reply(
		answer(only, 'a/b', '긴 본문입니다. 빨간 속이 보이면 바꾸세요.', {
			entities: [{slug: 'kong', name: 'KONG'}]
		}),
		answer('2027-01-03', 'a/b', '다음 주'),
		answer(only, undefined, '누구인지 모름'),
		answer(only, 'a/c', {a: 1}),
		answer(only, 'a/d', '실패', {status: 'failed'})
	)
	assert.equal(ingest(store, first, toys, {only}), 1)
	assert.equal(ingest(store, first, toys, {only}), 0)
	assert.deepEqual([store.weeks, store.entities], [[only], {kong: 'KONG'}])
	assert.ok(!JSON.stringify(store).includes('긴 본문'))
	const again = reply(answer(only, 'a/b', '강아지는 파란색을 잘 봅니다.'))
	ingest(store, again, toys, {only, replace: true})
	assert.deepEqual(
		store.answers.map(a => a.colors[0].kind),
		['dogsight']
	)
})
test('GenRank.com에 키를 머리말로만 보내고, 끝난 주를 고르고, 오류를 알린다', async t => {
	const {GENRANK_API_KEY: before} = process.env
	t.after(() =>
		before ? (process.env.GENRANK_API_KEY = before) : delete process.env.GENRANK_API_KEY
	)
	delete process.env.GENRANK_API_KEY
	await assert.rejects(get('/runs'), /GENRANK_API_KEY가 없음/)
	process.env.GENRANK_API_KEY = 'test'
	const run = (week_start, status) => ({week_start, status, scope: 'national'})
	const runs = [run('2026-12-20', 'completed'), run('2026-12-27', 'running')]
	const api = t.mock.method(globalThis, 'fetch', async () => Response.json({runs}))
	assert.equal(await latestWeek(), '2026-12-20')
	const [url, {headers}] = api.mock.calls[0].arguments
	assert.equal(url, 'https://www.genrank.com/api/v2/runs?language=ko&weeks=2')
	assert.equal(headers.Authorization, 'Bearer test')
	t.mock.method(globalThis, 'fetch', async () => new Response('', {status: 500}))
	await assert.rejects(get('/runs'), /응답 500/)
})

test('색각 변환: 회색은 그대로, 잔디 위 빨강은 86에서 15로, 하늘색은 77에서 73으로', () => {
	for (const v of [0, 90, 255]) for (const x of dogRgb([v, v, v])) assert.ok(Math.abs(x - v) <= 2)
	const pixel = new Uint8ClampedArray([200, 40, 40, 255])
	dogPixels(pixel)
	assert.deepEqual([...pixel.slice(0, 3)], dogRgb([200, 40, 40]))
	assert.ok(deltaE([200, 40, 40], [85, 120, 50]) > 80)
	assert.deepEqual(gap(toy('kong-classic').colors[0].hex, 'lawn'), {human: 86, dog: 15})
	assert.deepEqual(gap(toy('kong-puppy').colors[0].hex, 'lawn'), {human: 77, dog: 73})
	assert.deepEqual(
		[29, 30, 49, 50].map(d => level(d)[1]),
		[0, 1, 1, 2]
	)
})
test('두 눈을 견준 말이 숫자와 어긋나지 않는다', () =>
	eachColor((t, c, floor, g, where) => {
		const numbers = V.duoHtml(t, c, floor).matchAll(/<strong>(\d+)<\/strong>/g)
		assert.deepEqual(
			[...numbers].map(m => +m[1]),
			[g.dog, g.human],
			where
		)
		const {sub} = V.verdict({t, c, floor, how: 'peek'})
		if (/사람 눈에는 .+ 튀는데/.test(sub)) assert.ok(g.dog + 5 <= g.human, where)
		if (/더 튀는/.test(sub)) assert.ok(g.dog > g.human, where)
		if (/비슷하게/.test(sub)) assert.ok(Math.abs(g.dog - g.human) < 5, where)
		if (/모두 묻힙니다/.test(sub)) assert.equal(level(g.human)[1], 0, where)
	}))
test('어느 바닥, 무는 힘, 몸무게에서도 답과 목록이 나온다', () => {
	for (const floor in FLOORS)
		for (const chew in V.CHEW)
			for (const kg of [0, 1, 7, 30, 90]) {
				const opts = {week: '2026-12-20', floor, chew, kg}
				assert.match(V.betterHtml(now, chew, floor, kg, opts.week), /data-answer>\s*\S/)
				assert.match(V.rows(now, opts), /href="\/b\//)
			}
})
test('추천 제목의 말이 카드에 적힌 단계와 같다', () => {
	const list = now.map((t, i) => ({...t, count: 9 - i}))
	for (const floor in FLOORS)
		for (const chew in V.CHEW) {
			const html = V.betterHtml(list, chew, floor, 0, '2026-12-20')
			const title = html.match(/data-answer>([^<]+)/)[1]
			const own = html.match(/<strong>([^<]+?) \d+<\/strong>/)[1]
			if (/잘 드러납니다/.test(title)) assert.equal(own, '또렷하게 튐', `${floor} ${chew}`)
			if (/조금 튑니다/.test(title)) assert.equal(own, '조금 튐', `${floor} ${chew}`)
		}
})
test('부르는 이름으로 찾고, 크기와 살 이름을 알려 준다', () => {
	const opts = {week: '2026-12-20', floor: 'lawn'}
	for (const [ids, names] of Object.entries(cases.names))
		for (const find of names) {
			const hits = V.rows(now, {...opts, find}).matchAll(/href="\/b\/([^/]+)\//g)
			assert.equal([...new Set([...hits].map(m => m[1]))].sort().join(' '), ids, find)
		}
	for (const [id, kg, size] of cases.sizes)
		assert.equal(V.sizeFor(toy(id), kg), size, `${id} ${kg}`)
	const puppy = toy('kong-puppy')
	assert.equal(V.buyText(puppy, puppy.colors[0], 7), 'KONG 퍼피 하늘색 M')
	assert.ok(toys.every(t => /^https:/.test(t.src) && t.srcText))
})
test('친구 기록과 견준 말', () => {
	const say = ms => V.versus(ms, {s: 3.2, by: '친구'})
	assert.match(say(3190) + say(3240), /같은 기록.+같은 기록/)
	assert.match(say(2900), /보다 빨랐/)
	assert.match(say(3600), /친구가 더 빨랐/)
	assert.deepEqual([0, 35, 3240, 999000, 1000000].map(V.record), [0, 0.1, 3.2, 999, 0])
})
