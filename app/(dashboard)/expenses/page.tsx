import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { Expense } from '@/lib/types'
import Link from 'next/link'
import ActivityFeed from '@/components/dashboard/ActivityFeed'

export const metadata = {
  title: 'Activity — SplitFlow',
}

export default async function ExpensesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: expenses } = await supabase
    .from('expenses')
    .select('*, payer:profiles!expenses_paid_by_fkey(*), splits:expense_splits(*, profile:profiles(*))')
    .order('created_at', { ascending: false })

  const allExpenses = (expenses as Expense[]) ?? []

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in-up">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Recent Activity</h1>
          <p className="text-slate-400">All your expenses and settlements</p>
        </div>
        <Link href="/expenses/new" className="py-2.5 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white font-medium shadow-lg shadow-indigo-600/20 flex items-center justify-center gap-2 transition transform active:scale-[0.99]">
          <i className="fa-solid fa-plus text-sm"></i> Add Expense
        </Link>
      </div>

      <ActivityFeed recentActivity={allExpenses} currentUserId={user.id} limit={1000} />
    </div>
  )
}
