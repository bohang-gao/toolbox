/**
 * usekit 算例验证（node 直接跑）
 *
 * 基准来源：
 *   1) usec_converter.py 的等价 Python 输出（README 校验样例）
 *   2) 纪元 def：current_usec = (tv_sec − 1136073600) × 1000000 + tv_usec
 */
import {
  EPOCH,
  cleanInt,
  usecToUnix,
  unixToUsec,
  fmtUsec,
  fmtAtOffset,
  parseTimeToUsec,
  parseLog,
  groupInt
} from '../src/views/tools/usekit.js'

let pass = 0
let fail = 0
const eq = (name, got, want) => {
  if (String(got) === String(want)) pass++
  else {
    fail++
    console.log(`  FAIL ${name}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`)
  }
}

// ---------------------------------------------------------------- 1. 纪元与整数解析
console.log('== 1. 纪元 / 整数解析 ==')
eq('EPOCH', EPOCH, 1136073600)
eq('cleanInt 逗号', cleanInt('625,765,775,039,190'), 625765775039190)
eq('cleanInt 空格下划线', cleanInt('625 765_775 039 190'), 625765775039190)
eq('cleanInt 中文分隔', cleanInt('625，765、775 039 190'), 625765775039190)
eq('cleanInt 非数字', cleanInt('abc'), null)
eq('cleanInt 空串', cleanInt(''), null)

// ---------------------------------------------------------------- 2. usec <-> unix
console.log('== 2. usec <-> unix ==')
const a = usecToUnix(625765775039190)
eq('usecToUnix unixSec', a.unixSec, 1761839375)
eq('usecToUnix unixUsec', a.unixUsec, 39190)
eq('unixToUsec 往返', unixToUsec(a.unixSec, a.unixUsec), 625765775039190)
// usec = 0 时 unixSec 恰为 EPOCH
eq('usec=0 -> unixSec', usecToUnix(0).unixSec, EPOCH)
eq('usec=0 -> unixUsec', usecToUnix(0).unixUsec, 0)

// ---------------------------------------------------------------- 3. usec -> 时间（README 校验样例）
console.log('== 3. usec -> 时间 ==')
eq('A UTC', fmtUsec(625765775039190, 0), '2025-10-30 15:49:35.039190')
eq('A 北京', fmtUsec(625765775039190, 8), '2025-10-30 23:49:35.039190')
eq('B UTC', fmtUsec(659036779963412, 0), '2026-11-19 17:46:19.963412')
eq('B 北京', fmtUsec(659036779963412, 8), '2026-11-20 01:46:19.963412')
// 周几（用 Date 现算期望，避免手写出错）
const wdChar = '日一二三四五六'[new Date(Date.UTC(2025, 9, 30)).getUTCDay()]
eq('A 星期', fmtUsec(625765775039190, 0, true).endsWith(' 周' + wdChar), true)

// ---------------------------------------------------------------- 4. 时间 -> usec
console.log('== 4. 时间 -> usec ==')
eq('A 时间->usec', parseTimeToUsec('2025-10-30 15:49:35.039190', 0), 625765775039190)
eq('nano_log 北京时间', parseTimeToUsec('[2026-11-24 16:50:20.157604]', 8), 659436620157604)
// 无小数 / T 分隔 / 9 位小数截断到微秒
eq('无小数', parseTimeToUsec('2025-10-30 15:49:35', 0), unixToUsec(Date.UTC(2025, 9, 30, 15, 49, 35) / 1000))
eq('T 分隔', parseTimeToUsec('2025-10-30T15:49:35.039190', 0), 625765775039190)
eq('9 位小数', parseTimeToUsec('2025-10-30 15:49:35.039190999', 0), 625765775039190)

// 往返一致性
const samples = [0, 625765775039190, 659036779963412, 659436620157604]
for (const x of samples) {
  for (const off of [0, 8, -5, 5.5]) {
    eq(`往返 ${x}@${off}`, parseTimeToUsec(fmtUsec(x, off), off), x)
  }
}

// 非法日期
eq('非法 2-30', parseTimeToUsec('2025-02-30 00:00:00', 0), null)
eq('非法 13 月', parseTimeToUsec('2025-13-01 00:00:00', 0), null)
eq('乱码', parseTimeToUsec('hello', 0), null)

// ---------------------------------------------------------------- 5. 日志行解析
console.log('== 5. 日志行解析 ==')
const lg = parseLog('current_usec 625765775039190,ephemeris_usec 625765775000000,advacnce_us 500')
eq('log.cur', lg.cur, 625765775039190)
eq('log.eph', lg.eph, 625765775000000)
eq('log.adv', lg.adv, 500)
const lg2 = parseLog('current_usec = 659,036,779,963,412  ephemeris_usec: 659036779000000  advance_us 500')
eq('log2.cur 带逗号', lg2.cur, 659036779963412)
eq('log2.adv (advance_us)', lg2.adv, 500)
eq('log 缺字段', parseLog('nothing here').eph, null)

// ---------------------------------------------------------------- 6. 星历派生量（复用组件同一算式）
console.log('== 6. 星历派生量 ==')
{
  const v = 625765775039190
  const eph = 625765775000000
  const adv = 500
  const d = v - eph
  eq('current-ephemeris', d, 39190)
  eq('d_sec', Number(((d + adv) / 1e6).toFixed(6)), 0.03969)
  eq('NR_NUM_SLOT_PER_SUBFRAME', 4000 / adv, 8)
  eq('μ', Math.log2(4000 / adv), 3)
}

// ---------------------------------------------------------------- 7. 格式化
console.log('== 7. 格式化 ==')
eq('groupInt', groupInt(1761839375), '1,761,839,375')
eq('groupInt 0', groupInt(0), '0')
eq('groupInt 负数', groupInt(-1234), '-1,234')
eq('fmtAtOffset 直接', fmtAtOffset(a.unixSec, a.unixUsec, 8), '2025-10-30 23:49:35.039190')

console.log(`\n===== ${pass} passed, ${fail} failed =====`)
if (fail) process.exit(1)
