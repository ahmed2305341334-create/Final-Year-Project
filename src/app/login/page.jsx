"use client"
import { useState } from 'react'
import { supabase } from '@/lib/supabase'
import Link from 'next/link'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [oauthLoading, setOauthLoading] = useState('')

  async function handleLogin(e) {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const { data, error: authErr } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })

      if (authErr) {
        if (authErr.message?.toLowerCase().includes('email not confirmed')) {
          setError('Your email is not confirmed yet. Please check your email inbox or disable "Confirm email" in your Supabase Auth settings.')
        } else if (authErr.message === 'Invalid login credentials') {
          setError('Invalid email or password. Please try again.')
        } else {
          setError(authErr.message)
        }
        setLoading(false)
        return
      }

      if (!data?.user) {
        setError('Sign in failed. No user session was returned.')
        setLoading(false)
        return
      }

      let { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', data.user.id)
        .single()

      if (!profile) {
        const meta = data.user.user_metadata || {}
        const fallbackRole = ['student', 'teacher', 'admin'].includes(meta.role) ? meta.role : 'student'
        const { data: createdProfile } = await supabase
          .from('profiles')
          .upsert({
            id: data.user.id,
            name: meta.name || meta.full_name || '',
            email: data.user.email || email.trim(),
            role: fallbackRole,
            avatar_url: meta.avatar_url || null,
          }, { onConflict: 'id' })
          .select('role')
          .single()
        profile = createdProfile
      }

      const role = profile?.role || data.user?.user_metadata?.role || 'student'
      const routes = {
        student: '/student/dashboard',
        teacher: '/teacher/dashboard',
        admin: '/admin/dashboard',
      }
      window.location.href = routes[role] || '/student/dashboard'
    } catch (err) {
      setError(err?.message || 'Unable to connect to authentication service. Please check your internet connection and try again.')
      setLoading(false)
    }
  }

  async function handleOAuth(provider) {
    setOauthLoading(provider)
    setError('')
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

  return (
    <div className="min-h-screen bg-[#F2F4F7] text-[#263746] flex flex-col justify-center items-center px-4 py-10">
      <div className="w-full max-w-md mb-4">
        <Link href="/" className="inline-flex items-center gap-2.5 text-xs font-semibold text-[#173D56] hover:text-[#12334A]">
          <span className="w-7 h-7 rounded-md bg-[#173D56] text-[#B6A77A] flex items-center justify-center">
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
              <path d="M6 12v5c3 3 9 3 12 0v-5" />
            </svg>
          </span>
          <span>Back to University Portal Home</span>
        </Link>
      </div>

      <div className="card w-full max-w-md border-t-4 border-t-[#173D56] border border-[#DCE5EC] p-6 sm:p-8 bg-white rounded-lg shadow-sm">
        <div className="mb-6">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#173D56] block mb-1">
            University Portal Authentication
          </span>
          <h1 className="font-heading text-xl font-bold text-[#263746]">Sign in to your account</h1>
          <p className="text-[#6F7D89] text-xs mt-1">
            Access your academic courses, RAG study hub, practice tests, and classroom assignments.
          </p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 mb-5 text-xs font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Email Address
            </label>
            <input
              id="login-email"
              className="input"
              type="email"
              placeholder="name@university.edu"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <label htmlFor="login-password" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Password
            </label>
            <input
              id="login-password"
              className="input"
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full py-2.5 text-sm">
            {loading ? 'Signing in...' : 'Sign In with Email'}
          </button>
        </form>

        <div className="flex items-center gap-3 my-5">
          <div className="flex-1 h-px bg-slate-200" />
          <span className="text-slate-400 text-[11px] font-semibold uppercase">Or continue with</span>
          <div className="flex-1 h-px bg-slate-200" />
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => handleOAuth('google')}
            disabled={!!oauthLoading}
            className="w-full flex items-center justify-center gap-2.5 bg-white hover:bg-slate-50 text-slate-700 font-medium py-2.5 px-4 rounded-lg border border-slate-300 transition-colors duration-150 disabled:opacity-50 text-xs sm:text-sm"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            {oauthLoading === 'google' ? 'Connecting...' : 'Continue with Google'}
          </button>

          <button
            type="button"
            onClick={() => handleOAuth('github')}
            disabled={!!oauthLoading}
            className="w-full flex items-center justify-center gap-2.5 bg-[#0f172a] hover:bg-[#1e293b] text-white font-medium py-2.5 px-4 rounded-lg transition-colors duration-150 disabled:opacity-50 text-xs sm:text-sm"
          >
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
            </svg>
            {oauthLoading === 'github' ? 'Connecting...' : 'Continue with GitHub'}
          </button>
        </div>

        <p className="text-center text-slate-600 text-xs mt-6 pt-4 border-t border-slate-200">
          Do not have an account?{' '}
          <Link href="/register" className="text-[#2563eb] hover:underline font-semibold">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  )
}
