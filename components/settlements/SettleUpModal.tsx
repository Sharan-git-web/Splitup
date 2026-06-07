'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Profile } from '@/lib/types'
import toast from 'react-hot-toast'

interface SettleUpModalProps {
  toUser: Profile
  amount: number
  groupId?: string
  onClose: () => void
  onSuccess: () => void
}

export default function SettleUpModal({ toUser, amount, groupId, onClose, onSuccess }: SettleUpModalProps) {
  const supabase = createClient()
  const [settleAmount, setSettleAmount] = useState(amount.toFixed(2))
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSettle = async () => {
    const amt = parseFloat(settleAmount)
    if (isNaN(amt) || amt <= 0) { toast.error('Enter a valid amount'); return }
    setLoading(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')

      const { error } = await supabase.from('settlements').insert({
        from_user: user.id,
        to_user: toUser.id,
        amount: amt,
        group_id: groupId ?? null,
        notes: notes.trim() || null,
      })

      if (error) throw error

      // Mark related splits as settled
      await supabase
        .from('expense_splits')
        .update({ settled: true, settled_at: new Date().toISOString() })
        .eq('user_id', user.id)
        .eq('settled', false)

      toast.success(`Settled up with ${toUser.full_name}!`)
      onSuccess()
      onClose()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to settle up')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="glass-card rounded-3xl w-full max-w-sm animate-scale-in shadow-2xl shadow-black/50">
        <div className="p-6 border-b border-white/5 flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">Settle Up</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1.5 rounded-xl hover:bg-white/5 transition">
            <i className="fa-solid fa-xmark text-lg"></i>
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="text-center py-2">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500/30 to-purple-500/30 flex items-center justify-center font-bold text-xl text-white mx-auto mb-3">
              {toUser.full_name?.[0]?.toUpperCase() ?? '?'}
            </div>
            <p className="text-sm text-slate-400">Settling with</p>
            <p className="font-semibold text-white">{toUser.full_name}</p>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Amount (USD)</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-medium">$</span>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={settleAmount}
                onChange={e => setSettleAmount(e.target.value)}
                className="w-full glass-input rounded-xl pl-8 pr-4 py-3 text-lg font-bold"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Note (optional)</label>
            <input
              type="text"
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="e.g. Paid via Venmo"
              className="w-full glass-input rounded-xl px-4 py-2.5 text-sm"
            />
          </div>

          <div className="flex gap-3">
            <button onClick={onClose} className="flex-1 py-3 rounded-xl glass-card hover:bg-white/5 text-sm font-medium text-slate-300 transition">
              Cancel
            </button>
            <button
              onClick={handleSettle}
              disabled={loading}
              className="flex-1 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-sm font-semibold text-white shadow-lg shadow-emerald-600/20 transition disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {loading ? <><i className="fa-solid fa-circle-notch fa-spin"></i> Settling…</> : <><i className="fa-solid fa-check"></i> Confirm</>}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
