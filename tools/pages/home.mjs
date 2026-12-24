// 첫 화면 /. 겪고(잔디밭), 근거를 보고(발견), 고르고(색), 챙긴다(상자).
import { classic, lead } from '../site/data.mjs';
import { found } from '../site/finding.mjs';
import { cam, chew, colors, hero, index, mybox, said, weekly } from '../site/sections.mjs';

export const homeBody = () =>
  hero({
    h1: '지금 당신은 강아지입니다',
    one: 'AI가 고른 장난감을 물어 오세요',
    t: classic,
    c: lead,
  }) +
  weekly +
  found() +
  said +
  colors() +
  chew +
  cam +
  mybox +
  index;
