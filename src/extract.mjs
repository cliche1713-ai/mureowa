// GenRank.com 답변 원문에서 색 문장을 뽑아, 그 색이 누구에게 하는 말인지 나눈다. 새로 짓는 문장은 없다.
// 색을 부르는 말과 나누는 규칙은 data/color_rules.json에 있다.
import fs from 'node:fs'

const {color, kinds} = JSON.parse(fs.readFileSync('data/color_rules.json', 'utf8'))
const COLOR = new RegExp(color.join('|'), 'i')
const RULES = Object.entries(kinds).map(([kind, {rule}]) => [kind, new RegExp(rule.join(''), 'i')])
export const KINDS = Object.fromEntries(Object.entries(kinds).map(([k, {label}]) => [k, label]))

const clean = text =>
	text
		.replace(/\(?https?:\/\/[^\s)\]]+\)?/g, '')
		.split(/\n\s*\[1\]\s*\[/)[0]
		.replace(/\\/g, '')
		.replace(/\*\*|^#+\s*|\[\d+(?:,\s*\d+)*\]/gm, '')
const sentences = text =>
	text.split(/\n|(?<=[.!?])\s/).map(raw =>
		raw
			.replace(/^[\s\-*•>|]+|[\s|]+$/g, '')
			.replace(/\s+/g, ' ')
			.replace(/\s*\(\[[^\]]*\]\)|\s\d(?=\s*(?:$|\.$))/g, '')
			.trim()
	)
export function colorSentences(text) {
	const plain = clean(text)
	const out = sentences(plain)
		.filter(s => s.length > 5 && COLOR.test(s))
		.map(s => ({
			kind: RULES.find(([, rule]) => rule.test(s))[0],
			quote: s.length > 170 ? `${s.slice(0, 168)}…` : s
		}))
	if (out.some(c => c.kind === 'dogsight')) return out
	// 줄이 바뀌어 갈라진 문장은 이어서 한 번 더 본다
	const [[kind, dogsight]] = RULES
	const joined = sentences(plain.replace(/\s*\n(?![\s]*[-*•|#\d])\s*/g, ' '))
	const split = joined.filter(s => s.length > 8 && dogsight.test(s))
	return [...out, ...split.map(s => ({kind, quote: s.slice(0, 170)}))]
}
export const sayAbout = (text, toy) =>
	sentences(clean(text))
		.filter(s => s.length > 18 && s.length < 170)
		.find(s => toy.test(s) && /[가-힣]{2,}(?:다|요|함|임)\.?$/.test(s)) || null
