'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Profile } from '@/lib/types'
import toast from 'react-hot-toast'
import Avatar from '@/components/ui/Avatar'

interface InviteMemberModalProps {
  groupId: string
  onClose: () => void
  onSuccess: () => void
}

export default function InviteMemberModal({ groupId, onClose, onSuccess }: InviteMemberModalProps) {
  const supabase = createClient()
  const [userCode, setUserCode] = useState('')
  const [foundUser, setFoundUser] = useState<Profile | null>(null)
  const [searching, setSearching] = useState(false)
  const [adding, setAdding] = useState(false)
  
  const [friends, setFriends] = useState<{ id: string; friend: Profile }[]>([])
  const [loadingFriends, setLoadingFriends] = useState(true)

  useEffect(() => {
    const loadFriends = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      
      const { data } = await supabase
        .from('friendships')
        .select('*, friend:profiles!friendships_friend_id_fkey(*)')
        .eq('user_id', user.id)
        .eq('status', 'accepted')

      if (data) setFriends(data as any)
      setLoadingFriends(false)
    }
    loadFriends()
  }, [])

  const handleSearch = async () => {
    if (!userCode.trim()) return
    setSearching(true)
    setFoundUser(null)
    
    // Ensure we always search with the SPL- prefix in case they typed without it,
    // or if they typed with it, don't duplicate it.
    let searchString = userCode.trim().toUpperCase()
    if (!searchString.startsWith('SPL-')) {
      searchString = `SPL-${searchString}`
    }

    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_code', searchString)
      .single()
    setFoundUser(data)
    if (!data) toast.error('No user found with that code')
    setSearching(false)
  }

  const handleAdd = async (userToAdd: Profile) => {
    setAdding(true)
    const { error } = await supabase
      .from('group_members')
      .insert({ group_id: groupId, user_id: userToAdd.id, role: 'member' })

    if (error) {
      if (error.code === '23505') toast.error('User is already a member')
      else toast.error('Failed to add member')
    } else {
      toast.success(`${userToAdd.full_name} added to group!`)
      onSuccess()
      onClose()
    }
    setAdding(false)
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="glass-card rounded-3xl w-full max-w-md animate-scale-in shadow-2xl shadow-black/50 overflow-hidden flex flex-col max-h-[85vh]">
        <div className="p-6 border-b border-white/5 flex items-center justify-between shrink-0">
          <h2 className="text-lg font-bold text-white">Invite Member</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1.5 rounded-xl hover:bg-white/5 transition">
            <i className="fa-solid fa-xmark text-lg"></i>
          </button>
        </div>

        <div className="p-6 space-y-5 overflow-y-auto">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Search by User Code</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={userCode}
                onChange={e => setUserCode(e.target.value.toUpperCase())}
                onKeyDown={e => e.key === 'Enter' && handleSearch()}
                placeholder="SPL-XXXXXX"
                className="flex-1 glass-input rounded-xl px-4 py-2.5 text-sm font-mono tracking-wider"
              />
              <button
                onClick={handleSearch}
                disabled={searching}
                className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-medium text-white transition disabled:opacity-60"
              >
                {searching ? <i className="fa-solid fa-circle-notch fa-spin"></i> : 'Search'}
              </button>
            </div>
          </div>

          {foundUser && (
            <div className="glass-panel rounded-2xl p-4 flex items-center justify-between animate-fade-in-up">
              <div className="flex items-center gap-3">
                <Avatar id={foundUser.id} name={foundUser.full_name} url={foundUser.avatar_url} className="w-10 h-10" />
                <div>
                  <p className="text-sm font-medium text-white">{foundUser.full_name}</p>
                  <p className="text-xs text-slate-500 font-mono">{foundUser.user_code}</p>
                </div>
              </div>
              <button
                onClick={() => handleAdd(foundUser)}
                disabled={adding}
                className="px-4 py-2 rounded-xl bg-emerald-600/20 text-emerald-400 text-sm font-medium hover:bg-emerald-600/30 transition disabled:opacity-60 flex items-center gap-2"
              >
                {adding ? <i className="fa-solid fa-circle-notch fa-spin text-xs"></i> : <i className="fa-solid fa-plus text-xs"></i>}
                Add
              </button>
            </div>
          )}

          <div className="pt-2">
            <h3 className="text-xs font-semibold text-slate-400 mb-3 flex items-center gap-2 uppercase tracking-wider">
              <i className="fa-solid fa-user-group text-[10px]"></i> Your Friends
            </h3>
            
            {loadingFriends ? (
              <div className="flex justify-center py-4">
                <i className="fa-solid fa-circle-notch fa-spin text-slate-500"></i>
              </div>
            ) : friends.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-4 glass-card rounded-xl">No friends to invite yet.</p>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1 custom-scrollbar">
                {friends.map(f => {
                  if (!f.friend) return null
                  return (
                    <div key={f.id} className="flex items-center justify-between p-3 rounded-xl hover:bg-white/5 transition border border-transparent hover:border-white/5">
                      <div className="flex items-center gap-3">
                        <Avatar id={f.friend.id} name={f.friend.full_name} url={f.friend.avatar_url} className="w-9 h-9 !text-sm" />
                        <div>
                          <p className="text-sm font-medium text-slate-200">{f.friend.full_name}</p>
                          <p className="text-xs font-mono text-slate-500">{f.friend.user_code}</p>
                        </div>
                      </div>
                      <button
                        onClick={() => handleAdd(f.friend)}
                        disabled={adding}
                        className="px-3 py-1.5 rounded-lg bg-indigo-600/20 text-indigo-400 text-xs font-medium hover:bg-indigo-600/30 transition disabled:opacity-60"
                      >
                        Add
                      </button>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          <div className="flex gap-3 pt-4 border-t border-white/5 shrink-0">
            <button onClick={onClose} className="flex-1 py-3 rounded-xl glass-card hover:bg-white/5 text-sm font-medium text-slate-300 transition">
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
