'use client'

import { useRouter, usePathname } from 'next/navigation'
import { Profile } from '@/lib/types'
import { createClient } from '@/lib/supabase/client'
import { useState } from 'react'
import toast from 'react-hot-toast'
import Link from 'next/link'

import Avatar from '@/components/ui/Avatar'

interface HeaderProps {
  profile: Profile | null
}

export default function Header({ profile }: HeaderProps) {
  const router = useRouter()
  const pathname = usePathname()
  const supabase = createClient()
  const [showDropdown, setShowDropdown] = useState(false)

  const handleLogout = async () => {
    await supabase.auth.signOut()
    toast.success('Signed out successfully')
    router.push('/login')
    router.refresh()
  }
  
  const navLinkClass = (path: string) => 
    `px-4 py-2 rounded-lg transition ${pathname.startsWith(path) ? 'text-white bg-white/5' : 'hover:text-white hover:bg-white/5'}`

  return (
    <header className="sticky top-0 z-40 w-full glass-panel border-b border-white/5 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        
        {/* Brand */}
        <Link href="/dashboard" className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-indigo-400 flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <i className="fa-solid fa-layer-group text-white text-sm"></i>
          </div>
          <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
            SplitFlow
          </span>
        </Link>
        
        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1 text-sm font-medium text-slate-400">
          <Link href="/dashboard" className={pathname === '/dashboard' ? 'px-4 py-2 rounded-lg text-white bg-white/5 transition' : 'px-4 py-2 rounded-lg hover:text-white hover:bg-white/5 transition'}>Dashboard</Link>
          <Link href="/groups" className={navLinkClass('/groups')}>Groups</Link>
          <Link href="/friends" className={navLinkClass('/friends')}>Friends</Link>
          <Link href="/expenses" className={navLinkClass('/expenses')}>Activity</Link>
        </nav>

        {/* User Actions */}
        <div className="flex items-center gap-4">
          <button className="relative p-2 text-slate-400 hover:text-white transition">
            <span className="absolute top-2 right-2 w-2 h-2 bg-indigo-500 rounded-full"></span>
            <i className="fa-regular fa-bell text-xl"></i>
          </button>
          
          <div className="relative flex items-center gap-3 pl-2 border-l border-white/10">
            <button 
              onClick={() => setShowDropdown(!showDropdown)}
              className="flex items-center gap-3 focus:outline-none"
            >
              <Avatar id={profile?.id || 'default'} name={profile?.full_name} url={profile?.avatar_url} className="w-8 h-8 rounded-full ring-2 ring-indigo-500/30 !text-[14px]" />
              <span className="hidden sm:inline text-sm font-medium text-slate-200">
                {profile?.full_name || 'User'}
              </span>
            </button>

            {showDropdown && (
              <div className="absolute right-0 top-12 glass-card rounded-2xl w-48 overflow-hidden shadow-2xl border border-white/10 z-50 animate-scale-in">
                <div className="p-3 border-b border-white/5">
                  <p className="text-sm font-medium text-slate-200">{profile?.full_name}</p>
                  <p className="text-xs text-slate-500 font-mono mt-0.5">{profile?.user_code}</p>
                </div>
                <div className="p-1">
                  <Link href="/profile" onClick={() => setShowDropdown(false)} className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-slate-300 hover:bg-white/5 hover:text-white transition">
                    <i className="fa-solid fa-circle-user w-4 text-center text-slate-400"></i>
                    Profile
                  </Link>
                  <Link href="/settings" onClick={() => setShowDropdown(false)} className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-slate-300 hover:bg-white/5 hover:text-white transition">
                    <i className="fa-solid fa-gear w-4 text-center text-slate-400"></i>
                    Settings
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-rose-400 hover:bg-rose-500/10 transition"
                  >
                    <i className="fa-solid fa-arrow-right-from-bracket w-4 text-center"></i>
                    Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}
