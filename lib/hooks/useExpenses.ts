'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Expense } from '@/lib/types'

export function useExpenses(groupId?: string) {
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  useEffect(() => {
    async function fetchExpenses() {
      try {
        const supabase = createClient()
        
        let query = supabase
          .from('expenses')
          .select('*, payer:profiles!expenses_paid_by_fkey(*), splits:expense_splits(*, profile:profiles(*))')
          .order('expense_date', { ascending: false })

        if (groupId) {
          query = query.eq('group_id', groupId)
        }

        const { data, error } = await query

        if (error) throw error
        setExpenses(data as Expense[])
      } catch (err: any) {
        setError(err)
      } finally {
        setLoading(false)
      }
    }

    fetchExpenses()
  }, [groupId])

  return { expenses, loading, error }
}
