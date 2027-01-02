// 첫 HTML에 넣는 스타일이 src의 두 CSS와 같은 규칙인지 본다
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import {JSDOM} from 'jsdom'
import {STYLE, squeeze} from '../src/shell.mjs'

const read = file => fs.readFileSync(file, 'utf8')
/* 빈칸을 줄인 스타일이 원본과 같은 규칙인지: 선택자, 속성, 값, 순서를 하나씩 견준다 */
const rulesOf = css => {
	const {document} = new JSDOM(`<style>${css}</style>`).window
	const tidy = s => s.replace(/("[^"]*"|calc\([^)]*\)+)|\s*([,>+~/:])\s*|\s+/g, (all, keep, mark) => keep || mark || ' ')
	const flat = list => [...list].flatMap(rule => rule.media
		? [`@${tidy(rule.media.mediaText)}`, ...flat(rule.cssRules)]
		: [`${tidy(rule.selectorText || '@font-face')}{${[...rule.style].map(name =>
			`${name}:${tidy(rule.style.getPropertyValue(name))}${rule.style.getPropertyPriority(name)}`).join(';')}}`])
	return flat(document.styleSheets[0].cssRules)
}
test('첫 HTML의 스타일은 빈칸만 줄었고, calc()와 따옴표 안의 빈칸은 남아 있다', () => {
	const source = read('src/design.css') + read('src/sections.css')
	const [before, after] = [source, squeeze(source)].map(rulesOf)
	assert.ok(before.length > 150, before.length)
	assert.deepEqual(after, before)
	assert.ok(squeeze(source).length < source.length * 0.85)
	for (const kept of ['calc(100svh - 340px)', 'calc(-1 * var(--side))', 'content:"개 눈 설명"',
		'"head head" auto "yard say" auto "walk cam" 1fr', '"Apple SD Gothic Neo"'])
		assert.ok(STYLE.includes(kept), kept)
	assert.equal(squeeze('a { width: calc(1px + (2px + 3px)); margin: 0 }'), 'a{width:calc(1px + (2px + 3px));margin:0}')
	assert.equal(squeeze('.a :checked + b { content: "a: b" }'), '.a :checked+b{content:"a: b"}')
})
