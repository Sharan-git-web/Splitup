import { createClient } from '@/lib/supabase/server'
import { redirect, notFound } from 'next/navigation'
import { Expense, ExpenseSplit, Profile } from '@/lib/types'
import { calculateBalances, buildBalanceList, simplifyDebts, formatCurrency } from '@/lib/utils/balances'
import GroupDetailClient from './GroupDetailClient'

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data } = await supabase.from('groups').select('name').eq('id', id).single()
  return { title: data ? `${data.name} — SplitFlow` : 'Group — SplitFlow' }
}

export default async function GroupDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [{ data: group }, { data: expenses }] = await Promise.all([
    supabase
      .from('groups')
      .select('*, members:group_members(*, profile:profiles(*))')
      .eq('id', id)
      .single(),
    supabase
      .from('expenses')
      .select('*, payer:profiles!expenses_paid_by_fkey(*), splits:expense_splits(*, profile:profiles(*))')
      .eq('group_id', id)
      .order('expense_date', { ascending: false }),
  ])

  if (!group) notFound()

  const allExpenses = (expenses as Expense[]) ?? []
  const balanceMap = calculateBalances(allExpenses, user.id)

  const profileMap = new Map<string, Profile>()
  ;(group.members ?? []).forEach((m: { user_id: string; profile?: Profile }) => {
    if (m.profile) profileMap.set(m.user_id, m.profile)
  })
  allExpenses.forEach(e => {
    if (e.payer) profileMap.set((e.payer as unknown as Profile).id, e.payer as unknown as Profile)
    ;(e.splits ?? []).forEach((s: ExpenseSplit & { profile?: Profile }) => {
      if (s.profile) profileMap.set(s.user_id, s.profile)
    })
  })

  const balanceList = buildBalanceList(balanceMap, profileMap)
  const settlementPaths = simplifyDebts(
    balanceList.map(b => ({ userId: b.userId, amount: b.amount }))
  )

  return (
    <GroupDetailClient
      group={group}
      expenses={allExpenses}
      balanceList={balanceList}
      settlementPaths={settlementPaths}
      currentUserId={user.id}
      profileMap={Object.fromEntries(profileMap)}
    />
  )
}
