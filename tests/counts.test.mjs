// 쪽마다 적은 편수의 기준과, 첫 HTML에 적힌 색의 순위
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import {JSDOM} from 'jsdom'
import {ranked} from '../src/cam.mjs'
import {introHtml} from '../src/links.mjs'
import {brands, db, now, sameMaker} from '../src/site.mjs'

const read = file => fs.readFileSync(file, 'utf8')
const count = test => db.answers.filter(test).length

test('브랜드의 두 편수는 세는 기준을 함께 적고, 이름으로 뽑힌 답은 제품까지 합친 답 안에 든다', () => {
	const text = html => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ')
	const page = url => text(read(`dist${url}index.html`))
	for (const t of now.toys) {
		const n = count(a => a.brands.includes(t.maker))
		assert.ok(page(`/b/${t.id}/`).includes(`제품까지 합쳐 ${t.maker} 브랜드가 나온 답은 ${n}편`), t.id)
		if (!now.lead.startsWith(`${t.id}.`))
			assert.ok(text(introHtml({t, c: t.colors[0]}, now))
				.includes(`제품까지 합쳐 ${t.maker} 브랜드가 나온 답은 ${n}편입니다`), t.id)
	}
	const kin = brands.filter(b => sameMaker(b.name).length)
	assert.ok(now.toys.every(t => kin.some(b => b.url === t.brandUrl)))
	for (const b of kin) {
		const [{maker}] = sameMaker(b.name)
		const own = db.answers.filter(a => a.names.includes(b.slug))
		const n = count(a => a.brands.includes(maker))
		assert.ok(own.every(a => a.brands.includes(maker)), b.slug)
		assert.match(page(b.url), new RegExp(`제품 이름까지 합쳐 ${maker}[이가] 나온 답은 ${n}편이고, 그중 ` +
			`GenRank\\.com이 이 이름으로 뽑은 답은 ${own.length}편입니다`), b.slug)
	}
	const other = brands.find(b => !sameMaker(b.name).length)
	assert.ok(!page(other.url).includes('제품 이름까지 합쳐'))
})
test('첫 HTML의 목록에는 모든 색이 개 눈에 튀는 차례로 있다', () => {
	for (const [url, floor] of [['/', 'lawn'], ['/c/products-pets-toys/', 'lawn'], ['/floor/wood/', 'wood']]) {
		const list = new JSDOM(read(`dist${url}index.html`)).window.document.querySelector('#list')
		const said = list.textContent.replace(/\s+/g, ' ')
		const want = ranked(now.toys, floor)
		const at = want.map((o, i) => said.indexOf(i ? `${o.t.name} ${o.c.name} ${o.dog}` : `${o.t.name} ${o.c.name}`))
		assert.ok(at.every((v, i) => v >= 0 && (!i || v > at[i - 1])), `${url} ${at}`)
	}
})
