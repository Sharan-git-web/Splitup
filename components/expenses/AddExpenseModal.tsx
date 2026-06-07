'use client'

import { useState, useEffect, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Group, Profile, SplitType } from '@/lib/types'
import toast from 'react-hot-toast'
import SplitSelector, { SplitRow } from './SplitSelector'
import ReceiptUpload from './ReceiptUpload'

interface AddExpenseModalProps {
  onClose: () => void
  onSuccess: () => void
  defaultGroupId?: string
}



export default function AddExpenseModal({ onClose, onSuccess, defaultGroupId }: AddExpenseModalProps) {
  const supabase = createClient()
  const fileRef = useRef<HTMLInputElement>(null)

  const [groups, setGroups] = useState<Group[]>([])
  const [friends, setFriends] = useState<Profile[]>([])
  const [currentUser, setCurrentUser] = useState<Profile | null>(null)

  const [groupId, setGroupId] = useState(defaultGroupId ?? '')
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [paidBy, setPaidBy] = useState('me')
  const [paidByUserId, setPaidByUserId] = useState('')
  const [splitType, setSplitType] = useState<SplitType>('equal')
  const [splitRows, setSplitRows] = useState<SplitRow[]>([])
  const [receiptFile, setReceiptFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [participants, setParticipants] = useState<Profile[]>([])

  useEffect(() => {
    loadData()
  }, [])

  useEffect(() => {
    if (groupId) {
      loadGroupMembers(groupId)
    } else {
      setParticipants(friends)
    }
  }, [groupId, friends])

  useEffect(() => {
    if (participants.length > 0 && currentUser) {
      const all = [currentUser, ...participants.filter(p => p.id !== currentUser.id)]
      setSplitRows(all.map(p => ({
        userId: p.id,
        name: p.full_name || p.email || 'Unknown',
        amount: '',
        percentage: '',
        shares: '1',
      })))
    }
  }, [participants, currentUser])

  const loadData = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const [{ data: profile }, { data: grps }, { data: fships }] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', user.id).single(),
      supabase.from('groups').select('*, group_members!inner(user_id)').eq('group_members.user_id', user.id),
      supabase.from('friendships').select('*, friend:profiles!friendships_friend_id_fkey(*)').eq('user_id', user.id).eq('status', 'accepted'),
    ])

    if (profile) { setCurrentUser(profile); setPaidByUserId(profile.id) }
    if (grps) setGroups(grps)
    if (fships) setFriends(fships.map((f: { friend: Profile }) => f.friend).filter(Boolean))
  }

  const loadGroupMembers = async (gid: string) => {
    const { data } = await supabase
      .from('group_members')
      .select('*, profile:profiles(*)')
      .eq('group_id', gid)
    if (data) setParticipants(data.map((m: { profile: Profile }) => m.profile).filter(Boolean))
  }

  const calcEqualSplit = () => {
    const n = splitRows.length
    const each = n > 0 ? (parseFloat(amount) / n) : 0
    return splitRows.map(r => ({ ...r, amount: isNaN(each) ? '' : each.toFixed(2) }))
  }

  const getEffectiveSplits = () => {
    if (splitType === 'equal') return calcEqualSplit()
    if (splitType === 'percentage') {
      const total = parseFloat(amount) || 0
      return splitRows.map(r => ({
        ...r,
        amount: ((parseFloat(r.percentage) || 0) / 100 * total).toFixed(2),
      }))
    }
    if (splitType === 'shares') {
      const totalShares = splitRows.reduce((s, r) => s + (parseInt(r.shares) || 0), 0)
      const total = parseFloat(amount) || 0
      return splitRows.map(r => ({
        ...r,
        amount: totalShares > 0 ? ((parseInt(r.shares) || 0) / totalShares * total).toFixed(2) : '0',
      }))
    }
    return splitRows
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!description || !amount || parseFloat(amount) <= 0) {
      toast.error('Please fill in description and a valid amount')
      return
    }
    setLoading(true)

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')

      let receiptUrl: string | null = null

      // Upload receipt if provided
      if (receiptFile) {
        const ext = receiptFile.name.split('.').pop()
        const path = `${user.id}/${Date.now()}.${ext}`
        const { error: uploadErr } = await supabase.storage.from('receipts').upload(path, receiptFile)
        if (!uploadErr) {
          const { data: urlData } = supabase.storage.from('receipts').getPublicUrl(path)
          receiptUrl = urlData.publicUrl
        }
      }

      const payerId = paidBy === 'me' ? user.id : paidByUserId

      // Create expense
      const { data: expense, error: expErr } = await supabase
        .from('expenses')
        .insert({
          group_id: groupId || null,
          description,
          amount: parseFloat(amount),
          paid_by: payerId,
          split_type: splitType,
          receipt_url: receiptUrl,
          expense_date: date,
          created_by: user.id,
        })
        .select()
        .single()

      if (expErr || !expense) throw expErr

      // Create splits
      const effectiveSplits = getEffectiveSplits()
      const splitInserts = effectiveSplits.map(r => ({
        expense_id: expense.id,
        user_id: r.userId,
        amount: parseFloat(r.amount) || 0,
        percentage: splitType === 'percentage' ? parseFloat(r.percentage) || null : null,
        shares: splitType === 'shares' ? parseInt(r.shares) || null : null,
        settled: r.userId === payerId,
        settled_at: r.userId === payerId ? new Date().toISOString() : null,
      }))

      const { error: splitErr } = await supabase.from('expense_splits').insert(splitInserts)
      if (splitErr) throw splitErr

      toast.success('Expense added!')
      onSuccess()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to add expense'
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  const effectiveSplits = getEffectiveSplits()

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="glass-card rounded-3xl w-full max-w-lg max-h-[90vh] overflow-y-auto no-scrollbar animate-scale-in shadow-2xl shadow-black/50">
        <div className="p-6 border-b border-white/5 flex items-center justify-between sticky top-0 glass-card z-10">
          <h2 className="text-lg font-bold text-white">Add New Expense</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1.5 rounded-xl hover:bg-white/5 transition">
            <i className="fa-solid fa-xmark text-lg"></i>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Group selector */}
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Group (optional)</label>
            <select
              value={groupId}
              onChange={e => setGroupId(e.target.value)}
              className="w-full glass-input rounded-xl px-4 py-2.5 text-sm"
            >
              <option value="">Non-Group (Individual)</option>
              {groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
            </select>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Description</label>
            <input
              type="text"
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="e.g. Dinner & Drinks"
              required
              className="w-full glass-input rounded-xl px-4 py-2.5 text-sm"
            />
          </div>

          {/* Amount + Date */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Amount (USD)</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-medium">$</span>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={amount}
                  onChange={e => setAmount(e.target.value)}
                  placeholder="0.00"
                  required
                  className="w-full glass-input rounded-xl pl-8 pr-4 py-2.5 text-sm font-semibold"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Date</label>
              <input
                type="date"
                value={date}
                onChange={e => setDate(e.target.value)}
                className="w-full glass-input rounded-xl px-4 py-2.5 text-sm"
              />
            </div>
          </div>

          {/* Paid By */}
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Paid by</label>
            <div className="flex gap-2">
              <button type="button" onClick={() => setPaidBy('me')}
                className={`flex-1 py-2 rounded-xl text-xs font-medium transition ${paidBy === 'me' ? 'bg-indigo-600 text-white' : 'glass-card text-slate-300 hover:bg-white/5'}`}>
                You
              </button>
              <button type="button" onClick={() => setPaidBy('other')}
                className={`flex-1 py-2 rounded-xl text-xs font-medium transition ${paidBy === 'other' ? 'bg-indigo-600 text-white' : 'glass-card text-slate-300 hover:bg-white/5'}`}>
                Someone else
              </button>
            </div>
            {paidBy === 'other' && (
              <select
                value={paidByUserId}
                onChange={e => setPaidByUserId(e.target.value)}
                className="w-full glass-input rounded-xl px-4 py-2.5 text-sm mt-2"
              >
                {splitRows.map(r => <option key={r.userId} value={r.userId}>{r.name}</option>)}
              </select>
            )}
          </div>

          <SplitSelector
            amount={amount}
            splitType={splitType}
            setSplitType={setSplitType}
            splitRows={splitRows}
            setSplitRows={setSplitRows}
            effectiveSplits={effectiveSplits}
          />

          {/* Receipt Upload */}
          <ReceiptUpload
            receiptFile={receiptFile}
            onChange={setReceiptFile}
          />

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 py-3 rounded-xl glass-card hover:bg-white/5 text-sm font-medium text-slate-300 transition">
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 transition disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {loading ? <><i className="fa-solid fa-circle-notch fa-spin"></i> Saving…</> : 'Save Expense'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
