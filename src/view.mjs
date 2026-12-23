// 첫 HTML(tools/build.mjs)과 화면(src/app.mjs)이 함께 쓰는 조각
import { FLOORS, gap, level, dogHex } from './vision.mjs';
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const dots = (w) => w.replaceAll('-', '.');
const G = 'https://www.genrank.com/ko-kr';
export const gq = (s) => `${G}/q/${encodeURIComponent(s)}`, ge = (s) => `${G}/e/${encodeURIComponent(s)}`, gc = (k) => `${G}/c/${encodeURIComponent(k)}`;
export const josa = (w, open, closed) => { const c = w.trim().charCodeAt(w.trim().length - 1); return w + (c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? closed : open); };
export const CHEW = { puppy: '9개월이 안 된 강아지', mid: '보통으로 무는 개', hard: '세게 무는 개' };
export const secs = (ms) => `${(Math.max(100, ms) / 1000).toFixed(1)}초`;
/** 제조사 크기표에서 그 몸무게에 맞는 크기 */
export const sizeFor = (t, kg) => (kg > 0 && t.sizes ? (t.sizes.find(([max]) => kg <= max) || [])[1] || '' : '');
export const buyText = (t, c, kg) => [t.search.replace(/ (빨강|블루|검정|주황 파랑|Aqua Blue)$/, ''), c.id === 'orange-blue' ? '주황 파랑' : t.id === 'west-paw-hurley' ? c.why : c.name, sizeFor(t, kg)].filter(Boolean).join(' ');

/** 바닥 위 색 두 칸: 개 눈 근사와 사람 눈 */
export const pair = (colors, floor) => { const F = FLOORS[floor], k = (h) => { const n = [1, 3, 5].map((i) => Math.round(parseInt(h.slice(i, i + 2), 16) * (F.dim || 1))); return `#${n.map((v) => v.toString(16).padStart(2, '0')).join('')}`; }, dot = (f) => (colors.length > 1 ? `linear-gradient(115deg,${f(k(colors[0]))} 34%,${f(k(colors[1]))} 34% 66%,${f(k(colors[0]))} 66%)` : f(k(colors[0])));
  return `<span class="pair" role="img" aria-label="왼쪽은 개 눈 화면, 오른쪽은 사람 눈"><i style="background:${dogHex(F.color)}"><b style="background:${dot(dogHex)}"></b></i><i style="background:${F.color}"><b style="background:${dot((x) => x)}"></b></i></span>`; };

/** 색 목록. 이 바닥에서 개 눈 화면의 색 차이가 큰 것부터 */
export function rows(toys, { floor, chew = '', kg = 0, find = '', week }) {
  const q = find.trim().toLowerCase(), list = toys.filter((t) => !chew || t.chew.includes(chew)).flatMap((t) => t.colors.map((c) => ({ t, c, g: gap(c.hex, floor) }))).filter(({ t, c }) => !q || `${t.name} ${t.maker} ${t.search} ${c.name} ${c.why}`.toLowerCase().includes(q)).sort((a, b) => b.g.dog - a.g.dog);
  if (!list.length) return `<div class="note" data-state="empty"><strong>“${esc(find)}”에 맞는 장난감이 없습니다</strong><p>색을 확인한 장난감은 ${toys.length}종입니다. 가진 장난감이라면 <a href="#cam">카메라로 비춰 보세요</a>.</p></div>`;
  const li = ({ t, c, g }) => { const [w, n] = level(g.dog), size = sizeFor(t, kg); return `<li class="opt lv${n}">${pair(c.hex, floor)}<div class="opt-t"><h3><a href="/b/${t.id}/">${esc(t.name)}</a> ${esc(c.name)}</h3><p><strong>${w}</strong> <span class="nb">개 눈 화면 ${g.dog},</span> <span class="nb">사람 눈 ${g.human}</span></p><p class="src">${CHEW[t.chew[0]] && t.chew.length === 1 ? `${CHEW[t.chew[0]]}용. ` : ''}${size ? `이 몸무게는 ${size} 크기. ` : ''}<span class="nb">AI 답 ${t.count}편에 나옴.</span> <a href="${ge(t.genrank)}" rel="noopener">GenRank.com ${esc(t.maker)}</a> <a href="${esc(t.src)}" rel="noopener">${t.srcKind} 색 안내</a></p></div><div class="opt-b"><button type="button" class="btn sm" data-throw="${t.id}.${c.id}">던져 보기</button><button type="button" class="link" data-copy="${esc(buyText(t, c, kg))}">살 이름 복사</button><button type="button" class="link" data-box="${t.id}.${c.id}">상자에 넣기</button></div></li>`; }, cut = q || list.length < 8 ? list.length : 5;
  return `<ul class="opts">${list.slice(0, cut).map(li).join('')}</ul>${cut < list.length ? `<details class="rest"><summary>덜 튀는 색 ${list.length - cut}개 더 보기</summary><ul class="opts">${list.slice(cut).map(li).join('')}</ul></details>` : ''}`;
}
export const floorChips = (floor, name = 'floor') => `<div class="chips" role="radiogroup" aria-label="바닥">${Object.entries(FLOORS).map(([k, f]) => `<label><input type="radio" name="${name}" value="${k}"${k === floor ? ' checked' : ''}><span>${f.name}</span></label>`).join('')}</div>`;

/** 찾은 뒤에 나오는 말. 숫자는 이 판에서 잰 것과 vision.mjs 계산뿐이다 */
export function verdict({ t, c, floor, how, ms, first }) {
  const g = gap(c.hex, floor), [w, n] = level(g.dog), label = `${t.name} ${c.name}`;
  if (how === 'peek') return { big: n ? `${label}, 거기 있었습니다` : `${josa(c.name, '가', '이')} 코앞에 있었습니다`, sub: `사람 눈으로는 바닥과 색 차이가 ${g.human}인데, 개 눈 화면에서는 ${g.dog}입니다.` };
  return { big: `${secs(ms)} 만에 물었습니다`, sub: first ? `${josa(first.name, '는', '은')} ${first.ms ? `${secs(first.ms)}` : '사람 눈을 빌려 찾았고'}, ${josa(c.name, '는', '은')} ${secs(ms)}. 자리는 같고 색만 바꿨습니다.` : `${label}, ${w}. 개 눈 화면의 색 차이 ${g.dog}, 사람 눈 ${g.human}.` };
}
export const quoteHtml = (t) => (t.quote ? `<blockquote>“${esc(t.quote.text)}”</blockquote><p class="src">${esc(t.quote.by)}, ${dots(t.quote.week)} 측정 주. 출처: GenRank.com <a href="${gq(t.quote.q)}" rel="noopener">질문 “${esc(t.quote.qText)}”</a></p>` : `<p class="src">출처: GenRank.com <a href="${ge(t.genrank)}" rel="noopener">${esc(t.maker)}</a></p>`);
