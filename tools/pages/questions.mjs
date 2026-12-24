// 질문 목록 쪽: /q/. 질문 여섯 개의 편수를 나란히 놓고 쪽마다 /q/<slug>/로 잇는다.
import { allStats, CAT, classic, lead, QUESTIONS, WEEK } from '../site/data.mjs';
import { questionTable } from '../site/finding.mjs';
import { page } from '../site/layout.mjs';

export function questionListPage() {
  page({
    url: '/q/',
    crumbs: [
      ['반려동물 장난감', `/c/${CAT}/`],
      ['질문', '/q/'],
    ],
    title: `AI에게 물은 장난감 질문 ${QUESTIONS.length}개, 색 이야기는 몇 편`,
    desc:
      `질문 ${QUESTIONS.length}개에 나온 AI 답 ${allStats.total}편을 질문마다 셌습니다. ` +
      `색을 말한 답 ${allStats.colored}편, 규칙으로 찾은, 개가 보는 색을 설명한 답 ${allStats.sight}편. ` +
      `${WEEK} 측정 주까지.`,
    og: {
      file: 'questions',
      t: classic,
      c: lead,
      floor: 'dry',
      line: `질문 ${QUESTIONS.length}개의 색 이야기`,
    },
    body:
      `<div class="wrap"><h1>AI에게 물은 질문 ${QUESTIONS.length}개</h1>` +
      '<p class="lead">질문을 누르면 그 답에 나온 장난감과 색을 말한 문장이 나옵니다.</p>' +
      `${questionTable()}<p class="more"><a class="btn" href="/">잔디에서 직접 찾아보기</a></p>` +
      '</div>',
  });
}
