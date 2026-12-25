// npm run build 뒤에 돌린다. 만든 쪽의 머리말, 링크, 출처, 수와 저장소의 크기를 본다.
import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import {JSDOM} from 'jsdom'
import {format} from '../tools/build.mjs'

const read = file => fs.readFileSync(file, 'utf8')
const files = fs.readdirSync('dist', {recursive: true}).filter(file => file.endsWith('.html'))
const pages = files.map(file => {
	const html = read(`dist/${file}`)
	return {file, html, doc: new JSDOM(html).window.document}
})
const page = file => pages.find(p => p.file === file).doc
const home = page('index.html')
const plain = e => e.textContent.replace(/\s+/g, ' ')
const GENRANK = /^https:\/\/www\.genrank\.com\/ko-kr\/(q|e|c)\/(.+)/
const cited = e => [...e.querySelectorAll('a')].some(a => GENRANK.test(a.href))

/* 화면의 수와 견줄 값. 새 측정 주가 쌓여도 맞도록 자료에서 다시 센다 */
const db = JSON.parse(read('data/genrank_toys.json'))
const count = (until = '9999') => {
	const all = db.answers.filter(a => a.week <= until)
	const dogsOf = all.filter(a => db.questions[a.q].dogOnly)
	const has = (list, kind) => list.filter(a => a.colors.some(c => c.kind === kind)).length
	const [sight, grade, wear] = ['dogsight', 'grade', 'wear'].map(kind => has(all, kind))
	const colored = all.filter(a => a.colors.length).length
	const [dogSight, dogs] = [has(dogsOf, 'dogsight'), dogsOf.length]
	return {all: all.length, dogs, dogSight, sight, colored, grade, wear}
}
const N = count()
const WEEK = `${db.weeks.at(-1).replaceAll('-', '.')} 측정 주`

test('2026.12.20 측정 주까지의 수', () => {
	const counted = {all: 395, dogs: 329, dogSight: 0, sight: 1, colored: 64, grade: 31, wear: 11}
	assert.deepEqual(count('2026-12-20'), counted)
})
test('쪽마다 제목, 설명, 공유 그림이 있고 서로 다르다', () => {
	const each = pick => {
		const list = pages.map(p => pick(p.doc))
		assert.ok(list.every(Boolean))
		assert.equal(new Set(list).size, pages.length)
		return list
	}
	each(d => d.title)
	for (const text of each(d => d.querySelector('meta[name=description]').content))
		assert.ok(text.length <= 98, text)
	for (const url of each(d => d.querySelector('meta[property="og:image"]').content))
		assert.ok(fs.existsSync(`dist${new URL(url).pathname}`), url)
})
test('색인을 막지 않고 본문, 출처, 측정 주가 첫 HTML에 있다', () => {
	assert.match(read('dist/robots.txt'), /Allow: \//)
	for (const {file, html, doc} of pages.filter(p => p.file !== '404.html')) {
		assert.ok(!/noindex/.test(html) && plain(doc.querySelector('main')).length > 300, file)
		assert.match(html, /<style>[\s\S]+@media \(min-width: 360px\)[\s\S]+<\/style>/, file)
		assert.ok(html.split('\n').indexOf('<body>') < 60, file)
		assert.ok(/출처: GenRank\.com/.test(html) && html.includes(WEEK) && cited(doc), file)
	}
})
test('안쪽 링크가 모두 열리고, GenRank.com 링크는 자료에 있는 질문, 브랜드, 카테고리다', () => {
	const known = {q: db.questions, e: db.entities, c: {[db.category]: 1}}
	const seen = new Set()
	for (const {file, doc} of pages)
		for (const a of doc.querySelectorAll('[href]')) {
			const href = decodeURIComponent(a.getAttribute('href')).split(/[?#]/)[0]
			const target = `dist${href.replace(/\/$/, '/index.html')}`
			if (href.startsWith('/')) assert.ok(fs.existsSync(target), `${file} ${href}`)
			const [, kind, slug] = href.match(GENRANK) || []
			if (kind) assert.ok(slug in known[kind], `${file} ${href}`)
			seen.add(kind)
		}
	for (const kind of 'qec') assert.ok(seen.has(kind))
})
test('흔한 꾸밈과 빈말, 열쇠가 없다', () => {
	const all = pages.map(p => p.html).join('')
	const own = all.replace(/<blockquote[\s\S]*?<\/blockquote>|“[^”]*”|[©®™]/g, '')
	assert.ok(!/AI 기반|한눈에|인사이트|스마트한 |\p{Extended_Pictographic}/u.test(own))
	assert.ok(!/linear-gradient/.test(read('src/style.css')) && !/Bearer |gr_\w{12}/.test(all))
})
test('첫 화면에 찾기, 고르기, 카메라, 상자와 다른 쪽으로 가는 길이 있다', () => {
	for (const s of ['#index li a[href^="/q/"]', '.ask-table th a[href^="/q/"]'])
		assert.equal(home.querySelectorAll(s).length, 6, s)
	for (const e of home.querySelectorAll('.opt')) assert.ok(e.querySelector('h3 a[href^="/b/"]'))
	const heading = plain(home.querySelector('#found h2'))
	assert.ok(heading.includes(N.dogSight ? `${N.dogSight}편` : '찾지 못했습니다'), heading)
})
test('자료를 보여 주는 구역과 줄마다 GenRank.com 링크와 측정 주가 있다', () => {
	for (const s of '.hero .weekly #found #week #colors #chew-test #box #index'.split(' ')) {
		const e = home.querySelector(s)
		assert.ok(cited(e) && plain(e).includes(WEEK), s)
	}
	const rows = '.picks li, .opt, .kinds li, .eye-table tbody tr, .ask-table tbody tr:not(.sum)'
	for (const e of home.querySelectorAll(rows)) assert.ok(cited(e), plain(e))
	const dated = /\d{4}\.\d\d\.\d\d 측정 주/
	for (const {file, doc} of pages)
		for (const e of doc.querySelectorAll('main > section, main > .wrap, main > .weekly, .hero'))
			if (/\d편/.test(plain(e))) assert.ok(cited(e) && dated.test(plain(e)), file + plain(e))
	const quotes = [...page('found/index.html').querySelectorAll('.rest li')]
	assert.ok(quotes.length > 20)
	for (const e of quotes) {
		assert.ok(dated.test(plain(e)) && e.querySelector('a[href*="/ko-kr/q/"]'), plain(e))
		if (/KONG|콩|Goughnuts|익스트림|Extreme/.test(plain(e.querySelector('blockquote'))))
			assert.ok(e.querySelector('a[href*="/ko-kr/e/"]'), plain(e))
	}
})
test('질문별 근거표의 합이 전체와 맞는다', () => {
	const row = tr => [...tr.querySelectorAll('td')].map(td => parseInt(td.textContent, 10))
	const add = list => list.map(row).reduce((a, b) => a.map((v, i) => v + b[i]))
	const lines = [...home.querySelectorAll('.ask-table tbody tr')]
	const at = lines.findIndex(tr => tr.classList.contains('sum'))
	assert.deepEqual(row(lines[at]), add(lines.slice(0, at)))
	assert.deepEqual(row(lines.at(-1)), add(lines.slice(at, -1)))
	assert.deepEqual(row(lines[at]).slice(0, 2), [N.dogs, N.dogSight])
	assert.deepEqual(row(lines.at(-1)), [N.all, N.sight, N.colored, N.grade, N.wear])
})
test('휴대폰 화면 사진과 정한 까닭이 /how/#phone에 있다', () => {
	const phone = page('how/index.html').querySelector('#phone')
	const shots = [...phone.querySelectorAll('img')].map(e => e.getAttribute('src'))
	assert.ok(shots.length >= 5 && shots.every(src => fs.existsSync(`dist${src}`)))
	for (const word of ['#f3edd2', '#25230f', '#174a96', '#6d632d', 'Jua', 'IBM Plex Sans KR'])
		assert.ok(plain(phone).includes(word), word)
})
test('달력 파일은 새 측정을 받은 뒤 월요일 아침 8시에 울린다', () => {
	const ics = read('dist/remind.ics')
	const [, y, m, d, h] = ics.match(/DTSTART:(\d{4})(\d\d)(\d\d)T(\d\d)0000Z/).map(Number)
	const seoul = new Date(Date.UTC(y, m - 1, d, h + 9))
	assert.deepEqual([seoul.getUTCDay(), seoul.getUTCHours()], [1, 8])
	assert.match(ics, /BEGIN:VALARM\r\n[\s\S]+TRIGGER:PT0S[\s\S]+END:VALARM/)
})
test('HTML을 짧은 줄로 나눠도 글은 그대로다', () => {
	const text = html => plain(new JSDOM(html).window.document.body).trim()
	const link = '<a href="/q/">질문 “<b>하나</b>”</a>,<span class="nb">2026.12.20 측정 주</span>'
	const html = `<body><p>${'개 눈 화면에서 잰 색 차이 '.repeat(20)}${link}</p></body>`
	assert.equal(text(format(html)), text(html))
	for (const {file, html} of pages)
		for (const line of html.split('\n')) assert.ok(line.length <= 108, `${file} ${line}`)
})

/* 저장소: 처음 온 사람이 끝까지 읽을 수 있는 크기로 둔다 */
const size = file => fs.statSync(file).size
const short = file =>
	read(file)
		.split('\n')
		.every(line => line.length <= 100)
test('코드는 18개 파일, 150,000바이트 안이고 한 파일은 17,500바이트를 넘지 않는다', () => {
	const tracked = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], {encoding: 'utf8'})
	const code = tracked.split('\n').filter(f => /\.(mjs|cjs|js|css)$/.test(f) && fs.existsSync(f))
	const total = code.reduce((sum, file) => sum + size(file), 0)
	assert.ok(code.length <= 18 && total <= 150000, `${code.length}개, ${total}바이트`)
	for (const file of code) {
		const most = file.startsWith('tests/') ? 14000 : 17500
		assert.ok(size(file) <= most && short(file), `${file} ${size(file)}`)
	}
})
test('README는 짧고, API 경로가 앞에 있고, 적힌 수가 자료와 같다', () => {
	const text = read('README.md')
	const at = text.indexOf('## 쓴 GenRank.com API v2 경로')
	assert.ok(text.length <= 4600 && size('README.md') <= 7000 && short('README.md'))
	assert.ok(at > 0 && at < 1200 && Buffer.byteLength(text.slice(0, at)) <= 2000)
	const until = text.match(/(\d{4}\.\d\d\.\d\d) 측정 주까지/)[1].replaceAll('.', '-')
	for (const n of Object.values(count(until))) assert.ok(text.includes(`${n}편`), `${n}편`)
	for (const [, file] of text.matchAll(/(?:\]\(|src=")((?:docs|src|data|tools)[^)"#]*)/g))
		assert.ok(fs.existsSync(file), file)
})
