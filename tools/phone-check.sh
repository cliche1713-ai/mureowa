#!/usr/bin/env bash
# 폭마다 배치를 재고 사진을 찍는다. 사용: WIDTHS="390x844" tools/phone-check.sh <주소> <브라우저 명령…>
# 브라우저 명령은 agent-browser와 같은 것이면 된다. 결과는 한 줄에 하나씩 나온다.
set -euo pipefail
BASE=${1%/}; shift; B=("$@"); mkdir -p docs/phone
JS='(()=>{const W=document.documentElement.clientWidth,H=innerHeight,vis=e=>{const r=e.getBoundingClientRect();return r.width>1&&r.height>1&&getComputedStyle(e).visibility!=="hidden"};const all=[...document.querySelectorAll("body *")].filter(e=>vis(e)&&!e.closest(".skip,svg"));const over=all.filter(e=>{const r=e.getBoundingClientRect();return r.right>W+.5||r.left<-.5});const tap=all.filter(e=>e.matches("button,select,input:not([type=radio]):not([type=file]),.btn,.link,.chips label,summary,nav a")&&e.getBoundingClientRect().height<43.5);const small=all.filter(e=>e.childNodes.length&&[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())&&parseFloat(getComputedStyle(e).fontSize)<15);const cut=all.filter(e=>e.matches(".nb,.btn,h1,h2,.big")&&e.scrollWidth>e.clientWidth+1&&e.clientWidth);const wrap=[...document.querySelectorAll(".nb")].filter(e=>vis(e)&&e.getClientRects().length>1);const b=s=>{const e=document.querySelector(s);return e?Math.round(e.getBoundingClientRect().bottom+scrollY):null};return JSON.stringify({w:W,h:H,scroll:document.documentElement.scrollWidth,over:over.length,tap:tap.length,taps:tap.slice(0,3).map(e=>e.className||e.id||e.textContent.slice(0,12)),small:small.length,cut:cut.length,wrap:wrap.length,h1:b("h1"),eye:b("#eye"),yard:b(".yard"),say:b("#say")})})()'
for wh in ${WIDTHS:-320x640 360x800 390x844 414x896 768x1024 1280x800}; do
  "${B[@]}" set viewport "${wh%x*}" "${wh#*x}" > /dev/null
  for p in / /b/goughnuts-ring/ /b/%EB%B2%84%EB%94%94%EB%B6%80-%EB%B2%84%EB%94%94%EB%B3%BC-%ED%94%84%EB%A1%9C/ /c/products-pets-toys/ /q/durable-toys-dogs-chew-lot-ko/ /floor/wood/ /found/ /how/; do
    "${B[@]}" open "$BASE$p" > /dev/null; "${B[@]}" wait 900 > /dev/null
    echo "$wh $p $("${B[@]}" eval "$JS")"
    [ "$p" = / ] && "${B[@]}" screenshot "docs/phone/home-${wh%x*}.png" > /dev/null
  done
done
