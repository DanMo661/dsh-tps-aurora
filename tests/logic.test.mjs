import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'

const code = readFileSync(new URL('../client.js', import.meta.url), 'utf8')
let definition
const sandbox = {
  window: {
    __ModuleLoader__: {
      load(value) {
        definition = value
      },
    },
  },
}
vm.runInNewContext(code, sandbox, { filename: 'client.js' })

assert.equal(definition.id, 'dsh-tps-aurora')
const reactStub = { createElement() { return null } }
const plugin = definition.factory(name => {
  if (name === 'react') return reactStub
  throw new Error(`unexpected require: ${name}`)
})
const logic = plugin.__logic

// The colour ladder is evaluated against the rounded number the pill shows.
assert.equal(logic.formatTpsNumber(298.4), 298)
assert.equal(logic.formatTpsNumber(68.45), 68)
assert.equal(logic.tpsTier(69.9), 'red')
assert.equal(logic.tpsTier(70), 'amber')
assert.equal(logic.tpsTier(119.9), 'amber')
assert.equal(logic.tpsTier(120), 'green')
assert.equal(logic.tpsTier(179.9), 'green')
assert.equal(logic.tpsTier(180), 'blue')
assert.equal(logic.tpsTier(249.9), 'blue')
assert.equal(logic.tpsTier(250), 'violet')
assert.equal(logic.tpsTier(300), 'violet')
assert.equal(logic.tpsTier(300.1), 'ultra')

assert.equal(logic.cacheTier(100), 'green')
assert.equal(logic.cacheTier(95), 'green')
assert.equal(logic.cacheTier(94.9), 'amber')
assert.equal(logic.cacheTier(85), 'amber')
assert.equal(logic.cacheTier(84.9), 'red')

assert.equal(logic.contextUsagePercent(undefined), null)
assert.equal(logic.contextUsagePercent({ pressureTokens: 500, contextWindow: 1000 }), 50)
assert.equal(logic.contextUsagePercent({ pressureTokens: 500, projectedTokens: 700, contextWindow: 1000 }), 70)
assert.equal(logic.contextTier(50), 'green')
assert.equal(logic.contextTier(51), 'amber')
assert.equal(logic.contextTier(69), 'amber')
assert.equal(logic.contextTier(70), 'red')
assert.equal(logic.contextTier(100), 'red')
assert.equal(logic.contextTier(null), null)

const usage = {
  uncachedInputTokens: 278566,
  cacheReadTokens: 24727680,
  cacheWriteTokens: 0,
  outputTokens: 63310,
}
assert.equal(logic.cacheHitPercent(usage), 98.9)
assert.equal(logic.canonicalModel('DeepSeek-V4.1-Flash'), 'deepseek-flash')
assert.equal(logic.canonicalModel('GLM-5.3-FlashX'), 'glm-5.3-flashx')
assert.equal(logic.priceFor('deepseek-flash', false).input, 1)
assert.equal(logic.priceFor('deepseek-flash', true).output, 8)
assert.equal(logic.computeCost(usage, logic.priceFor('deepseek-flash', false)).toFixed(5), '1.02636')
assert.equal(logic.computeCost(usage, logic.priceFor('deepseek-flash', true)).toFixed(5), '2.05272')
assert.equal(logic.priceFor('a-model-with-no-price', false), null)
assert.equal(logic.formatCny(1.02636), '¥1.03')
assert.equal(logic.formatCompact(15_400_000), '15.4M')
assert.equal(logic.formatCompact(999), '999')

assert.equal(logic.isDeepSeekPeak(new Date('2026-12-15T02:00:00Z')), true)
assert.equal(logic.isDeepSeekPeak(new Date('2026-12-15T04:00:00Z')), false)
assert.equal(logic.isDeepSeekPeak(new Date('2026-12-19T02:00:00Z')), false)

// Rolling TPS: derive per-step deltas from the durable sessionStats fold,
// ignore unchanged observations, and retain only the newest 20 samples.
let rolling = logic.advanceRollingState(undefined, { decodeTokens: 5000, decodeMs: 50000, steps: 100 })
assert.equal(logic.rollingFromState(rolling), null)
for (let index = 1; index <= 25; index += 1) {
  rolling = logic.advanceRollingState(rolling, {
    decodeTokens: 5000 + index * 250,
    decodeMs: 50000 + index * 1000,
    steps: 100 + index,
  })
}
assert.equal(rolling.records.length, 20)
assert.equal(rolling.records[0].tokens, 250)
assert.equal(rolling.records[0].ms, 1000)
const recent = logic.rollingFromState(rolling)
assert.equal(recent.steps, 20)
assert.equal(recent.samples, 20)
assert.equal(recent.tokens, 5000)
assert.equal(recent.ms, 20000)
assert.equal(recent.tps, 250)
assert.equal(logic.advanceRollingState(rolling, { decodeTokens: 11250, decodeMs: 75000, steps: 125 }), rolling)
const afterUnusedStep = logic.advanceRollingState(rolling, { decodeTokens: 11250, decodeMs: 75000, steps: 126 })
assert.equal(afterUnusedStep.records.length, 20)
assert.equal(afterUnusedStep.lastSteps, 126)
assert.equal(logic.rollingFromState(null), null)

console.log('dsh-tps-aurora logic: all checks passed')
