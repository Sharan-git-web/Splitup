'use client'

import { Group } from '@/lib/types'
import GroupCard from '@/components/groups/GroupCard'

interface GroupsGridProps {
  groups: Group[]
}

export default function GroupsGrid({ groups }: GroupsGridProps) {
  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold tracking-tight text-slate-200">Your Active Groups</h3>
        <div className="flex items-center gap-1.5 text-xs text-slate-400">
          <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span> {groups.length} Groups Active
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {groups.length === 0 ? (
          <div className="col-span-1 md:col-span-3 text-sm text-slate-500 glass-card p-5 rounded-2xl">
            No active groups yet. Create one to start sharing expenses!
          </div>
        ) : (
          groups.map(group => (
            <GroupCard key={group.id} group={group} />
          ))
        )}
      </div>
    </div>
  )
}
