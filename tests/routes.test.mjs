// npm run build 뒤에 돌린다. 만든 주소가 빠지지 않는지, 공유 그림과 첫 화면의 말이 정직한지 본다.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import {JSDOM} from 'jsdom'
import {NOTICE} from '../src/app.mjs'
import {ROUTES, brand} from '../src/pages.mjs'
import {oneOf} from '../src/render.mjs'
import {readDare} from '../src/share.mjs'
import {brands, db, now, toysOf} from '../src/site.mjs'
import {check} from '../tools/check.mjs'

const read = file => fs.readFileSync(file, 'utf8')
const count = test => db.answers.filter(test).length
const questionPages = fs.readdirSync('dist/q', {recursive: true})
	.filter(f => f.endsWith('/index.html'))
	.map(file => ({file, doc: new JSDOM(read(`dist/q/${file}`)).window.document}))

test('화면에 나온 이름마다 쪽이 있고, 새 주의 답이 쌓여도 주소가 사라지지 않는다', () => {
	const urls = new Set(ROUTES.map(r => r.url))
	assert.equal(urls.size, ROUTES.length)
	for (const {url, og} of ROUTES) {
		assert.ok(fs.existsSync(`dist${url.replace(/\/$/, '/index.html')}`), url)
		assert.ok(fs.existsSync(`dist/og/${og.file}.png`), url)
	}
	for (const {file, doc} of questionPages)
		for (const a of doc.querySelectorAll('td .src.nb'))
			assert.ok(a.previousElementSibling?.getAttribute('href').startsWith('/b/'), `${file} ${a.href}`)
	/* 편수가 문턱을 넘은 이름은 순위와 상관없이 모두 */
	const n = slug => count(a => a.names.includes(slug))
	const shown = brands.map(b => b.slug)
	const own = slug => now.toys.some(t => t.id === slug)
	const want = Object.keys(db.entities).filter(s => n(s) >= 5 && !own(s) && !/[/\\]/.test(s))
	assert.deepEqual([...shown].sort(), want.sort())
})
test('색을 모르는 이름의 공유 그림에는 다른 장난감이나 ΔE가 없고, 그림은 모두 다르다', () => {
	for (const e of brands) {
		const {og} = brand(e)
		if (toysOf(e.name).length) assert.ok(og.t && og.dog, e.name)
		else assert.ok(og.noColor && !('t' in og) && !('dog' in og) && og.count.includes(`${e.n}편`), e.name)
	}
	assert.deepEqual(toysOf('Outward Hound'), [])
	assert.deepEqual(toysOf('KONG 시그니처 듀얼매듭 로프'), [])
	const pngs = fs.readdirSync('dist/og').map(f => fs.readFileSync(`dist/og/${f}`).toString('base64'))
	assert.equal(new Set(pngs).size, ROUTES.length)
})
test('자리가 적힌 주소만 친구의 도전장이고, 목록에서 고른 것은 고른 장난감이라고 말한다', () => {
	const t = now.toys.find(t => t.id === 'kong-puppy')
	const told = search => {
		const {at, friend} = readDare(search)
		return oneOf({t, c: t.colors[0]}, {dare: !!at, friend, lead: now.lead})
	}
	assert.equal(told('?c=kong-puppy.blue.lawn'), '고른 KONG 퍼피 하늘색이 숨었습니다')
	assert.equal(told('?c=kong-puppy.blue.lawn.30.55'), '친구가 던진 KONG 퍼피 하늘색입니다')
	assert.equal(told('?c=kong-puppy.blue.lawn.30.55.46'), '친구는 4.6초. KONG 퍼피 하늘색입니다')
})
test('첫 HTML은 가볍고 색인과 출처까지 들어 있고, 안 될 때의 안내 네 가지를 열어 볼 수 있다', () => {
	const html = read('dist/index.html')
	assert.ok(Buffer.byteLength(html) <= 28000)
	const early = html.slice(0, html.indexOf('id="found"'))
	assert.match(early, /<a href="\/b\/[^/]+\/">/)
	for (const s of ['id="index"', '<strong>출처: GenRank.com</strong>', '/q/durable-toys-dogs-chew-lot-ko/'])
		assert.ok(html.includes(s), s)
	const how = read('dist/how/index.html')
	for (const kind of ['empty', 'slow', 'api', 'nocam'])
		assert.ok(NOTICE[kind] && how.includes(`/?demo=${kind}`), kind)
	assert.match(NOTICE.api('2026.12.27').join(), /GenRank\.com.*2026\.12\.27/)
})
test('첫 화면에서 질문, AI가 말한 장난감, 개 눈 실험까지 링크로 이어지고 편수가 자료와 같다', () => {
	const open = url => new JSDOM(read(`dist${url}index.html`)).window.document
	const text = e => e.textContent.replace(/\s+/g, ' ')
	const ask = open('/').querySelector('.asked a').getAttribute('href')
	assert.match(ask, /^\/q\/[^/]+\/$/)
	for (const slug of Object.keys(db.questions)) {
		const answers = db.answers.filter(a => a.q === slug)
		const rows = [...open(`/q/${slug}/`).querySelectorAll('#try .opt')]
		const want = now.toys.filter(t => answers.some(a => a.toys.includes(t.id))).map(t => `/b/${t.id}/`)
		assert.deepEqual(rows.map(r => r.querySelector('.btn').getAttribute('href')).sort(), want.sort())
		for (const row of rows) {
			const url = row.querySelector('.btn').getAttribute('href')
			const n = answers.filter(a => a.toys.includes(url.split('/')[2])).length
			assert.ok(text(row).includes(`답 ${answers.length}편 중 ${n}편`), text(row))
			const toy = open(url)
			assert.ok(toy.querySelector('#yard') && toy.querySelector(`#said a[href="/q/${slug}/"]`), url)
		}
	}
	assert.ok(open(ask).querySelector('#try'))
})
test('쪽 검사는 겹친 제목, 없는 그림, 끊긴 링크, 남의 주소를 찾아낸다', t => {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mureowa-'))
	t.after(() => fs.rmSync(dir, {recursive: true}))
	fs.cpSync('dist', dir, {recursive: true})
	const good = check(dir)
	assert.deepEqual([good.bad, good.pages], [[], ROUTES.length])
	const [page, other] = ['b/kong-classic', 'b/kong-puppy'].map(d => path.join(dir, d, 'index.html'))
	const html = read(page)
	const title = s => s.match(/<title>.*<\/title>/)[0]
	const broken = {
		[html.replace(title(html), title(read(other)))]: /제목이 .*와 같음/,
		[html.replace('/og/kong-classic.png', '/og/none.png')]: /공유 그림 파일이 없음/,
		[html.replace('/og/kong-classic.png', '/og/kong-puppy.png')]: /공유 그림이 .*와 같음/,
		[html.replace('href="/how/"', 'href="/nowhere/"')]: /열리지 않는 링크 \/nowhere\//,
		[html.replace('href="/how/"', 'href="/how/#none"')]: /열리지 않는 링크 \/how\/#none/,
		[html.replace(/(rel="canonical" href="[^"]+)kong-classic/, '$1kong-puppy')]: /대표주소가 다른 쪽을/,
		[html.replace(/<meta name="description"[^>]*>/, '')]: /설명 없음/
	}
	assert.equal(Object.keys(broken).length, 7)
	for (const [text, why] of Object.entries(broken)) {
		assert.ok(text !== html, String(why))
		fs.writeFileSync(page, text)
		assert.match(check(dir).bad.join('\n'), why)
	}
})
test('문서의 상대 링크와 그림이 모두 있는 파일을 가리킨다', () => {
	let n = 0
	for (const doc of ['README.md', 'DESIGN_RATIONALE.md', 'docs/phone-check.md'])
		for (const [, a, b] of read(doc).matchAll(/\]\(([^)\s]+)\)|(?:src|href)="([^"]+)"/g)) {
			const url = a || b
			if (/^(https?:|#)/.test(url)) continue
			assert.ok(fs.existsSync(path.join(path.dirname(doc), url)), `${doc} ${url}`)
			n++
		}
	assert.ok(n > 15, n)
})
test('정기 갱신: 타이머는 매일, 워크플로는 월·수에 돌고 올릴 때는 돌지 않으며, 키가 없으면 그냥 끝난다', () => {
	const timer = read('docs/mureowa-refresh.timer')
	assert.match(timer, /^OnCalendar=\*-\*-\* 06:35 Asia\/Seoul$/m)
	assert.match(timer, /^Persistent=true$/m)
	const flow = read('docs/weekly-refresh.yml')
	assert.deepEqual([...flow.matchAll(/cron: '(.+)'/g)].map(m => m[1]), ['20 21 * * 0', '20 21 * * 2'])
	assert.ok(/^ {2}workflow_dispatch:$/m.test(flow) && !/^ {2}(push|pull_request)/m.test(flow))
	const script = flow.split('run: |\n')[1].replace(/^ {10}/gm, '')
	const env = {PATH: '', GENRANK_API_KEY: ''}
	const out = execFileSync('/bin/bash', ['-e', '-c', script], {env, encoding: 'utf8'})
	assert.match(out, /키가 없어 쉽니다/)
	assert.ok(!/\/home\/\w|\/srv\//.test(timer + flow + read('README.md')))
})
/** 다음 주 답(made)이 들어온 저장소를 임시 폴더에 만들고, 거기서 주소와 첫 화면을 다시 뽑는다 */
const WEEK = new Date(Date.parse(db.weeks.at(-1)) + 7 * 864e5).toISOString().slice(0, 10)
function nextWeek(t, made) {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mureowa-'))
	t.after(() => fs.rmSync(dir, {recursive: true}))
	for (const from of ['src', 'tools', 'web/data', 'web/assets/toys.svg', 'package.json'])
		fs.cpSync(from, path.join(dir, from), {recursive: true})
	fs.symlinkSync(path.resolve('node_modules'), path.join(dir, 'node_modules'))
	const next = {...db, weeks: [...db.weeks, WEEK], answers: [...db.answers, ...made]}
	fs.writeFileSync(path.join(dir, 'web/data/genrank_toys.json'), JSON.stringify(next))
	const script = `const {ROUTES, pageHtml} = await import('./src/pages.mjs')
const {LEAD, now, week} = await import('./src/site.mjs')
const [home] = ROUTES
console.log(JSON.stringify({week, urls: ROUTES.map(r => r.url), lead: LEAD.key, now,
	blank: ROUTES.filter(r => r.og.noColor).length, desc: home.desc, html: pageHtml(home)}))`
	const args = ['--input-type=module', '-e', script]
	return JSON.parse(execFileSync(process.execPath, args, {cwd: dir, encoding: 'utf8', maxBuffer: 1e8}))
}
test('새 측정 주가 들어와도 있던 주소가 모두 남고, 가장 잦은 장난감이 바뀌면 첫 화면이 따라간다', t => {
	const say = {
		'kong-classic': '일반 빨간 콩보다 단단한 검은색 고무 제품이 따로 있습니다.',
		'kong-extreme': '콩(KONG) 익스트림: 일반 빨간 콩보다 검은색 고무 배합이 더 단단합니다.'
	}
	const next = nextWeek(t, Array.from({length: 200}, (_, i) => ({
		q: 'durable-toys-dogs-chew-lot-ko', week: WEEK, ai: `test/${i}`, names: ['kong'],
		toys: i ? ['kong-extreme'] : Object.keys(say), brands: ['KONG'], say, colors: []
	})))
	assert.equal(next.week, WEEK)
	const urls = new Set(next.urls)
	for (const {url} of ROUTES) assert.ok(urls.has(url), url)
	assert.ok(brands.length >= 92 && next.blank === ROUTES.filter(r => r.og.noColor).length)
	assert.equal(next.lead, 'kong-extreme.black')
	assert.match(next.desc, /KONG 익스트림 검정을/)
	assert.match(next.html, /AI가 고른 검정 장난감이 숨었습니다/)
	assert.ok(next.html.includes(`${WEEK.replaceAll('-', '.')} 측정 주`))
	assert.deepEqual(next.now.picks.map(q => [q.toy, q.color]), [['kong-extreme', 'black']])
})
test('편수가 지난주와 모두 같은 주에도 첫 구역에 장난감 쪽 링크와 편수가 있다', t => {
	const last = db.answers.filter(a => a.week === db.weeks.at(-1))
	const {now: same, html} = nextWeek(t, last.map(a => ({...a, week: WEEK})))
	assert.ok(same.toys.every(t => t.was === t.now))
	const weekly = html.slice(html.indexOf('id="weekly"'), html.indexOf('id="found"'))
	assert.match(weekly, /지난주와 모두 같습니다/)
	const [id] = same.lead.split('.')
	assert.ok(weekly.includes(`<a href="/b/${id}/">`) && /genrank\.com\/ko-kr\/e\//.test(weekly))
	assert.match(weekly.replace(/\s/g, ' '), /\d+편 중 \d+편 → [\d.]+ \d+편 중 \d+편/)
})
