/**
 * usekit —— ts_nr_vran current_usec ⇄ UTC/北京时间 换算纯函数库
 *
 * 纪元: 2006-01-01 00:00:00 UTC = 1136073600
 *   current_usec = (tv_sec - 1136073600) * 1000000 + tv_usec
 *   tv_sec       = current_usec // 1000000 + 1136073600
 *
 * 整数均落在 JS 安全整数范围内（current_usec ≤ ~6.6e14 < 2^53），
 * 全程整数运算，无浮点误差。与 usec_converter.py 逐函数对齐。
 */

export const EPOCH = 1136073600 // 2006-01-01T00:00:00Z
const US = 1000000

/** 十进制整数解析：去掉空白 / 半角逗号 / 中文逗号 / 顿号 / 下划线 */
export function cleanInt(raw) {
  const s = String(raw == null ? '' : raw).replace(/[\s,_，、]/g, '')
  if (!s || !/^-?\d+$/.test(s)) return null
  const n = Number(s)
  return Number.isSafeInteger(n) ? n : null
}

/** current_usec → { unixSec, unixUsec }（unixUsec ∈ [0, 1000000)） */
export function usecToUnix(usec) {
  const totalUs = usec + EPOCH * US
  const unixSec = Math.floor(totalUs / US)
  const unixUsec = totalUs - unixSec * US
  return { unixSec, unixUsec }
}

/** Unix 秒 + 微秒 → current_usec */
export function unixToUsec(unixSec, unixUsec = 0) {
  return (unixSec - EPOCH) * US + unixUsec
}

const pad2 = (n) => String(n).padStart(2, '0')

/**
 * 把 (unixSec, unixUsec) 按偏移时区格式化为 "YYYY-MM-DD HH:MM:SS.ffffff"
 * offHours 可为小数（如 5.5）。weekday=true 追加「 周一」。
 */
export function fmtAtOffset(unixSec, unixUsec, offHours = 0, weekday = false) {
  const d = new Date((unixSec + offHours * 3600) * 1000)
  if (Number.isNaN(d.getTime())) return '—'
  let s =
    `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())} ` +
    `${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}:${pad2(d.getUTCSeconds())}.` +
    String(unixUsec).padStart(6, '0')
  if (weekday) s += '  周' + '日一二三四五六'[d.getUTCDay()]
  return s
}

/** current_usec → 指定偏移时区的格式化字符串 */
export function fmtUsec(usec, offHours = 0, weekday = false) {
  const { unixSec, unixUsec } = usecToUnix(usec)
  return fmtAtOffset(unixSec, unixUsec, offHours, weekday)
}

/**
 * 解析 "YYYY-MM-DD HH:MM:SS[.ffffff]"（也接受 [..] 包裹、T 分隔、1~9 位小数），
 * 按 offHours 时区解释墙钟时间，返回 current_usec；无法解析 / 日期越界返回 null。
 */
export function parseTimeToUsec(raw, offHours = 0) {
  if (raw == null) return null
  const s = String(raw).replace(/\[/g, ' ').replace(/\]/g, ' ').trim()
  const m = s.match(
    /(\d{4})-(\d{1,2})-(\d{1,2})[ T](\d{1,2}):(\d{2})(?::(\d{2}))?(?:[.,](\d{1,9}))?/
  )
  if (!m) return null
  const y = Number(m[1])
  const mo = Number(m[2])
  const day = Number(m[3])
  const h = Number(m[4])
  const mi = Number(m[5])
  const se = Number(m[6] || 0)
  const us = Number((m[7] || '0').padEnd(9, '0').slice(0, 6))
  const ms = Date.UTC(y, mo - 1, day, h, mi, se)
  if (Number.isNaN(ms)) return null
  const chk = new Date(ms)
  if (
    chk.getUTCFullYear() !== y ||
    chk.getUTCMonth() !== mo - 1 ||
    chk.getUTCDate() !== day ||
    chk.getUTCHours() !== h ||
    chk.getUTCMinutes() !== mi ||
    chk.getUTCSeconds() !== se
  ) {
    return null // 如 2 月 30 日、13 月等越界输入
  }
  const unixSec = ms / 1000 - offHours * 3600
  return unixToUsec(unixSec, us)
}

/** 从日志行抓取 current_usec / ephemeris_usec / advacnce_us，缺失为 null */
export function parseLog(txt) {
  const t = String(txt || '')
  const grab = (re) => {
    const m = t.match(re)
    return m ? cleanInt(m[1]) : null
  }
  return {
    cur: grab(/current_usec\s*[=: ]\s*([\d,_\s]+)/i),
    eph: grab(/ephemeris_usec\s*[=: ]\s*([\d,_\s]+)/i),
    adv: grab(/(?:advacnce_us|advance_us)\s*[=: ]\s*([\d,_\s]+)/i)
  }
}

/** 千分位分组（负数保留符号），避免依赖 locale */
export function groupInt(n) {
  const neg = Number(n) < 0
  const s = String(Math.abs(Math.trunc(Number(n)))).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return neg ? '-' + s : s
}
