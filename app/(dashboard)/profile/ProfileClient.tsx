'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Profile } from '@/lib/types'
import toast from 'react-hot-toast'

interface ProfileClientProps {
  profile: Profile | null
}

export default function ProfileClient({ profile: initialProfile }: ProfileClientProps) {
  const router = useRouter()
  const supabase = createClient()
  const fileRef = useRef<HTMLInputElement>(null)

  const [fullName, setFullName] = useState(initialProfile?.full_name ?? '')
  const [saving, setSaving] = useState(false)
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [avatarPreview, setAvatarPreview] = useState<string | null>(initialProfile?.avatar_url ?? null)
  const [copied, setCopied] = useState(false)

  const initials = fullName
    ? fullName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : '?'

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setAvatarFile(file)
    setAvatarPreview(URL.createObjectURL(file))
  }

  const handleSave = async () => {
    if (!initialProfile) return
    setSaving(true)
    try {
      let avatarUrl = initialProfile.avatar_url

      if (avatarFile) {
        const ext = avatarFile.name.split('.').pop()
        const path = `avatars/${initialProfile.id}.${ext}`
        const { error: uploadErr } = await supabase.storage.from('receipts').upload(path, avatarFile, { upsert: true })
        if (!uploadErr) {
          const { data } = supabase.storage.from('receipts').getPublicUrl(path)
          avatarUrl = data.publicUrl
        }
      }

      const { error } = await supabase
        .from('profiles')
        .update({ full_name: fullName, avatar_url: avatarUrl })
        .eq('id', initialProfile.id)

      if (error) throw error
      toast.success('Profile updated!')
      router.refresh()
    } catch {
      toast.error('Failed to update profile')
    } finally {
      setSaving(false)
    }
  }

  const copyCode = () => {
    if (initialProfile?.user_code) {
      navigator.clipboard.writeText(initialProfile.user_code)
      setCopied(true)
      toast.success('Code copied to clipboard!')
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in-up">
      <div>
        <h1 className="text-2xl font-bold text-white">Profile</h1>
        <p className="text-sm text-slate-400 mt-1">Manage your account details</p>
      </div>

      {/* Avatar & User Code Card */}
      <div className="glass-card rounded-3xl p-6 flex flex-col sm:flex-row items-center gap-6">
        <div className="relative group">
          <div
            onClick={() => fileRef.current?.click()}
            className="w-24 h-24 rounded-3xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-3xl font-bold text-white cursor-pointer relative overflow-hidden"
          >
            {avatarPreview ? (
              <img src={avatarPreview} alt="Avatar" className="w-full h-full object-cover" />
            ) : (
              initials
            )}
            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
              <i className="fa-solid fa-camera text-white text-xl"></i>
            </div>
          </div>
          <input ref={fileRef} type="file" accept="image/*" onChange={handleAvatarChange} />
        </div>
        <div className="flex-1 text-center sm:text-left">
          <h2 className="text-xl font-bold text-white">{initialProfile?.full_name || 'Your Name'}</h2>
          <p className="text-sm text-slate-400">{initialProfile?.email}</p>
          <div className="mt-3 flex flex-col sm:flex-row items-center gap-2">
            <div
              className="flex items-center gap-3 glass-panel rounded-xl px-4 py-2 cursor-pointer hover:bg-white/5 transition group"
              onClick={copyCode}
            >
              <span className="text-sm font-mono font-bold tracking-widest text-indigo-300">{initialProfile?.user_code}</span>
              <i className={`fa-solid ${copied ? 'fa-check text-emerald-400' : 'fa-copy text-slate-500 group-hover:text-slate-300'} text-sm transition`}></i>
            </div>
            <span className="text-xs text-slate-500">Your friend code</span>
          </div>
        </div>
      </div>

      {/* Edit Form */}
      <div className="glass-card rounded-3xl p-6 space-y-5">
        <h2 className="font-semibold text-slate-200 flex items-center gap-2">
          <i className="fa-solid fa-pen text-indigo-400 text-sm"></i> Edit Details
        </h2>

        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1.5">Full Name</label>
          <input
            type="text"
            value={fullName}
            onChange={e => setFullName(e.target.value)}
            className="w-full glass-input rounded-xl px-4 py-2.5 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1.5">Email</label>
          <input
            type="email"
            value={initialProfile?.email ?? ''}
            disabled
            className="w-full glass-input rounded-xl px-4 py-2.5 text-sm opacity-50 cursor-not-allowed"
          />
          <p className="text-xs text-slate-600 mt-1">Email cannot be changed here</p>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1.5">Your SplitFlow Code</label>
          <div className="w-full glass-input rounded-xl px-4 py-2.5 text-sm font-mono font-bold tracking-widest text-indigo-300 opacity-70 cursor-not-allowed">
            {initialProfile?.user_code}
          </div>
          <p className="text-xs text-slate-600 mt-1">This is your permanent identifier — share it with friends</p>
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 transition disabled:opacity-60 flex items-center justify-center gap-2"
        >
          {saving ? <><i className="fa-solid fa-circle-notch fa-spin"></i> Saving…</> : <><i className="fa-solid fa-check"></i> Save Changes</>}
        </button>
      </div>
    </div>
  )
}
