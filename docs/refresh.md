# 새 측정을 받는 방법

- 매일 06:35(한국 시간) 서버 타이머 `mureowa-refresh.timer`가 `src/api.mjs`를 돌리고 다시 빌드해 올립니다.
- `GET /runs`로 새 주가 끝났는지 먼저 보고, 끝났을 때만 `GET /questions/results`로 답을 받습니다.
- 질문 하나라도 AI가 4곳보다 적으면 섞지 않고 지난 자료를 둡니다. 까닭은 `data/status.json`에 적혀 화면이
  알립니다.
- `npm run refresh -- --force`는 이번 주를 다시, `-- --seed`는 2026.10.25 주부터 모두 받습니다.
- 답 전문은 저장하지 않고, 색과 장난감을 말한 문장, API가 뽑은 이름만 남깁니다.
