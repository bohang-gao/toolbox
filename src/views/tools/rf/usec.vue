<template>
  <ToolShell
    path="/rf/usec"
    title="current_usec 时间换算"
    desc="ts_nr_vran 的 current_usec（2006-01-01 纪元）与 UTC / 北京时间双向换算"
    intro="current_usec 是 ts_nr_vran 调度器 / BMU 使用的时间戳：以 2006-01-01 00:00:00 UTC（= 1136073600）为纪元，单位微秒。本工具在 current_usec 与 UTC / 北京时间之间双向换算，并联动日志里的 ephemeris_usec / advacnce_us 计算星历比对量。"
    :usage="[
      '① current_usec → 时间：填入十进制 current_usec（可带半角逗号），右侧即时给出目标时区时间、UTC、北京时间、tv_sec / tv_usec、Unix 秒、距 2006 纪元以及星历相关量。',
      '把日志行（如 current_usec 625765775039190,ephemeris_usec 625765775000000,advacnce_us 500）贴进「粘贴日志行」框，会自动提取 current_usec 并算出 current − ephemeris、d_sec 与反推的 NR_NUM_SLOT_PER_SUBFRAME。',
      '② 时间 → current_usec：填入 YYYY-MM-DD HH:MM:SS[.ffffff]（可直接粘贴 nano_log 的 [2026-11-24 16:50:20.157604]），选择该时间是 UTC 还是北京时间，得到 current_usec 与 C 字面量。',
      '公式：current_usec = (tv_sec − 1136073600) × 1000000 + tv_usec；d_sec = (current_usec − ephemeris_usec + advacnce_us) / 1e6。'
    ]"
  >
    <!-- ① current_usec → 时间 -->
    <div class="step-block">
      <div class="step"><b>1</b> current_usec → 时间</div>
      <div class="option-panel">
        <label class="field">
          <span class="form-label">current_usec（可带逗号）</span>
          <input
            v-model="usecInput"
            class="el-input__inner"
            type="text"
            inputmode="numeric"
            spellcheck="false"
            placeholder="例如 625,765,775,039,190"
          />
        </label>

        <label class="field mt-4">
          <span class="form-label">粘贴日志行（自动识别 current_usec / ephemeris_usec / advacnce_us）</span>
          <input
            v-model="logInput"
            class="el-input__inner"
            type="text"
            spellcheck="false"
            placeholder="current_usec 625765775039190,ephemeris_usec 625765775000000,advacnce_us 500"
          />
        </label>

        <div class="flex flex-wrap mt-4" style="gap:10px;align-items:center">
          <span class="form-label" style="margin:0">主显时区</span>
          <select v-model="tzLeft" class="el-input__inner unit-select">
            <option v-for="z in TZ_OPTIONS" :key="z.name" :value="z.name">{{ z.name }}</option>
          </select>
          <button type="button" class="el-button el-button--primary" @click="useNow">取当前时刻</button>
        </div>

        <div v-if="left.error" class="result-box mt-4" style="color:#e54d42">{{ left.error }}</div>
        <template v-else>
          <table class="data-table mt-4">
            <tbody>
              <tr>
                <td class="k">目标时间</td>
                <td class="v strong">{{ left.time }}</td>
              </tr>
              <tr>
                <td class="k">UTC</td>
                <td class="v">{{ left.utc }}</td>
              </tr>
              <tr>
                <td class="k">北京时间</td>
                <td class="v">{{ left.bj }}</td>
              </tr>
              <tr>
                <td class="k">tv_sec</td>
                <td class="v">{{ left.sec }}</td>
              </tr>
              <tr>
                <td class="k">tv_usec</td>
                <td class="v">{{ left.usec }}</td>
              </tr>
              <tr>
                <td class="k">Unix 秒</td>
                <td class="v">{{ left.unix }}</td>
              </tr>
              <tr>
                <td class="k">距 2006 纪元</td>
                <td class="v">{{ left.age }}</td>
              </tr>
              <tr>
                <td class="k">ephemeris_usec</td>
                <td class="v">{{ left.eph }}</td>
              </tr>
              <tr>
                <td class="k">current − ephemeris</td>
                <td class="v">{{ left.delta }}</td>
              </tr>
              <tr>
                <td class="k">d_sec</td>
                <td class="v">{{ left.dsec }}</td>
              </tr>
              <tr>
                <td class="k">advacnce_us</td>
                <td class="v">{{ left.adv }}</td>
              </tr>
            </tbody>
          </table>
          <div v-if="left.note" class="tool-note">{{ left.note }}</div>
        </template>
      </div>
    </div>

    <!-- ② 时间 → current_usec -->
    <div class="step-block">
      <div class="step"><b>2</b> 时间 → current_usec</div>
      <div class="option-panel">
        <label class="field">
          <span class="form-label">时间（YYYY-MM-DD HH:MM:SS[.ffffff]）</span>
          <input
            v-model="timeInput"
            class="el-input__inner"
            type="text"
            spellcheck="false"
            placeholder="例如 2025-10-30 15:49:35.039190 或 [2026-11-24 16:50:20.157604]"
          />
        </label>

        <div class="flex flex-wrap mt-4" style="gap:10px;align-items:center">
          <span class="form-label" style="margin:0">输入按此时区解释</span>
          <select v-model="tzRight" class="el-input__inner unit-select">
            <option v-for="z in TZ_OPTIONS" :key="z.name" :value="z.name">{{ z.name }}</option>
          </select>
        </div>

        <div v-if="right.error" class="result-box mt-4" style="color:#e54d42">{{ right.error }}</div>
        <template v-else>
          <table class="data-table mt-4">
            <tbody>
              <tr>
                <td class="k">current_usec</td>
                <td class="v strong">{{ right.usec }}</td>
              </tr>
              <tr>
                <td class="k">C 字面量</td>
                <td class="v">{{ right.clit }}</td>
              </tr>
              <tr>
                <td class="k">UTC</td>
                <td class="v">{{ right.utc }}</td>
              </tr>
              <tr>
                <td class="k">Unix 秒</td>
                <td class="v">{{ right.unix }}</td>
              </tr>
            </tbody>
          </table>
          <div v-if="right.note" class="tool-note">{{ right.note }}</div>
        </template>
      </div>
    </div>

    <div class="step-actions">
      <button type="button" class="el-button el-button--info" @click="clearAll">清空</button>
    </div>

    <!-- ③ 公式与校验 -->
    <div class="step-block">
      <div class="step"><b>3</b> 公式与校验样例</div>
      <div class="option-panel">
        <table class="data-table">
          <tbody>
            <tr>
              <td class="k">current_usec 定义</td>
              <td class="v">current_usec = (tv_sec − 1136073600) × 1000000 + tv_usec</td>
            </tr>
            <tr>
              <td class="k">反算</td>
              <td class="v">tv_sec = current_usec ÷ 1000000 + 1136073600；tv_usec = current_usec mod 1000000</td>
            </tr>
            <tr>
              <td class="k">星历比对</td>
              <td class="v">d_sec = (current_usec − ephemeris_usec + advacnce_us) / 1e6</td>
            </tr>
            <tr>
              <td class="k">校验 A</td>
              <td class="v">625765775039190 → 2025-10-30 15:49:35.039190 UTC / 2025-10-30 23:49:35.039190 北京</td>
            </tr>
            <tr>
              <td class="k">校验 B</td>
              <td class="v">659036779963412 → 2026-11-19 17:46:19.963412 UTC / 2026-11-20 01:46:19.963412 北京</td>
            </tr>
          </tbody>
        </table>
        <div class="tool-note">
          nano_log 打印的时间是宿主机本地时间（Log.cpp localtime），小数部分为 ms,us,ns 三段：
          .157604 = 157 ms + 604 µs = 157604 µs。数据来源 usec_converter.py，
          纪元与公式出自 scheduler_base.cpp:530 / bmu_oam_datacenter.cpp:283。
        </div>
      </div>
    </div>
  </ToolShell>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import ToolShell from '../../../components/ToolShell.vue'
import {
  EPOCH,
  cleanInt,
  usecToUnix,
  fmtUsec,
  fmtAtOffset,
  parseTimeToUsec,
  parseLog,
  groupInt
} from '../usekit.js'

const TZ_OPTIONS = [
  { name: 'UTC', off: 0 },
  { name: '北京时间 UTC+8', off: 8 },
  { name: 'UTC-5', off: -5 },
  { name: 'UTC+5:30', off: 5.5 }
]
const offOf = (name) => (TZ_OPTIONS.find((z) => z.name === name)?.off ?? 0)

const usecInput = ref('625765775039190')
const logInput = ref('')
const tzLeft = ref('UTC')
const timeInput = ref('2025-10-30 15:49:35.039190')
const tzRight = ref('UTC')

// 粘贴日志行 → 自动提取 current_usec 填入输入框
watch(logInput, (val) => {
  const p = parseLog(val)
  if (p.cur != null) usecInput.value = String(p.cur)
})

// ① current_usec → 时间
const left = computed(() => {
  const v = cleanInt(usecInput.value)
  if (v == null) return { error: '请输入十进制整数（可带逗号）。' }

  const off = offOf(tzLeft.value)
  const q = Math.floor(v / 1e6) // 距 2006 纪元的整秒
  const r = v - q * 1e6 // 微秒部分
  const { unixSec } = usecToUnix(v)
  const p = parseLog(logInput.value)

  const out = {
    time: fmtUsec(v, off, false),
    utc: fmtUsec(v, 0, true),
    bj: fmtUsec(v, 8, true),
    sec: groupInt(q + EPOCH),
    usec: groupInt(r),
    unix: `${groupInt(unixSec)}  (${(v / 1e6).toFixed(6)} s)`,
    age: `${groupInt(q)} 秒  (${(v / 1e6 / 86400).toFixed(4)} 天)`,
    eph: '未提供',
    delta: '未提供',
    dsec: '未提供',
    adv: '—',
    note: ''
  }

  if (p.eph != null) {
    out.eph = `${groupInt(p.eph)}  →  ${fmtUsec(p.eph, off, false)}`
    const d = v - p.eph
    const sign = d >= 0 ? '+' : '-'
    out.delta = `${sign}${groupInt(Math.abs(d))} µs  (${sign}${(Math.abs(d) / 1000).toFixed(3)} ms)`
    if (p.adv) {
      out.dsec = `${((d + p.adv) / 1e6).toFixed(6)} s`
      const nslot = 4000 / p.adv
      if (Number.isInteger(nslot)) {
        const n = nslot
        const mu = Math.log2(n)
        const extra = Number.isInteger(mu) ? `  (μ=${mu})` : ''
        out.adv = `${groupInt(p.adv)} µs  →  NR_NUM_SLOT_PER_SUBFRAME = ${n}${extra}`
      } else {
        out.adv = `${groupInt(p.adv)} µs`
      }
    } else {
      out.dsec = '需要 advacnce_us'
    }
    out.note =
      d > 0
        ? 'current_usec > ephemeris_usec：走 bmu_oam_datacenter.cpp:291 的「应用星历」分支。'
        : 'current_usec ≤ ephemeris_usec：星历尚未到生效时刻，不会应用（break）。'
  }

  return out
})

// ② 时间 → current_usec
const right = computed(() => {
  const raw = String(timeInput.value == null ? '' : timeInput.value).trim()
  if (!raw) return { error: '请输入时间。' }
  const off = offOf(tzRight.value)
  const u = parseTimeToUsec(raw, off)
  if (u == null) return { error: '无法解析，请用 YYYY-MM-DD HH:MM:SS[.ffffff]。' }
  const { unixSec } = usecToUnix(u)
  const tzLabel = off === 0 ? 'UTC' : off === 8 ? '北京时间（UTC+8）' : `UTC${off >= 0 ? '+' : ''}${off}`
  return {
    usec: groupInt(u),
    clit: `${u}UL`,
    utc: fmtUsec(u, 0, true),
    unix: groupInt(unixSec),
    note: `输入按 ${tzLabel} 解释。nano_log 的 localtime 打印若为北京时间，请切到「北京时间 UTC+8」。`
  }
})

function useNow() {
  const nowMs = Date.now()
  const unixSec = Math.floor(nowMs / 1000)
  const unixUsec = (nowMs % 1000) * 1000
  usecInput.value = String((unixSec - EPOCH) * 1e6 + unixUsec)
}

function clearAll() {
  usecInput.value = ''
  logInput.value = ''
  timeInput.value = ''
}
</script>

<style scoped>
.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.field .form-label {
  margin-right: 0;
}
.unit-select {
  width: 168px;
  flex: none;
}
.data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}
.data-table th,
.data-table td {
  border-bottom: 1px solid var(--border);
  padding: 8px 12px;
  text-align: left;
  vertical-align: top;
}
.data-table td.k {
  width: 180px;
  color: #64748b;
  white-space: nowrap;
}
.data-table td.v {
  font-family: Consolas, Menlo, monospace;
  word-break: break-all;
}
.data-table td.v.strong {
  font-size: 15px;
  font-weight: 600;
  color: var(--primary);
}
@media (max-width: 640px) {
  .data-table td.k {
    width: 120px;
  }
}
</style>
