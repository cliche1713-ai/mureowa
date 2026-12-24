// 질문 목록 쪽 본문: /q/. 질문 여섯 개의 편수를 나란히 놓고 쪽마다 /q/<slug>/로 잇는다.
import { QUESTIONS } from '../site/data.mjs';
import { questionTable } from '../site/finding.mjs';

export const questionListBody = () =>
  `<div class="wrap"><h1>AI에게 물은 질문 ${QUESTIONS.length}개</h1>` +
  '<p class="lead">질문을 누르면 그 답에 나온 장난감과 색을 말한 문장이 나옵니다.</p>' +
  `${questionTable()}<p class="more"><a class="btn" href="/">잔디에서 직접 찾아보기</a></p></div>`;
