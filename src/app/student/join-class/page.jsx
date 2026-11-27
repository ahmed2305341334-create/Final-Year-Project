"use client"
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import ProtectedRoute from '@/components/ProtectedRoute'
import Navbar from '@/components/Navbar'
import { joinClass } from '@/services/enrollmentService'

function JoinClassContent() {
  const { user } = useAuth()
  const router = useRouter()
  const [classCode, setClassCode] = useState('')
  const [classPassword, setClassPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleJoin(e) {
    e.preventDefault()
    if (!classCode.trim() || !classPassword.trim()) {
      setError('Please enter both class code and password.')
      return
    }
    setLoading(true)
    setError('')

    const result = await joinClass(user.id, classCode, classPassword)
    if (result.success) {
      router.push(`/student/classes/${result.classId}`)
    } else {
      setError(result.error || 'Failed to join class.')
    }
    setLoading(false)
  }

  return (
    <div className="page-container min-h-screen">
      <Navbar />
      <main className="max-w-md mx-auto px-4 py-8">
        <div className="mb-6">
          <button onClick={() => router.push('/student/classes')} className="text-slate-600 hover:text-slate-900 text-xs font-semibold mb-3 inline-block">
            Back to Classes
          </button>
          <h1 className="text-2xl font-bold text-slate-900">Join a Class</h1>
          <p className="text-slate-600 text-sm mt-1">Enter the class code and password provided by your instructor.</p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-md p-3 mb-4 text-xs font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleJoin} className="card bg-white border border-slate-200 p-6 rounded-lg space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Class Code</label>
            <input
              className="input uppercase tracking-widest text-center text-base font-mono font-semibold"
              type="text"
              placeholder="ABC123"
              maxLength={6}
              value={classCode}
              onChange={e => setClassCode(e.target.value.toUpperCase())}
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Class Password</label>
            <input
              className="input"
              type="password"
              placeholder="Enter class password"
              value={classPassword}
              onChange={e => setClassPassword(e.target.value)}
              required
            />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full py-2.5 text-sm font-semibold">
            {loading ? 'Joining...' : 'Join Class'}
          </button>
        </form>
      </main>
    </div>
  )
}

export default function JoinClassPage() {
  return (
    <ProtectedRoute role="student">
      <JoinClassContent />
    </ProtectedRoute>
  )
}
