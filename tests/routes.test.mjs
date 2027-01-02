// npm run build 뒤에 돌린다. 만든 주소가 빠지지 않는지, 공유 그림과 첫 화면의 말이 정직한지 본다.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import {JSDOM} from 'jsdom'
import {NOTICE} from '../src/app.mjs'
import {look} from '../src/cam.mjs'
import {introHtml} from '../src/links.mjs'
import {ROUTES, brand} from '../src/pages.mjs'
import {oneOf, punch} from '../src/render.mjs'
import {readDare} from '../src/share.mjs'
import {brands, db, now, toysOf} from '../src/site.mjs'
import {trail} from '../tools/build.mjs'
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
test('어느 장난감이 첫 화면에 와도 숨은 것의 질문, 장난감, 브랜드, 카테고리 쪽이 모두 열린다', () => {
	const urls = new Set(ROUTES.map(r => r.url))
	const inside = html => [...html.matchAll(/href="(\/[^"]*)"/g)].map(m => m[1])
	for (const t of now.toys) {
		const list = inside(introHtml({t, c: t.colors[0]}, now))
		assert.deepEqual(list, [`/q/${t.ask.slug}/`, `/b/${t.id}/`, t.brandUrl, '/c/products-pets-toys/'])
		for (const url of list) assert.ok(urls.has(url), `${t.id} ${url}`)
		assert.ok(brands.some(b => b.url === t.brandUrl && (b.slug === t.genrank || b.name === t.maker)), t.brandUrl)
	}
	const [lead] = now.lead.split('.')
	const say = new JSDOM(read('dist/index.html')).window.document.querySelector('#say').innerHTML
	assert.deepEqual(inside(say)[1], `/b/${lead}/`)
})
test('찾은 뒤의 까닭 링크는 /found/의 그 자리로 가고, 편수와 제조사 원문이 거기 있다', () => {
	const {document} = new JSDOM(read('dist/found/index.html')).window
	const html = punch({t: now.toys[0]}, now)
	const links = [...html.matchAll(/href="\/found\/#(\w+)">([^<]+)/g)]
	assert.deepEqual(links.map(m => m[1]), ['grade', 'wear', 'makers'])
	for (const [, id, text] of links) {
		const part = document.getElementById(id)
		const [n] = text.match(/\d+편/) || []
		assert.ok(part && (!n || part.querySelector('h2').textContent.includes(n)), `${id} ${text}`)
	}
	const makers = document.querySelector('#makers')
	assert.equal(makers.querySelectorAll('blockquote[lang=en]').length, 2)
	for (const [kind, maker] of [['grade', 'KONG'], ['wear', 'Goughnuts']]) {
		const same = db.answers.filter(a => db.questions[a.q].dogOnly && a.colors.some(c => c.kind === kind))
		const n = same.filter(a => a.brands.includes(maker)).length
		assert.ok(makers.textContent.includes(`색을 말한 답 ${same.length}편 중 ${n}편에 ${maker} 브랜드`), kind)
	}
})
test('README의 예시 주소는 가장 잦은 장난감의 브랜드를 따라간다', () => {
	const rowsOf = t => [...trail(look({t, c: t.colors[0]}, 'lawn')).matchAll(/^\| \[`([^`]+)`\].*\| (.+) \|$/gm)]
	for (const t of now.toys) {
		const rows = rowsOf(t)
		assert.deepEqual(rows.map(m => m[1]), [`/q/${t.ask.slug}/`, `/b/${t.id}/`, '/floor/wood/', t.brandUrl])
		for (const [, url, title] of rows) assert.equal(ROUTES.find(r => r.url === url).title, title)
	}
	const last = id => rowsOf(now.toys.find(t => t.id === id)).at(-1)[1]
	assert.deepEqual(['kong-extreme', 'goughnuts-ring', 'chuckit-ultra-ball'].map(last), ['/b/kong/', '/b/goughnuts/', '/b/chuckit/'])
})
test('색 계산과 카메라는 화면 도구만 부르고, 모듈끼리 돌려 부르지 않으며, 브라우저 모듈이 빠짐없이 나간다', () => {
	const calls = name => [...read(`src/${name}`).matchAll(/from '\.\/([\w.]+)'/g)].map(m => m[1])
	assert.deepEqual(calls('cam.mjs'), ['screen.mjs'])
	const walk = (name, path = []) => {
		assert.ok(!path.includes(name), [...path, name].join(' → '))
		for (const next of calls(name)) walk(next, [...path, name])
	}
	for (const name of fs.readdirSync('src').filter(f => f.endsWith('.mjs'))) walk(name)
	const [, dir] = read('dist/index.html').match(/src="\/(js\/\w+)\/app\.mjs"/)
	const sent = new Set(fs.readdirSync(`dist/${dir}`))
	const need = (name, seen = new Set()) => {
		if (!seen.has(name)) calls(name).forEach(next => need(next, seen.add(name)))
		return seen.add(name)
	}
	assert.deepEqual([...need('app.mjs')].sort(), [...sent].sort())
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
