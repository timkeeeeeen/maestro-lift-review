import test from 'node:test'
import assert from 'node:assert/strict'
import { review } from './engine.mjs'

const example = {
  control: '20', test: '24', end: '2026-12-01T23:59',
  asOf: '2026-12-06T12:00', status: 'Lift detected'
}
const run = changes => review({ ...example, ...changes })
const bounds = (control, test) => {
  const result = run({ control, test })
  return [result.pointsMin, result.pointsMax]
}

test('the guide example separates points, percent and review timing', () => {
  const { caution, ...numbers } = run()
  assert.deepEqual(numbers, {
    points: 4, relative: 20, pointsMin: 3, pointsMax: 5,
    reviewAt: '2026-12-17T00:00', provisional: true
  })
  assert.match(caution, /scope/)
})

test('the window includes the minute exactly 15 days after the end', () => {
  for (const asOf of ['2026-11-30T11:00', example.end, '2026-12-16T23:59']) {
    assert.equal(run({ asOf }).provisional, true)
  }
  assert.equal(run({ asOf: '2026-12-17T00:00' }).provisional, false)
  assert.equal(run({ asOf: '2027-01-01T00:00' }).provisional, false)
})

test('UTC minute arithmetic survives leap days and year boundaries', () => {
  assert.equal(run({ end: '2024-02-14T13:10' }).reviewAt, '2024-02-29T13:11')
  assert.equal(run({ end: '2026-12-16T23:59' }).reviewAt, '2027-01-01T00:00')
  assert.throws(() => run({ end: '9999-12-20T00:00' }), /9999/)
})

test('rounding bounds preserve each display precision, including trailing zeros', () => {
  assert.deepEqual(bounds('20.0', '24'), [3.45, 4.55])
  assert.deepEqual(bounds('20.00', '24.000'), [3.9945, 4.0055])
  assert.deepEqual(bounds('20.001', '20.002'), [0, 0.002])
  assert.deepEqual(bounds('20.000', '20.000'), [-0.001, 0.001])
  assert.deepEqual(bounds('20', '20.1'), [-0.45, 0.65])
})

test('individual rates are bounded before subtraction', () => {
  assert.deepEqual(bounds('0', '100'), [99, 100])
  assert.deepEqual(bounds('100.000', '0.000'), [-100, -99.999])
  assert.deepEqual(bounds('0', '0'), [-0.5, 0.5])
  assert.deepEqual(bounds('99.99', '100'), [-0.495, 0.015])
})

test('zero baseline, decreasing rates and small nonzero denominators', () => {
  assert.equal(run({ control: '0.000' }).relative, null)
  assert.equal(run({ test: '0' }).relative, -100)
  assert.equal(run({ control: '0.001', test: '0.002' }).relative, 100)
  assert.equal(run({ control: '24', test: '20' }).relative, -400 / 24)
  assert.equal(run({ control: '10.1', test: '10.2' }).points, 0.1)
})

test('each report status has its own guidance independent of raw rates', () => {
  const statuses = ['Lift detected', 'Directional lift detected', 'No lift detected', 'Not Enough Data', 'Unknown']
  const messages = statuses.map(status => {
    const positive = run({ status })
    const negative = run({ status, control: '90', test: '10' })
    assert.equal(positive.caution, negative.caution)
    assert.equal(positive.provisional, true)
    return positive.caution
  })
  assert.equal(new Set(messages).size, statuses.length)
  assert.match(messages[2], /could still exist/)
  assert.match(messages[3], /counts/)
})

test('reject malformed inputs without rounding them into valid rates', () => {
  for (const field of ['control', 'test']) {
    for (const value of [undefined, null, 0, NaN, {}, '', ' 20', '20 ', '20%', '.5', '5.', '-1', '+1', '1e1', '3.1234', '100.001', '101', '2,5']) {
      assert.throws(() => run({ [field]: value }), new RegExp(field, 'i'))
    }
  }
})

test('reject invalid dates, normalized dates, seconds and time zones', () => {
  for (const field of ['end', 'asOf']) {
    for (const value of [null, 0, '', '2026-02-29T00:00', '2026-04-31T00:00', '2026-12-01T24:00', '2026-01-01T12:60', '2026-1-1T10:00', example.end+'Z', example.end+':00', example.end+'+00:00']) {
      assert.throws(() => run({ [field]: value }), /UTC/)
    }
  }
})

test('missing input and unknown labels fail clearly', () => {
  assert.throws(() => review(null), /fields/)
  for (const status of [undefined, null, 'lift detected', 'Not enough data', 'toString']) {
    assert.throws(() => run({ status }), /status/)
  }
})
