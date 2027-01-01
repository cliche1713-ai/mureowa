// 찾은 뒤의 화면과 카메라 재기를 본다
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import {QUESTIONS, emptyStore, ingest} from '../src/api.mjs'
import {introHtml, tint} from '../src/links.mjs'
import {hintOf, oneOf, resultHtml, verdict} from '../src/render.mjs'
import {home} from '../src/pages.mjs'
import * as card from '../src/share.mjs'
import * as T from '../src/site.mjs'
import {FLOORS, LENS, look, measure, rgb} from '../src/vision.mjs'
import {synced} from '../tools/build.mjs'

const {now} = T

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
	const order = ['4.6초 · 3번 헛짚음', 'ΔE 15', 'ΔE 86', '잘 안 보인 것은 색 때문이었을까요? 모양, 거리, 잔디밭은 그대로', 'data-again',
		'class="punch"', 'data-dare', 'data-name']
	const at = order.map(s => one.indexOf(s))
	assert.ok(at.every((v, i) => v >= 0 && (!i || v > at[i - 1])), at.join())
	/* 방금 찾은 장난감이 나온 답을, 집계를 거치지 않고 자료에서 다시 센다 */
	const mine = T.db.answers.filter(a => a.toys.includes(t.id))
	const seen = mine.filter(a => a.colors.some(c => c.kind === 'dogsight')).length
	const {total, sight} = now.dogs
	const said = one.replace(/\s+/g, ' ')
	assert.ok(said.includes(`KONG 클래식을 말한 <a href="/b/kong-classic/#said">AI 답 ${mine.length}편</a> 중 개가 잘 보는 색을 ` +
		`설명한 답은 <strong>${seen}편</strong>. 강아지 장난감 답 ${total}편을 다 세어도 ${sight}편입니다.`), said)
	const blue = {...r, c: card.rival(r, 'lawn'), ms: 1000, taps: 1}
	const S = {r: blue, first: r, pair: [r.c, blue.c], floor: 'lawn'}
	const two = resultHtml(S, now, {name: ''})
	const steps = ['두 색의 기록', '파랑을 3.6초 더 빨리 찾았습니다 <span>(빨강 3번 헛짚음 · 파랑 한 번에 찾음)</span>', 'class="duo"',
		'data-dare', 'class="punch"', '같은 모양 가상 색상 비교입니다', 'data-card', 'data-again', '색각 근사 방식과 한계']
	const where = steps.map(s => two.indexOf(s))
	assert.ok(where.every((v, i) => v >= 0 && (!i || v > where[i - 1])), where.join())
	assert.equal(two.match(/class="btn"/g).length, 1)
	assert.match(two, /class="btn" data-dare/)
	assert.ok(!two.includes('class="echo"'))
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
test('제목 아래 한 줄과 설명은 늘 지금 던진 것을 말한다', () => {
	const toy = id => now.toys.find(t => t.id === id)
	const t = toy('kong-classic')
	const red = {t, c: t.colors[0]}
	const blue = {t, c: card.nextThrow({r: red}, 'lawn').c}
	const puppy = toy('kong-puppy')
	const lead = 'kong-classic.red'
	assert.equal(oneOf(red, {lead}), 'AI가 고른 빨간 장난감이 숨었습니다')
	assert.equal(oneOf(red, {lead: 'kong-extreme.black'}), '고른 KONG 클래식 빨강이 숨었습니다')
	assert.equal(oneOf(blue), '같은 모양에 비교용 파랑만 입혔습니다')
	assert.equal(oneOf({t, c: card.PAINTS['~red']}), '같은 모양에 비교용 빨강만 입혔습니다')
	assert.equal(oneOf({t: puppy, c: puppy.colors[0]}), '고른 KONG 퍼피 하늘색이 숨었습니다')
	assert.equal(oneOf(red, {dare: true, friend: 4}), '친구는 4.0초. KONG 클래식 빨강입니다')
	assert.equal(oneOf(blue, {dare: true, friend: 0}), '친구가 던진 KONG 클래식 파랑입니다')
	const intro = introHtml(blue, now).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ')
	assert.ok(intro.includes('지금은 KONG 클래식 모양에 비교용 파랑을 입혔습니다. 원제품인 KONG 클래식은 ' +
		`AI 답 ${now.all.total}편 중 ${t.count}편(강아지 질문 ${t.dogs}편)에 나왔습니다.`), intro)
})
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
	const blue = {...red, c: card.PAINTS['~blue'], ms: 1200}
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
test('가장 자주 나온 장난감이 검정으로 바뀌면 첫 화면, 설명, README의 색도 바뀐다', () => {
	const t = now.toys.find(t => t.id === 'kong-extreme')
	const lead = look({t, c: t.colors[0]}, 'lawn')
	assert.equal(tint(lead.c), '검정')
	const page = home(lead)
	const [head] = page.body().match(/<div class="head">[^]*?<\/div>/)
	assert.match(head, /AI가 고른 검정 장난감이 숨었습니다/)
	assert.deepEqual(page.boot, {toy: 'kong-extreme', color: 'black'})
	assert.ok(![head, page.desc, page.og.line].join().includes('빨'))
	const text = synced(fs.readFileSync('README.md', 'utf8'), {...T, LEAD: lead})
	assert.match(text, /가장 자주 등장한 검정\n {2}KONG 익스트림\(/)
	assert.match(home().body(), new RegExp(`AI가 고른 ${tint(T.LEAD.c)} 장난감이`))
})
test('견줄 상대로만 나온 장난감에는 그 문장을 붙이지 않는다', () => {
	const toy = id => now.toys.find(t => t.id === id)
	const says = (id, text) => T.shortQuote(toy(id), [{...T.ANSWERS.at(-1), say: {[id]: text}}])
	const hard = '특징: 일반 빨간색 콩 제품보다 훨씬 단단한 검은색 특수 천연 고무로 제작되어 쉽게 찢어지지 않습니다.'
	assert.equal(says('kong-classic', hard), undefined)
	assert.equal(says('kong-classic', '일반 빨간 콩 대신 검은색 콩이 낫습니다.'), undefined)
	const both = '콩(KONG) 익스트림: 일반 빨간 콩보다 검은색 고무 배합이 더 단단합니다.'
	assert.equal(says('kong-classic', both), undefined)
	assert.equal(says('kong-extreme', both).color, 'black')
	assert.equal(says('kong-classic', '일반 빨간색 콩은 물에 뜹니다.').color, 'red')
	for (const {toy: id, color, text} of now.picks) {
		const {match} = T.official.toys.find(t => t.id === id)
		assert.match(T.subject(text), new RegExp(match, 'i'))
		assert.ok(!color || toy(id).colors.some(c => c.id === color), text)
	}
})
test('대표 인용도 견줄 상대로만 나온 장난감에는 붙이지 않는다', () => {
	const quote = (id, text) => {
		const [store, week] = [emptyStore(), '2027-01-03']
		const answer = {status: 'ok', week_start: week, model_id: 'a/b', response_text: text}
		ingest(store, {question: {slug: QUESTIONS[0], text: '강아지'}, responses: [answer]}, T.official.toys, {week})
		assert.ok(store.answers[0].toys.includes(id), `${id}: ${text}`)
		return T.best(T.official.toys.find(t => t.id === id), store.answers)?.text
	}
	const short = (id, text) =>
		T.shortQuote(now.toys.find(t => t.id === id), [{...T.ANSWERS.at(-1), say: {[id]: text}}])
	for (const than of [' 대신', ' 대신에', ' 대신에는', ' 대신엔', '에 비해', '에 비해서는', '에 비해선', '보다도', '보다는', '보단']) {
		const other = `클래식한 빨간색 고무 콩${than} 검은색 콩을 추천합니다.`
		assert.equal(quote('kong-classic', other), undefined, other)
		assert.equal(short('kong-classic', other), undefined, other)
		assert.equal(quote('kong-extreme', other), other)
		assert.equal(short('kong-extreme', other).color, 'black', other)
	}
	const alone = '클래식한 빨간색 고무 콩을 가장 먼저 추천합니다.'
	assert.equal(quote('kong-classic', alone), alone)
	for (const t of now.toys) {
		const {match, pick = '$^'} = T.official.toys.find(o => o.id === t.id)
		assert.ok(new RegExp(`${match}|${pick}`, 'i').test(T.subject(t.quote.text)), t.quote.text)
	}
})
