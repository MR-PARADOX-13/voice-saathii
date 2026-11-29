export function formatMoney(amount: number): string {
  const value = Math.round(amount)
  const sign = value < 0 ? '-' : ''
  return `${sign}₹${Math.abs(value).toLocaleString('en-IN')}`
}
