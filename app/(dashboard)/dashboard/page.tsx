import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { calculateBalances, getTotals, buildBalanceList } from '@/lib/utils/balances'
import { Profile, Expense, Group } from '@/lib/types'
import Link from 'next/link'

import BalanceCard from '@/components/dashboard/BalanceCard'
import GroupsGrid from '@/components/dashboard/GroupsGrid'
import ActivityFeed from '@/components/dashboard/ActivityFeed'
import FriendsList from '@/components/dashboard/FriendsList'

export const metadata = {
  title: 'Dashboard — SplitFlow',
}

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [
    { data: expenses },
    { data: groups },
    { data: recentActivity },
  ] = await Promise.all([
    supabase
      .from('expenses')
      .select('*, payer:profiles!expenses_paid_by_fkey(*), splits:expense_splits(*, profile:profiles(*))')
      .order('expense_date', { ascending: false }),
    supabase
      .from('groups')
      .select('*, members:group_members(*, profile:profiles(*))')
      .order('updated_at', { ascending: false })
      .limit(6),
    supabase
      .from('expenses')
      .select('*, payer:profiles!expenses_paid_by_fkey(*), splits:expense_splits(*, profile:profiles(*))')
      .order('created_at', { ascending: false })
      .limit(10),
  ])

  const allExpenses = (expenses as Expense[]) ?? []
  const allGroups = (groups as Group[]) ?? []

  const balanceMap = calculateBalances(allExpenses, user.id)
  const { totalLent, totalBorrowed, netBalance } = getTotals(balanceMap)

  const profileMap = new Map<string, Profile>()
  allExpenses.forEach(e => {
    if (e.payer) profileMap.set(e.payer.id, e.payer as unknown as Profile)
    ;(e.splits ?? []).forEach((s: { profile?: Profile; user_id: string }) => {
      if (s.profile) profileMap.set(s.user_id, s.profile)
    })
  })

  const balanceList = buildBalanceList(balanceMap, profileMap).slice(0, 5)

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-fade-in-up">
      
      {/* ── Left Column ── */}
      <div className="col-span-1 lg:col-span-4 space-y-8">
        
        <BalanceCard 
          netBalance={netBalance} 
          totalLent={totalLent} 
          totalBorrowed={totalBorrowed} 
        />

        <div className="grid grid-cols-2 gap-4">
          <Link href="/expenses/new" className="col-span-2 py-3.5 px-4 rounded-2xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white font-medium shadow-lg shadow-indigo-600/20 flex items-center justify-center gap-2 transition transform active:scale-[0.99]">
            <i className="fa-solid fa-plus text-sm"></i> Add New Expense
          </Link>
          <Link href="/groups/new" className="glass-card hover:bg-white/10 text-slate-200 p-3 rounded-2xl flex items-center justify-center gap-2 text-sm font-medium transition">
            <i className="fa-solid fa-folder-plus text-indigo-400"></i> New Group
          </Link>
          <button className="glass-card hover:bg-white/10 text-slate-200 p-3 rounded-2xl flex items-center justify-center gap-2 text-sm font-medium transition">
            <i className="fa-solid fa-hand-holding-dollar text-emerald-400"></i> Settle Up
          </button>
        </div>

        <FriendsList balanceList={balanceList as any[]} />
        
      </div>

      {/* ── Right Column ── */}
      <div className="col-span-1 lg:col-span-8 space-y-8">
        
        <GroupsGrid groups={allGroups} />

        <ActivityFeed recentActivity={(recentActivity as Expense[]) ?? []} currentUserId={user.id} />

      </div>
    </div>
  )
}
