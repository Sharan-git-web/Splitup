'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import toast from 'react-hot-toast'

interface AddFriendModalProps {
  onClose: () => void
  onSuccess: () => void
}

export default function AddFriendModal({ onClose, onSuccess }: AddFriendModalProps) {
  const supabase = createClient()
  const [userCode, setUserCode] = useState('')
  const [loading, setLoading] = useState(false)

  const handleAddFriend = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!userCode.trim()) {
      toast.error('Please enter a user code')
      return
    }

    setLoading(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')

      // Find the user by user_code
      const { data: targetUser, error: searchErr } = await supabase
        .from('profiles')
        .select('id')
        .eq('user_code', userCode.trim().toUpperCase())
        .single()

      if (searchErr || !targetUser) {
        throw new Error('User not found. Please check the code and try again.')
      }

      if (targetUser.id === user.id) {
        throw new Error('You cannot add yourself as a friend.')
      }

      // Check if friendship already exists
      const { data: existing } = await supabase
        .from('friendships')
        .select('id')
        .eq('user_id', user.id)
        .eq('friend_id', targetUser.id)
        .single()

      if (existing) {
        throw new Error('You are already friends with this user.')
      }

      // Add friend directly for now (accepted status by default in this MVP)
      const { error: insertErr } = await supabase
        .from('friendships')
        .insert([
          { user_id: user.id, friend_id: targetUser.id, status: 'accepted' },
          { user_id: targetUser.id, friend_id: user.id, status: 'accepted' }
        ])

      if (insertErr) throw insertErr

      toast.success('Friend added successfully!')
      onSuccess()
      onClose()
    } catch (err: any) {
      toast.error(err.message || 'Failed to add friend')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="glass-card rounded-3xl w-full max-w-sm animate-scale-in shadow-2xl shadow-black/50">
        <div className="p-6 border-b border-white/5 flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">Add Friend</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1.5 rounded-xl hover:bg-white/5 transition">
            <i className="fa-solid fa-xmark text-lg"></i>
          </button>
        </div>

        <form onSubmit={handleAddFriend} className="p-6 space-y-5">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Friend's User Code</label>
            <input
              type="text"
              value={userCode}
              onChange={e => setUserCode(e.target.value)}
              placeholder="e.g. SPL-8K3F92"
              required
              className="w-full glass-input rounded-xl px-4 py-2.5 text-sm uppercase"
            />
            <p className="text-[11px] text-slate-500 mt-2">
              Ask your friend for their unique user code from their profile.
            </p>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 py-3 rounded-xl glass-card hover:bg-white/5 text-sm font-medium text-slate-300 transition">
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 transition disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {loading ? <><i className="fa-solid fa-circle-notch fa-spin"></i> Adding…</> : 'Add Friend'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
