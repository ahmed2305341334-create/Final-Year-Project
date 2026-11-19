"use client"
import { useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function Register() {
  const [name, setName]         = useState('')
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole]         = useState('student')
  const [error, setError]       = useState('')
  const [loading, setLoading]   = useState(false)
  const [oauthLoading, setOauthLoading] = useState('')
  const router = useRouter()

  async function handleRegister(e) {
    e.preventDefault()
    setLoading(true)
    setError('')

    if (password.length < 6) {
      setError('Password must be at least 6 characters.')
      setLoading(false)
      return
    }

    // Sign up with role in metadata (trigger will create profile)
    const { data, error: authErr } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          name: name.trim(),
          role: role,
        },
      },
    })

    if (authErr) {
      if (authErr.message.includes('already registered')) {
        setError('This email is already registered. Try logging in.')
      } else {
        setError(authErr.message)
      }
      setLoading(false)
      return
    }

    // If email confirmation is disabled, user is logged in immediately
    if (data.user && !data.user.identities?.length) {
      setError('This email is already registered.')
      setLoading(false)
      return
    }

    // Ensure session is active (if Supabase "Confirm email" is enabled, session will be null)
    let activeSession = data.session
    if (!activeSession && data.user) {
      const { data: signInData } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })
      activeSession = signInData?.session || null
    }

    if (!activeSession) {
      setError('Account created! Please check your email inbox to confirm your email address before logging in (or disable "Confirm email" in Supabase Auth settings).')
      setLoading(false)
      return
    }

    // Ensure profile row exists with selected role
    if (data.user) {
      await supabase
        .from('profiles')
        .upsert({
          id: data.user.id,
          name: name.trim(),
          email: email.trim(),
          role: role,
        }, { onConflict: 'id' })
    }

    const routes = {
      student: '/student/dashboard',
      teacher: '/teacher/dashboard',
    }
    window.location.href = routes[role] || '/student/dashboard'
  }

  async function handleOAuth(provider) {
    setOauthLoading(provider)
    setError('')
    document.cookie = `intended_role=${role}; path=/; max-age=3600`
    const { error: oauthErr } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    })
    if (oauthErr) {
      setError(oauthErr.message)
      setOauthLoading('')
    }
  }

  const roles = [
    { value: 'student', icon: '📖', label: 'Student', desc: 'Practice quizzes & join classes' },
    { value: 'teacher', icon: '👩‍🏫', label: 'Teacher', desc: 'Create classes & conduct tests' },
  ]

  return (
    <div className="page-container flex items-center justify-center px-4 min-h-screen py-12">
      <div className="card w-full max-w-md fade-in border border-slate-200 shadow-md p-8 bg-white">
        <div className="text-center mb-6">
          <Link href="/" className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-100 text-3xl mb-3 shadow-xs">
            🚀
          </Link>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Create Your Account</h1>
          <p className="text-slate-500 text-xs sm:text-sm mt-1">Start your adaptive learning journey today</p>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-xl p-3 mb-5 text-xs font-semibold flex items-center gap-2">
            <span>⚠️</span> {error}
          </div>
        )}

        {/* OAuth Buttons */}
        <div className="space-y-2.5 mb-5">
          <button
            type="button"
            onClick={() => handleOAuth('google')}
            disabled={!!oauthLoading}
            className="w-full flex items-center justify-center gap-3 bg-white hover:bg-slate-50 text-slate-700 font-semibold py-2.5 px-4 rounded-xl border border-slate-200 hover:border-slate-300 shadow-xs transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed text-xs sm:text-sm"
          >
            {oauthLoading === 'google' ? (
              <span className="w-4 h-4 border-2 border-slate-400 border-t-indigo-600 rounded-full animate-spin"></span>
            ) : (
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
            )}
            {oauthLoading === 'google' ? 'Connecting...' : 'Sign up with Google'}
          </button>

          <button
            type="button"
            onClick={() => handleOAuth('github')}
            disabled={!!oauthLoading}
            className="w-full flex items-center justify-center gap-3 bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2.5 px-4 rounded-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed text-xs sm:text-sm shadow-xs"
          >
            {oauthLoading === 'github' ? (
              <span className="w-4 h-4 border-2 border-slate-500 border-t-white rounded-full animate-spin"></span>
            ) : (
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
              </svg>
            )}
            {oauthLoading === 'github' ? 'Connecting...' : 'Sign up with GitHub'}
          </button>
        </div>

        {/* Divider */}
        <div className="flex items-center gap-3 mb-5">
          <div className="flex-1 h-px bg-slate-200"></div>
          <span className="text-slate-400 text-[11px] font-bold uppercase tracking-wider">OR</span>
          <div className="flex-1 h-px bg-slate-200"></div>
        </div>

        <form onSubmit={handleRegister} className="space-y-4">
          {/* Role Selection */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2">I am joining as a...</label>
            <div className="grid grid-cols-2 gap-3">
              {roles.map(r => (
                <button
                  key={r.value}
                  type="button"
                  onClick={() => setRole(r.value)}
                  className={`p-3.5 rounded-xl border-2 text-center transition-all duration-200 ${
                    role === r.value
                      ? 'border-indigo-600 bg-indigo-50/80 text-indigo-950 shadow-xs ring-2 ring-indigo-600/10'
                      : 'border-slate-200 hover:border-slate-300 bg-white text-slate-700'
                  }`}
                >
                  <div className="text-2xl mb-1">{r.icon}</div>
                  <div className="font-bold text-slate-900 text-xs sm:text-sm">{r.label}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{r.desc}</div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Full Name</label>
            <input
              className="input"
              type="text"
              placeholder="e.g. Alex Johnson"
              value={name}
              onChange={e => setName(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Email Address</label>
            <input
              className="input"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Password</label>
            <input
              className="input"
              type="password"
              placeholder="Minimum 6 characters"
              value={password}
              onChange={e => setPassword(e.target.value)}
              minLength={6}
              required
            />
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full py-3 text-sm font-bold">
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                Creating account...
              </span>
            ) : `Register as ${role === 'student' ? 'Student' : 'Teacher'}`}
          </button>
        </form>

        <p className="text-center text-slate-500 text-xs mt-6">
          Already have an account?{' '}
          <Link href="/login" className="text-indigo-600 hover:text-indigo-700 font-bold transition-colors">
            Login here
          </Link>
        </p>
      </div>
    </div>
  )
}