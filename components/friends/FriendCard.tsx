'use client'

import { formatCurrency } from '@/lib/utils/balances'
import { Profile } from '@/lib/types'

interface FriendCardProps {
  friend: Profile
  balanceAmount: number
}

export default function FriendCard({ friend, balanceAmount }: FriendCardProps) {
  return (
    <div className="flex items-center justify-between p-4 rounded-xl glass-card hover:bg-white/[0.08] transition">
      <div className="flex items-center gap-4">
        <img 
          src={friend.avatar_url || "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=100&q=80"} 
          className="w-12 h-12 rounded-xl object-cover" 
          alt={friend.full_name || 'User'} 
        />
        <div>
          <p className="text-base font-medium text-slate-200">{friend.full_name || 'Unknown'}</p>
          <p className="text-xs text-slate-400 mt-0.5">{friend.user_code}</p>
        </div>
      </div>
      
      <div className="text-right">
        {balanceAmount > 0 ? (
          <>
            <p className="text-xs text-slate-400">Owes you</p>
            <p className="text-sm font-bold text-emerald-400">{formatCurrency(balanceAmount)}</p>
          </>
        ) : balanceAmount < 0 ? (
          <>
            <p className="text-xs text-slate-400">You owe</p>
            <p className="text-sm font-bold text-rose-400">{formatCurrency(Math.abs(balanceAmount))}</p>
          </>
        ) : (
          <p className="text-sm text-slate-400 mt-2">Settled up</p>
        )}
      </div>
    </div>
  )
}
