'use client'

import Link from 'next/link'
import { Group } from '@/lib/types'
import Avatar from '@/components/ui/Avatar'

interface GroupCardProps {
  group: Group
}

const categoryIcon: Record<string, string> = {
  trip: 'fa-plane-departure',
  home: 'fa-house-chimney',
  food: 'fa-utensils',
  other: 'fa-folder',
}

const categoryColor: Record<string, string> = {
  trip: 'border-l-indigo-500 bg-indigo-500/10 text-indigo-400',
  home: 'border-l-purple-500 bg-purple-500/10 text-purple-400',
  food: 'border-l-amber-500 bg-amber-500/10 text-amber-400',
  other: 'border-l-slate-500 bg-slate-500/10 text-slate-400',
}

export default function GroupCard({ group }: GroupCardProps) {
  const icon = categoryIcon[group.category] || 'fa-folder'
  const colorConfig = categoryColor[group.category] || categoryColor.other
  
  const parts = colorConfig.split(' ')
  const borderClass = parts.find(p => p.startsWith('border-l-')) || ''
  const bgClass = parts.find(p => p.startsWith('bg-')) || ''
  const textClass = parts.find(p => p.startsWith('text-')) || ''

  return (
    <Link href={`/groups/${group.id}`} className={`glass-card p-5 rounded-2xl relative overflow-hidden border-l-4 ${borderClass} hover:bg-white/[0.09] transition cursor-pointer block`}>
      <div className="flex justify-between items-start mb-3">
        <div className={`w-10 h-10 rounded-xl ${bgClass} flex items-center justify-center ${textClass}`}>
          <i className={`fa-solid ${icon}`}></i>
        </div>
      </div>
      <h4 className="font-semibold text-slate-200 text-sm truncate">{group.name}</h4>
      <p className="text-xs text-slate-400 mt-1">{(group.members ?? []).length} members</p>
      
      {(group.members ?? []).length > 0 && (
        <div className="flex -space-x-2 mt-4 overflow-hidden">
          {(group.members ?? []).slice(0, 3).map((m: any) => (
            <Avatar 
              key={m.user_id} 
              id={m.user_id} 
              name={m.profile?.full_name} 
              url={m.profile?.avatar_url} 
              className="inline-flex h-6 w-6 rounded-full ring-2 ring-[#131b2e] !text-[10px]" 
            />
          ))}
          {(group.members ?? []).length > 3 && (
            <div className="inline-block h-6 w-6 rounded-full ring-2 ring-[#131b2e] bg-slate-800 flex items-center justify-center text-[9px] font-bold text-slate-300">
              +{(group.members ?? []).length - 3}
            </div>
          )}
        </div>
      )}
    </Link>
  )
}
