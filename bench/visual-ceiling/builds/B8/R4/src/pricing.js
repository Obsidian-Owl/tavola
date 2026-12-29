export const plans = [
  { name: 'Starter', base: 0, seats: 3, extra: null, storage: 10, support: 'Community' },
  { name: 'Team', base: 49, seats: 10, extra: 6, storage: 1000, support: 'Email' },
  {
    name: 'Business',
    base: 199,
    seats: 50,
    extra: 5,
    storage: 10000,
    support: 'Phone within 4 hours',
    audit: 2,
  },
]
export const defaults = { seats: 12, storage: 500, yearly: false, audit: false }
export const size = (gb) => (gb < 1000 ? gb + ' GB' : gb / 1000 + ' TB')
const formatter = new Intl.NumberFormat('en-AU', {
  style: 'currency',
  currency: 'AUD',
  maximumFractionDigits: 0,
})
export const money = (value) => formatter.format(value)

function quote(plan, { seats, storage, yearly, audit }) {
  const issues = []
  if (seats > plan.seats && !plan.extra) issues.push(plan.seats + ' seats max')
  if (storage > plan.storage) issues.push(size(plan.storage) + ' max')
  if (audit && !plan.audit) issues.push('No audit log')

  const extras = Math.max(0, seats - plan.seats)
  const items = [{ kind: 'base', label: plan.name + ' base plan', cost: plan.base }]
  if (extras && plan.extra) {
    items.push({
      kind: 'extra',
      label: extras + ' extra seat' + (extras === 1 ? '' : 's') + ' × ' + money(plan.extra),
      cost: extras * plan.extra,
    })
  }
  if (audit && plan.audit) {
    items.push({
      kind: 'log',
      label: 'Audit log · ' + seats + ' × ' + money(plan.audit),
      cost: seats * plan.audit,
    })
  }
  const monthly = items.reduce((total, item) => total + item.cost, 0)
  return { plan, issues, items, monthly, total: monthly * (yearly ? 10 : 1) }
}

export function calculate(inputs) {
  const quotes = plans.map((plan) => quote(plan, inputs))
  // Plans are ordered by tier, so equal prices favour the higher allowance.
  const best = quotes.reduce(
    (choice, q) => (!q.issues.length && (!choice || q.total <= choice.total) ? q : choice),
    null,
  )
  return { quotes, best }
}

// Compare bills over the same time span when billing periods differ.
export function comparisonData(saved) {
  const mixed = saved.some((s) => s.yearly !== saved[0].yearly)
  const columns = saved.map((inputs) => {
    const quote = calculate(inputs).best
    const comparable = mixed && !inputs.yearly ? quote.total * 12 : quote.total
    return { inputs, ...quote, comparable }
  })
  const costs = columns.map((s) => s.comparable)
  return {
    mixed,
    columns,
    highest: Math.max(0, ...costs),
    lowest: costs.length ? Math.min(...costs) : 0,
  }
}
