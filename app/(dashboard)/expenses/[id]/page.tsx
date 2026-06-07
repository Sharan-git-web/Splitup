import { createClient } from '@/lib/supabase/server'
import { redirect, notFound } from 'next/navigation'
import { Expense, ExpenseSplit, Profile } from '@/lib/types'
import { formatCurrency } from '@/lib/utils/balances'
import ExpenseDetailClient from './ExpenseDetailClient'

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data } = await supabase.from('expenses').select('description').eq('id', id).single()
  return { title: data ? `${data.description} — SplitFlow` : 'Expense — SplitFlow' }
}

export default async function ExpenseDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: expense } = await supabase
    .from('expenses')
    .select('*, payer:profiles!expenses_paid_by_fkey(*), splits:expense_splits(*, profile:profiles(*))')
    .eq('id', id)
    .single()

  if (!expense) notFound()

  return <ExpenseDetailClient expense={expense as Expense} currentUserId={user.id} />
}
