'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Group, Profile } from '@/lib/types'
import Link from 'next/link'
import CreateGroupModal from '@/components/groups/CreateGroupModal'

interface GroupsClientProps {
  groups: Group[]
}

const categoryIcon: Record<string, string> = {
  trip: 'fa-plane-departure',
  home: 'fa-house-chimney',
  food: 'fa-utensils',
  other: 'fa-folder',
}

const categoryColor: Record<string, { icon: string; bg: string; border: string }> = {
  trip: { icon: 'text-indigo-400', bg: 'bg-indigo-500/10', border: 'border-l-indigo-500' },
  home: { icon: 'text-purple-400', bg: 'bg-purple-500/10', border: 'border-l-purple-500' },
  food: { icon: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-l-amber-500' },
  other: { icon: 'text-slate-400', bg: 'bg-slate-500/10', border: 'border-l-slate-500' },
}

export default function GroupsClient({ groups }: GroupsClientProps) {
  const router = useRouter()
  const [showCreate, setShowCreate] = useState(false)
  const [search, setSearch] = useState('')

  const filtered = groups.filter(g => g.name.toLowerCase().includes(search.toLowerCase()))

  return (
    <div className="space-y-8 animate-fade-in-up">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Groups</h1>
          <p className="text-sm text-slate-400 mt-1">{groups.length} group{groups.length !== 1 ? 's' : ''} total</p>
        </div>
        <button
          id="create-group-btn"
          onClick={() => setShowCreate(true)}
          className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white font-medium text-sm shadow-lg shadow-indigo-600/20 flex items-center gap-2 transition"
        >
          <i className="fa-solid fa-plus text-sm"></i>
          New Group
        </button>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <i className="fa-solid fa-magnifying-glass absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 text-sm"></i>
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search groups…"
          className="w-full glass-input rounded-xl pl-10 pr-4 py-2.5 text-sm"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="glass-card rounded-3xl p-12 text-center">
          <i className="fa-solid fa-folder-open text-slate-600 text-5xl mb-4"></i>
          <h2 className="text-xl font-semibold text-slate-300 mb-2">No groups yet</h2>
          <p className="text-slate-500 mb-6">Create your first group to start splitting expenses</p>
          <button
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm transition"
          >
            <i className="fa-solid fa-plus"></i> Create Group
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map(group => {
            const colors = categoryColor[group.category] || categoryColor.other
            const icon = categoryIcon[group.category] || 'fa-folder'
            const members = (group.members ?? []) as { user_id: string; profile?: Profile }[]
            return (
              <Link
                key={group.id}
                href={`/groups/${group.id}`}
                className={`glass-card p-5 rounded-2xl relative overflow-hidden border-l-4 hover:bg-white/[0.09] transition cursor-pointer flex flex-col ${colors.border}`}
              >
                <div className="flex justify-between items-start mb-4">
                  <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${colors.icon} ${colors.bg}`}>
                    <i className={`fa-solid ${icon} text-lg`}></i>
                  </div>
                  <span className="text-xs text-slate-500 capitalize">{group.category}</span>
                </div>
                <h3 className="font-semibold text-slate-200 text-base">{group.name}</h3>
                {group.description && (
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2">{group.description}</p>
                )}
                <div className="flex items-center justify-between mt-4 pt-4 border-t border-white/5">
                  <div className="flex -space-x-2">
                    {members.slice(0, 4).map(m => (
                      <div key={m.user_id} className="w-7 h-7 rounded-full ring-2 ring-slate-900 bg-gradient-to-br from-indigo-500/50 to-purple-500/50 flex items-center justify-center text-[10px] font-bold text-white">
                        {(m.profile?.full_name ?? '?')[0]?.toUpperCase()}
                      </div>
                    ))}
                    {members.length > 4 && (
                      <div className="w-7 h-7 rounded-full ring-2 ring-slate-900 bg-slate-800 flex items-center justify-center text-[10px] font-bold text-slate-300">
                        +{members.length - 4}
                      </div>
                    )}
                  </div>
                  <span className="text-xs text-slate-500">{members.length} members</span>
                </div>
              </Link>
            )
          })}
        </div>
      )}

      {showCreate && (
        <CreateGroupModal
          onClose={() => setShowCreate(false)}
          onSuccess={() => { setShowCreate(false); router.refresh() }}
        />
      )}
    </div>
  )
}
