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
export const KG = [1, 90], kgOk = (kg) => kg >= KG[0] && kg <= KG[1];
export const sizeFor = (t, kg) => (kgOk(kg) && t.sizes ? (t.sizes.find(([max]) => kg <= max) || [])[1] || '' : '');
export const buyText = (t, c, kg) => [t.search.replace(/ (빨강|블루|검정|주황 파랑|Aqua Blue)$/, ''), c.id === 'orange-blue' ? '주황 파랑' : t.id === 'west-paw-hurley' ? c.why : c.name, sizeFor(t, kg)].filter(Boolean).join(' ');

/** 바닥 위 색 두 칸: 개 눈 근사와 사람 눈 */
export const pair = (colors, floor) => { const F = FLOORS[floor], k = (h) => { const n = [1, 3, 5].map((i) => Math.round(parseInt(h.slice(i, i + 2), 16) * (F.dim || 1))); return `#${n.map((v) => v.toString(16).padStart(2, '0')).join('')}`; }, dot = (f) => (colors.length > 1 ? `linear-gradient(115deg,${f(k(colors[0]))} 34%,${f(k(colors[1]))} 34% 66%,${f(k(colors[0]))} 66%)` : f(k(colors[0])));
  return `<span class="pair" role="img" aria-label="왼쪽은 개 눈 화면, 오른쪽은 사람 눈"><i style="background:${dogHex(F.color)}"><b style="background:${dot(dogHex)}"></b></i><i style="background:${F.color}"><b style="background:${dot((x) => x)}"></b></i></span>`; };

/** 색 목록. 이 바닥에서 개 눈 화면의 색 차이가 큰 것부터 */
export function rows(toys, { floor, chew = '', kg = 0, find = '', week }) {
  const q = find.trim().toLowerCase(), list = toys.filter((t) => !chew || t.chew.includes(chew)).flatMap((t) => t.colors.map((c) => ({ t, c, g: gap(c.hex, floor) }))).filter(({ t, c }) => !q || `${t.name} ${t.maker} ${t.search} ${c.name} ${c.why}`.toLowerCase().includes(q)).sort((a, b) => b.g.dog - a.g.dog);
  if (!list.length) return `<div class="note" data-state="empty"><strong>“${esc(find)}”에 맞는 장난감이 없습니다</strong><p>색을 확인한 장난감은 ${toys.length}종입니다. 가진 장난감이라면 <a href="/#cam">카메라로 비춰 보세요</a>.</p></div>`;
  const li = ({ t, c, g }) => { const [w, n] = level(g.dog), size = sizeFor(t, kg); return `<li class="opt lv${n}">${pair(c.hex, floor)}<div class="opt-t"><h3><a href="/b/${t.id}/">${esc(t.name)}</a> ${esc(c.name)}</h3><p><strong>${w}</strong> <span class="nb">개 눈 화면 ${g.dog},</span> <span class="nb">사람 눈 ${g.human}</span>${c.hex.length > 1 ? `. <span class="nb">파란 줄 기준이고</span> <span class="nb">주황 바탕은 ${gap([c.hex[0]], floor).dog}</span>` : ''}</p><p class="src">${CHEW[t.chew[0]] && t.chew.length === 1 ? `${CHEW[t.chew[0]]}용. ` : ''}${t.use === '던지기' ? '던지기용. ' : ''}${size ? `이 몸무게는 ${size} 크기. ` : ''}<span class="nb">AI 답변 ${t.count}편에 등장.</span> <a href="${t.quote ? gq(t.quote.q) : ge(t.genrank)}" rel="noopener">GenRank.com 질문</a> <a href="${ge(t.genrank)}" rel="noopener">${esc(t.maker)}</a> <a href="${esc(t.src)}" rel="noopener">${t.srcKind} 색 안내</a></p></div><div class="opt-b"><button type="button" class="btn sm" data-throw="${t.id}.${c.id}" aria-label="${esc(`${t.name} ${c.name}`)} 던져 보기">던져 보기</button><button type="button" class="link" data-copy="${esc(buyText(t, c, kg))}" aria-label="${esc(`${t.name} ${c.name}`)} 구매 검색어 복사">구매 검색어 복사</button><button type="button" class="link" data-box="${t.id}.${c.id}" aria-label="${esc(`${t.name} ${c.name}`)} 상자에 넣기">상자에 넣기</button></div></li>`; }, cut = q || list.length < 8 ? list.length : 5;
  return `<ul class="opts">${list.slice(0, cut).map(li).join('')}</ul>${cut < list.length ? `<details class="rest"><summary>덜 튀는 색 ${list.length - cut}개 더 보기</summary><ul class="opts">${list.slice(cut).map(li).join('')}</ul></details>` : ''}`;
}
/** 이번 주 AI가 한 말. 고르면 그 장난감이 떨어진다 */
export const pickHtml = (p, i, t) => `<li><blockquote>“${esc(p.text)}”</blockquote><p class="src">${esc(p.by)}, ${dots(p.week)} 측정 주. 출처: GenRank.com <a href="${gq(p.q)}" rel="noopener">질문 “${esc(p.qText)}”</a></p><p class="told">${p.told ? `말한 색: <strong>${esc(p.told)}</strong>` : '색은 말하지 않았습니다'}</p><button type="button" class="btn sm" data-pick="${i}">${esc(t.name)} 던지기</button></li>`;
export const floorChips = (floor, name = 'floor') => `<div class="chips" role="radiogroup" aria-label="바닥">${Object.entries(FLOORS).map(([k, f]) => `<label><input type="radio" name="${name}" value="${k}"${k === floor ? ' checked' : ''}><span>${f.name}</span></label>`).join('')}</div>`;

/** 찾은 뒤에 나오는 말. 숫자는 이 판에서 잰 것과 vision.mjs 계산뿐이다 */
export function verdict({ t, c, floor, how, ms, first }) {
  const g = gap(c.hex, floor), [w, n] = level(g.dog), label = `${t.name} ${c.name}`;
  if (how === 'peek') return { big: n ? `${label}, 거기 있었습니다` : `${josa(c.name, '가', '이')} 코앞에 있었습니다`, sub: `사람 눈으로는 바닥과 색 차이가 ${g.human}인데, 개 눈 화면에서는 ${g.dog}입니다.` };
  return { big: `${secs(ms)} 만에 물었습니다`, sub: first ? `같은 자리에 던진 ${esc(label)}입니다. ${josa(first.name, '는', '은')} ${first.ms ? `${secs(first.ms)}` : '사람 눈을 빌려 찾았습니다'}${first.ms ? '였습니다' : ''}. 이번에는 자리를 알고 찾았으니, 시간보다 색이 남아 있는지를 보세요.` : `${label}, ${w}. 개 눈 화면의 색 차이 ${g.dog}, 사람 눈 ${g.human}.` };
}
/** 무는 힘이 맞는 것만 놓고 셋을 고른다: 답변에 가장 많이 나온 제품, 색이 가장 남는 씹는 장난감, 색이 가장 남는 던지는 장난감 */
export function better(toys, chew, floor) {
  const all = toys.filter((t) => t.chew.includes(chew)).flatMap((t) => t.colors.map((c) => ({ t, c, d: gap(c.hex, floor).dog }))).sort((a, b) => b.d - a.d), chewy = all.filter((o) => o.t.use === '씹기'), most = [...chewy].sort((a, b) => b.t.count - a.t.count || a.d - b.d)[0];
  return { most, own: chewy.find((o) => o.t === most.t), best: chewy[0], fetch: all.find((o) => o.t.use === '던지기') || null };
}
const FIT = { puppy: '9개월 미만', mid: '보통', hard: '세게' };
export const fitAsk = (on = '') => `<p style="margin-top:16px"><strong>우리 개는 얼마나 세게 무나요</strong></p><div class="go fit">${Object.entries(FIT).map(([k, n]) => `<button type="button" class="btn${on && on !== k ? ' line' : ''}" data-fit="${k}"${on ? ` aria-pressed="${on === k}"` : ''}>${n}</button>`).join('')}</div>`;
/** 처음 본 제품을 사도 되는지부터 답한다. 두고 씹게 할지, 던지고 찾게 할지에 따라 답이 다르다 */
export const betterHtml = (toys, chew, floor, kg, week) => {
  const { most, own, best, fetch } = better(toys, chew, floor), at = FLOORS[floor].at, one = most.t.colors.length === 1, low = (o) => o.d < 50, pick = fetch && fetch.d > best.d ? fetch : best;
  const row = (l, o, more) => `<tr><th scope="row">${l}</th><td>${pair(o.c.hex, floor)}</td><td>${esc(o.t.name)} ${esc(o.c.name)}<br><strong>${level(o.d)[0]} ${o.d}</strong><br><span class="src">${more} <a href="${ge(o.t.genrank)}" rel="noopener">GenRank.com</a> <a href="${esc(o.t.src)}" rel="noopener">${o.t.srcKind}</a></span></td></tr>`, seen = (o) => `제품 언급 ${o.t.count}편.`;
  const answer = !low(own) ? `${esc(most.t.name)}, ${esc(own.c.name)}으로 사면 됩니다`.replace(`${esc(own.c.name)}으로`, `${esc(josa(own.c.name, '로', '으로'))}`) : `${esc(most.t.name)}, 두고 씹게 할 거면 그대로 사도 됩니다`;
  const why = !low(own) ? `같은 제품이라도 ${esc(josa(most.c.name, '는', '은'))} ${at} ${most.d}, ${esc(josa(own.c.name, '는', '은'))} ${own.d}입니다.` : `${one ? `제조사 색이 ${esc(own.c.name)} 하나뿐이고 ` : ''}${at} 색 차이가 ${own.d}입니다. 던지고 찾게 할 거면 색이 남는 것을 고르세요.`;
  return `${fitAsk(chew)}<p class="big" tabindex="-1" data-answer>${answer}</p><p>${why}</p><table class="vs"><tbody>${row('많이 나온 제품', low(own) ? own : most, seen(most))}${best.t !== most.t || best.c !== most.c ? row('색이 남는 씹는 장난감', best, seen(best)) : ''}${fetch ? row('던지고 찾을 때', fetch, seen(fetch)) : ''}</tbody></table><p class="src">언급은 ${dots(week)} 측정 주까지 제품 이름이 나온 답변 수이고, 그 색을 권한 수가 아닙니다. 색 견주기는 모의 화면에서 우리가 계산했습니다.${best.t.chewBy === '우리' ? ` ${esc(best.t.name)}의 씹는 힘은 판매처 설명과 AI 답변을 참고해 우리가 나눴습니다.` : ''}</p>${pick.t.note ? `<p class="src">${esc(pick.t.note)}</p>` : ''}<div class="go"><button type="button" class="btn" data-copy="${esc(buyText(pick.t, pick.c, kg))}">${esc(pick.t.name)} 검색어 복사</button><button type="button" class="btn line" data-throw="${pick.t.id}.${pick.c.id}">던져 보기</button><button type="button" class="link" data-box="${pick.t.id}.${pick.c.id}">상자에 넣기</button></div>`;
};
export const nearly = '<p class="src">사람의 적록 색각 변환식을 빌린 화면이라 개의 눈과 똑같지는 않습니다. <a href="/how/">바꾼 방법</a></p>';
export const quoteHtml = (t) => (t.quote ? `<blockquote>“${esc(t.quote.text)}”</blockquote><p class="src">${esc(t.quote.by)}, ${dots(t.quote.week)} 측정 주. 출처: GenRank.com <a href="${gq(t.quote.q)}" rel="noopener">질문 “${esc(t.quote.qText)}”</a></p>` : `<p class="src">출처: GenRank.com <a href="${ge(t.genrank)}" rel="noopener">${esc(t.maker)}</a></p>`);
