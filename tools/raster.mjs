// 공유 그림을 굽는 도구: 픽셀을 PNG로, 붓질 목록을 SVG로
import fs from 'node:fs'
import zlib from 'node:zlib'
import {Resvg} from '@resvg/resvg-js'
import {FLOORS, dogPixels, gap} from '../src/cam.mjs'
import {dots, esc} from '../src/links.mjs'
import {sculpt} from '../src/render.mjs'
import {cover, meadow} from '../src/scene.mjs'
import {LEAD, hash, week} from '../src/site.mjs'

/** RGBA 픽셀을 data: 주소의 PNG로 */
function png(width, height, data) {
	const chunk = (type, body) => {
		const [head, tail, text] = [Buffer.alloc(4), Buffer.alloc(4),
			Buffer.concat([Buffer.from(type), body])]
		head.writeUInt32BE(body.length)
		tail.writeUInt32BE(zlib.crc32(text))
		return Buffer.concat([head, text, tail])
	}
	const [size, rows] = [Buffer.alloc(13), Buffer.alloc((width * 4 + 1) * height)]
	size.writeUInt32BE(width)
	size.writeUInt32BE(height, 4)
	size.set([8, 6], 8)
	for (let y = 0; y < height; y++)
		rows.set(data.subarray(y * width * 4, (y + 1) * width * 4), y * (width * 4 + 1) + 1)
	const sign = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
	const parts = [chunk('IHDR', size), chunk('IDAT', zlib.deflateSync(rows)),
		chunk('IEND', Buffer.alloc(0))]
	return `data:image/png;base64,${Buffer.concat([sign, ...parts]).toString('base64')}`
}
const fontFiles = ['Jua', 'LawnKorSansKR'].map(name => `web/assets/fonts/${name}-Regular.ttf`)
const render = svg => new Resvg(svg, {font: {fontFiles, loadSystemFonts: false}}).render()
const image = (href, x, y, w, h) => `<image href="${href}" x="${x}" y="${y}" width="${w}" height="${
	h}"/>`
/** src/scene.mjs의 meadow(), cover()가 만든 [선, 색] 목록 */
const strokes = list => list.map(([d, fill], i) => Array.isArray(fill)
	? `<linearGradient id="g${i}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${fill[2]}" y2="${
		fill[3]}">
<stop stop-color="${fill[0]}"/><stop offset="1" stop-color="${
	fill[1]}"/></linearGradient><path d="${d}" fill="url(#g${i})"/>`
	: `<path d="${d}" fill="${fill}"/>`).join('')

/* 공유 그림 og/<쪽>.png: 잔디밭과 같은 붓으로, 왼쪽은 개 눈, 오른쪽은 사람 눈 */
const [W, H, grounds] = [598, 430, {}]
/** noColor는 색을 확인하지 못한 이름: 장난감과 ΔE 없이 풀밭과 나온 편수(count)만 그린다 */
export function drawOg({t = LEAD.t, c = LEAD.c, floor = 'lawn', line, noColor, count}) {
	const {dog, human} = gap(c, floor)
	const cached = `node_modules/.cache/og/${hash(
		[sculpt, meadow, cover, drawOg, t.shape, c.hex, floor, line, week, noColor, count].join())}.png`
	if (fs.existsSync(cached)) return fs.readFileSync(cached)
	const svg = body => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${
		body}</svg>`
	const shot = body => {
		const {pixels} = render(svg(body))
		return new Uint8ClampedArray(pixels)
	}
	const ground = (grounds[floor] ||= png(W, H, shot(strokes(meadow(W, H, floor)))))
	const [r, x, y] = [104, 300, 268]
	const {size, data} = sculpt({shape: t.shape, colors: c.hex, core: t.core}, r)
	const dim = FLOORS[floor].dim || 1
	for (let k = 0; k < data.length; k++) if (k % 4 < 3) data[k] *= dim
	const toy = noColor ? '' : image(png(size, size, data), x - size / 2, y - size / 2, size, size)
		+ strokes(cover(x, y + r * 0.72, r, floor))
	const scene = shot(image(ground, 0, 0, W, H) + toy)
	const eyes = [png(W, H, dogPixels(scene.slice())), png(W, H, scene)]
	/* Jua에는 Δ가 없어 삼각형을 직접 그린다 */
	const label = (left, name, n, wide) => `<rect x="${left}" y="26" width="${
		wide + (noColor ? 36 : 134)}" height="58" fill="#25230f"/>
<g font-size="34" fill="#fbf8ea"><text x="${left + 20}" y="67">${name}</text>${noColor ? '' : `<path
d="M${left + wide + 14} 66l10-24 10 24z"
fill="none" stroke="#fbf8ea" stroke-width="3.6"/><text x="${left + wide + 38}" y="67">E ${
	n}</text>`}</g>`
	const note = noColor ? `<rect y="346" width="1200" height="84" fill="#25230f"/><text x="48"
y="400" font-size="36" fill="#fbf8ea">${count} · 색 미확인, 우리 집 바닥에서 카메라로 비춰 보기</text>` : ''
	/* 긴 제목은 글자를 줄여 한 줄에 */
	const wide = [...line].reduce((sum, c) => sum + (
		c === ' ' ? 0.32 : /[가-힣]/.test(c) ? 0.92 : 0.58), 0)
	const size1 = Math.min(66, Math.floor(1100 / wide))
	const out = render(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"
font-family="Jua">
<rect width="1200" height="630" fill="#f3edd2"/>${image(eyes[0], 0, 0, W, H)}${
		image(eyes[1], 602, 0, W, H)}
${label(26, '개 눈 근사', dog, 168)}${label(628, '사람 눈', human, 138)}${note}
<text x="48" y="526" font-size="${size1}" fill="#25230f">${esc(line)}</text>
<text x="48" y="588" font-size="28" fill="#5a5534"
font-family="Lawn Kor Sans KR">물어 와!  출처: GenRank.com
${dots(week)} 측정 주</text></svg>`).asPng()
	fs.mkdirSync('node_modules/.cache/og', {recursive: true})
	fs.writeFileSync(cached, out)
	return out
}
