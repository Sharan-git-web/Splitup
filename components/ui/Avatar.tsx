import React from 'react'

const ANIMALS = ['🦊', '🐰', '🐸', '🐼', '🐯', '🦁', '🐮', '🐷', '🐵', '🐧', '🦉', '🦄', '🐝', '🐙', '🐢', '🦖', '🐳', '🦥', '🦦', '🦔', '🦝', '🦋', '🐞', '🐠']

const GRADIENTS = [
  'from-indigo-500/30 to-purple-500/30',
  'from-emerald-500/30 to-teal-500/30',
  'from-rose-500/30 to-pink-500/30',
  'from-amber-500/30 to-orange-500/30',
  'from-cyan-500/30 to-blue-500/30',
  'from-fuchsia-500/30 to-rose-500/30',
  'from-violet-500/30 to-indigo-500/30',
]

interface AvatarProps {
  id: string
  name?: string | null
  url?: string | null
  className?: string
}

export default function Avatar({ id, name, url, className = '' }: AvatarProps) {
  // Generate a deterministic hash from the UUID or ID string
  let hash = 0
  for (let i = 0; i < id.length; i++) {
    hash = id.charCodeAt(i) + ((hash << 5) - hash)
  }
  hash = Math.abs(hash)

  const animal = ANIMALS[hash % ANIMALS.length]
  const gradient = GRADIENTS[hash % GRADIENTS.length]

  if (url) {
    return (
      <img 
        src={url} 
        alt={name || 'Avatar'} 
        className={`rounded-xl object-cover ${className}`} 
      />
    )
  }

  return (
    <div 
      className={`rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center font-bold text-white shadow-sm ${className}`}
      title={name || 'User'}
    >
      <span className="drop-shadow-md text-[1.1em]">{animal}</span>
    </div>
  )
}
