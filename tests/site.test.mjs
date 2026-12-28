// npm run build 뒤에 돌린다. 집계 규칙과 색 계산, 만든 쪽의 머리말과 링크와 수, 파일의 크기를 본다.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import test from 'node:test'
import {JSDOM} from 'jsdom'
import * as api from '../src/api.mjs'
import {NOTICE} from '../src/app.mjs'
import * as cam from '../src/cam.mjs'
import * as card from '../src/card.mjs'
import {STYLE} from '../src/pages.mjs'
import {now} from '../src/render.mjs'
import * as V from '../src/vision.mjs'
import {format, synced} from '../tools/build.mjs'

const A = {...V, ...cam, ...card}
const {FLOORS, gap} = V
const read = file => fs.readFileSync(file, 'utf8')
const cases = JSON.parse(read('tests/cases.json'))
const db = JSON.parse(read('data/genrank_toys.json'))
const files = fs.readdirSync('dist', {recursive: true}).filter(file => file.endsWith('.html'))
const pages = files.map(file => {
	const html = read(`dist/${file}`)
	return {file, html, doc: new JSDOM(html).window.document}
})
const home = pages.find(p => p.file === 'index.html')
const plain = e => e.textContent.replace(/\s+/g, ' ')
const WEEK = `${A.dots(db.weeks.at(-1))} 측정 주`
const GENRANK = /^https:\/\/www\.genrank\.com\/ko-kr\/(q|e|c)\/(.+)/
const cited = e => [...e.querySelectorAll('a')].some(a => GENRANK.test(a.href))

/* 화면의 수와 견줄 값. src/render.mjs를 거치지 않고 자료에서 다시 센다 */
const has = kind => a => a.colors.some(c => c.kind === kind)
const isRed = a => a.toys.includes('kong-classic')
const isDog = a => db.questions[a.q].dogOnly
const colored = a => a.colors.length > 0
const count = (...tests) => db.answers.filter(a => tests.every(test => test(a))).length

test('색 문장이 누구에게 하는 말인지 나눈다', () => {
	for (const [text, kind] of cases.colors) {
		const kinds = api.colorSentences(text).map(c => c.kind)
		assert.equal(kinds.join(), kind, text)
	}
})
test('끝난 주의 답만 쌓고, 다시 받으면 바꾸고, 전문은 남기지 않는다', () => {
	const week = '2026-12-27'
	const base = {status: 'ok', week_start: week, model_id: 'a/b'}
	const answer = (response_text, more) => ({...base, response_text, ...more})
	const reply = (...responses) => ({question: {slug: api.QUESTIONS[1], text: '강아지'}, responses})
	const store = api.emptyStore()
	const entities = [{slug: 'kong', name: 'KONG'}]
	const first = reply(
		answer('긴 본문입니다. 빨간 속이 보이면 바꾸세요.', {entities}),
		answer('다음 주', {week_start: '2027-01-03'}),
		answer('실패', {model_id: 'a/d', status: 'failed'})
	)
	assert.equal(api.ingest(store, first, [], {week}), 1)
	assert.equal(api.ingest(store, first, [], {week}), 0)
	assert.ok(!JSON.stringify(store).includes('긴 본문') && store.entities.kong === 'KONG')
	api.ingest(store, reply(answer('강아지는 파란색을 잘 봅니다.')), [], {week, replace: true})
	assert.equal(store.answers.map(a => a.colors[0].kind).join(), 'dogsight')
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
test('잔디 위 빨강은 86에서 15로, 하늘색은 77에서 73으로', () => {
	const color = id => now.toys.find(t => t.id === id).colors[0].hex
	assert.deepEqual(gap(color('kong-classic'), 'lawn'), {human: 86, dog: 15})
	assert.deepEqual(gap(color('kong-puppy'), 'lawn'), {human: 77, dog: 73})
})
test('바닥, 무는 힘, 이름, 몸무게에 따라 목록과 상자가 달라진다', () => {
	const opts = {week: now.week, floor: 'lawn'}
	const ids = html =>
		[...new Set([...html.matchAll(/href="\/b\/([^/]+)\//g)].map(m => m[1]))].sort()
	for (const [want, names] of Object.entries(cases.names))
		for (const find of names)
			assert.equal(ids(A.rows(now.toys, {...opts, find})).join(' '), want, find)
	for (const [id, kg, size] of cases.sizes)
		assert.equal(
			A.sizeFor(
				now.toys.find(t => t.id === id),
				kg
			),
			size,
			id
		)
	assert.match(A.rows(now.toys, {...opts, find: '없는공'}), /data-state="empty"/)
	assert.match(A.rows(now.toys, {...opts, find: '<img>'}), /&lt;img&gt;/)
	const mine = {box: ['kong-classic.red', 'west-paw-hurley.blue'], name: '<b>', chew: ''}
	for (const floor in FLOORS) assert.match(A.todayOne(now, floor, mine), /&lt;b&gt;.*상자에서/)
	assert.match(A.todayOne(now, 'lawn', mine), /West Paw/)
	assert.match(A.boxHtml(now, 'lawn', {...mine, chew: 'hard'}), /무는 힘이 다름/)
	assert.match(A.weeklyHtml(now, mine), /KONG 클래식/)
})
test('도전 링크는 같은 자리로 열리고, 전에 보낸 주소도 열리고, 깨진 값은 버린다', () => {
	const [t] = now.toys
	const r = {t, c: t.colors[0], x: 0.36, y: 0.63, ms: 4700, taps: 4}
	const url = A.dareUrl(r, 'lawn', 'https://x')
	assert.equal(url, 'https://x/?c=kong-classic.red.lawn.36.63.47')
	const same = {
		id: 'kong-classic',
		color: 'red',
		floor: 'lawn',
		at: {x: 0.36, y: 0.63},
		friend: 4.7
	}
	assert.deepEqual(A.readDare(new URL(url).search), same)
	assert.deepEqual(A.readDare('?t=kong-classic.red&at=lawn.36.63&s=4.7'), same)
	const broken = A.readDare('?c=a.b.moon.999.x.y')
	assert.deepEqual([broken.floor, broken.at, broken.friend], ['', null, 0])
	assert.match(A.versus(3190, 3.2), /같은/)
	assert.match(A.verdict({...r, ms: 1100, taps: 1}, 'lawn', r)[0], /4\.7초 4번, .*1\.1초 1번/)
})
test('쪽마다 제목, 설명, 공유 그림이 서로 다르고, 스타일 전체가 첫 HTML에 있다', () => {
	const meta = name => d => d.querySelector(`meta[${name}]`)?.content
	for (const pick of [d => d.title, meta('name=description'), meta('property="og:image"')]) {
		const list = pages.map(p => pick(p.doc))
		assert.ok(list.every(Boolean) && new Set(list).size === pages.length)
	}
	const map = read('dist/sitemap.xml')
	for (const {file, html, doc} of pages) {
		assert.ok(html.includes(STYLE) && !/rel="stylesheet"/.test(html), file)
		const image = new URL(meta('property="og:image"')(doc)).pathname
		assert.ok(fs.existsSync(`dist${image}`), image)
		if (file === '404.html') continue
		assert.ok(map.includes(`${encodeURI(`/${file.replace('index.html', '')}`)}</loc>`), file)
		assert.ok(!/noindex/.test(html) && plain(doc.querySelector('main')).length > 300, file)
		assert.ok(/출처: GenRank\.com/.test(html) && html.includes(WEEK) && cited(doc), file)
	}
})
test('안쪽 링크가 모두 열리고, GenRank.com 링크는 자료에 있는 질문, 브랜드, 카테고리다', () => {
	const known = {q: db.questions, e: db.entities, c: {[db.category]: 1}}
	for (const {file, doc} of pages)
		for (const a of doc.querySelectorAll('[href], img')) {
			const url = a.getAttribute('href') ?? a.getAttribute('src')
			const href = decodeURIComponent(url).split(/[?#]/)[0]
			const target = `dist${href.replace(/\/$/, '/index.html')}`
			if (href.startsWith('/')) assert.ok(fs.existsSync(target), `${file} ${href}`)
			const [, kind, slug] = href.match(GENRANK) || []
			if (kind) assert.ok(slug in known[kind], `${file} ${href}`)
		}
})
test('자료를 보여 주는 구역마다 GenRank.com 링크와 측정 주가 있고, 빈말과 열쇠가 없다', () => {
	for (const s of [
		'#hero',
		'.weekly',
		'#found',
		'#week',
		'#colors',
		'#chew-test',
		'#box',
		'#index'
	]) {
		const e = home.doc.querySelector(s)
		assert.ok(cited(e) && /\d{4}\.\d\d\.\d\d 측정 주/.test(plain(e)), s)
	}
	const own = pages
		.map(p => p.html.replace(/<blockquote[\s\S]*?<\/blockquote>|[©®™]/g, ''))
		.join('')
	assert.ok(!/AI 기반|한눈에|인사이트|스마트한 |\p{Extended_Pictographic}/u.test(own))
	assert.ok(!/Bearer |gr_\w{12}|\/home\/\w|undefined|NaN|\[object/.test(own))
})
test('첫 화면과 README의 수가 저장된 답과 같다', async () => {
	const says = plain(home.doc.querySelector('#found'))
	const [all, dogs] = [count(), count(isDog)]
	const sight = count(isDog, has('dogsight'))
	assert.ok(says.includes(`답 ${dogs}편 가운데 개가 잘 보는 색을 설명한 답 ${sight}편`))
	assert.ok(says.includes(`${all}편 중 ${count(has('dogsight'))}편입니다`))
	assert.ok(
		says.includes(`말한 답은 ${count(colored)}편`) && says.includes(`답은 ${count(isRed)}편`)
	)
	const lines = [...home.doc.querySelectorAll('.ask-table tbody tr')].map(tr =>
		[...tr.querySelectorAll('td')].map(td => parseInt(td.textContent, 10))
	)
	const tests = [() => true, has('dogsight'), colored, has('grade'), has('wear')]
	assert.deepEqual(
		lines.at(-1),
		tests.map(t => count(t))
	)
	assert.deepEqual(
		lines[5],
		tests.map(t => count(isDog, t))
	)
	const text = read('README.md')
	assert.equal(await synced(text), text)
	assert.ok(text.includes(`답 ${dogs}편 가운데 개가 잘 보는 색을 설명한 답 ${sight}편`))
})

/* 크기: 읽는 쪽이 파일과 쪽을 끝까지 읽을 수 있게 둔다 */
test('첫 HTML은 34,500바이트, 글과 코드는 파일마다 13,000바이트, 코드는 12개, 한 줄은 100자 안이다', () => {
	const size = file => fs.statSync(file).size
	assert.ok(size('dist/index.html') <= 34500, `${size('dist/index.html')}`)
	const readme = read('README.md')
	assert.ok(size('README.md') <= 6000, `${readme.length}자`)
	assert.ok(readme.indexOf('## 쓴 GenRank.com API v2 경로') < 350)
	for (const [, file] of readme.matchAll(/(?:\]\(|src=")((?:docs|src|data)[^)"]*)/g))
		assert.ok(fs.existsSync(file), file)
	const all = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], {encoding: 'utf8'})
	const code = all.split('\n').filter(f => /\.(mjs|css|html)$/.test(f) && fs.existsSync(f))
	assert.equal(code.length, 12, code.join())
	const texts = all.split('\n').filter(f => /\.(mjs|css|md|json|yml)$/.test(f))
	for (const file of texts.filter(f => !/^(data\/|package-lock)/.test(f)))
		assert.ok(size(file) <= 13000, `${file} ${size(file)}`)
	const app = read('src/app.mjs').split('\n').slice(0, 65).join('\n')
	for (const kind of ['empty', 'slow', 'api', 'nocam'])
		assert.ok(
			app.includes(`${kind}: `) && read('dist/how/index.html').includes(`demo=${kind}`),
			kind
		)
	assert.match(NOTICE.api('2026.12.27').join(), /GenRank\.com.*2026\.12\.27/)
	for (const file of [...code, 'README.md'])
		for (const line of read(file).split('\n')) assert.ok(line.length <= 100, `${file} ${line}`)
	const top = read('src/pages.mjs').split('\n').slice(0, 55).join('\n')
	for (const s of ['ROUTES = [', 'seoTags', 'og:image', 'sitemap', 'writeSite'])
		assert.ok(top.includes(s), s)
	const text = html => plain(new JSDOM(html).window.document.body).trim()
	const long = `<body><p>${'개 눈 화면에서 잰 색 차이 '.repeat(20)}<a href="/q/">질문</a></p></body>`
	assert.equal(text(format(long)), text(long))
})
