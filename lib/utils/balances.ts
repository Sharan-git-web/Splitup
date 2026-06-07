import { Balance, ExpenseSplit, Expense, Profile } from '@/lib/types'

/**
 * Calculate net balances between users.
 * Returns a map: otherUserId → net amount (positive = they owe you, negative = you owe them)
 */
export function calculateBalances(
  expenses: Expense[],
  currentUserId: string
): Map<string, number> {
  const balanceMap = new Map<string, number>()

  const update = (userId: string, delta: number) => {
    balanceMap.set(userId, (balanceMap.get(userId) ?? 0) + delta)
  }

  for (const expense of expenses) {
    if (!expense.splits) continue

    const iAmPayer = expense.paid_by === currentUserId

    for (const split of expense.splits as ExpenseSplit[]) {
      if (split.settled) continue

      const isMyOwnSplit = split.user_id === currentUserId

      if (iAmPayer && !isMyOwnSplit) {
        // Others owe me their share
        update(split.user_id, +split.amount)
      } else if (!iAmPayer && isMyOwnSplit) {
        // I owe the payer my share
        update(expense.paid_by, -split.amount)
      }
    }
  }

  return balanceMap
}

/**
 * Convert balance map to sorted array with profile info
 */
export function buildBalanceList(
  balanceMap: Map<string, number>,
  profiles: Map<string, Profile>
): Balance[] {
  return Array.from(balanceMap.entries())
    .filter(([, amount]) => Math.abs(amount) > 0.005)
    .map(([userId, amount]) => ({
      userId,
      profile: profiles.get(userId)!,
      amount: Math.round(amount * 100) / 100,
    }))
    .sort((a, b) => Math.abs(b.amount) - Math.abs(a.amount))
}

/**
 * Simplify debts using greedy algorithm (minimises transactions)
 * Returns list of { from, to, amount }
 */
export function simplifyDebts(
  balances: { userId: string; amount: number }[]
): { from: string; to: string; amount: number }[] {
  const credits = balances.filter(b => b.amount > 0).map(b => ({ ...b }))
  const debts = balances.filter(b => b.amount < 0).map(b => ({ ...b, amount: -b.amount }))
  const transactions: { from: string; to: string; amount: number }[] = []

  let ci = 0
  let di = 0

  while (ci < credits.length && di < debts.length) {
    const settle = Math.min(credits[ci].amount, debts[di].amount)
    transactions.push({ from: debts[di].userId, to: credits[ci].userId, amount: settle })
    credits[ci].amount -= settle
    debts[di].amount -= settle
    if (credits[ci].amount < 0.005) ci++
    if (debts[di].amount < 0.005) di++
  }

  return transactions
}

/**
 * Get total lent and borrowed for a user
 */
export function getTotals(balanceMap: Map<string, number>) {
  let totalLent = 0
  let totalBorrowed = 0
  for (const amount of balanceMap.values()) {
    if (amount > 0) totalLent += amount
    else totalBorrowed += Math.abs(amount)
  }
  return {
    totalLent: Math.round(totalLent * 100) / 100,
    totalBorrowed: Math.round(totalBorrowed * 100) / 100,
    netBalance: Math.round((totalLent - totalBorrowed) * 100) / 100,
  }
}

export function formatCurrency(amount: number, currency = 'INR'): string {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency }).format(amount)
}
