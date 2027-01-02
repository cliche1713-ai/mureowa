// 저장한 자료 읽기, AI 답을 문장으로 나누기, 색을 말한 문장을 까닭으로 가르기
import fs from 'node:fs'

export const read = file => JSON.parse(fs.readFileSync(`web/data/${file}.json`, 'utf8'))
export const uniq = list => [...new Set(list)]
export const re = rule => new RegExp(rule, 'i')
const {color, words, kinds, tidy} = read('color_rules')
const scrub = (text, rules) =>
	rules.reduce((out, [rule, to = '']) => out.replace(new RegExp(rule, 'gm'), to), text)
const clean = s => scrub(scrub(s, tidy.links).split(/\n\s*\[1\]\s*\[/)[0], tidy.marks)
const sentences = text => text.split(/\n|(?<=[.!?])\s/).map(s => scrub(s, tidy.line).trim())
/** 장난감 이름이 든 짧은 한국어 문장 하나 */
export const sayAbout = (text, toy) => sentences(clean(text)).find(s =>
	s.length > 18 && s.length < 170 && toy.test(s) && /[가-힣]{2,}[다요함임]\.?$/.test(s))

/* 색을 말한 문장만 뽑아, 색을 왜 말했는지로 나눈다. 규칙은 web/data/color_rules.json, 뜻은 src/api.mjs의 4절 */
const COLOR = re(color.join('|'))
const spell = s => s.replace(/<([A-Z]+)>/g, (_, name) => spell(words[name])) // <DOG> → 강아지|…
const RULES = Object.entries(kinds).map(([kind, {rule}]) => [kind, re(spell(rule.join('')))])
const [NAMED, NEXT] = ['<COL>', '<NEXT>'].map(name => re(spell(name)))
export function colorSentences(text) {
	const plain = clean(text)
	const out = sentences(plain).filter(s => s.length > 5 && COLOR.test(s)).map(s => ({
		kind: RULES.find(([, rule]) => rule.test(s))[0],
		quote: s.length > 170 ? `${s.slice(0, 168)}…` : s
	}))
	if (out.some(c => c.kind === 'dogsight')) return out
	const [[kind, dogsight]] = RULES
	const joined = sentences(plain.replace(/\s*\n(?![\s]*[-*•|#\d])\s*/g, ' '))
	/* “노란색입니다. 강아지도 쉽게 구별해요.”처럼 두 문장에 나눠 말한 것 */
	const pairs = joined.flatMap((s, i) =>
		NAMED.test(s) && NEXT.test(joined[i + 1]) ? `${s} ${joined[i + 1]}` : [])
	const split = [...joined.filter(s => s.length > 8 && dogsight.test(s)), ...pairs]
	return [...out, ...split.map(s => ({kind, quote: s.slice(0, 170)}))]
}
