// 첫 화면 /
import { found } from '../site/finding.mjs';
import { josa } from '../../src/view.mjs';
import { DOG_ANSWERS, NAME, SITE, classic, lead, sightDog } from '../site/data.mjs';
import { page } from '../site/layout.mjs';
import { cam, chew, colors, hero, index, mybox, said, weekly } from '../site/sections.mjs';

export function homePage() {
  page({
    url: '/',
    title: '물어 와! AI가 고른 강아지 장난감을 개 눈으로 찾기',
    desc:
      `AI가 가장 많이 말한 ${classic.name} ${josa(lead.name, '는', '은')}` +
      ` 잔디에서 개 눈에 얼마나 보일까요. 직접 찾아보고, 우리 개 바닥에서 튀는 색을 고르세요. 강아지 장난감 답 ${DOG_ANSWERS.length}` +
      `편 중 규칙으로 찾은, 개가 보는 색 설명은 ${sightDog}편이었습니다.`,
    og: {
      file: 'home',
      t: classic,
      c: lead,
      floor: 'lawn',
      line: `${classic.name} ${josa(lead.name, '는', '은')} 어디 있을까요`,
    },
    boot: { toy: classic.id, color: lead.id },
    ld: [
      {
        '@context': 'https://schema.org',
        '@type': 'WebApplication',
        name: NAME,
        url: `${SITE}/`,
        applicationCategory: 'LifestyleApplication',
        operatingSystem: 'Web',
        inLanguage: 'ko',
        offers: { '@type': 'Offer', price: 0, priceCurrency: 'KRW' },
        description:
          'AI가 고른 강아지 장난감을 개의 눈에 가까운 색으로 찾아보고 바닥에서 튀는 색을 고릅니다.',
      },
    ],
    body:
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
      index,
  });
}
