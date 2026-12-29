// 공유 그림을 굽는 도구: 픽셀을 PNG로, 붓질 목록을 SVG로
import zlib from 'node:zlib'
import {Resvg} from '@resvg/resvg-js'

/** RGBA 픽셀을 data: 주소의 PNG로 */
export function png(width, height, data) {
	const chunk = (type, body) => {
		const [head, tail, text] = [Buffer.alloc(4), Buffer.alloc(4), Buffer.concat([Buffer.from(type), body])]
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
	const parts = [chunk('IHDR', size), chunk('IDAT', zlib.deflateSync(rows)), chunk('IEND', Buffer.alloc(0))]
	return `data:image/png;base64,${Buffer.concat([sign, ...parts]).toString('base64')}`
}
const fontFiles = ['Jua', 'LawnKorSansKR'].map(name => `assets/fonts/${name}-Regular.ttf`)
export const render = svg => new Resvg(svg, {font: {fontFiles, loadSystemFonts: false}}).render()
export const image = (href, x, y, w, h) => `<image href="${href}" x="${x}" y="${y}" width="${w}" height="${h}"/>`
/** src/canvas.mjs의 meadow(), cover()가 만든 [선, 색] 목록 */
export const strokes = list => list.map(([d, fill], i) => Array.isArray(fill)
	? `<linearGradient id="g${i}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${fill[2]}" y2="${fill[3]}">
<stop stop-color="${fill[0]}"/><stop offset="1" stop-color="${fill[1]}"/></linearGradient><path d="${d}" fill="url(#g${i})"/>`
	: `<path d="${d}" fill="${fill}"/>`).join('')
