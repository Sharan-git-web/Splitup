'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Group, Expense, Balance, Profile, ExpenseSplit } from '@/lib/types'
import { formatCurrency } from '@/lib/utils/balances'
import Link from 'next/link'
import AddExpenseModal from '@/components/expenses/AddExpenseModal'
import InviteMemberModal from '@/components/groups/InviteMemberModal'
import SettleUpModal from '@/components/settlements/SettleUpModal'
import { createClient } from '@/lib/supabase/client'
import toast from 'react-hot-toast'

interface Props {
  group: Group & { members: { user_id: string; role: string; profile?: Profile }[] }
  expenses: Expense[]
  balanceList: Balance[]
  settlementPaths: { from: string; to: string; amount: number }[]
  currentUserId: string
  profileMap: Record<string, Profile>
}

const categoryIcon: Record<string, string> = {
  trip: 'fa-plane-departure',
  home: 'fa-house-chimney',
  food: 'fa-utensils',
  other: 'fa-folder',
}
const categoryColor: Record<string, string> = {
  trip: 'text-indigo-400',
  home: 'text-purple-400',
  food: 'text-amber-400',
  other: 'text-slate-400',
}

export default function GroupDetailClient({
  group, expenses, balanceList, settlementPaths, currentUserId, profileMap
}: Props) {
  const router = useRouter()
  const supabase = createClient()
  const [showExpense, setShowExpense] = useState(false)
  const [showInvite, setShowInvite] = useState(false)
  const [settleTarget, setSettleTarget] = useState<Balance | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const isAdmin = group.members.find(m => m.user_id === currentUserId)?.role === 'admin'

  const handleDeleteExpense = async (expenseId: string) => {
    if (!confirm('Delete this expense?')) return
    setDeletingId(expenseId)
    const { error } = await supabase.from('expenses').delete().eq('id', expenseId)
    if (error) toast.error('Failed to delete')
    else { toast.success('Expense deleted'); router.refresh() }
    setDeletingId(null)
  }

  const handleRemoveMember = async (userId: string) => {
    if (!confirm('Remove this member?')) return
    const { error } = await supabase.from('group_members').delete().eq('group_id', group.id).eq('user_id', userId)
    if (error) toast.error('Failed to remove')
    else { toast.success('Member removed'); router.refresh() }
  }

  const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0)
  const myBalance = balanceList.reduce((s, b) => s + b.amount, 0)

  return (
    <div className="space-y-8 animate-fade-in-up">
      {/* Header */}
      <div className="glass-card rounded-3xl p-6 relative overflow-hidden">
        <div className="absolute -right-16 -top-16 w-64 h-64 bg-indigo-600/5 rounded-full blur-3xl pointer-events-none" />
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-2xl ${categoryColor[group.category] || 'text-slate-400'} bg-white/5`}>
              <i className={`fa-solid ${categoryIcon[group.category] || 'fa-folder'}`}></i>
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="px-2 py-0.5 text-[10px] font-semibold bg-indigo-500/20 text-indigo-300 rounded-md uppercase tracking-wide capitalize">{group.category}</span>
              </div>
              <h1 className="text-2xl font-bold text-white">{group.name}</h1>
              {group.description && <p className="text-sm text-slate-400 mt-0.5">{group.description}</p>}
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => setShowExpense(true)}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white font-medium text-sm shadow-lg shadow-indigo-600/20 flex items-center gap-2 transition"
            >
              <i className="fa-solid fa-plus text-xs"></i> Add Expense
            </button>
            <button
              onClick={() => setShowInvite(true)}
              className="px-4 py-2 rounded-xl glass-card hover:bg-white/10 text-slate-200 font-medium text-sm flex items-center gap-2 transition"
            >
              <i className="fa-solid fa-user-plus text-xs text-indigo-400"></i> Invite
            </button>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-3 gap-4 mt-6 pt-6 border-t border-white/5">
          <div>
            <p className="text-xs text-slate-400 mb-1">Total Expenses</p>
            <p className="text-lg font-bold text-slate-200">{formatCurrency(totalExpenses)}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400 mb-1">My Balance</p>
            <p className={`text-lg font-bold ${myBalance > 0 ? 'text-emerald-400' : myBalance < 0 ? 'text-rose-400' : 'text-slate-400'}`}>
              {myBalance > 0 ? '+' : ''}{formatCurrency(myBalance)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400 mb-1">Members</p>
            <p className="text-lg font-bold text-slate-200">{group.members.length}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Members */}
        <div className="glass-card rounded-2xl p-5">
          <h2 className="font-semibold text-slate-200 mb-4 flex items-center gap-2">
            <i className="fa-solid fa-users text-indigo-400 text-sm"></i> Members
          </h2>
          <div className="space-y-2">
            {group.members.map(m => (
              <div key={m.user_id} className="flex items-center justify-between p-2 rounded-xl hover:bg-white/5 transition">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500/30 to-purple-500/30 flex items-center justify-center text-xs font-bold text-white">
                    {(m.profile?.full_name ?? '?')[0]?.toUpperCase()}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-200">{m.profile?.full_name ?? 'Unknown'}</p>
                    {m.role === 'admin' && (
                      <span className="text-[10px] text-indigo-400 font-medium">Admin</span>
                    )}
                  </div>
                </div>
                {isAdmin && m.user_id !== currentUserId && (
                  <button
                    onClick={() => handleRemoveMember(m.user_id)}
                    className="text-slate-500 hover:text-rose-400 p-1.5 rounded-lg hover:bg-rose-500/10 transition text-xs"
                  >
                    <i className="fa-solid fa-user-minus"></i>
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Balances */}
        <div className="lg:col-span-2 space-y-4">
          {/* Who owes whom */}
          {balanceList.length > 0 && (
            <div className="glass-card rounded-2xl p-5">
              <h2 className="font-semibold text-slate-200 mb-4 flex items-center gap-2">
                <i className="fa-solid fa-scale-balanced text-emerald-400 text-sm"></i> Balances
              </h2>
              <div className="space-y-2">
                {balanceList.map(b => (
                  <div key={b.userId} className="flex items-center justify-between p-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] transition">
                    <div className="flex items-center gap-3">
                      <i className={`fa-solid ${b.amount > 0 ? 'fa-arrow-trend-up text-emerald-400' : 'fa-arrow-trend-down text-rose-400'} text-sm`}></i>
                      <div>
                        <p className="text-sm text-slate-200">
                          {b.amount > 0
                            ? <><strong className="text-white">{b.profile?.full_name}</strong> owes you</>
                            : <>You owe <strong className="text-white">{b.profile?.full_name}</strong></>
                          }
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`font-bold ${b.amount > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {formatCurrency(Math.abs(b.amount))}
                      </span>
                      {b.amount < 0 && (
                        <button
                          onClick={() => setSettleTarget(b)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 text-xs font-medium hover:bg-emerald-500/20 transition"
                        >
                          Settle
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Simplified paths */}
              {settlementPaths.length > 0 && (
                <div className="mt-4 pt-4 border-t border-white/5">
                  <div className="flex items-center gap-2 mb-3">
                    <i className="fa-solid fa-bolt text-amber-400 text-xs"></i>
                    <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Optimal Settlement Path</span>
                  </div>
                  <div className="space-y-1.5">
                    {settlementPaths.map((p, i) => (
                      <p key={i} className="text-xs text-slate-400">
                        <span className="text-slate-300">{profileMap[p.from]?.full_name ?? 'Unknown'}</span>
                        {' → '}
                        <span className="text-slate-300">{profileMap[p.to]?.full_name ?? 'Unknown'}</span>
                        {' '}
                        <span className="text-emerald-400 font-medium">{formatCurrency(p.amount)}</span>
                      </p>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Expense Timeline */}
      <div className="glass-card rounded-3xl p-6">
        <h2 className="font-semibold text-slate-200 mb-5 flex items-center gap-2">
          <i className="fa-solid fa-clock-rotate-left text-indigo-400 text-sm"></i> Expense Timeline
        </h2>
        {expenses.length === 0 ? (
          <div className="text-center py-10">
            <i className="fa-solid fa-receipt text-slate-600 text-4xl mb-3"></i>
            <p className="text-slate-400">No expenses yet</p>
            <button onClick={() => setShowExpense(true)} className="mt-4 px-4 py-2 rounded-xl bg-indigo-600/20 text-indigo-300 text-sm hover:bg-indigo-600/30 transition">
              Add first expense
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {expenses.map(expense => {
              const expDate = new Date(expense.expense_date)
              const iAmPayer = expense.paid_by === currentUserId
              const myShare = (expense.splits ?? []).find((s: ExpenseSplit) => s.user_id === currentUserId)
              const lentAmount = iAmPayer
                ? (expense.splits ?? []).filter((s: ExpenseSplit) => s.user_id !== currentUserId && !s.settled).reduce((sum: number, s: ExpenseSplit) => sum + s.amount, 0)
                : 0

              return (
                <div key={expense.id} className="glass-card p-4 rounded-xl flex items-center justify-between gap-4 hover:bg-white/[0.08] transition group">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-indigo-500/10 flex flex-col items-center justify-center text-indigo-400 shrink-0">
                      <span className="text-xs font-bold leading-none">{String(expDate.getDate()).padStart(2, '0')}</span>
                      <span className="text-[9px] uppercase tracking-tight font-medium mt-0.5">
                        {expDate.toLocaleString('default', { month: 'short' })}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <Link href={`/expenses/${expense.id}`} className="text-sm font-semibold text-slate-200 truncate hover:text-indigo-300 transition block">
                        {expense.description}
                      </Link>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Paid by <span className="text-slate-300">{iAmPayer ? 'You' : ((expense.payer as unknown as Profile)?.full_name ?? 'Unknown')}</span>
                        {' '}&bull; <span className="capitalize">{expense.split_type}</span> split
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <p className="text-sm font-bold text-slate-200">{formatCurrency(expense.amount)}</p>
                      {iAmPayer && lentAmount > 0 && <p className="text-[11px] text-emerald-400">Lent {formatCurrency(lentAmount)}</p>}
                      {!iAmPayer && myShare && !myShare.settled && <p className="text-[11px] text-rose-400">You owe {formatCurrency((myShare as ExpenseSplit).amount)}</p>}
                      {myShare?.settled && <p className="text-[11px] text-slate-500">Settled</p>}
                    </div>
                    {expense.receipt_url && (
                      <a href={expense.receipt_url} target="_blank" rel="noreferrer" className="p-2 text-indigo-400 hover:text-indigo-300 transition" title="View receipt">
                        <i className="fa-solid fa-file-invoice-dollar text-base"></i>
                      </a>
                    )}
                    {(isAdmin || expense.created_by === currentUserId) && (
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition">
                        <Link href={`/expenses/${expense.id}`} className="p-2 text-slate-400 hover:text-white transition rounded-lg hover:bg-white/5">
                          <i className="fa-solid fa-pen text-xs"></i>
                        </Link>
                        <button
                          onClick={() => handleDeleteExpense(expense.id)}
                          disabled={deletingId === expense.id}
                          className="p-2 text-slate-400 hover:text-rose-400 transition rounded-lg hover:bg-rose-500/10"
                        >
                          {deletingId === expense.id
                            ? <i className="fa-solid fa-circle-notch fa-spin text-xs"></i>
                            : <i className="fa-solid fa-trash text-xs"></i>
                          }
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {showExpense && <AddExpenseModal defaultGroupId={group.id} onClose={() => setShowExpense(false)} onSuccess={() => { setShowExpense(false); router.refresh() }} />}
      {showInvite && <InviteMemberModal groupId={group.id} onClose={() => setShowInvite(false)} onSuccess={() => { setShowInvite(false); router.refresh() }} />}
      {settleTarget && (
        <SettleUpModal
          toUser={settleTarget.profile}
          amount={Math.abs(settleTarget.amount)}
          groupId={group.id}
          onClose={() => setSettleTarget(null)}
          onSuccess={() => { setSettleTarget(null); router.refresh() }}
        />
      )}
    </div>
  )
}
