export function money(value: unknown) {
  if (value == null || value === '' || !Number.isFinite(Number(value))) return '—'
  return '¥' + Number(value).toFixed(2)
}

export function settlementAmount(total: unknown, quote: unknown) {
  const amount = Number(total) > 0 ? Number(total) : Number(quote)
  return Number.isFinite(amount) && amount > 0 ? amount : null
}
