/*
 * dsh-tps-aurora — the Client half.
 *
 * Replaces Chat's two composer.dock entries (`activity` and `usage`) through
 * the public slots API. It reads only documented Session projections:
 * sessionStats, tokenUsage, and modelSelection.
 */
window.__ModuleLoader__.load({
  id: 'dsh-tps-aurora',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const NS = 'tpsAurora'
    const RECENT_TPS_STEPS = 20
    const CONTEXT_WARN_PERCENT = 70
    const CONTEXT_DANGER_PERCENT = 90
    let chatSettingsForm = null

    function getPerformanceUsageSnapshot() {
      return chatSettingsForm?.getSnapshot().value?.performanceUsage ?? 'detailed'
    }

    function subscribePerformanceUsage(listener) {
      return chatSettingsForm ? chatSettingsForm.subscribe(listener) : () => {}
    }

    function usePerformanceUsageMode() {
      return React.useSyncExternalStore(subscribePerformanceUsage, getPerformanceUsageSnapshot)
    }

    const zh = {
      counts: '{turns} 轮 {steps} 步',
      'counts.tooltip': '会话统计：{turns} 轮、{steps} 步。\n步数含完成、失败和取消的步骤。',
      tokens: '{value} tok',
      'tokens.tooltip': '本会话 token 总量：{total}\n输入 {input} · 输出 {output} · 其中缓存命中 {cache}',
      'cache.hit': '缓存命中 {percent}%',
      'cache.tooltip': '缓存命中率：{percent}%\n缓存读取 token ÷ 计费输入 token。95% 及以上为绿色，85% 及以上为黄色，其余为红色。',
      'speed.tooltip': '近期输出速度：{tps} tok/s（{tier}）\n最近 {steps} 个已完成步骤的解码输出 token ÷ 解码用时；不含首 token 等待。\n全程平均：{average} tok/s',
      'speed.tooltip.session': '全程平均输出速度：{tps} tok/s（{tier}）\n解码输出 token ÷ 解码用时；不含首 token 等待。',
      'tier.red': '低速',
      'tier.amber': '平稳',
      'tier.green': '流畅',
      'tier.blue': '飞快',
      'tier.violet': '狂飙',
      'tier.ultra': '极光',
      'session.label': '本会话',
      'session.cost': '≈ {amount}',
      'session.unknown': '≈ —',
      'session.nomodel': '未知模型',
      'session.rate': '单价（元/百万 token）：未命中输入 {input} · 缓存命中 {hit} · 输出 {output}',
      'session.tooltip': '本会话估算花费：{amount}\n模型：{model} · {period}\n{rate}\n实际以官方账单为准。',
      'session.period.peak': '高峰时段价',
      'session.period.offPeak': '空闲时段价',
      'session.period.list': '按 $1≈¥7.2 折算价',
      'session.norate.tooltip': '本会话估算花费：—\n模型：{model}\n暂无此模型价目，无法估算。',
    }

    const en = {
      counts: '{turns} turns · {steps} steps',
      'counts.tooltip': 'Session totals: {turns} turns · {steps} steps.\nSteps include completed, failed, and cancelled steps.',
      tokens: '{value} tok',
      'tokens.tooltip': 'Session token total: {total}\nInput {input} · output {output} · cache hits {cache}',
      'cache.hit': 'Cache hit {percent}%',
      'cache.tooltip': 'Cache hit rate: {percent}%\nCache reads ÷ billed input tokens. Green at 95%+, yellow at 85%+, red below.',
      'speed.tooltip': 'Recent output speed: {tps} tok/s ({tier})\nToken-weighted across the last {steps} completed steps: decode tokens ÷ decode time (excludes time to first token).\nWhole-session average: {average} tok/s',
      'speed.tooltip.session': 'Whole-session average output speed: {tps} tok/s ({tier})\nDecode tokens ÷ decode time; excludes time to first token.',
      'tier.red': 'slow',
      'tier.amber': 'steady',
      'tier.green': 'quick',
      'tier.blue': 'fast',
      'tier.violet': 'blazing',
      'tier.ultra': 'aurora',
      'session.label': 'session',
      'session.cost': '≈ {amount}',
      'session.unknown': '≈ —',
      'session.nomodel': 'unknown model',
      'session.rate': 'Price per million tokens: input {input} · cache {hit} · output {output}',
      'session.tooltip': 'Estimated session cost: {amount}\nModel: {model} · {period}\n{rate}\nEstimate only; the official bill is authoritative.',
      'session.period.peak': 'peak-hour price',
      'session.period.offPeak': 'off-peak price',
      'session.period.list': 'USD list price × ¥7.2 per $1',
      'session.norate.tooltip': 'Estimated session cost: —\nModel: {model}\nNo price available for this model.',
    }

    // Colour tokens are tuned for the light surface, with a brighter set for
    // the DSH dark theme. Text contrast was checked against each chip tint.
    const STYLE = `
.tpsa-root {
  --tpsa-red: #c92a3a;
  --tpsa-amber: #936000;
  --tpsa-green: #087f5b;
  --tpsa-blue: #1668dc;
  --tpsa-violet: #7a4bd6;
  --tpsa-gold: #8a5a00;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  color: var(--dsw-alias-label-tertiary, #8a8a8a);
  font-family: inherit;
  font-size: 12px;
  line-height: 20px;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0;
  white-space: nowrap;
  vertical-align: middle;
}
body[data-ds-dark-theme] .tpsa-root {
  --tpsa-red: #ff8b93;
  --tpsa-amber: #ffd166;
  --tpsa-green: #5ee6a8;
  --tpsa-blue: #80c0ff;
  --tpsa-violet: #c9a7ff;
  --tpsa-gold: #ffd58b;
}
.tpsa-icon {
  display: block;
  width: 14px;
  height: 14px;
  flex: none;
  opacity: .78;
}
.tpsa-soft {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  box-sizing: border-box;
  height: 20px;
  padding: 0 8px 0 6px;
  border-radius: 999px;
  background-color: color-mix(in srgb, var(--dsw-alias-label-primary, #111) 4%, transparent);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--dsw-alias-label-primary, #111) 10%, transparent);
  color: var(--dsw-alias-label-secondary, #555);
  font-weight: 500;
  white-space: nowrap;
  transition: background-color 180ms ease, box-shadow 180ms ease, color 180ms ease;
}
.tpsa-soft .tpsa-icon {
  width: 13px;
  height: 13px;
  opacity: .58;
}
/* The native ContextMeter is a direct sibling in the same dock, not a slot.
   Restyle its stable button shape so it belongs to the pill family without
   replacing its click-to-breakdown behaviour. The tier comes from our
   ActivityHud's data-context-tier attribute via :has(). */
[data-composer-dock] button[aria-haspopup="dialog"] {
  box-sizing: border-box;
  gap: 5px;
  height: 20px;
  padding: 0 8px 0 6px;
  border: 0;
  border-radius: 999px;
  background-color: color-mix(in srgb, var(--tpsa-ctx, var(--dsw-alias-brand-primary, #3964fe)) 8%, transparent);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--tpsa-ctx, var(--dsw-alias-brand-primary, #3964fe)) 24%, transparent);
  color: var(--tpsa-ctx, var(--dsw-alias-brand-primary, #3964fe));
  font-family: inherit;
  font-size: 12px;
  font-weight: 500;
  line-height: 20px;
  transition: background-color 180ms ease, box-shadow 180ms ease, color 180ms ease;
}
[data-composer-dock] button[aria-haspopup="dialog"]:hover {
  background-color: color-mix(in srgb, var(--tpsa-ctx, var(--dsw-alias-brand-primary, #3964fe)) 15%, transparent);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--tpsa-ctx, var(--dsw-alias-brand-primary, #3964fe)) 32%, transparent);
  color: var(--tpsa-ctx, var(--dsw-alias-brand-primary, #3964fe));
}
[data-composer-dock] button[aria-haspopup="dialog"][aria-expanded="true"] {
  background-color: color-mix(in srgb, var(--tpsa-ctx, var(--dsw-alias-brand-primary, #3964fe)) 18%, transparent);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--tpsa-ctx, var(--dsw-alias-brand-primary, #3964fe)) 36%, transparent);
  color: var(--tpsa-ctx, var(--dsw-alias-brand-primary, #3964fe));
}
[data-composer-dock] button[aria-haspopup="dialog"] svg circle:first-of-type {
  stroke: color-mix(in srgb, var(--tpsa-ctx, var(--dsw-alias-brand-primary, #3964fe)) 22%, transparent);
}
[data-composer-dock] button[aria-haspopup="dialog"] svg circle:last-of-type {
  stroke: var(--tpsa-ctx, var(--dsw-alias-brand-primary, #3964fe));
}
[data-composer-dock]:has([data-dsh-tps-aurora="activity"][data-context-tier="green"]) button[aria-haspopup="dialog"] {
  --tpsa-ctx: #087f5b;
}
[data-composer-dock]:has([data-dsh-tps-aurora="activity"][data-context-tier="amber"]) button[aria-haspopup="dialog"] {
  --tpsa-ctx: #936000;
}
[data-composer-dock]:has([data-dsh-tps-aurora="activity"][data-context-tier="red"]) button[aria-haspopup="dialog"] {
  --tpsa-ctx: #c92a3a;
  animation: tpsa-context-alert 2.6s ease-in-out infinite;
}
body[data-ds-dark-theme] [data-composer-dock]:has([data-dsh-tps-aurora="activity"][data-context-tier="green"]) button[aria-haspopup="dialog"] {
  --tpsa-ctx: #5ee6a8;
}
body[data-ds-dark-theme] [data-composer-dock]:has([data-dsh-tps-aurora="activity"][data-context-tier="amber"]) button[aria-haspopup="dialog"] {
  --tpsa-ctx: #ffd166;
}
body[data-ds-dark-theme] [data-composer-dock]:has([data-dsh-tps-aurora="activity"][data-context-tier="red"]) button[aria-haspopup="dialog"] {
  --tpsa-ctx: #ff8b93;
}
@keyframes tpsa-context-alert {
  0%, 100% { box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--tpsa-ctx) 28%, transparent); }
  50% { box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--tpsa-ctx) 46%, transparent), 0 0 0 3px color-mix(in srgb, var(--tpsa-ctx) 16%, transparent); }
}
.tpsa-chip {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  height: 20px;
  padding: 0 8px;
  border: 0;
  border-radius: 999px;
  background-color: color-mix(in srgb, var(--tpsa-c) 9%, transparent);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--tpsa-c) 25%, transparent);
  color: var(--tpsa-c);
  font: inherit;
  line-height: 20px;
  white-space: nowrap;
  transition: background-color 180ms ease, box-shadow 180ms ease, color 180ms ease;
}
@media (hover: hover) {
  .tpsa-chip:hover {
    background-color: color-mix(in srgb, var(--tpsa-c) 15%, transparent);
  }
}
.tpsa-speed {
  position: relative;
  gap: 4px;
  padding: 0 8px 0 7px;
  isolation: isolate;
}
.tpsa-speed::before {
  content: '';
  width: 5px;
  height: 5px;
  flex: none;
  border-radius: 50%;
  background: var(--tpsa-c);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--tpsa-c) 18%, transparent);
}
.tpsa-speedNum {
  font-size: 12px;
  font-weight: 650;
  letter-spacing: .01em;
}
.tpsa-speedUnit {
  margin-left: -1px;
  font-size: 10px;
  font-weight: 600;
  letter-spacing: .03em;
  opacity: .76;
}
.tpsa-cache {
  gap: 4px;
  padding: 0 8px 0 7px;
}
.tpsa-cache::before {
  content: '';
  width: 5px;
  height: 5px;
  flex: none;
  border-radius: 50%;
  background: var(--tpsa-c);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--tpsa-c) 18%, transparent);
}
.tpsa-cacheValue {
  font-weight: 650;
  letter-spacing: .01em;
}
.tpsa-cost {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  box-sizing: border-box;
  height: 20px;
  padding: 0 8px 0 5px;
  border-radius: 999px;
  background-color: color-mix(in srgb, var(--tpsa-gold) 8%, transparent);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--tpsa-gold) 20%, transparent);
  color: var(--tpsa-gold);
  white-space: nowrap;
}
.tpsa-coin {
  display: inline-grid;
  place-items: center;
  width: 14px;
  height: 14px;
  flex: none;
  border-radius: 50%;
  background: linear-gradient(145deg, #ffe8a3 0%, #efb33e 100%);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, .65), 0 0 0 1px rgba(123, 83, 0, .2);
  color: #513500;
  font-family: ui-sans-serif, system-ui, sans-serif;
  font-size: 10px;
  font-weight: 800;
  line-height: 1;
}
.tpsa-costLabel {
  font-size: 10.5px;
  font-weight: 500;
  letter-spacing: .02em;
  opacity: .82;
}
.tpsa-costValue {
  font-size: 12px;
  font-weight: 650;
  letter-spacing: .01em;
}
/* Above 300 tok/s: an aurora ribbon, a soft halo and three drifting sparks. */
.tpsa-speed[data-tier="ultra"] {
  background-color: transparent;
  background-image: linear-gradient(105deg, #43238f 0%, #1e4ed8 26%, #0e7490 50%, #5b21b6 76%, #43238f 100%);
  /* A 200% image tiles exactly after a 200% background-position shift;
     identical end stops make that wrap invisible. */
  background-size: 200% 100%;
  color: #fff;
  box-shadow: 0 0 0 1px rgba(165, 180, 252, .55), 0 5px 18px -6px rgba(59, 130, 246, .9), inset 0 1px 0 rgba(255, 255, 255, .28);
  animation: tpsa-aurora 4.2s linear infinite;
}
.tpsa-speed[data-tier="ultra"]::before {
  background: #ecfeff;
  box-shadow: 0 0 0 2px rgba(236, 254, 255, .22), 0 0 9px #67e8f9;
}
.tpsa-speed[data-tier="ultra"] .tpsa-speedUnit {
  opacity: .9;
}
.tpsa-spark {
  position: absolute;
  z-index: 2;
  pointer-events: none;
  color: #a5f3fc;
  font-size: 9px;
  line-height: 1;
  text-shadow: 0 0 8px rgba(103, 232, 249, .95);
  animation: tpsa-spark 1.8s ease-in-out infinite;
}
.tpsa-spark-a {
  top: -7px;
  right: 2px;
}
.tpsa-spark-b {
  bottom: -7px;
  left: 9px;
  color: #e9d5ff;
  font-size: 8px;
  animation-delay: .55s;
}
.tpsa-spark-c {
  top: 0;
  right: -10px;
  color: #fde68a;
  font-size: 7px;
  animation-delay: 1.05s;
}
.tpsa-burst {
  position: absolute;
  inset: -3px;
  z-index: -1;
  border: 1.5px solid rgba(147, 197, 253, .95);
  border-radius: 999px;
  pointer-events: none;
  animation: tpsa-burst .9s ease-out both;
}
@keyframes tpsa-aurora {
  from { background-position: 0% 50%; }
  to { background-position: 200% 50%; }
}
@keyframes tpsa-spark {
  0%, 100% { opacity: 0; transform: translateY(1px) scale(.55) rotate(0deg); }
  40% { opacity: 1; transform: translateY(-1px) scale(1) rotate(15deg); }
  70% { opacity: .65; transform: translateY(0) scale(.82) rotate(30deg); }
}
@keyframes tpsa-burst {
  from { opacity: .85; transform: scale(.96); }
  to { opacity: 0; transform: scale(1.25); }
}
@media (max-width: 760px) {
  .tpsa-costLabel { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .tpsa-speed[data-tier="ultra"] { animation: none; background-position: 35% 50%; }
  .tpsa-spark, .tpsa-burst { display: none; }
  [data-composer-dock]:has([data-dsh-tps-aurora="activity"][data-context-tier="red"]) button[aria-haspopup="dialog"] { animation: none; }
}
`

    // Official DeepSeek prices are CNY per million tokens (off-peak / peak,
    // effective 2026-12). Other configured providers use models.dev USD list
    // prices at the fixed display rate below; the UI labels the number “≈”.
    const USD_CNY = 7.2
    const usdPrice = (input, hit, output) => ({
      input: Number((input * USD_CNY).toFixed(4)),
      hit: Number((hit * USD_CNY).toFixed(4)),
      output: Number((output * USD_CNY).toFixed(4)),
    })
    const PRICES = {
      'deepseek-flash': { input: 1, hit: 0.02, output: 4, deepseek: true },
      'deepseek-v4-pro': { input: 4.5, hit: 0.15, output: 13.5, deepseek: true },
      'glm-5.3': usdPrice(1.4, 0.26, 4.4),
      'glm-5.3-flash': usdPrice(0.15, 0.03, 0.5),
      'glm-5.3-flashx': usdPrice(0.37, 0.075, 1.25),
      'glm-5.4': usdPrice(1.4, 0.26, 4.4),
      'glm-5.2': usdPrice(1.4, 0.26, 4.4),
      'glm-5.1': usdPrice(1.4, 0.26, 4.4),
      'glm-5': usdPrice(1, 0.2, 3.2),
      'glm-5-turbo': usdPrice(1.2, 0.24, 4),
      'glm-4.7': usdPrice(0.6, 0.11, 2.2),
      'glm-4.7-flashx': usdPrice(0.07, 0.01, 0.4),
      'mimo-v2.6-pro': usdPrice(0.435, 0.0036, 0.87),
      'mimo-v2.6-pro-ultraspeed': usdPrice(4.35, 0.036, 8.7),
      'mimo-v2.6-flash': usdPrice(0.14, 0.0028, 0.28),
    }
    const MODEL_ALIASES = {
      'deepseek-v4-flash': 'deepseek-flash',
      'deepseek-v4-flash-vision-exp': 'deepseek-flash',
      'deepseek-v4.1-flash': 'deepseek-flash',
      'deepseek-v4.1-flash-1017': 'deepseek-flash',
      'deepseek-v4.1-flash-1214': 'deepseek-flash',
      'deepseek-v4-pro-0813': 'deepseek-v4-pro',
    }

    function normalizeModel(model) {
      return String(model).trim().toLowerCase().replace(/^.*\//, '')
    }

    function canonicalModel(model) {
      const key = normalizeModel(model)
      return MODEL_ALIASES[key] ?? key
    }

    /** DeepSeek's documented peak windows, in UTC, Monday–Friday. */
    function isDeepSeekPeak(date = new Date()) {
      const day = date.getUTCDay()
      if (day === 0 || day === 6) return false
      const hour = date.getUTCHours()
      return (hour >= 1 && hour < 4) || (hour >= 6 && hour < 10)
    }

    function priceFor(model, peak = false) {
      if (!model) return null
      const base = PRICES[canonicalModel(model)]
      if (!base) return null
      const factor = base.deepseek && peak ? 2 : 1
      return {
        input: base.input * factor,
        hit: base.hit * factor,
        output: base.output * factor,
        deepseek: Boolean(base.deepseek),
        peakApplied: factor === 2,
      }
    }

    function computeCost(usage, rate) {
      if (!usage || !rate) return null
      const inputTokens = (usage.uncachedInputTokens ?? 0) + (usage.cacheWriteTokens ?? 0)
      return (
        inputTokens * rate.input
        + (usage.cacheReadTokens ?? 0) * rate.hit
        + (usage.outputTokens ?? 0) * rate.output
      ) / 1_000_000
    }

    function cacheHitPercent(usage) {
      if (!usage) return null
      const billed = (usage.uncachedInputTokens ?? 0) + (usage.cacheReadTokens ?? 0) + (usage.cacheWriteTokens ?? 0)
      if (!(billed > 0)) return null
      const percent = Math.min(100, Math.max(0, (usage.cacheReadTokens ?? 0) / billed * 100))
      return Math.round(percent * 10) / 10
    }

    function cacheTier(percent) {
      if (percent >= 95) return 'green'
      if (percent >= 85) return 'amber'
      return 'red'
    }

    /** Same occupancy reading as the shipped ContextMeter (projected, then rounded). */
    function contextUsagePercent(pressure) {
      if (!pressure) return null
      const used = pressure.projectedTokens ?? pressure.pressureTokens
      const capacity = pressure.contextWindow
      if (typeof used !== 'number' || typeof capacity !== 'number' || !(capacity > 0)) return null
      return Math.min(100, Math.round(used / capacity * 100))
    }

    function contextTier(percent) {
      if (percent === null || percent === undefined) return null
      if (percent >= CONTEXT_DANGER_PERCENT) return 'red'
      if (percent >= CONTEXT_WARN_PERCENT) return 'amber'
      return 'green'
    }

    function tpsTier(value) {
      if (value > 300) return 'ultra'
      if (value >= 250) return 'violet'
      if (value >= 180) return 'blue'
      if (value >= 120) return 'green'
      if (value >= 70) return 'amber'
      return 'red'
    }

    /** Same display rounding as the shipped pill: whole tokens from ten up. */
    function formatTpsNumber(value) {
      const clamped = Math.max(0, value)
      return clamped >= 10 ? Math.round(clamped) : Math.round(clamped * 10) / 10
    }

    const emptyRolling = () => ({ lastTokens: null, lastMs: null, lastSteps: null, records: [] })
    const rollingCache = new Map()

    /**
     * Observe the durable sessionStats fold and keep deltas for the newest
     * RECENT_TPS_STEPS completed samples. Unlike the chat window, the projection
     * is independent of paging and compaction, so a 100+ turn session remains
     * responsive and a reload can resume from localStorage.
     */
    function advanceRollingState(state, stats) {
      const base = state ?? emptyRolling()
      if (!stats) return base
      const tokens = stats.decodeTokens ?? 0
      const ms = stats.decodeMs ?? 0
      const steps = stats.steps ?? 0
      if (base.lastTokens === null || base.lastMs === null || base.lastSteps === null) {
        return { ...base, lastTokens: tokens, lastMs: ms, lastSteps: steps }
      }
      const same = tokens === base.lastTokens && ms === base.lastMs && steps === base.lastSteps
      if (same) return base
      if (tokens > base.lastTokens && ms > base.lastMs) {
        const record = {
          tokens: tokens - base.lastTokens,
          ms: ms - base.lastMs,
          steps: Math.max(1, steps - base.lastSteps),
        }
        return {
          lastTokens: tokens,
          lastMs: ms,
          lastSteps: steps,
          records: [...base.records, record].slice(-RECENT_TPS_STEPS),
        }
      }
      // A step without decode data (or a reset) advances the baseline without
      // inventing a sample.
      return { ...base, lastTokens: tokens, lastMs: ms, lastSteps: steps }
    }

    function rollingFromState(state) {
      const records = state?.records ?? []
      if (records.length === 0) return null
      let tokens = 0
      let ms = 0
      let steps = 0
      for (const record of records) {
        tokens += record.tokens
        ms += record.ms
        steps += record.steps
      }
      if (!(ms > 0)) return null
      return { tps: tokens / (ms / 1000), steps, tokens, ms }
    }

    function rollingKey(sessionId) {
      return `dsh-tps-aurora:rolling:v1:${sessionId}`
    }

    function loadRolling(sessionId) {
      const cached = rollingCache.get(sessionId)
      if (cached) return cached
      let state = emptyRolling()
      try {
        const raw = window.localStorage.getItem(rollingKey(sessionId))
        if (raw) {
          const saved = JSON.parse(raw)
          if (
            saved && Array.isArray(saved.records)
            && saved.records.every(record =>
              record && Number.isFinite(record.tokens) && record.tokens >= 0
              && Number.isFinite(record.ms) && record.ms >= 0
              && Number.isFinite(record.steps) && record.steps >= 0)
          ) state = { ...emptyRolling(), ...saved }
        }
      } catch {}
      rollingCache.set(sessionId, state)
      return state
    }

    function observeRolling(sessionId, stats) {
      if (!sessionId) return emptyRolling()
      const previous = loadRolling(sessionId)
      const next = advanceRollingState(previous, stats)
      if (next !== previous) {
        rollingCache.set(sessionId, next)
        try {
          window.localStorage.setItem(rollingKey(sessionId), JSON.stringify(next))
        } catch {}
      }
      return next
    }

    function formatPercent(value) {
      const rounded = Math.round(value * 10) / 10
      return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1)
    }

    function formatCompact(value) {
      const scaled = candidate => (candidate >= 100 ? String(Math.round(candidate)) : String(Math.round(candidate * 10) / 10))
      if (value < 1_000) return String(value)
      if (value < 1_000_000) return `${scaled(value / 1_000)}K`
      return `${scaled(value / 1_000_000)}M`
    }

    function formatCny(value) {
      if (!Number.isFinite(value) || value <= 0) return '¥0.00'
      if (value >= 1) return `¥${value.toFixed(2)}`
      if (value >= 0.01) return `¥${value.toFixed(3)}`
      return `¥${value.toFixed(4)}`
    }

    function formatRate(value) {
      return String(Number(value.toFixed(2)))
    }

    function tierStyle(tier) {
      return { '--tpsa-c': `var(--tpsa-${tier === 'ultra' ? 'violet' : tier})` }
    }

    function GaugeIcon() {
      return h(
        'svg',
        {
          className: 'tpsa-icon',
          viewBox: '0 0 16 16',
          width: 14,
          height: 14,
          fill: 'none',
          'aria-hidden': 'true',
        },
        h('path', {
          d: 'M2.5 10.6a5.7 5.7 0 1 1 11 0',
          stroke: 'currentColor',
          strokeWidth: 1.35,
          strokeLinecap: 'round',
        }),
        h('path', {
          d: 'M8 9.3 10.9 5.5',
          stroke: 'currentColor',
          strokeWidth: 1.45,
          strokeLinecap: 'round',
        }),
        h('circle', { cx: 8, cy: 9.3, r: 1.15, fill: 'currentColor' }),
      )
    }

    function DatabaseIcon() {
      return h(
        'svg',
        {
          className: 'tpsa-icon',
          viewBox: '0 0 16 16',
          width: 14,
          height: 14,
          fill: 'none',
          'aria-hidden': 'true',
        },
        h('ellipse', {
          cx: 8,
          cy: 3.8,
          rx: 4.5,
          ry: 1.9,
          stroke: 'currentColor',
          strokeWidth: 1.25,
        }),
        h('path', {
          d: 'M3.5 3.8v4.1c0 1.1 2 1.9 4.5 1.9s4.5-.8 4.5-1.9V3.8',
          stroke: 'currentColor',
          strokeWidth: 1.25,
          strokeLinecap: 'round',
        }),
        h('path', {
          d: 'M3.5 7.9v4.1c0 1.1 2 1.9 4.5 1.9s4.5-.8 4.5-1.9V7.9',
          stroke: 'currentColor',
          strokeWidth: 1.25,
          strokeLinecap: 'round',
        }),
      )
    }

    function ActivityHud(props) {
      const useProjection = props.useProjection
      const t = props.t
      const stats = useProjection('sessionStats')
      const usage = useProjection('tokenUsage')
      const selection = useProjection('modelSelection')
      const pressure = useProjection('contextPressure')
      const compact = usePerformanceUsageMode() === 'compact'

      const recent = rollingFromState(observeRolling(props.sessionId, stats))
      const sessionTps = stats && stats.decodeMs > 0 ? stats.decodeTokens / (stats.decodeMs / 1000) : null
      const tps = recent ? recent.tps : sessionTps
      const tpsNumber = tps === null ? null : formatTpsNumber(tps)
      const tier = tpsNumber === null ? null : tpsTier(tpsNumber)
      const ultra = tier === 'ultra'

      const wasUltra = React.useRef(false)
      const [burstKey, setBurstKey] = React.useState(0)
      React.useEffect(() => {
        if (ultra && !wasUltra.current) setBurstKey(key => key + 1)
        wasUltra.current = ultra
      }, [ultra])

      if (!stats || stats.steps === 0) return null

      const contextPercent = contextUsagePercent(pressure)
      const contextLevel = contextTier(contextPercent)
      const countsText = t('counts', { turns: stats.turns, steps: stats.steps })
      const countsTitle = t('counts.tooltip', { turns: stats.turns, steps: stats.steps })
      const speedTitle = tpsNumber === null ? undefined : recent
        ? t('speed.tooltip', {
            tps: tpsNumber,
            tier: t(`tier.${tier}`),
            steps: recent.steps,
            average: sessionTps === null ? '—' : formatTpsNumber(sessionTps),
          })
        : t('speed.tooltip.session', { tps: tpsNumber, tier: t(`tier.${tier}`) })

      let costChip = null
      if (usage) {
        const model = selection?.lastUsed ?? selection?.next ?? null
        const peak = isDeepSeekPeak()
        const rate = model ? priceFor(model.model, peak) : null
        const cost = rate ? computeCost(usage, rate) : null
        const modelName = model?.model ?? t('session.nomodel')
        const period = rate ? t(rate.peakApplied ? 'session.period.peak' : rate.deepseek ? 'session.period.offPeak' : 'session.period.list') : ''
        const title = rate
          ? t('session.tooltip', {
              amount: t('session.cost', { amount: formatCny(cost) }),
              model: modelName,
              period,
              rate: t('session.rate', {
                input: formatRate(rate.input),
                hit: formatRate(rate.hit),
                output: formatRate(rate.output),
              }),
            })
          : t('session.norate.tooltip', { model: modelName })
        costChip = h(
          'span',
          { className: 'tpsa-cost', title, 'data-cost-known': cost !== null ? 'true' : 'false' },
          h('span', { className: 'tpsa-coin', 'aria-hidden': 'true' }, '¥'),
          h('span', { className: 'tpsa-costLabel' }, t('session.label')),
          h(
            'span',
            { className: 'tpsa-costValue' },
            cost === null ? t('session.unknown') : t('session.cost', { amount: formatCny(cost) }),
          ),
        )
      }

      return h(
        'span',
        {
          className: 'tpsa-root',
          'data-dsh-tps-aurora': 'activity',
          'data-context-tier': contextLevel ?? undefined,
          'data-performance-usage': compact ? 'compact' : 'detailed',
        },
        compact
          ? null
          : h(
              'span',
              { className: 'tpsa-soft tpsa-counts', title: countsTitle },
              h(GaugeIcon),
              h('span', null, countsText),
            ),
        tpsNumber !== null
          ? h(
              'span',
              {
                className: 'tpsa-chip tpsa-speed',
                'data-tier': tier,
                style: tierStyle(tier),
                title: speedTitle,
                'aria-label': speedTitle,
              },
              ultra && burstKey > 0
                ? h('span', { key: burstKey, className: 'tpsa-burst', 'aria-hidden': 'true' })
                : null,
              h('span', { className: 'tpsa-speedNum' }, tpsNumber),
              h('span', { className: 'tpsa-speedUnit' }, 'tok/s'),
              ultra
                ? [
                    h('span', { key: 'a', className: 'tpsa-spark tpsa-spark-a', 'aria-hidden': 'true' }, '✦'),
                    h('span', { key: 'b', className: 'tpsa-spark tpsa-spark-b', 'aria-hidden': 'true' }, '✧'),
                    h('span', { key: 'c', className: 'tpsa-spark tpsa-spark-c', 'aria-hidden': 'true' }, '✦'),
                  ]
                : null,
            )
          : null,
        costChip,
      )
    }

    function UsageHud(props) {
      const useProjection = props.useProjection
      const t = props.t
      const compact = usePerformanceUsageMode() === 'compact'
      const usage = useProjection('tokenUsage')
      if (!usage) return null

      const billed = (usage.uncachedInputTokens ?? 0) + (usage.cacheReadTokens ?? 0) + (usage.cacheWriteTokens ?? 0)
      const total = billed + (usage.outputTokens ?? 0)
      if (total === 0) return null

      const percent = cacheHitPercent(usage)
      const percentText = percent === null ? null : formatPercent(percent)
      const tier = percent === null ? null : cacheTier(percent)
      const cacheTitle = percent === null ? undefined : t('cache.tooltip', { percent: percentText })
      const tokenText = t('tokens', { value: formatCompact(total) })
      const tokensTitle = t('tokens.tooltip', {
        total: tokenText,
        input: formatCompact(billed),
        output: formatCompact(usage.outputTokens ?? 0),
        cache: formatCompact(usage.cacheReadTokens ?? 0),
      })

      return h(
        'span',
        {
          className: 'tpsa-root',
          'data-dsh-tps-aurora': 'usage',
          'data-performance-usage': compact ? 'compact' : 'detailed',
        },
        compact
          ? null
          : h(
              'span',
              { className: 'tpsa-soft tpsa-total', title: tokensTitle },
              h(DatabaseIcon),
              h('span', null, tokenText),
            ),
        percent === null
          ? null
          : h(
              'span',
              {
                className: 'tpsa-chip tpsa-cache',
                'data-tier': tier,
                style: tierStyle(tier),
                title: cacheTitle,
                'aria-label': cacheTitle,
              },
              h('span', { className: 'tpsa-cacheValue' }, t('cache.hit', { percent: percentText })),
            ),
      )
    }

    function apply(ctx) {
      chatSettingsForm = ctx.configForms?.get?.('ui-chat') ?? null

      ctx.effect(() => {
        const style = document.createElement('style')
        style.setAttribute('data-dsh-tps-aurora', '')
        style.textContent = STYLE
        document.head.appendChild(style)
        return () => style.remove()
      }, 'dsh-tps-aurora: styles')

      ctx.effect(
        () => ctx.locale.register(NS, { zh, en }),
        'dsh-tps-aurora: dictionaries',
      )

      ctx.slots.inject('conversation.composer.dock', function* () {
        yield ctx.slots.register(
          { name: 'conversation.composer.dock', id: 'activity', order: 0, priority: -1, locale: NS },
          ActivityHud,
        )
        yield ctx.slots.register(
          { name: 'conversation.composer.dock', id: 'usage', order: 1, priority: -1, locale: NS },
          UsageHud,
        )
      })
    }

    return {
      inject: ['slots', 'locale', 'configForms'],
      apply,
      __logic: {
        tpsTier,
        cacheTier,
        cacheHitPercent,
        contextUsagePercent,
        contextTier,
        formatTpsNumber,
        advanceRollingState,
        rollingFromState,
        formatCompact,
        formatCny,
        priceFor,
        computeCost,
        isDeepSeekPeak,
        canonicalModel,
      },
    }
  },
})
