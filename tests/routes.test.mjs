// npm run build 뒤에 돌린다. 만든 주소가 빠지지 않는지, 공유 그림과 첫 화면의 말이 정직한지 본다.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import {JSDOM} from 'jsdom'
import {NOTICE} from '../src/app.mjs'
import {ROUTES, brand} from '../src/pages.mjs'
import {oneOf} from '../src/render.mjs'
import {readDare} from '../src/share.mjs'
import {brands, db, now, toysOf} from '../src/site.mjs'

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
test('첫 HTML은 가볍고, README의 링크가 살아 있고, 안 될 때의 안내 네 가지를 열어 볼 수 있다', () => {
	assert.ok(fs.statSync('dist/index.html').size <= 34000)
	for (const [, file] of read('README.md').matchAll(/(?:\]\(|src=")((?:web|src|[A-Z_]+\.md)[^)"]*)/g))
		assert.ok(fs.existsSync(file), file)
	const how = read('dist/how/index.html')
	for (const kind of ['empty', 'slow', 'api', 'nocam'])
		assert.ok(NOTICE[kind] && how.includes(`/?demo=${kind}`), kind)
	assert.match(NOTICE.api('2026.12.27').join(), /GenRank\.com.*2026\.12\.27/)
})
