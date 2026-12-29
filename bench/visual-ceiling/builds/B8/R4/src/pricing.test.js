import test from 'node:test'
import assert from 'node:assert/strict'
import { calculate, comparisonData, defaults, plans } from './pricing.js'

test('monthly quotes, boundaries, extras, yearly billing and add-ons', () => {
  for (const [options, plan, price] of [
    [{}, 'Team', 61],
    [{ seats: 3, storage: 10 }, 'Starter', 0],
    [{ seats: 4, storage: 10 }, 'Team', 49],
    [{ seats: 3, storage: 11 }, 'Team', 49],
    [{ seats: 10, storage: 1000 }, 'Team', 49],
    [{ storage: 1001 }, 'Business', 199],
    [{ seats: 34 }, 'Team', 193],
    [{ seats: 35 }, 'Business', 199],
    [{ seats: 50 }, 'Business', 199],
    [{ seats: 60 }, 'Business', 249],
    [{ seats: 60, yearly: true }, 'Business', 2490],
    [{ seats: 8, yearly: true }, 'Team', 490],
    [{ seats: 2, storage: 10, audit: true }, 'Business', 203],
    [{ seats: 200, storage: 10000, audit: true, yearly: true }, 'Business', 13490],
  ]) {
    const { best } = calculate({ ...defaults, ...options })
    assert.equal(best.plan.name, plan)
    assert.equal(best.total, price)
  }
})
test('all unmet needs are explained and no plan is recommended above 10 TB', () => {
  for (const storage of [10001, 20000]) {
    const { quotes, best } = calculate({ ...defaults, storage, audit: true })
    assert.equal(best, null)
    assert.deepEqual(
      quotes.map((q) => q.issues.length),
      [3, 2, 1],
    )
  }
})
test('lowest eligible price over every seat count', () => {
  for (let seats = 1; seats <= 200; seats++) {
    for (const storage of [10, 500, 1000, 1001, 10000]) {
      for (const audit of [true, false]) {
        const { best } = calculate({ seats, storage, audit })
        const costs = [
          seats <= 3 && storage <= 10 && !audit ? 0 : Infinity,
          storage <= 1000 && !audit ? 49 + 6 * Math.max(0, seats - 10) : Infinity,
          199 + 5 * Math.max(0, seats - 50) + (audit ? seats * 2 : 0),
        ]
        assert.equal(best.total, Math.min(...costs))
        assert.equal(costs[plans.indexOf(best.plan)], best.total)
      }
    }
  }
})

test('comparisons preserve bills and only normalise mixed periods', () => {
  const monthly = { ...defaults, seats: 60 }
  const yearly = { ...monthly, yearly: true }
  const team = { ...yearly, seats: 8 }
  for (const [saved, mixed, expected] of [
    [[yearly, team], false, [2490, 490]],
    [[monthly, defaults], false, [249, 61]],
    [[monthly, yearly, team], true, [2988, 2490, 490]],
    [[{ ...defaults, seats: 1, storage: 10 }, defaults], false, [0, 61]],
    [[team, { ...team, seats: 9 }], false, [490, 490]],
    [[], false, []],
  ]) {
    const result = comparisonData(saved)
    assert.equal(result.mixed, mixed)
    assert.deepEqual(
      result.columns.map((s) => s.comparable),
      expected,
    )
    assert.equal(result.highest, Math.max(0, ...expected))
    assert.equal(result.lowest, expected.length ? Math.min(...expected) : 0)
    assert.deepEqual(
      result.columns.map((s) => s.total),
      saved.map((s) => calculate(s).best.total),
    )
  }
})
