'use client'

import Link from 'next/link'
import { formatCurrency } from '@/lib/utils/balances'
import { Profile } from '@/lib/types'
import Avatar from '@/components/ui/Avatar'

interface FriendsListProps {
  balanceList: {
    userId: string
    amount: number
    profile?: Profile
  }[]
}

export default function FriendsList({ balanceList }: FriendsListProps) {
  return (
    <div className="glass-card rounded-3xl p-6">
      <div className="flex items-center justify-between mb-4">
        <h4 className="font-semibold text-slate-200">Active Friends</h4>
        <Link href="/friends" className="text-xs font-medium text-indigo-400 cursor-pointer hover:underline">See All</Link>
      </div>
      <div className="space-y-3 max-h-[280px] overflow-y-auto no-scrollbar">
        {balanceList.length === 0 ? (
          <p className="text-sm text-slate-500">No active balances with friends yet.</p>
        ) : (
          balanceList.map(b => (
            <div key={b.userId} className="flex items-center justify-between p-2 rounded-xl hover:bg-white/5 transition">
              <div className="flex items-center gap-3">
                <Avatar id={b.userId} name={b.profile?.full_name} url={b.profile?.avatar_url} className="w-9 h-9 !text-sm" />
                <div>
                  <p className="text-sm font-medium text-slate-200">{b.profile?.full_name || 'Unknown'}</p>
                  {b.amount > 0 ? (
                    <p className="text-xs text-emerald-400">owes you {formatCurrency(b.amount)}</p>
                  ) : b.amount < 0 ? (
                    <p className="text-xs text-rose-400">you owe {formatCurrency(Math.abs(b.amount))}</p>
                  ) : (
                    <p className="text-xs text-slate-400">Settled up</p>
                  )}
                </div>
              </div>
              {b.amount !== 0 ? (
                <i className="fa-regular fa-paper-plane text-slate-400 hover:text-indigo-400 cursor-pointer p-2 transition"></i>
              ) : (
                <i className="fa-solid fa-check text-emerald-500/60 p-2"></i>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  )
}
