'use client'

import Link from 'next/link'
import { formatCurrency } from '@/lib/utils/balances'
import { Expense, Profile } from '@/lib/types'

interface ActivityFeedProps {
  recentActivity: Expense[]
  currentUserId: string
  limit?: number
}

export default function ActivityFeed({ recentActivity, currentUserId, limit = 5 }: ActivityFeedProps) {
  return (
    <div className="glass-card rounded-3xl p-6 space-y-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider">Expense Timeline</h3>
      </div>
      
      <div className="space-y-3">
        {recentActivity.length === 0 ? (
          <p className="text-sm text-slate-500">No recent activity.</p>
        ) : (
          recentActivity.slice(0, limit).map((expense) => {
            const expDate = new Date(expense.expense_date)
            const myShare = (expense.splits ?? []).find((s: { user_id: string }) => s.user_id === currentUserId)
            const iAmPayer = expense.paid_by === currentUserId
            const lentAmount = iAmPayer
              ? (expense.splits ?? [])
                  .filter((s: { user_id: string; settled: boolean }) => s.user_id !== currentUserId && !s.settled)
                  .reduce((sum: number, s: { amount: number }) => sum + s.amount, 0)
              : 0
              
            const charCode = expense.id.charCodeAt(0) % 3
            const iconBgClass = charCode === 0 ? 'bg-indigo-500/10 text-indigo-400' : charCode === 1 ? 'bg-purple-500/10 text-purple-400' : 'bg-amber-500/10 text-amber-400'

            return (
              <Link key={expense.id} href={`/expenses/${expense.id}`} className="glass-card p-4 rounded-xl flex items-center justify-between gap-4 hover:bg-white/[0.08] transition">
                <div className="flex items-center gap-4 min-w-0">
                  <div className={`w-11 h-11 rounded-xl flex flex-col items-center justify-center shrink-0 ${iconBgClass}`}>
                    <span className="text-xs font-bold leading-none">{String(expDate.getDate()).padStart(2, '0')}</span>
                    <span className="text-[9px] uppercase tracking-tight font-medium mt-0.5">
                      {expDate.toLocaleString('default', { month: 'short' })}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-sm font-semibold text-slate-200 truncate">{expense.description}</h4>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Paid by <span className="text-slate-300 font-medium">{iAmPayer ? 'You' : ((expense.payer as unknown as Profile)?.full_name ?? 'Unknown')}</span> • Split {expense.split_type}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  <div className="text-right">
                    <p className="text-sm font-bold text-slate-200">{formatCurrency(expense.amount)}</p>
                    {iAmPayer && lentAmount > 0 && (
                      <p className="text-[11px] text-emerald-400 mt-0.5">You lent {formatCurrency(lentAmount)}</p>
                    )}
                    {!iAmPayer && myShare && !myShare.settled && (
                      <p className="text-[11px] text-rose-400 mt-0.5">You owe {formatCurrency((myShare as { amount: number }).amount)}</p>
                    )}
                  </div>
                  <button className="p-2 text-slate-500 hover:text-slate-300 transition" title={expense.receipt_url ? "View Receipt Attached" : "No Receipt"}>
                    <i className={`fa-solid fa-receipt text-base ${!expense.receipt_url && 'opacity-30'}`}></i>
                  </button>
                </div>
              </Link>
            )
          })
        )}
      </div>
    </div>
  )
}
