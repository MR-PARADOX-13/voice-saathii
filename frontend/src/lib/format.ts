const OVERDUE_DAYS = 30

export function isOverdue(lastPaymentAt: string | null): boolean {
  if (!lastPaymentAt) return true
  const days = (Date.now() - new Date(lastPaymentAt).getTime()) / 86_400_000
  return days > OVERDUE_DAYS
}
