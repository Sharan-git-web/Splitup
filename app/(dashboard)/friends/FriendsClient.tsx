'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Profile } from '@/lib/types'
import { calculateBalances, formatCurrency } from '@/lib/utils/balances'
import SettleUpModal from '@/components/settlements/SettleUpModal'
import toast from 'react-hot-toast'
import Avatar from '@/components/ui/Avatar'

interface Friendship {
  id: string
  user_id: string
  friend_id: string
  status: string
  created_at: string
  friend?: Profile
}

interface FriendsClientProps {
  friendships: Friendship[]
  pendingRequests: Friendship[]
  currentUserId: string
  expenses: { paid_by: string; splits: { user_id: string; amount: number; settled: boolean }[] }[]
}

export default function FriendsClient({ friendships, pendingRequests, currentUserId, expenses }: FriendsClientProps) {
  const router = useRouter()
  const supabase = createClient()
  const [searchCode, setSearchCode] = useState('')
  const [foundUser, setFoundUser] = useState<Profile | null>(null)
  const [searching, setSearching] = useState(false)
  const [adding, setAdding] = useState(false)
  const [settleTarget, setSettleTarget] = useState<{ profile: Profile; amount: number } | null>(null)
  const [search, setSearch] = useState('')

  const balanceMap = calculateBalances(expenses as never, currentUserId)

  const handleSearch = async () => {
    if (!searchCode.trim()) return
    setSearching(true)
    setFoundUser(null)
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_code', `SPL-${searchCode.trim().toUpperCase()}`)
      .single()
    setFoundUser(data)
    if (!data) toast.error('No user found with that code')
    setSearching(false)
  }

  const handleAddFriend = async () => {
    if (!foundUser) return
    if (foundUser.id === currentUserId) { toast.error("You can't add yourself!"); return }
    setAdding(true)
    const { error } = await supabase.from('friendships').insert({
      user_id: currentUserId,
      friend_id: foundUser.id,
      status: 'accepted', // Direct accept for simplicity
    })
    if (error) {
      if (error.code === '23505') toast.error('Already friends!')
      else toast.error('Failed to add friend')
    } else {
      toast.success(`${foundUser.full_name} added as friend!`)
      setFoundUser(null)
      setSearchCode('')
      router.refresh()
    }
    setAdding(false)
  }

  const handleAccept = async (friendship: Friendship) => {
    await supabase.from('friendships').update({ status: 'accepted' }).eq('id', friendship.id)
    // Also create the reverse friendship
    await supabase.from('friendships').upsert({
      user_id: currentUserId,
      friend_id: friendship.user_id,
      status: 'accepted',
    })
    toast.success('Friend request accepted!')
    router.refresh()
  }

  const handleRemove = async (friendshipId: string) => {
    if (!confirm('Remove this friend?')) return
    await supabase.from('friendships').delete().eq('id', friendshipId)
    toast.success('Friend removed')
    router.refresh()
  }

  const accepted = friendships.filter(f => f.status === 'accepted')
  const pending = friendships.filter(f => f.status === 'pending')
  const filtered = accepted.filter(f =>
    f.friend?.full_name?.toLowerCase().includes(search.toLowerCase()) ||
    f.friend?.user_code?.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="space-y-8 animate-fade-in-up">
      <div>
        <h1 className="text-2xl font-bold text-white">Friends</h1>
        <p className="text-sm text-slate-400 mt-1">{accepted.length} friend{accepted.length !== 1 ? 's' : ''}</p>
      </div>

      {/* Add Friend */}
      <div className="glass-card rounded-3xl p-6">
        <h2 className="font-semibold text-slate-200 mb-4 flex items-center gap-2">
          <i className="fa-solid fa-user-plus text-indigo-400 text-sm"></i> Add Friend by Code
        </h2>
        <div className="flex gap-3">
          <div className="relative flex-1">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-mono">SPL-</span>
            <input
              type="text"
              value={searchCode}
              onChange={e => setSearchCode(e.target.value.replace(/^SPL-/i, ''))}
              onKeyDown={e => e.key === 'Enter' && handleSearch()}
              placeholder="XXXXXX"
              className="w-full glass-input rounded-xl pl-12 pr-4 py-2.5 text-sm font-mono tracking-widest uppercase"
              maxLength={10}
            />
          </div>
          <button
            onClick={handleSearch}
            disabled={searching}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-medium text-white transition disabled:opacity-60 flex items-center gap-2"
          >
            {searching ? <i className="fa-solid fa-circle-notch fa-spin"></i> : <i className="fa-solid fa-magnifying-glass"></i>}
            Search
          </button>
        </div>

        {foundUser && (
          <div className="mt-4 glass-panel rounded-2xl p-4 flex items-center justify-between animate-fade-in-up">
            <div className="flex items-center gap-3">
              <Avatar id={foundUser.id} name={foundUser.full_name} url={foundUser.avatar_url} className="w-11 h-11" />
              <div>
                <p className="font-semibold text-white">{foundUser.full_name}</p>
                <p className="text-xs text-slate-500 font-mono">{foundUser.user_code}</p>
              </div>
            </div>
            <button
              onClick={handleAddFriend}
              disabled={adding}
              className="px-5 py-2 rounded-xl bg-emerald-600/20 text-emerald-400 text-sm font-semibold hover:bg-emerald-600/30 transition disabled:opacity-60 flex items-center gap-2"
            >
              {adding ? <i className="fa-solid fa-circle-notch fa-spin text-xs"></i> : <i className="fa-solid fa-user-plus text-xs"></i>}
              Add Friend
            </button>
          </div>
        )}
      </div>

      {/* Pending incoming requests */}
      {pendingRequests.length > 0 && (
        <div className="glass-card rounded-3xl p-6">
          <h2 className="font-semibold text-slate-200 mb-4 flex items-center gap-2">
            <i className="fa-solid fa-bell text-amber-400 text-sm"></i> Pending Requests
            <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-400 text-[10px] font-bold flex items-center justify-center">{pendingRequests.length}</span>
          </h2>
          <div className="space-y-2">
            {pendingRequests.map(f => (
              <div key={f.id} className="flex items-center justify-between p-3 rounded-xl bg-white/[0.03]">
                <div className="flex items-center gap-3">
                  <Avatar id={f.friend?.id || f.id} name={f.friend?.full_name} url={f.friend?.avatar_url} className="w-9 h-9 !text-sm" />
                  <div>
                    <p className="text-sm font-medium text-slate-200">{f.friend?.full_name ?? 'Unknown'}</p>
                    <p className="text-xs text-slate-500 font-mono">{f.friend?.user_code}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleAccept(f)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600/20 text-emerald-400 text-xs font-medium hover:bg-emerald-600/30 transition"
                  >
                    Accept
                  </button>
                  <button
                    onClick={() => handleRemove(f.id)}
                    className="px-3 py-1.5 rounded-lg bg-rose-600/10 text-rose-400 text-xs font-medium hover:bg-rose-600/20 transition"
                  >
                    Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Friends List */}
      <div className="glass-card rounded-3xl p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-semibold text-slate-200 flex items-center gap-2">
            <i className="fa-solid fa-user-group text-indigo-400 text-sm"></i> Your Friends
          </h2>
          {accepted.length > 0 && (
            <div className="relative">
              <i className="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-xs"></i>
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search friends…"
                className="glass-input rounded-xl pl-8 pr-3 py-2 text-xs w-40"
              />
            </div>
          )}
        </div>

        {filtered.length === 0 ? (
          <div className="text-center py-10">
            <i className="fa-solid fa-user-group text-slate-600 text-4xl mb-3"></i>
            <p className="text-slate-400">No friends yet</p>
            <p className="text-xs text-slate-500 mt-1">Search by user code above to connect</p>
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map(f => {
              if (!f.friend) return null
              const balance = balanceMap.get(f.friend.id) ?? 0
              return (
                <div key={f.id} className="flex items-center justify-between p-3 rounded-xl hover:bg-white/5 transition group">
                  <div className="flex items-center gap-3">
                    <Avatar id={f.friend.id} name={f.friend.full_name} url={f.friend.avatar_url} className="w-10 h-10" />
                    <div>
                      <p className="text-sm font-medium text-slate-200">{f.friend.full_name}</p>
                      <p className="text-xs font-mono text-slate-500">{f.friend.user_code}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      {Math.abs(balance) > 0.01 ? (
                        <p className={`text-sm font-semibold ${balance > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {balance > 0 ? `+${formatCurrency(balance)}` : formatCurrency(balance)}
                        </p>
                      ) : (
                        <p className="text-xs text-slate-500">Settled</p>
                      )}
                    </div>
                    {balance < -0.01 && f.friend && (
                      <button
                        onClick={() => setSettleTarget({ profile: f.friend!, amount: Math.abs(balance) })}
                        className="opacity-0 group-hover:opacity-100 px-3 py-1.5 rounded-lg bg-emerald-600/20 text-emerald-400 text-xs hover:bg-emerald-600/30 transition"
                      >
                        Settle
                      </button>
                    )}
                    <button
                      onClick={() => handleRemove(f.id)}
                      className="opacity-0 group-hover:opacity-100 p-2 text-slate-500 hover:text-rose-400 rounded-lg hover:bg-rose-500/10 transition"
                    >
                      <i className="fa-solid fa-user-minus text-xs"></i>
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {settleTarget && (
        <SettleUpModal
          toUser={settleTarget.profile}
          amount={settleTarget.amount}
          onClose={() => setSettleTarget(null)}
          onSuccess={() => { setSettleTarget(null); router.refresh() }}
        />
      )}
    </div>
  )
}
