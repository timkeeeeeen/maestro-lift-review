// Simple differences between displayed percentages. Keep LinkedIn's own estimates separately.
const guidance = new Map([
  ['Lift detected', 'Check the question and campaign scope before applying the result.'],
  ['Directional lift detected', 'Treat this as directional evidence and check the group responses.'],
  ['No lift detected', 'The study did not detect lift. An effect could still exist.'],
  ['Not Enough Data', 'Request the response counts for each group before interpreting the difference.'],
  ['Unknown', 'Check the original report for the exact status and reporting method.']
])

// Use ten-thousandths of one percentage point so half a displayed unit is exact.
const scale = 10000
function percentage(value, label) {
  if (typeof value !== 'string' || !/^[0-9]{1,3}(?:\.[0-9]{1,3})?$/.test(value)) {
    throw new Error(label + ' must be a percentage from 0 to 100 with up to three decimal places.')
  }
  const [whole, fraction = ''] = value.split('.')
  const rate = Number(whole) * scale + Number(fraction.padEnd(4, '0'))
  if (rate > 100 * scale) throw new Error(label + ' cannot exceed 100%.')
  const half = scale / (2 * 10 ** fraction.length)
  return { rate, low: Math.max(0, rate - half), high: Math.min(100 * scale, rate + half) }
}

function minute(value, label) {
  const message = label + ' must be a valid UTC date and time in YYYY-MM-DDTHH:mm format.'
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(value) || value.startsWith('0000')) {
    throw new Error(message)
  }
  const stamp = Date.parse(value + ':00Z')
  if (!Number.isFinite(stamp) || new Date(stamp).toISOString().slice(0, 16) !== value) {
    throw new Error(message)
  }
  return stamp
}

export function review(input) {
  if (!input || typeof input !== 'object') throw new Error('Provide the study fields.')
  const control = percentage(input.control, 'Control')
  const test = percentage(input.test, 'Test')
  const end = minute(input.end, 'Scheduled end')
  const asOf = minute(input.asOf, 'Report time')
  if (!guidance.has(input.status)) throw new Error('Choose a listed study status or Unknown.')

  // The final minute of the 15-day window still counts as provisional.
  const reviewTime = end + (15 * 24 * 60 + 1) * 60000
  const date = new Date(reviewTime)
  if (date.getUTCFullYear() > 9999) throw new Error('Scheduled end puts the review beyond year 9999.')
  const difference = test.rate - control.rate
  return {
    points: difference / scale,
    relative: control.rate === 0 ? null : 100 * difference / control.rate,
    pointsMin: (test.low - control.high) / scale,
    pointsMax: (test.high - control.low) / scale,
    reviewAt: date.toISOString().slice(0, 16),
    provisional: asOf < reviewTime,
    caution: guidance.get(input.status)
  }
}
