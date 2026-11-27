"use client"
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import ProtectedRoute from '@/components/ProtectedRoute'
import Navbar from '@/components/Navbar'
import { createClass } from '@/services/classService'

function CreateClassContent() {
  const { user } = useAuth()
  const router = useRouter()
  const [className, setClassName] = useState('')
  const [description, setDescription] = useState('')
  const [classPassword, setClassPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleCreate(e) {
    e.preventDefault()
    if (!className.trim() || !classPassword.trim()) {
      setError('Class name and password are required.')
      return
    }
    setLoading(true)
    setError('')

    const cls = await createClass(user.id, className.trim(), description.trim(), classPassword)
    if (cls) {
      router.push(`/teacher/classes/${cls.id}`)
    } else {
      setError('Failed to create class. Please try again.')
    }
    setLoading(false)
  }

  return (
    <div className="page-container min-h-screen">
      <Navbar />
      <main className="max-w-md mx-auto px-4 py-8">
        <div className="mb-6">
          <button onClick={() => router.push('/teacher/classes')} className="text-slate-600 hover:text-slate-900 text-xs font-semibold mb-3 inline-block">
            Back to Classes
          </button>
          <h1 className="text-2xl font-bold text-slate-900">Create New Class</h1>
          <p className="text-slate-600 text-sm mt-1">Students will use the generated class code and your password to enroll.</p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-md p-3 mb-4 text-xs font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleCreate} className="card bg-white border border-slate-200 p-6 rounded-lg space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Class Name *</label>
            <input className="input" type="text" placeholder="e.g. CS101: Data Structures" value={className} onChange={e => setClassName(e.target.value)} required />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Description</label>
            <textarea className="input min-h-[80px]" placeholder="Brief description of this class..." value={description} onChange={e => setDescription(e.target.value)} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Join Password *</label>
            <input className="input" type="text" placeholder="Password students will use to join" value={classPassword} onChange={e => setClassPassword(e.target.value)} required />
            <p className="text-xs text-slate-500 mt-1">Share this password with your students along with the class code.</p>
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full py-2.5 text-sm font-semibold">
            {loading ? 'Creating...' : 'Create Class'}
          </button>
        </form>
      </main>
    </div>
  )
}

export default function CreateClassPage() {
  return (
    <ProtectedRoute role="teacher">
      <CreateClassContent />
    </ProtectedRoute>
  )
}
