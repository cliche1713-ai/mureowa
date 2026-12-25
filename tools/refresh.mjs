// 새 측정 주를 확인해 받는다. 사용: GENRANK_API_KEY=... npm run refresh
// --force 이번 주를 다시 받기, --seed 첫 주부터 모두 받기, --strict 실패하면 1로 끝내기
import {refresh} from '../src/api.mjs'

const has = name => process.argv.includes(`--${name}`)
const {ok, note, week} = await refresh({force: has('force'), seed: has('seed')})
if (ok) console.log(`${note} (${week})`)
else console.error(`갱신 실패: ${note}. 지난 자료를 그대로 씁니다.`)
process.exitCode = !ok && has('strict') ? 1 : 0
