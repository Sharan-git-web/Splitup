'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import toast from 'react-hot-toast'

export default function SignupPage() {
  const router = useRouter()
  const supabase = createClient()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPass, setShowPass] = useState(false)
  const [userCode, setUserCode] = useState<string | null>(null)

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault()
    if (password.length < 8) {
      toast.error('Password must be at least 8 characters')
      return
    }
    setLoading(true)

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    })

    if (error) {
      toast.error(error.message)
      setLoading(false)
      return
    }

    if (data.user) {
      // Fetch generated user_code
      const { data: profile } = await supabase
        .from('profiles')
        .select('user_code')
        .eq('id', data.user.id)
        .single()

      if (profile?.user_code) {
        setUserCode(profile.user_code)
      } else {
        toast.success('Account created! Please check your email to verify.')
        router.push('/login')
      }
    }
    setLoading(false)
  }

  if (userCode) {
    return (
      <div className="glass-card rounded-3xl p-8 text-center shadow-2xl shadow-black/40 animate-scale-in">
        <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 flex items-center justify-center mx-auto mb-4">
          <i className="fa-solid fa-check-circle text-3xl text-emerald-400"></i>
        </div>
        <h2 className="text-xl font-bold text-white mb-2">Account Created!</h2>
        <p className="text-sm text-slate-400 mb-6">Your unique SplitFlow code is:</p>

        <div className="glass-panel rounded-2xl p-5 mb-6 relative group cursor-pointer"
          onClick={() => { navigator.clipboard.writeText(userCode); toast.success('Code copied!') }}>
          <p className="text-3xl font-mono font-bold tracking-[0.2em] text-indigo-300">{userCode}</p>
          <p className="text-xs text-slate-500 mt-2">Share this with friends to connect</p>
          <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition">
            <i className="fa-solid fa-copy text-slate-400 text-sm"></i>
          </div>
        </div>

        <p className="text-xs text-slate-500 mb-6">
          Save this code! Friends can search for you using it. <br />You can also find it later in your Profile.
        </p>

        <button
          onClick={() => { router.push('/dashboard'); router.refresh() }}
          className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white font-semibold text-sm shadow-lg shadow-indigo-600/25 transition flex items-center justify-center gap-2"
        >
          <i className="fa-solid fa-rocket"></i>
          Go to Dashboard
        </button>
      </div>
    )
  }

  return (
    <div className="glass-card rounded-3xl p-8 shadow-2xl shadow-black/40">
      <h1 className="text-2xl font-bold text-white mb-1">Create account</h1>
      <p className="text-sm text-slate-400 mb-8">Join SplitFlow and start splitting smarter</p>

      <form onSubmit={handleSignup} className="space-y-5">
        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1.5">Full name</label>
          <div className="relative">
            <i className="fa-solid fa-user absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 text-sm"></i>
            <input
              id="full-name"
              type="text"
              value={fullName}
              onChange={e => setFullName(e.target.value)}
              placeholder="Sarah Jenkins"
              required
              className="w-full glass-input rounded-xl pl-10 pr-4 py-3 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1.5">Email address</label>
          <div className="relative">
            <i className="fa-solid fa-envelope absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 text-sm"></i>
            <input
              id="signup-email"
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              className="w-full glass-input rounded-xl pl-10 pr-4 py-3 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1.5">Password</label>
          <div className="relative">
            <i className="fa-solid fa-lock absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 text-sm"></i>
            <input
              id="signup-password"
              type={showPass ? 'text' : 'password'}
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Min 8 characters"
              required
              minLength={8}
              className="w-full glass-input rounded-xl pl-10 pr-12 py-3 text-sm"
            />
            <button
              type="button"
              onClick={() => setShowPass(!showPass)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition"
            >
              <i className={`fa-solid ${showPass ? 'fa-eye-slash' : 'fa-eye'} text-sm`}></i>
            </button>
          </div>
          <div className="mt-2 flex gap-1">
            {[...Array(4)].map((_, i) => (
              <div
                key={i}
                className={`h-1 flex-1 rounded-full transition-all duration-300 ${
                  password.length === 0 ? 'bg-white/10' :
                  password.length < 6 && i === 0 ? 'bg-rose-500' :
                  password.length < 8 && i <= 1 ? 'bg-amber-500' :
                  password.length >= 8 && i <= 2 ? 'bg-emerald-500' :
                  password.length >= 12 && i <= 3 ? 'bg-emerald-500' :
                  'bg-white/10'
                }`}
              />
            ))}
          </div>
        </div>

        <button
          id="signup-btn"
          type="submit"
          disabled={loading}
          className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white font-semibold text-sm shadow-lg shadow-indigo-600/25 transition transform active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <i className="fa-solid fa-circle-notch fa-spin"></i>
              Creating account…
            </>
          ) : (
            <>
              <i className="fa-solid fa-user-plus"></i>
              Create Account
            </>
          )}
        </button>
      </form>

      <div className="mt-6 pt-6 border-t border-white/5 text-center">
        <p className="text-sm text-slate-400">
          Already have an account?{' '}
          <Link href="/login" className="text-indigo-400 hover:text-indigo-300 font-medium transition">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  )
}
