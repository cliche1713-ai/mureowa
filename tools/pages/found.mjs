// 알아낸 것: /found/
import { found } from '../site/finding.mjs';
import { dots, esc, genrankCategory, sourceLine } from '../../src/view.mjs';
import { gap, level } from '../../src/vision.mjs';
import {
  ANSWERS,
  CAT,
  DOG_ANSWERS,
  QUESTIONS,
  REPO,
  cite,
  grade,
  log,
  next,
  quotes,
  sightAll,
  sightDog,
  toys,
  wear,
  week,
} from '../site/data.mjs';
import { page } from '../site/layout.mjs';

export function foundPage() {
  page({
    url: '/found/',
    crumbs: [['알아낸 것', '/found/']],
    title: `강아지 장난감 AI 답 ${DOG_ANSWERS.length}편, 규칙으로 찾은 개 눈 설명 ${sightDog}편`,
    desc:
      `AI 답 ${ANSWERS.length}편에서 규칙으로 찾은 색 문장을 누구에게 하는 말인지 나눴습니다. ` +
      `한 문장에서 색을 단단함이나 세게 무는 개와 함께 말한 답 ` +
      `${grade}편, 치우거나 바꾸는 일과 함께 말한 답 ${wear}편, 개가 잘 보는 색 ${sightAll}편.`,
    og: {
      file: 'found',
      t: toys.find((t) => t.core),
      c: toys.find((t) => t.core).colors[0],
      floor: 'wood',
      line: `답 ${DOG_ANSWERS.length}편, 규칙으로 찾은 설명 ${sightDog}편`,
    },
    boot: { toy: 'kong-classic', color: 'red' },
    body:
      `<div class="wrap"><h1>개가 보는 색을 말한 답은 몇 편일까</h1></div>${found(true)}` +
      '<section class="wrap"><h2>개가 잘 보는 색을 설명한 답</h2><ul class="log">' +
      quotes('dogsight')
        .map(
          (c) =>
            `<li><blockquote style="margin:0">“${esc(c.quote)}”</blockquote><p class="src">` +
            `${cite(c.a)}</p></li>`,
        )
        .join('') +
      `</ul><p class="lead">눈에 잘 띈다고만 한 문장 ${quotes('visible').length}` +
      '개는 누구 눈인지 말하지 않아 따로 셌습니다.</p><ul class="log">' +
      quotes('visible')
        .map(
          (c) =>
            `<li><blockquote style="margin:0">“${esc(c.quote)}”</blockquote><p class="src">` +
            `${cite(c.a)}</p></li>`,
        )
        .join('') +
      `</ul></section>\n` +
      '<section class="wrap"><h2>색을, 장난감을 치우거나 바꾸는 일과 함께 말한 문장</h2><ul class="log">' +
      quotes('wear')
        .map(
          (c) =>
            `<li><blockquote style="margin:0">“${esc(c.quote)}”</blockquote><p class="src">` +
            `${cite(c.a)}</p></li>`,
        )
        .join('') +
      '</ul></section><section class="wrap"><h2>색을 단단함이나 세게 무는 개와 함께 말한 문장</h2><p ' +
      'class="src">한 문장 안에서 검은색을 단단하거나 세게 무는 개용이라고 말한 답, 빨강보다 단단하다고 하거나 색마다 강도를 나눈 ' +
      '답을 셌습니다. 판매처 상품명을 그대로 옮긴 줄은 세지 않았고, 제목과 설명으로 갈라진 답도 빠지므로 실제로는 이보다 많을 수 ' +
      '있습니다.</p><ul class="log" id="more-out">' +
      quotes('grade')
        .slice(0, 4)
        .map(
          (c) =>
            `<li><blockquote style="margin:0">“${esc(c.quote)}”</blockquote><p class="src">` +
            `${cite(c.a)}</p></li>`,
        )
        .join('') +
      '</ul><p style="margin-top:14px">' +
      '<button type="button" class="btn line" id="more" data-kind="grade">' +
      `${quotes('grade').length}문장 모두 보기</button></p></section>\n` +
      '<section class="wrap"><h2>많이 부른 장난감에 파랑·노랑이 있나</h2>' +
      '<p class="lead">개 눈 화면에서 잘 튀는 파랑과 노랑이 공식 색에 있는지 확인했습니다.</p><table><thead><tr>' +
      '<th scope="col">장난감</th><th scope="col">답</th><th scope="col">파랑·노랑</th>' +
      '<th scope="col">잔디에서</th></tr></thead><tbody>' +
      [...toys]
        .sort((a, b) => b.count - a.count)
        .map((t) => {
          const b = t.colors.find((c) => /blue|yellow/.test(c.id));
          const g = Math.max(...t.colors.map((c) => gap(c.hex, 'lawn').dog));
          return (
            `<tr><td><a href="/b/${t.id}/">${esc(t.name)}</a></td><td class="nb">${t.count}` +
            '편</td><td>' +
            (b ? esc(b.name) : '없음') +
            ` <a class="src" href="${esc(t.src)}">${t.srcKind}</a></td>` +
            `<td class="nb">${level(g)[0]} ${g}</td></tr>`
          );
        })
        .join('') +
      `</tbody></table>` +
      sourceLine(week, [[genrankCategory(CAT), '반려동물 장난감']]) +
      `</section>\n` +
      '<section class="wrap" id="log"><h2>주마다 새로 센 기록</h2>' +
      `<p class="lead">개가 보는 색을 설명한 답이 언제 다시 나오는지 매주 셉니다. 다음 측정 주는 ${dots(next)}` +
      '입니다.</p><table><thead><tr><th scope="col">측정 주</th><th scope="col">답</th>' +
      '<th scope="col">개가 보는 색</th><th scope="col">치우거나 바꾸기</th>' +
      '<th scope="col">처음 나온 이름</th></tr></thead><tbody>' +
      [...log]
        .reverse()
        .map(
          (l) =>
            `<tr><td class="nb">${dots(l.week)}</td><td>${l.n}편</td><td>${l.dogsight}편</td>` +
            `<td>${l.wear}편</td><td>` +
            (l.fresh === null ? '첫 주' : `${l.fresh}개`) +
            '</td></tr>',
        )
        .join('') +
      `</tbody></table>` +
      sourceLine(week, [[genrankCategory(CAT), '반려동물 장난감']]) +
      `</section>\n` +
      `<section class="wrap"><h2>세는 방법</h2><p class="lead">질문 ${QUESTIONS.length}개의 답을 문장으로 ` +
      '나눠 색 이름이나 ‘색감’, ‘발색’, ‘알록달록’, ‘시인성’ 같은 말이 든 문장을 규칙으로 뽑아 위에서 아래로 한 번만 분류했습니다. ' +
      '목록이나 표의 한 줄도 한 문장으로 봤고, 상품명에 붙은 실제 색(검은색, 핑크, 분홍+하늘)은 셌습니다. 색을 뜻하지 않는 고유한 ' +
      '이름(오렌지, 화이트퍼피, 화이트퍼즐)과 속에 든 솜 색, 투명, LED 불빛, 염색 여부는 뺐습니다. 분류 규칙은 <a href="' +
      `${REPO}/blob/main/src/extract.mjs">src/extract.mjs</a>에 있고, 뽑은 ` +
      '문장은 <a href="/data/genrank_toys.json">data/genrank_toys.json</a>에 모두 있습니다. ' +
      '규칙이 놓친 문장이 있을 수 있습니다.</p><p class="src" style="margin-top:12px">강아지라고 적힌 질문 ' +
      `${QUESTIONS.filter(([, q]) => q.dogOnly).length}개가 ${DOG_ANSWERS.length}편, 나머지 하나가 ` +
      `${ANSWERS.length - DOG_ANSWERS.length}편입니다. 질문은 장난감을 추천해 달라는 것이었고 색을 물은 것은 아닙니다.</p>` +
      '</section>',
  });
}
