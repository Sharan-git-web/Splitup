'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Profile } from '@/lib/types'
import toast from 'react-hot-toast'

interface SettingsClientProps {
  profile: Profile | null
}

const currencies = [
  { code: 'USD', symbol: '$', name: 'US Dollar' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'GBP', symbol: '£', name: 'British Pound' },
  { code: 'INR', symbol: '₹', name: 'Indian Rupee' },
  { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar' },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar' },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen' },
]

export default function SettingsClient({ profile }: SettingsClientProps) {
  const router = useRouter()
  const supabase = createClient()

  const [currency, setCurrency] = useState(profile?.currency ?? 'USD')
  const [debtSimplification, setDebtSimplification] = useState(true)
  const [notifications, setNotifications] = useState(true)
  const [saving, setSaving] = useState(false)
  const [changingPassword, setChangingPassword] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const handleSaveCurrency = async () => {
    if (!profile) return
    setSaving(true)
    const { error } = await supabase.from('profiles').update({ currency }).eq('id', profile.id)
    if (error) toast.error('Failed to save settings')
    else { toast.success('Settings saved!'); router.refresh() }
    setSaving(false)
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (newPassword !== confirmPassword) { toast.error("Passwords don't match"); return }
    if (newPassword.length < 8) { toast.error('Password must be at least 8 characters'); return }
    setChangingPassword(true)
    const { error } = await supabase.auth.updateUser({ password: newPassword })
    if (error) toast.error(error.message)
    else { toast.success('Password changed!'); setNewPassword(''); setConfirmPassword('') }
    setChangingPassword(false)
  }

  const Toggle = ({ enabled, onToggle }: { enabled: boolean; onToggle: () => void }) => (
    <button
      type="button"
      onClick={onToggle}
      className={`w-10 h-6 rounded-full p-0.5 transition-colors duration-200 flex items-center ${enabled ? 'bg-indigo-600 justify-end' : 'bg-white/10 justify-start'}`}
    >
      <div className="w-5 h-5 bg-white rounded-full shadow transition-transform" />
    </button>
  )

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in-up">
      <div>
        <h1 className="text-2xl font-bold text-white">Settings</h1>
        <p className="text-sm text-slate-400 mt-1">Customize your SplitFlow experience</p>
      </div>

      {/* Preferences */}
      <div className="glass-card rounded-3xl p-6 space-y-5">
        <h2 className="font-semibold text-slate-200 flex items-center gap-2">
          <i className="fa-solid fa-sliders text-indigo-400 text-sm"></i> Preferences
        </h2>

        {/* Currency */}
        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1.5">Default Currency</label>
          <select
            value={currency}
            onChange={e => setCurrency(e.target.value)}
            className="w-full glass-input rounded-xl px-4 py-2.5 text-sm"
          >
            {currencies.map(c => (
              <option key={c.code} value={c.code}>{c.symbol} {c.name} ({c.code})</option>
            ))}
          </select>
        </div>

        {/* Toggles */}
        <div className="space-y-3">
          <div className="flex items-center justify-between p-4 rounded-xl bg-white/[0.03]">
            <div>
              <p className="text-sm font-medium text-white">Smart Debt Simplification</p>
              <p className="text-xs text-slate-400 mt-0.5">Automatically optimize settlement paths</p>
            </div>
            <Toggle enabled={debtSimplification} onToggle={() => setDebtSimplification(!debtSimplification)} />
          </div>

          <div className="flex items-center justify-between p-4 rounded-xl bg-white/[0.03]">
            <div>
              <p className="text-sm font-medium text-white">Expense Notifications</p>
              <p className="text-xs text-slate-400 mt-0.5">Get notified when expenses are added</p>
            </div>
            <Toggle enabled={notifications} onToggle={() => setNotifications(!notifications)} />
          </div>
        </div>

        <button
          onClick={handleSaveCurrency}
          disabled={saving}
          className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold text-white transition disabled:opacity-60 flex items-center justify-center gap-2"
        >
          {saving ? <><i className="fa-solid fa-circle-notch fa-spin"></i> Saving…</> : 'Save Preferences'}
        </button>
      </div>

      {/* Security */}
      <div className="glass-card rounded-3xl p-6 space-y-5">
        <h2 className="font-semibold text-slate-200 flex items-center gap-2">
          <i className="fa-solid fa-shield-halved text-emerald-400 text-sm"></i> Security
        </h2>

        <form onSubmit={handleChangePassword} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">New Password</label>
            <div className="relative">
              <i className="fa-solid fa-lock absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 text-sm"></i>
              <input
                type="password"
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                placeholder="Min 8 characters"
                minLength={8}
                className="w-full glass-input rounded-xl pl-10 pr-4 py-2.5 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Confirm New Password</label>
            <div className="relative">
              <i className="fa-solid fa-lock-open absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 text-sm"></i>
              <input
                type="password"
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                placeholder="Repeat password"
                className="w-full glass-input rounded-xl pl-10 pr-4 py-2.5 text-sm"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={changingPassword || !newPassword}
            className="w-full py-3 rounded-xl bg-white/5 hover:bg-white/10 text-sm font-medium text-slate-200 transition disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {changingPassword ? <><i className="fa-solid fa-circle-notch fa-spin"></i> Updating…</> : <><i className="fa-solid fa-key text-amber-400 text-xs"></i> Change Password</>}
          </button>
        </form>
      </div>

      {/* Danger Zone */}
      <div className="glass-card rounded-3xl p-6 border border-rose-500/10">
        <h2 className="font-semibold text-rose-400 flex items-center gap-2 mb-4">
          <i className="fa-solid fa-triangle-exclamation text-sm"></i> Danger Zone
        </h2>
        <p className="text-sm text-slate-400 mb-4">
          Once you delete your account, there is no going back. Please be certain.
        </p>
        <button
          onClick={() => toast.error('Contact support to delete your account')}
          className="px-5 py-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-sm font-medium text-rose-400 transition flex items-center gap-2"
        >
          <i className="fa-solid fa-trash text-xs"></i> Delete Account
        </button>
      </div>
    </div>
  )
}
