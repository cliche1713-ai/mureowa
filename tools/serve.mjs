// npm start: dist/를 내 컴퓨터에서 본다
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'

const TYPES = {html: 'text/html', css: 'text/css', mjs: 'text/javascript', svg: 'image/svg+xml'}
export function serve(port = process.env.PORT || 4120) {
	const answer = (request, response) => {
		const {pathname} = new URL(request.url, 'http://x')
		let file = path.join('dist', path.normalize(decodeURIComponent(pathname)))
		if (fs.statSync(file, {throwIfNoEntry: false})?.isDirectory()) file += '/index.html'
		const ok = fs.existsSync(file)
		if (!ok) file = 'dist/404.html'
		const type = TYPES[file.split('.').pop()] || 'application/octet-stream'
		response.writeHead(ok ? 200 : 404, {'content-type': type}).end(fs.readFileSync(file))
	}
	const told = () => console.log(`http://127.0.0.1:${port}/`)
	http.createServer(answer).listen(port, '127.0.0.1', told)
}
