// 바꾼 방법과 한계: /how/, 없는 주소: /404.html
import { esc, genrankCategory, pair } from '../../src/view.mjs';
import { gap } from '../../src/vision.mjs';
import { CAT, LOUD, QUESTIONS, REPO, WEEK, classic, lead, toys } from '../site/data.mjs';
import { page } from '../site/layout.mjs';

export function howPage() {
  page({
    url: '/how/',
    crumbs: [['바꾼 방법', '/how/']],
    title: '개 눈에 가까운 색으로 바꾼 방법과 한계',
    desc:
      '개는 원뿔세포가 두 가지라 빨강과 초록을 가르기 어렵다고 알려져 있습니다. 사람의 적록 색각 변환식을 빌려 바꿨고, 개의 눈을 그대로 옮긴 ' +
      '것은 아닙니다.',
    og: { file: 'how', t: classic, c: lead, floor: 'lawn', line: '개 눈에 가까운 색' },
    body:
      '<div class="wrap"><h1>개 눈에 가까운 색으로 바꾼 방법</h1><p class="lead">개의 눈에는 색을 느끼는 ' +
      '세포가 두 가지 있습니다. 가장 잘 받아들이는 빛의 파장은 약 429nm와 555nm입니다. 사람은 세 가지라서 빨강과 초록을 쉽게 ' +
      '가르지만, 두 가지로는 비슷하게 보입니다.</p><p class="src">Neitz, Geist, Jacobs, <a ' +
      'href="https://www.cambridge.org/core/product/5A30E35A384D10B6A2B46B01C896D3D5" ' +
      `rel="noopener">Color vision in the dog</a>, 1989</p></div>\n` +
      '<section class="wrap"><h2>쓴 식</h2><p class="lead">개의 눈을 그대로 옮기는 공개 변환식은 찾지 ' +
      '못했습니다. 그래서 적록 색각 이상이 있는 사람의 화면을 만드는 식을 빌렸습니다.</p><p class="src">Machado, ' +
      'Oliveira, Fernandes, <a href="https://pubmed.ncbi.nlm.nih.gov/19834201/" ' +
      'rel="noopener">A physiologically-based model for simulation of color vision ' +
      `deficiency</a>, 2009. 녹색형, 세기 1.0. 코드는 <a href="${REPO}` +
      `/blob/main/src/vision.mjs">src/vision.mjs</a></p>\n` +
      '<table><thead><tr><th scope="col">초록 잔디 위</th><th scope="col">두 눈</th>' +
      '<th scope="col">사람 눈</th><th scope="col">개 눈 화면</th></tr></thead><tbody>' +
      [
        [classic, lead],
        [LOUD.t, LOUD.c],
        [toys[3], toys[3].colors[0]],
        [toys[3], toys[3].colors[2]],
      ]
        .map(([t, c]) => {
          const g = gap(c.hex, 'lawn');
          return (
            `<tr><td>${esc(t.name)} ${esc(c.name)}</td><td>${pair(c.hex, 'lawn')}</td><td>` +
            `${g.human}</td><td>${g.dog}</td></tr>`
          );
        })
        .join('') +
      `</tbody></table></section>\n` +
      '<section class="wrap"><h2>숫자가 뜻하는 것</h2><p class="lead">색 차이는 두 색이 얼마나 다른지 재는 ' +
      'ΔE(CIE 1976)입니다. 30 아래를 ‘바닥에 묻힘’, 50 아래를 ‘조금 튐’, 그 위를 ‘또렷하게 튐’으로 나눴습니다. 이 구간은 ' +
      `우리가 정했습니다.</p></section>\n` +
      '<section class="wrap"><h2>한계</h2><ul class="log">' +
      '<li>빌린 식과 ΔE는 사람을 기준으로 만든 것이라, 개가 느끼는 차이의 크기를 재지 못합니다.</li>' +
      '<li>개는 냄새, 소리, 움직임으로도 찾습니다. 색이 묻힌다고 못 찾는다는 뜻이 아닙니다.</li>' +
      '<li>잔디밭에서 걸린 시간은 이 화면을 만진 사람의 기록이고 개의 기록이 아닙니다.</li>' +
      '<li>바닥과 장난감의 색은 우리가 고른 대표 색입니다. 진짜 바닥은 카메라로 비춰 보는 쪽이 정확합니다.</li>' +
      '<li>카메라 색은 휴대폰이 스스로 맞춘 색이라 조명에 따라 달라집니다.</li>' +
      `<li>개의 시력이 사람보다 흐리다고 알려져 화면을 조금 뭉갰지만, 정도는 재지 않았습니다.</li></ul></section>\n` +
      '<section class="wrap"><h2>안 될 때 보이는 화면</h2><ul class="log"><li>' +
      '<a href="/?demo=empty#colors">찾는 장난감이 없을 때</a></li><li>' +
      '<a href="/?demo=slow">연결이 3초 넘게 느릴 때</a></li><li>' +
      '<a href="/?demo=api">GenRank.com의 새 답을 받지 못했을 때</a></li><li>' +
      '<a href="/?demo=nocam#cam">카메라를 켤 수 없을 때</a></li></ul></section>' +
      '<section class="wrap"><h2>자료를 새로 받는 때</h2>' +
      `<p class="lead">매일 아침 GenRank.com에 새 측정이 끝났는지 묻고, 끝났을 때만 질문 ${QUESTIONS.length}` +
      `개의 답을 받아 저장한 기록에 더합니다. 지금은 ${WEEK} 측정 주까지 있습니다.</p><p class="src">출처: <a href="` +
      `${genrankCategory(CAT)}">GenRank.com 반려동물 장난감</a></p></section>`,
  });
}
export function notFoundPage() {
  page({
    url: '/404.html',
    hidden: true,
    title: '물고 올 것이 없습니다',
    desc: '주소가 바뀌었거나 없는 쪽입니다. 처음으로 돌아가 잔디밭에서 장난감을 찾아보세요.',
    og: { file: 'home' },
    body:
      '<div class="wrap"><h1>여기는 풀뿐입니다</h1><p class="lead">주소가 바뀌었거나 없는 쪽입니다.</p>' +
      '<p style="margin-top:16px"><a class="btn" href="/">잔디밭으로 돌아가기</a></p></div>',
  });
}
