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

console.log('dsh-tps-aurora logic: all checks passed')
