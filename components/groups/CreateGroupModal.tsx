'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import toast from 'react-hot-toast'

interface CreateGroupModalProps {
  onClose: () => void
  onSuccess: () => void
}

const categories = [
  { id: 'trip', label: 'Trip', icon: 'fa-plane' },
  { id: 'home', label: 'Home', icon: 'fa-house' },
  { id: 'food', label: 'Food', icon: 'fa-utensils' },
  { id: 'other', label: 'Other', icon: 'fa-mask' },
]

export default function CreateGroupModal({ onClose, onSuccess }: CreateGroupModalProps) {
  const router = useRouter()
  const supabase = createClient()
  const [name, setName] = useState('')
  const [category, setCategory] = useState('trip')
  const [description, setDescription] = useState('')
  const [loading, setLoading] = useState(false)

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) { toast.error('Please enter a group name'); return }
    setLoading(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')

      const groupId = crypto.randomUUID()
      const { error } = await supabase
        .from('groups')
        .insert({ id: groupId, name: name.trim(), category, description: description.trim() || null, created_by: user.id })

      if (error) {
        console.error("Insert error:", error)
        throw error
      }

      // Add creator as admin
      const { error: memberError } = await supabase.from('group_members').insert({ group_id: groupId, user_id: user.id, role: 'admin' })
      if (memberError) {
        console.error("Member insert error:", memberError)
        throw memberError
      }

      toast.success('Group created!')
      onSuccess()
      router.push(`/groups/${groupId}`)
    } catch (err: unknown) {
      console.error(err)
      toast.error(err instanceof Error ? err.message : 'Failed to create group')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="glass-card rounded-3xl w-full max-w-md animate-scale-in shadow-2xl shadow-black/50">
        <div className="p-6 border-b border-white/5 flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">Create Group</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1.5 rounded-xl hover:bg-white/5 transition">
            <i className="fa-solid fa-xmark text-lg"></i>
          </button>
        </div>

        <form onSubmit={handleCreate} className="p-6 space-y-5">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Group Name</label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g. Iceland Trip 2026"
              required
              className="w-full glass-input rounded-xl px-4 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Category</label>
            <div className="grid grid-cols-4 gap-2 text-center">
              {categories.map(cat => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`p-3 rounded-xl text-xs transition ${
                    category === cat.id
                      ? 'glass-card border-indigo-500 bg-indigo-500/10 text-indigo-400 border border-indigo-500/30'
                      : 'glass-card text-slate-400 hover:bg-white/5'
                  }`}
                >
                  <i className={`fa-solid ${cat.icon} block mb-1 text-sm`}></i>
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Description (optional)</label>
            <input
              type="text"
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="What's this group for?"
              className="w-full glass-input rounded-xl px-4 py-2.5 text-sm"
            />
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
              {loading ? <><i className="fa-solid fa-circle-notch fa-spin"></i> Creating…</> : 'Create Group'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
