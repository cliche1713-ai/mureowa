# 물어 와!

AI가 고른 강아지 장난감을 개의 눈에 가까운 색으로 찾아보고, 우리 집 바닥에서 튀는 색을 고르는 휴대폰 웹입니다.
강아지 장난감을 결제하기 직전 색 앞에서, 또는 산책 나가며 어떤 공을 챙길지 고를 때 엽니다.

- 써 보기: https://mureowa.kms.hertalab.com/
- 출처: [GenRank.com](https://www.genrank.com/ko-kr/c/products-pets-toys) API v2, {{W}} 측정 주까지 {{N.weeks}}주, 질문 {{N.q}}개의 AI 답 {{N.total}}편

## 실행

```
npm ci
npm run build     # data/ → dist/ (키 없이 됩니다)
npm start         # http://127.0.0.1:4120/
npm test
PLAYWRIGHT=... CHROMIUM=... node tools/phone-check.cjs https://mureowa.kms.hertalab.com   # 폭마다 배치 재기
PLAYWRIGHT=... CHROMIUM=... node tests/browser.cjs   # 실제 브라우저로 모든 쪽과 안내 네 가지 확인
GENRANK_API_KEY=... npm run refresh   # 새 측정 주가 있을 때만 받습니다
```

## 찾은 것

- 강아지 장난감을 물은 AI 답 {{N.dog}}편 가운데 규칙으로 찾은, 개가 잘 보는 색을 설명한 답은 {{N.sightDog}}편. 반려동물 장난감 일반 질문까지 넓힌 {{N.total}}편에서는 {{N.sight}}편.
- 전체 {{N.total}}편 가운데 규칙으로 찾은, 색이나 시인성을 말한 답은 {{N.colored}}편. 그중 {{N.grade}}편은 한 문장 안에서 색을 단단함이나 세게 무는 개와 함께 말한 것(판매처 상품명을 그대로 옮긴 줄은 빼고 셈), {{N.wear}}편은 색을, 장난감을 치우거나 바꾸는 일과 함께 말한 것이었습니다. 모두 {{N.total}}편 기준이고, 한 답이 두 갈래에 함께 들 수 있고, 규칙이 놓친 문장이 있을 수 있습니다.
- KONG은 제조사가 “each color represents a different chewing ability”라고 적었고, Goughnuts의 빨간 속은 “a mechanism for the dog owner to see”입니다.
- 초록 잔디 위 빨강의 색 차이는 사람 눈 86, 개 눈 화면 15. 하늘색은 77과 73.

개의 눈을 그대로 옮긴 것이 아니라 사람의 적록 색각 변환식(Machado 외, 2009)을 빌린 근사입니다. 개는 냄새와 움직임으로도 찾습니다. 한계는 [/how/](https://mureowa.kms.hertalab.com/how/)에 있습니다.

## 휴대폰에서 잰 값

{{PHONE}}

열 쪽을 모두 잰 값과 폭별 사진은 [docs/phone-check.md](docs/phone-check.md)에 있습니다. 재는 도구는 [{{tools/phone-check.cjs|function measure}}]입니다.

| 320 | 390 | 질문별 근거표(390) |
|---|---|---|
| ![320](docs/phone/home-320.png) | ![390](docs/phone/home-390.png) | ![표](docs/phone/table-390.png) |

## 코드 구조

| 파일 | 하는 일 |
|---|---|
| `tools/site/data.mjs` | GenRank.com 답에서 편수와 문장을 셈 |
| `tools/site/layout.mjs` | 쪽마다 다른 제목, 설명, 대표 주소, 공유 그림을 넣는 틀 |
| `tools/site/finding.mjs` | 질문별 근거표와 두 눈으로 잰 색 |
| `tools/pages/*.mjs` | 첫 화면, 질문, 브랜드, 제품, 카테고리, 바닥 쪽 |
| `tools/site/og.mjs` | 쪽마다 다른 `/og/<쪽>.png` |
| `src/app.mjs`, `src/scene.mjs` | 화면 동작과 잔디밭 그림 |
| `src/vision.mjs`, `src/extract.mjs` | 색각 변환과 색 차이, 색 문장 분류 |

## 쓴 GenRank.com API v2 경로

| 경로 | 쓰는 곳 |
|---|---|
| `GET /runs` | 새 측정 주가 끝났는지 매일 한 번 확인 |
| `GET /questions/results` | 질문 6개의 이번 주 답. 장난감 이름(`entities`), 색을 말한 문장(`response_text`) |
| `GET /questions/{slug}/results?week=` | 지난 8주의 답 |
| `GET /categories/{key}/questions` | 질문 고르기 |

첫 화면에 떨어지는 장난감(가장 많이 나온 것), 골라 던지는 이번 주 AI 문장, 언급 편수, 인용 문장, 주마다 센 기록이 모두 이 답에서 나옵니다. 답을 빼면 던질 장난감도, 찾은 뒤의 문장도, 고를 목록도 없습니다.

## 심사 조건 24개마다 볼 곳

| 조건 | 코드 | 화면 |
|---|---|---|
| 1. 많이 나온 형식이 아님 | [{{src/app.mjs|function throwToy}}] 던지고 찾는 잔디밭 | [/](https://mureowa.kms.hertalab.com/) |
| 2. 다른 작품과 다른 결과 | [{{src/view.mjs|export function rows}}] 바닥마다 튀는 색 | [/#colors](https://mureowa.kms.hertalab.com/#colors) |
| 3. 알리고 싶은 새로움 | [{{src/app.mjs|const b = $('#eye')}}] 누르면 사람 눈 | [/](https://mureowa.kms.hertalab.com/) |
| 4. 다른 자료·기기 기능과 엮음 | [{{src/vision.mjs|export const DOG}}] 색각 변환식, [{{src/app.mjs|getUserMedia(}}] 카메라, [{{data/official_toys.json|"colors": [}}] 제조사 색 | [/#cam](https://mureowa.kms.hertalab.com/#cam) |
| 5. 핵심 결과가 API 응답 | [{{tools/site/data.mjs|const picks}}] 이번 주 AI 문장, [{{src/app.mjs|else if (d.pick)}}] 고른 문장의 장난감을 던짐, [{{tools/refresh.mjs|/questions/results}}] 받기, [{{src/ingest.mjs|export function ingest}}] 쌓기, [{{src/app.mjs|fetch('/data/now.json'}}] 화면이 읽기 | [/#week](https://mureowa.kms.hertalab.com/#week), [/data/now.json](https://mureowa.kms.hertalab.com/data/now.json) |
| 6. 고유 발견과 근거 | [{{tools/site/finding.mjs|export const questionTable}}] 질문별 근거표, [{{tools/site/finding.mjs|const eyeTable}}] 두 눈으로 잰 색, [{{src/extract.mjs|const RULES}}] 색 문장 분류 | [/#found](https://mureowa.kms.hertalab.com/#found), [/found/](https://mureowa.kms.hertalab.com/found/) |
| 7. 사람과 순간 | 결제 직전 색 고르기, 산책 전 장난감 챙기기 | [/#box](https://mureowa.kms.hertalab.com/#box) |
| 8. 첫 화면 한 줄 | [{{tools/pages/home.mjs|지금 당신은 강아지입니다}}] | [/](https://mureowa.kms.hertalab.com/) |
| 9. 바로 쓰고 다시 옴 | [{{tools/site/sections.mjs|const pawCue}}] 칠 곳을 보여 주는 앞발, [{{tools/site/sections.mjs|const walk}}] 오늘 갈 바닥, [{{src/app.mjs|const boxNews}}] 상자에 담은 장난감의 주간 변화, [{{src/app.mjs|function today}}] 오늘 챙길 장난감 | [/](https://mureowa.kms.hertalab.com/), [/#box](https://mureowa.kms.hertalab.com/#box) |
| 10. 실제 자료로 의미 있는 결과 | [{{tools/pages/toy.mjs|개 눈으로 찾기`}}] 제품 쪽, [{{src/view.mjs|export const betterHtml}}] | [/b/kong-classic/](https://mureowa.kms.hertalab.com/b/kong-classic/) |
| 11. 고른 것에 따라 달라짐 | [{{src/app.mjs|const form = () =>}}] 바닥·무는 힘·몸무게·검색어를 읽음, [{{src/app.mjs|function setFloor}}] 바닥 바꾸기, [{{src/view.mjs|export function rows}}] 목록 순서 | [/#colors](https://mureowa.kms.hertalab.com/#colors) |
| 12. 결과 뒤 할 일 | [{{src/app.mjs|d.copy}}] 살 이름 복사, [{{src/app.mjs|async function dare}}] 친구에게 던지기, [{{src/card.mjs|export async function eyeCard}}] 카드 | [/#colors](https://mureowa.kms.hertalab.com/#colors) |
| 13. 흔한 AI 디자인 회피 | [{{src/style.css|:root {}}] 두 색과 먹색만 | [DESIGN_RATIONALE.md](DESIGN_RATIONALE.md) |
| 14. 구체적인 문구 | [{{src/view.mjs|export function verdict}}], [{{src/view.mjs|export const betterHtml}}] | [/](https://mureowa.kms.hertalab.com/) |
| 15. 휴대폰 완성도 | [{{tools/site/layout.mjs|<style>${CSS}}}] 첫 HTML에 꾸밈 규칙을 넣는 곳, [{{src/style.css|@media (max-width: 359px)}}] 폭별 규칙 | 위 표, [docs/phone-check.md](docs/phone-check.md) |
| 16. 색인과 첫 HTML 본문 | [{{tools/site/layout.mjs|function page(}}] 정적 생성, [{{tools/build.mjs|robots.txt}}] | [/robots.txt](https://mureowa.kms.hertalab.com/robots.txt) |
| 17. 쪽마다 제목·설명·공유 그림 | [{{tools/site/layout.mjs|<title>${esc(title)}}}] 제목과 설명, [{{tools/site/layout.mjs|og:image" content}}] 공유 그림 | [/og/home.png](https://mureowa.kms.hertalab.com/og/home.png) |
| 18. 브랜드·카테고리·질문별 주소 | [{{tools/pages/question.mjs|export function questionPages}}] 질문, [{{tools/pages/questions.mjs|export function questionListPage}}] 질문 목록, [{{tools/pages/brand.mjs|export function brandPages}}] 브랜드, [{{tools/pages/toy.mjs|export function toyPages}}] 제품, [{{tools/pages/category.mjs|export function categoryPage}}] 카테고리 | [/q/](https://mureowa.kms.hertalab.com/q/), 아래 목록 |
| 19. GenRank.com 링크 | [{{src/view.mjs|export const genrankQuestion}}] 정식 주소 세 가지, [{{src/view.mjs|export const sourceLine}}] 구역마다 붙는 출처 줄 | 구역과 장난감, 문장마다 |
| 20. 측정 주 | [{{src/view.mjs|export const quoteHtml}}] | 문장마다 |
| 21. 저장과 갱신 | [{{tools/refresh.mjs|store.weeks.includes(done)}}] 새 주만 받음, [{{tools/refresh.mjs|    ingest(}}] 쌓기, [{{tools/refresh.mjs|fs.writeFileSync('data/genrank_toy}}] 저장 | [docs/refresh.md](docs/refresh.md) |
| 22. 키 비노출 | [{{tools/refresh.mjs|process.env.GENRANK_API_KEY}}] 환경 변수에서만 | |
| 23. 빈 결과·느림·오류 안내 | [{{src/app.mjs|const NOTICE}}] 네 가지 문구, [{{src/app.mjs|async function loadNow}}] 판단 | 아래 표 |
| 24. README | 이 문서 | |

## 안 될 때

| 때 | 화면 | 시험 |
|---|---|---|
| 찾는 장난감이 없음 | ‘찾는 장난감이 없습니다’와 카메라로 가는 길 | [/?demo=empty](https://mureowa.kms.hertalab.com/?demo=empty) |
| 3초가 넘게 느림 | ‘연결이 느립니다’. 잔디밭은 그대로 씀 | [/?demo=slow](https://mureowa.kms.hertalab.com/?demo=slow) |
| API·연결 오류 | ‘새 답을 받지 못했습니다’. 저장된 답과 그 측정 주를 알림 | [/?demo=api](https://mureowa.kms.hertalab.com/?demo=api) |
| 카메라가 꺼짐 | ‘카메라를 켤 수 없습니다’. 사진과 보기 그림으로 이어짐 | [/?demo=nocam](https://mureowa.kms.hertalab.com/?demo=nocam#cam) |

## 따로 열리는 주소

{{PAGES}}

## 자료와 글꼴

- AI 답: GenRank.com API v2. 답 전문은 저장소에 두지 않고, 색을 말한 문장과 장난감을 말한 한 문장, API가 뽑은 이름만 `data/genrank_toys.json`에 둡니다.
- 장난감 색: 제조사와 판매처 페이지. 주소와 원문은 `data/official_toys.json`에 있습니다. 화면의 색은 우리가 정한 대표 색입니다.
- 개의 색각: Neitz, Geist, Jacobs, Color vision in the dog, 1989.
- 글꼴: Jua, IBM Plex Sans KR (SIL OFL 1.1, `assets/fonts/`). 화면에 쓰는 글자만 추렸습니다.
- 만든 도구: Claude(기획, 코드, 문구, 시험), OpenAI Codex(코드와 사실 검수).
