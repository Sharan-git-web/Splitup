'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Expense, ExpenseSplit, Profile } from '@/lib/types'
import { formatCurrency } from '@/lib/utils/balances'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import toast from 'react-hot-toast'

interface Props {
  expense: Expense
  currentUserId: string
}

export default function ExpenseDetailClient({ expense, currentUserId }: Props) {
  const router = useRouter()
  const supabase = createClient()
  const fileRef = useRef<HTMLInputElement>(null)

  const [editing, setEditing] = useState(false)
  const [description, setDescription] = useState(expense.description)
  const [amount, setAmount] = useState(String(expense.amount))
  const [date, setDate] = useState(expense.expense_date)
  const [notes, setNotes] = useState(expense.notes ?? '')
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [newReceipt, setNewReceipt] = useState<File | null>(null)

  const iAmPayer = expense.paid_by === currentUserId
  const myShare = (expense.splits ?? []).find((s: ExpenseSplit) => s.user_id === currentUserId)
  const totalSplit = (expense.splits ?? []).reduce((s: number, sp: ExpenseSplit) => s + sp.amount, 0)

  const handleSave = async () => {
    setSaving(true)
    try {
      let receiptUrl = expense.receipt_url

      if (newReceipt) {
        const { data: { user } } = await supabase.auth.getUser()
        if (user) {
          const ext = newReceipt.name.split('.').pop()
          const path = `${user.id}/${Date.now()}.${ext}`
          const { error } = await supabase.storage.from('receipts').upload(path, newReceipt)
          if (!error) {
            const { data: urlData } = supabase.storage.from('receipts').getPublicUrl(path)
            receiptUrl = urlData.publicUrl
          }
        }
      }

      const { error } = await supabase
        .from('expenses')
        .update({
          description,
          amount: parseFloat(amount),
          expense_date: date,
          notes: notes || null,
          receipt_url: receiptUrl,
        })
        .eq('id', expense.id)

      if (error) throw error
      toast.success('Expense updated!')
      setEditing(false)
      router.refresh()
    } catch {
      toast.error('Failed to update expense')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!confirm('Delete this expense permanently?')) return
    setDeleting(true)
    const { error } = await supabase.from('expenses').delete().eq('id', expense.id)
    if (error) {
      toast.error('Failed to delete')
      setDeleting(false)
    } else {
      toast.success('Expense deleted')
      router.back()
    }
  }

  const expDate = new Date(expense.expense_date)
  const canEdit = iAmPayer || expense.created_by === currentUserId

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in-up">
      {/* Back */}
      <button onClick={() => router.back()} className="flex items-center gap-2 text-slate-400 hover:text-white transition text-sm">
        <i className="fa-solid fa-arrow-left text-xs"></i> Back
      </button>

      {/* Main Card */}
      <div className="glass-card rounded-3xl p-6">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2 py-0.5 text-[10px] font-semibold bg-indigo-500/20 text-indigo-300 rounded-md uppercase">{expense.split_type} split</span>
              {expense.receipt_url && (
                <span className="px-2 py-0.5 text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 rounded-md uppercase flex items-center gap-1">
                  <i className="fa-solid fa-receipt text-[9px]"></i> Receipt
                </span>
              )}
            </div>
            {editing ? (
              <input
                type="text"
                value={description}
                onChange={e => setDescription(e.target.value)}
                className="glass-input rounded-xl px-3 py-1.5 text-xl font-bold text-white w-full"
              />
            ) : (
              <h1 className="text-2xl font-bold text-white">{expense.description}</h1>
            )}
            <p className="text-sm text-slate-400 mt-1">
              {expDate.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
          </div>

          {editing ? (
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">$</span>
              <input
                type="number"
                step="0.01"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                className="glass-input rounded-xl pl-8 pr-4 py-2 text-2xl font-bold text-white w-36"
              />
            </div>
          ) : (
            <div className="text-right">
              <p className="text-3xl font-bold text-white">{formatCurrency(expense.amount)}</p>
              <p className="text-xs text-slate-400 mt-0.5">Total</p>
            </div>
          )}
        </div>

        {/* Payer Info */}
        <div className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.03] mb-4">
          <div className="w-8 h-8 rounded-lg bg-indigo-500/20 flex items-center justify-center font-bold text-indigo-300 text-sm">
            {((expense.payer as unknown as Profile)?.full_name ?? '?')[0]?.toUpperCase()}
          </div>
          <div>
            <p className="text-xs text-slate-400">Paid by</p>
            <p className="text-sm font-semibold text-white">
              {iAmPayer ? 'You' : ((expense.payer as unknown as Profile)?.full_name ?? 'Unknown')}
            </p>
          </div>
          {editing && (
            <div className="ml-auto flex gap-2">
              <div>
                <label className="text-xs text-slate-400 block mb-1">Date</label>
                <input type="date" value={date} onChange={e => setDate(e.target.value)} className="glass-input rounded-lg px-3 py-1.5 text-sm" />
              </div>
            </div>
          )}
        </div>

        {/* Splits */}
        <div className="space-y-2 mb-4">
          <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Split Breakdown</h3>
          {(expense.splits ?? []).map((split: ExpenseSplit & { profile?: Profile }) => (
            <div key={split.id} className="flex items-center justify-between p-3 rounded-xl bg-white/[0.03]">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500/20 to-purple-500/20 flex items-center justify-center font-bold text-white text-xs">
                  {(split.profile?.full_name ?? '?')[0]?.toUpperCase()}
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-200">
                    {split.user_id === currentUserId ? 'You' : (split.profile?.full_name ?? 'Unknown')}
                  </p>
                  {expense.split_type === 'percentage' && split.percentage && (
                    <p className="text-[11px] text-slate-500">{split.percentage}%</p>
                  )}
                  {expense.split_type === 'shares' && split.shares && (
                    <p className="text-[11px] text-slate-500">{split.shares} shares</p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-sm font-semibold text-slate-200">{formatCurrency(split.amount)}</span>
                {split.settled ? (
                  <span className="px-2 py-0.5 text-[10px] bg-emerald-500/10 text-emerald-400 rounded-full font-medium">Settled</span>
                ) : (
                  <span className="px-2 py-0.5 text-[10px] bg-rose-500/10 text-rose-400 rounded-full font-medium">Pending</span>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Notes */}
        {(editing || expense.notes) && (
          <div className="mb-4">
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-1.5">Notes</label>
            {editing ? (
              <input
                type="text"
                value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder="Add a note…"
                className="w-full glass-input rounded-xl px-4 py-2.5 text-sm"
              />
            ) : (
              <p className="text-sm text-slate-300 glass-panel rounded-xl px-4 py-3">{expense.notes}</p>
            )}
          </div>
        )}

        {/* Receipt */}
        {expense.receipt_url && (
          <div className="mb-4">
            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Receipt</h3>
            {expense.receipt_url.match(/\.(jpg|jpeg|png|webp|gif)$/i) ? (
              <img src={expense.receipt_url} alt="Receipt" className="rounded-2xl max-h-64 object-contain border border-white/10" />
            ) : (
              <a href={expense.receipt_url} target="_blank" rel="noreferrer"
                className="flex items-center gap-3 p-3 glass-panel rounded-xl hover:bg-white/5 transition">
                <i className="fa-solid fa-file-pdf text-rose-400 text-xl"></i>
                <span className="text-sm text-slate-200">View PDF Receipt</span>
                <i className="fa-solid fa-arrow-up-right-from-square text-slate-500 text-xs ml-auto"></i>
              </a>
            )}
          </div>
        )}

        {editing && (
          <div className="mb-4">
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-1.5">Replace Receipt</label>
            <div onClick={() => fileRef.current?.click()} className="border border-dashed border-white/10 rounded-xl p-4 text-center cursor-pointer hover:bg-white/[0.02] transition">
              {newReceipt ? (
                <span className="text-sm text-emerald-400"><i className="fa-solid fa-check mr-2"></i>{newReceipt.name}</span>
              ) : (
                <>
                  <i className="fa-solid fa-cloud-arrow-up text-slate-400 text-lg mb-1"></i>
                  <p className="text-xs text-slate-400">Click to upload new receipt</p>
                </>
              )}
            </div>
            <input ref={fileRef} type="file" accept="image/*,application/pdf" onChange={e => setNewReceipt(e.target.files?.[0] ?? null)} />
          </div>
        )}

        {/* Actions */}
        {canEdit && (
          <div className="flex gap-3 pt-4 border-t border-white/5">
            {editing ? (
              <>
                <button onClick={() => setEditing(false)} className="flex-1 py-2.5 rounded-xl glass-card text-sm font-medium text-slate-300 hover:bg-white/5 transition">
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold text-white transition disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {saving ? <><i className="fa-solid fa-circle-notch fa-spin"></i> Saving…</> : 'Save Changes'}
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => setEditing(true)}
                  className="flex-1 py-2.5 rounded-xl glass-card text-sm font-medium text-slate-200 hover:bg-white/10 transition flex items-center justify-center gap-2"
                >
                  <i className="fa-solid fa-pen text-indigo-400 text-xs"></i> Edit
                </button>
                <button
                  onClick={handleDelete}
                  disabled={deleting}
                  className="flex-1 py-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-sm font-medium text-rose-400 transition disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {deleting ? <><i className="fa-solid fa-circle-notch fa-spin"></i> Deleting…</> : <><i className="fa-solid fa-trash text-xs"></i> Delete</>}
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
