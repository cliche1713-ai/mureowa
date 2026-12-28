# 새 측정을 받는 방법

- 매일 06:35(한국 시간)에 서버 타이머 `mureowa-refresh.timer`가 `npm run refresh`를 돌립니다.
- `GET /runs`로 새 측정 주가 끝났는지 먼저 보고, 끝났을 때만 `GET /questions/results`로 질문 6개의 답을 받습니다. 다시 부르는 때를
  빼면 평소 요청 1번, 새 주에는 2번입니다.
- 질문 하나라도 답이 4곳보다 적으면 섞지 않고 지난 자료를 둡니다. 까닭은 `data/status.json`에 적히고 첫 화면에 알립니다.
- 받고 쌓는 코드는 `src/api.mjs`, 색 문장을 나누는 규칙은 `data/color_rules.json`에 있습니다.
- `npm run refresh -- --force`는 이번 주를 다시, `-- --seed`는 2026.10.25 측정 주부터 모두 다시 받습니다.
- 받은 뒤 `npm run deploy`가 다시 빌드해 올립니다. README의 ‘찾은 사실’도 이때 `docs/facts.md`의 틀로 다시 셉니다.
- 키는 환경 변수 `GENRANK_API_KEY`에서만 읽습니다. 저장소와 화면에는 없습니다.
- 답 전문은 저장하지 않습니다. 색을 말한 문장, 장난감을 말한 한 문장, API가 뽑은 이름만 남깁니다.

GitHub에서 돌리려면 `docs/weekly-refresh.yml`을 `.github/workflows/`로 옮기고 저장소 비밀값에 키를 넣습니다.
