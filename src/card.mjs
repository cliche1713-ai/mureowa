// 나란히 카드: 같은 사진을 왼쪽은 개 눈 근사, 오른쪽은 사람 눈으로 담아 1080×1240 그림 한 장으로 만든다.
import { dogPixels, level } from './vision.mjs';
import { dots } from './view.mjs';
export async function eyeCard({ image, gap, title, week }) {
  if (!image) return '먼저 카메라나 사진으로 장난감을 비춰 주세요.';
  const c = Object.assign(document.createElement('canvas'), { width: 1080, height: 1240 });
  const x = c.getContext('2d');
  const N = image.width;
  const a = document.createElement('canvas');
  const b = document.createElement('canvas');
  a.width = b.width = N;
  a.height = b.height = N;
  b.getContext('2d').putImageData(image, 0, 0);
  const d = new ImageData(new Uint8ClampedArray(image.data), N, N);
  dogPixels(d.data);
  a.getContext('2d').putImageData(d, 0, 0);
  try {
    await Promise.all([
      document.fonts.load('60px Jua', '물'),
      document.fonts.load('400 30px Plex', '물'),
      document.fonts.load('600 30px Plex', '물'),
    ]);
  } catch {
    /* 글꼴이 없어도 그린다 */
  }
  x.fillStyle = '#f3edd2';
  x.fillRect(0, 0, 1080, 1240);
  const sw = N * 0.72;
  const sh = (sw * 780) / 538 > N ? N : (sw * 780) / 538; // 색을 잰 둘레까지 담고 비율은 그대로
  x.drawImage(a, (N - sw) / 2, N - sh, sw, sh, 0, 0, 538, (sh / sw) * 538);
  x.drawImage(b, (N - sw) / 2, N - sh, sw, sh, 542, 0, 538, (sh / sw) * 538);
  const T = (s, X, Y, f, col = '#25230f', al = 'left') => {
    x.font = f;
    x.fillStyle = col;
    x.textAlign = al;
    x.fillText(s, X, Y);
  };
  const tag = (s, X) => {
    x.font = '34px Jua, sans-serif';
    const w = x.measureText(s).width;
    x.fillStyle = '#25230f';
    x.fillRect(X, 36, w + 40, 58);
    T(s, X + 20, 77, '34px Jua, sans-serif', '#fbf8ea');
  };
  tag('강아지 눈', 36);
  tag('사람 눈', 578);
  let size = 66;
  x.font = `${size}px Jua, sans-serif`;
  while (x.measureText(title).width > 970 && size > 34)
    x.font = `${(size -= 3)}px Jua, sans-serif`;
  T(title, 54, 890, `${size}px Jua, sans-serif`);
  T(level(gap.dog)[0], 54, 966, '600 42px Plex, sans-serif', '#174a96');
  T(
    `가운데와 둘레의 색 차이  강아지 눈 ${gap.dog}  사람 눈 ${gap.human}`,
    54,
    1018,
    '400 32px Plex, sans-serif',
  );
  T(
    '개의 눈에 가깝다고 알려진 색으로 바꾼 그림입니다. 개는 냄새와 움직임으로도 찾습니다.',
    54,
    1106,
    '400 26px Plex, sans-serif',
    '#5a5534',
  );
  T(
    `색 차이는 이 사진에서 잰 값. 장난감 자료 출처: GenRank.com ${dots(week)} 측정 주`,
    54,
    1146,
    '400 26px Plex, sans-serif',
    '#5a5534',
  );
  T(`물어 와!  ${location.host}`, 54, 1194, '34px Jua, sans-serif');
  const blob = await new Promise((s) => c.toBlob(s, 'image/png'));
  if (!blob) return '그림을 만들지 못했습니다.';
  const file = new File([blob], 'mureowa.png', { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({
        files: [file],
        title: '물어 와!',
        text: `${title} ${location.origin}/`,
      });
      return '';
    } catch (e) {
      if (e.name === 'AbortError') return '';
    }
  }
  const l = Object.assign(document.createElement('a'), {
    href: URL.createObjectURL(blob),
    download: file.name,
  });
  l.click();
  setTimeout(() => URL.revokeObjectURL(l.href), 9000);
  return '그림을 내려받았습니다.';
}
