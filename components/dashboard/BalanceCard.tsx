'use client'

import { formatCurrency } from '@/lib/utils/balances'

interface BalanceCardProps {
  netBalance: number
  totalLent: number
  totalBorrowed: number
}

export default function BalanceCard({ netBalance, totalLent, totalBorrowed }: BalanceCardProps) {
  return (
    <div className="glass-card rounded-3xl p-6 relative overflow-hidden group">
      <div className="absolute -right-10 -top-10 w-40 h-40 bg-indigo-600/10 rounded-full blur-3xl group-hover:bg-indigo-600/20 transition-all duration-500"></div>
      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Net Overall Balance</p>
      <h3 className={`text-3xl font-bold mt-2 tracking-tight ${netBalance >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
        {netBalance >= 0 ? '+' : ''}{formatCurrency(netBalance)}
      </h3>
      <p className="text-xs text-slate-400 mt-1">
        {netBalance >= 0 ? 'You are owed money overall' : 'You owe money overall'}
      </p>
      
      <div className="grid grid-cols-2 gap-4 mt-6 pt-6 border-t border-white/5">
        <div>
          <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-1">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span> You Lent
          </div>
          <p className="text-lg font-semibold text-slate-200">{formatCurrency(totalLent)}</p>
        </div>
        <div>
          <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-1">
            <span className="w-2 h-2 rounded-full bg-rose-500"></span> You Borrowed
          </div>
          <p className="text-lg font-semibold text-slate-200">{formatCurrency(totalBorrowed)}</p>
        </div>
      </div>
    </div>
  )
}
