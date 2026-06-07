'use client'

import { useState, useEffect } from 'react'
import { calculateBalances, getTotals, buildBalanceList } from '@/lib/utils/balances'
import { Expense, Profile } from '@/lib/types'

export function useBalances(expenses: Expense[], currentUserId?: string) {
  const [totals, setTotals] = useState({ totalLent: 0, totalBorrowed: 0, netBalance: 0 })
  const [balanceList, setBalanceList] = useState<any[]>([])

  useEffect(() => {
    if (!currentUserId || !expenses) return

    const balanceMap = calculateBalances(expenses, currentUserId)
    const newTotals = getTotals(balanceMap)

    const profileMap = new Map<string, Profile>()
    expenses.forEach(e => {
      if (e.payer) profileMap.set(e.payer.id, e.payer as unknown as Profile)
      ;(e.splits ?? []).forEach((s: any) => {
        if (s.profile) profileMap.set(s.user_id, s.profile)
      })
    })

    const newBalanceList = buildBalanceList(balanceMap, profileMap)

    setTotals(newTotals)
    setBalanceList(newBalanceList)
  }, [expenses, currentUserId])

  return { totals, balanceList }
}
