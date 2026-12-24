// /how/#phone 구역: 휴대폰 화면의 순서, 여백, 글꼴, 색을 정한 까닭을 실제로 찍은 화면과 함께 보여 준다.
// 사진과 잰 값은 tools/phone-check.cjs가 docs/에 쓴 것이다.
import fs from 'node:fs';

const checks = JSON.parse(fs.readFileSync('docs/phone-check.json', 'utf8'));
const widths = [...new Set(checks.map((r) => r.w))];
const paths = new Set(checks.map((r) => r.p).filter((p) => !p.includes(' ')));
const sum = (key) => checks.reduce((n, r) => n + r[key], 0);

/* 색마다 맡은 일. 대비는 WCAG 식으로 바탕색과 견준 값 */
const PAPER = '#f3edd2';
const INKS = [
  [PAPER, '마른 풀 종이', '바탕. 흰색보다 어두워 잔디밭과 이어져 보입니다.'],
  ['#25230f', '먹', '글자, 고른 칸, 나누는 굵은 선.'],
  ['#174a96', '파랑', '누를 것과 개 눈 쪽 숫자에만. 개 눈 화면에서도 파랗게 남는 색입니다.'],
  ['#6d632d', '잔디 올리브', '초록 잔디가 개 눈 화면에서 보이는 쪽의 색. 풀 그림과 잔디밭에만.'],
];
const light = (hex) => {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (hex) => ((light(PAPER) + 0.05) / (light(hex) + 0.05)).toFixed(1);
const ink = ([hex, name, use]) =>
  `<li><i style="background:${hex}"></i><p><strong>${name}</strong> ${hex}` +
  `${hex === PAPER ? '' : ` <span class="nb">바탕과의 대비 ${contrast(hex)}</span>`}<br>${use}</p></li>`;

const SHOTS = [
  [
    'home-390',
    '첫 화면',
    '한 줄 설명 다음이 바로 잔디밭입니다. 시작 단추와 설명 창을 두지 않고, 앞발 그림이 칠 곳을 보여 줍니다. ' +
      '‘사람 눈으로 보기’는 엄지가 닿는 아래쪽에 두었고, 밀지 않아도 보입니다.',
  ],
  [
    'result-390',
    '찾은 순간',
    '같은 자리를 두 눈으로 견준 두 칸이 잔디밭에 바로 붙습니다. 두 숫자만 제목 글꼴로 크게 쓰고, ' +
      '파랑은 개 눈 쪽에만 줬습니다. 다음에 누를 단추가 그 아래 이어집니다.',
  ],
  [
    'table-390',
    '질문별 근거표',
    '옆으로 미는 표는 핵심 칸이 가려져서 쓰지 않았습니다. 질문이 한 줄을 다 쓰고 숫자 다섯이 그 아래 같은 ' +
      '자리에 섭니다. 견줄 칸은 하나라 ‘개 눈 설명’만 파랑이고, 합계 줄만 바탕이 밝습니다.',
  ],
  [
    'colors-390',
    '색 고르기',
    '왼쪽은 늘 개 눈, 오른쪽은 늘 사람 눈입니다. 바닥을 먼저 고르게 하고 튀는 색부터 세웠습니다. ' +
      '채운 단추는 ‘던져 보기’ 하나이고 나머지는 밑줄 글자입니다.',
  ],
  [
    'cam-390',
    '우리 집에서 비춰 보기',
    '카메라 화면이 폭을 다 쓰고, 두 눈의 경계를 손가락으로 밉니다. 카메라가 없을 때 누를 보기 그림을 ' +
      '바로 아래 두었습니다.',
  ],
  [
    'home-320',
    '가장 좁은 전화',
    '폭 320px에서는 바닥 네 칸을 두 줄로 접고, 옆 여백을 20px에서 16px로, 제목을 30px에서 26px로 ' +
      '줄였습니다. 본문은 17px 그대로이고, 단추와 입력 칸도 44px보다 낮아지지 않습니다.',
  ],
];
/** PNG 머리에 적힌 폭과 높이 */
const sizeOf = (file) => {
  const head = fs.readFileSync(file).subarray(16, 24);
  return [head.readUInt32BE(0), head.readUInt32BE(4)];
};
const shot = ([name, title, why]) => {
  const [w, h] = sizeOf(`docs/phone/${name}.png`);
  return (
    `<figure><img src="/phone/${name}.png" width="${w}" height="${h}" loading="lazy" ` +
    `alt="폭 ${name.split('-')[1]}px에서 찍은 ${title}">` +
    `<figcaption><strong>${title}</strong><p>${why}</p></figcaption></figure>`
  );
};

export const phoneSection = () =>
  '<section class="wrap" id="phone"><h2>휴대폰 화면을 이렇게 짠 까닭</h2>' +
  '<p class="lead">산책 나가는 문 앞이나 결제 화면 앞에서 한 손으로 여는 쪽이라, 세로로 든 휴대폰을 먼저 ' +
  '정하고 넓은 화면은 거기서 늘렸습니다.</p>' +
  '<h3 class="sub">색 넷</h3><p>개 눈 화면에 남는 색만 꾸밈에 씁니다. 빨강은 쓰지 않습니다. ' +
  '사람 눈으로 바꾼 장난감에서만 나타나야 그 순간이 발견이 되기 때문입니다.</p>' +
  `<ul class="inks">${INKS.map(ink).join('')}</ul>` +
  '<h3 class="sub">글꼴 둘</h3><p>제목은 Jua입니다. 간판 붓글씨에서 온 둥근 글자라 “물어 와!”가 부르는 ' +
  '말로 읽히고, 꼭 봐야 할 큰 숫자에도 씁니다. 본문과 표는 IBM Plex Sans KR입니다. ' +
  '영문 제품 이름과 숫자가 많아 획이 고른 글자가 ' +
  '필요했습니다. 본문은 17px에 줄 간격 1.62, 출처와 표 이름은 15px이고 그보다 작은 글자는 없습니다.</p>' +
  `<h3 class="sub">실제로 찍은 화면</h3><div class="shots">${SHOTS.map(shot).join('')}</div>` +
  `<p class="lead">폭 ${widths.join(', ')}px에서 ${paths.size}쪽과 찾은 뒤의 첫 화면을 열어 ` +
  `모두 ${checks.length}번 쟀습니다. ` +
  `가로로 넘친 것 ${sum('over')}곳, 높이 44px보다 낮은 단추 ${sum('tap')}개, ` +
  `15px보다 작은 글자 ${sum('small')}곳, 잘리거나 갈라진 글자 ${sum('cut') + sum('wrap')}곳입니다.</p>` +
  '</section>';
