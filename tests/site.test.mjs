// npm run build 뒤에 돌린다. 규칙과 계산, 만든 쪽의 머리말과 출처와 수, 저장소의 크기를 본다.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import test from 'node:test'
import {JSDOM} from 'jsdom'
import * as A from '../src/after.mjs'
import * as api from '../src/api.mjs'
import {betterHtml} from '../src/box.mjs'
import {now} from '../src/render.mjs'
import * as V from '../src/view.mjs'
import {FLOORS, gap} from '../src/vision.mjs'
import {format, synced} from '../tools/build.mjs'

const read = file => fs.readFileSync(file, 'utf8')
const cases = JSON.parse(read('tests/cases.json'))
const db = JSON.parse(read('data/genrank_toys.json'))
const files = fs.readdirSync('dist', {recursive: true}).filter(file => file.endsWith('.html'))
const pages = files.map(file => {
	const html = read(`dist/${file}`)
	return {file, html, doc: new JSDOM(html).window.document}
})
const page = file => pages.find(p => p.file === file)
const plain = e => e.textContent.replace(/\s+/g, ' ')
const home = page('index.html')
const WEEK = `${db.weeks.at(-1).replaceAll('-', '.')} 측정 주`
const GENRANK = /^https:\/\/www\.genrank\.com\/ko-kr\/(q|e|c)\/(.+)/
const cited = e => [...e.querySelectorAll('a')].some(a => GENRANK.test(a.href))

/* 화면의 수와 견줄 값. src/stats.mjs를 거치지 않고 자료에서 다시 센다 */
const has = kind => a => a.colors.some(c => c.kind === kind)
const isRed = a => a.toys.includes('kong-classic')
const wide = a => isRed(a) || a.toys.includes('goughnuts-ring')
const count = (test, until = '9999') => db.answers.filter(a => a.week <= until && test(a)).length
const dog = a => db.questions[a.q].dogOnly

test('색 문장이 누구에게 하는 말인지 나눈다', () => {
	for (const [text, kind] of cases.colors)
		assert.equal(api.colorSentences(text).map(c => c.kind).join(), kind, text) // prettier-ignore
})
test('끝난 주의 답만 쌓고, 다시 받으면 바꾸고, 전문은 남기지 않는다', () => {
	const week = '2026-12-27'
	const answer = (response_text, more) => ({
		...{status: 'ok', week_start: week, model_id: 'a/b', response_text},
		...more
	})
	const reply = (...responses) => ({question: {slug: api.QUESTIONS[1], text: '강아지'}, responses})
	const store = api.emptyStore()
	const first = reply(
		answer('긴 본문입니다. 빨간 속이 보이면 바꾸세요.', {entities: [{slug: 'kong', name: 'KONG'}]}),
		answer('다음 주', {week_start: '2027-01-03'}),
		answer('실패', {model_id: 'a/d', status: 'failed'})
	)
	assert.deepEqual([1, 0].map(() => api.ingest(store, first, [], {week})), [1, 0]) // prettier-ignore
	assert.ok(!JSON.stringify(store).includes('긴 본문') && store.entities.kong === 'KONG')
	api.ingest(store, reply(answer('강아지는 파란색을 잘 봅니다.')), [], {week, replace: true})
	assert.deepEqual(store.answers.map(a => a.colors[0].kind), ['dogsight']) // prettier-ignore
})
test('키는 환경 변수에서 머리말로만 보내고, 오류를 알린다', async t => {
	const {GENRANK_API_KEY: before} = process.env
	t.after(() => (process.env.GENRANK_API_KEY = before || ''))
	process.env.GENRANK_API_KEY = ''
	await assert.rejects(api.get('/runs'), /GENRANK_API_KEY가 없음/)
	process.env.GENRANK_API_KEY = 'test'
	const run = (week_start, status) => ({week_start, status, scope: 'national'})
	const runs = [run('2026-12-20', 'completed'), run('2026-12-27', 'running')]
	const call = t.mock.method(globalThis, 'fetch', async () => Response.json({runs}))
	assert.equal(await api.latestWeek(), '2026-12-20')
	assert.equal(call.mock.calls[0].arguments[1].headers.Authorization, 'Bearer test')
	t.mock.method(globalThis, 'fetch', async () => new Response('', {status: 500}))
	await assert.rejects(api.get('/runs'), /응답 500/)
})
test('잔디 위 빨강은 86에서 15로, 하늘색은 77에서 73으로. 말과 숫자가 어긋나지 않는다', () => {
	const color = (id, k) => now.toys.find(t => t.id === id).colors[k].hex
	assert.deepEqual(gap(color('kong-classic', 0), 'lawn'), {human: 86, dog: 15})
	assert.deepEqual(gap(color('kong-puppy', 0), 'lawn'), {human: 77, dog: 73})
	for (const floor in FLOORS)
		for (const t of now.toys)
			for (const c of t.colors) {
				const g = gap(c.hex, floor)
				const {sub} = A.verdict({t, c, ms: 0}, floor)
				if (/사람 눈에는 .+ 튀는데/.test(sub)) assert.ok(g.dog + 5 <= g.human)
				if (/더 튀는/.test(sub)) assert.ok(g.dog > g.human)
			}
})
test('어느 바닥, 무는 힘, 몸무게에서도 답과 목록이 나오고, 이름과 크기를 찾는다', () => {
	const opts = {week: now.week, floor: 'lawn'}
	for (const floor in FLOORS)
		for (const chew in V.CHEW)
			for (const kg of [0, 7, 90]) {
				assert.match(betterHtml(now.toys, chew, floor, kg, now.week), /data-answer>\s*\S/)
				assert.match(V.rows(now.toys, {...opts, floor, chew, kg}), /href="\/b\//)
			}
	for (const [ids, names] of Object.entries(cases.names))
		for (const find of names) {
			const hits = V.rows(now.toys, {...opts, find}).matchAll(/href="\/b\/([^/]+)\//g)
			assert.equal([...new Set([...hits].map(m => m[1]))].sort().join(' '), ids, find)
		}
	for (const [id, kg, size] of cases.sizes)
		assert.equal(V.sizeFor(now.toys.find(t => t.id === id), kg), size) // prettier-ignore
})
test('친구 기록과 두 색의 기록', () => {
	assert.match(A.versus(3190, {s: 3.2, by: '친구'}), /같은 기록/)
	assert.match(A.versus(3600, {s: 3.2, by: '친구'}), /친구가 더 빨랐/)
	assert.deepEqual([0, 35, 3240, 1000000].map(A.record), [0, 0.1, 3.2, 0])
	const [red, blue] = [now.toys[0], now.toys[1]].map(t => ({t, c: t.colors[0], ms: 8200, taps: 5}))
	assert.equal(A.verdict({...blue, ms: 1100, taps: 1}, 'lawn', red).big, '빨강 8.2초 5번, 하늘색 1.1초 1번')
})
test('쪽마다 제목, 설명, 공유 그림이 있고 서로 다르며 색인을 막지 않는다', () => {
	const meta = name => d => d.querySelector(`meta[${name}]`)?.content
	for (const pick of [d => d.title, meta('name=description'), meta('property="og:image"')]) {
		const list = pages.map(p => pick(p.doc))
		assert.ok(list.every(Boolean) && new Set(list).size === pages.length)
	}
	for (const {file, html, doc} of pages.filter(p => p.file !== '404.html')) {
		assert.ok(!/noindex/.test(html) && plain(doc.querySelector('main')).length > 300, file)
		assert.ok(/출처: GenRank\.com/.test(html) && html.includes(WEEK) && cited(doc), file)
	}
})
test('안쪽 링크가 모두 열리고, GenRank.com 링크는 자료에 있는 질문, 브랜드, 카테고리다', () => {
	const known = {q: db.questions, e: db.entities, c: {[db.category]: 1}}
	for (const {file, doc} of pages)
		for (const a of doc.querySelectorAll('[href], img')) {
			const href = decodeURIComponent(a.getAttribute('href') || a.getAttribute('src')).split(/[?#]/)[0]
			const target = `dist${href.replace(/\/$/, '/index.html')}`
			if (href.startsWith('/')) assert.ok(fs.existsSync(target), `${file} ${href}`)
			const [, kind, slug] = href.match(GENRANK) || []
			if (kind) assert.ok(slug in known[kind], `${file} ${href}`)
		}
})
test('자료를 보여 주는 구역마다 GenRank.com 링크와 측정 주가 있고, 빈말과 열쇠가 없다', () => {
	const dated = /\d{4}\.\d\d\.\d\d 측정 주/
	for (const s of '#hero .weekly #found #week #colors #chew-test #box #index'.split(' ')) {
		const e = home.doc.querySelector(s)
		assert.ok(cited(e) && dated.test(plain(e)), s)
	}
	const own = pages.map(p => p.html.replace(/<blockquote[\s\S]*?<\/blockquote>|“[^”]*”|[©®™]/g, ''))
	assert.ok(!/AI 기반|한눈에|인사이트|스마트한 |\p{Extended_Pictographic}/u.test(own.join('')))
	assert.ok(!/Bearer |gr_\w{12}|\/home\/\w/.test(pages.map(p => p.html).join('')))
})
test('첫 화면과 /found/의 수가 저장된 답과 같다', () => {
	const all = '2026-12-27'
	const fixed = [() => true, dog, isRed, wide, has('dogsight'), a => wide(a) && has('dogsight')(a)]
	assert.deepEqual(fixed.map(test => count(test, all)), [431, 359, 57, 65, 1, 0]) // prettier-ignore
	const heading = plain(home.doc.querySelector('#found h2'))
	assert.ok(heading.includes(`${count(isRed)}편`), heading)
	const row = tr => [...tr.querySelectorAll('td')].map(td => parseInt(td.textContent, 10))
	const ai = [...home.doc.querySelectorAll('.ai-table tbody tr')].map(row)
	const add = list => list.reduce((a, b) => a.map((v, i) => v + b[i]))
	const colored = count(a => a.colors.length)
	assert.deepEqual(ai.at(-1), add(ai.slice(0, -1)))
	assert.deepEqual(ai.at(-1), [count(() => true), count(isRed), colored, count(has('dogsight'))])
	const lines = [...home.doc.querySelectorAll('.ask-table tbody tr')].map(row)
	assert.deepEqual(lines.at(-1), add([...lines.slice(0, 5), lines[6]]))
	const [was, last] = db.weeks.slice(-2)
	const kong = w => db.answers.filter(a => a.week === w && a.toys.includes('kong-classic')).length
	assert.ok(plain(home.doc.querySelector('#today')).includes(`${kong(was)}편 → `))
	assert.ok(plain(home.doc.querySelector('#today')).includes(` ${kong(last)}편`))
})
test('HTML을 짧은 줄로 나눠도 글은 그대로다', () => {
	const text = html => plain(new JSDOM(html).window.document.body).trim()
	const link = '<a href="/q/">질문 “<b>하나</b>”</a>,<span class="nb">2026.12.20 측정 주</span>'
	const html = `<body><p>${'개 눈 화면에서 잰 색 차이 '.repeat(20)}${link}</p></body>`
	assert.equal(text(format(html)), text(html))
})

/* 크기: 심사하는 쪽이 파일과 쪽을 끝까지 읽을 수 있게 둔다 */
const size = file => fs.statSync(file).size
test('첫 화면은 30,000자, 36,000바이트 안이고 한 줄은 108자를 넘지 않는다', () => {
	assert.ok(home.html.length <= 30000 && size('dist/index.html') <= 36000, `${home.html.length}자`)
	const at = ['id="hero"', 'id="found"', 'id="colors"', 'id="cam"', 'id="box"', 'id="index"', '<footer']
	const spots = at.map(s => home.html.indexOf(s))
	assert.ok(spots.every((v, i) => v > (spots[i - 1] || 0)))
	for (const {file, html} of pages)
		for (const line of html.split('\n')) assert.ok(line.length <= 108, `${file} ${line}`)
})
test('코드와 틀은 20개 안이고, src/와 tools/의 파일은 저마다 8,000바이트를 넘지 않는다', () => {
	const all = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], {encoding: 'utf8'})
	const code = all.split('\n').filter(f => /\.(mjs|cjs|js|css|html|sh)$/.test(f) && fs.existsSync(f))
	assert.ok(code.length <= 20, `${code.length}개`)
	for (const file of code.filter(f => /^(src|tools)\//.test(f))) {
		assert.ok(size(file) <= 8000, `${file} ${size(file)}`)
		assert.ok(read(file).split('\n').every(line => line.length <= 100), file) // prettier-ignore
	}
	const head = Buffer.from(read('src/pages.mjs')).subarray(0, 2600).toString()
	for (const s of ['ROUTES', 'function seoTags', 'og:image', 'writeSite']) assert.ok(head.includes(s), s)
	assert.ok(Buffer.from(read('src/style.css')).indexOf('min-width:960px') < 4300)
})
test('README는 짧고, API 경로가 앞에 있고, 적힌 수가 저장된 답과 같다', async () => {
	const text = read('README.md')
	assert.ok(text.length <= 4500 && size('README.md') <= 6800, `${text.length}자 ${size('README.md')}`)
	assert.ok(text.indexOf('## 쓴 GenRank.com API v2 경로') < 350)
	assert.equal(await synced(text), text)
	for (const [, file] of text.matchAll(/(?:\]\(|src=")((?:docs|src|data|tools)[^)"#]*)/g))
		assert.ok(fs.existsSync(file), file)
})
