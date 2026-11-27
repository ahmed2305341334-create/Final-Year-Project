"use client"
import { useState, useEffect } from 'react'
import { useAuth } from '@/hooks/useAuth'
import RoleGate from '@/components/RoleGate'
import Navbar from '@/components/Navbar'
import ClassCard from '@/components/classroom/ClassCard'
import EmptyState from '@/components/EmptyState'
import { getTeacherClasses, createClass } from '@/services/classService'
import { ROLES } from '@/constants/roles'

function TeacherClassesContent() {
  const { user } = useAuth()
  const [classes, setClasses] = useState([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [className, setClassName] = useState('')
  const [classDesc, setClassDesc] = useState('')
  const [classPassword, setClassPassword] = useState('')
  const [createLoading, setCreateLoading] = useState(false)
  const [createError, setCreateError] = useState('')
  const [createSuccess, setCreateSuccess] = useState('')

  useEffect(() => {
    if (user) loadClasses()
  }, [user])

  async function loadClasses() {
    const data = await getTeacherClasses(user.id)
    setClasses(data || [])
    setLoading(false)
  }

  async function handleCreate(e) {
    e.preventDefault()
    if (!className.trim() || !classPassword.trim()) {
      setCreateError('Class name and password are required.')
      return
    }
    setCreateLoading(true)
    setCreateError('')

    const result = await createClass(user.id, className.trim(), classDesc.trim(), classPassword)
    if (result) {
      setCreateSuccess(`Class created. Join Code: ${result.class_code}`)
      setClassName(''); setClassDesc(''); setClassPassword('')
      setShowCreate(false)
      await loadClasses()
    } else {
      setCreateError('Failed to create class. Please try again.')
    }
    setCreateLoading(false)
  }

  return (
    <div className="page-container min-h-screen">
      <Navbar />
      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 mb-1">
              Academic Cohorts
            </p>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">My Classes</h1>
            <p className="text-slate-600 text-xs sm:text-sm mt-0.5">{classes.length} classes created</p>
          </div>
          <button onClick={() => setShowCreate(!showCreate)} className="btn-primary text-xs sm:text-sm px-4 py-2.5 font-semibold">
            {showCreate ? 'Cancel' : 'Create Class'}
          </button>
        </div>

        {createSuccess && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-md p-3.5 mb-5 text-xs font-semibold">
            {createSuccess}
          </div>
        )}

        {showCreate && (
          <div className="card mb-6 bg-white border border-slate-200 p-6 rounded-lg">
            <h2 className="text-base font-bold text-slate-900 mb-1">Create New Class</h2>
            <p className="text-slate-600 text-xs mb-4">Set up a class section with a title, optional syllabus description, and a student join password.</p>
            {createError && (
              <div className="bg-red-50 border border-red-200 text-red-700 rounded-md p-3 mb-4 text-xs font-medium">
                {createError}
              </div>
            )}
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Class Name *</label>
                <input className="input" type="text" placeholder="e.g. CS101: Introduction to Programming" value={className} onChange={e => setClassName(e.target.value)} required />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Description (optional)</label>
                <textarea className="input min-h-[90px]" placeholder="Brief description of the curriculum or class schedule" value={classDesc} onChange={e => setClassDesc(e.target.value)} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Class Password *</label>
                <input className="input" type="text" placeholder="Students will need this password to join" value={classPassword} onChange={e => setClassPassword(e.target.value)} required />
              </div>
              <button type="submit" disabled={createLoading} className="btn-primary w-full py-2.5 font-semibold text-sm">
                {createLoading ? 'Creating class...' : 'Create Class'}
              </button>
            </form>
          </div>
        )}

        {loading ? (
          <div className="text-center py-20">
            <div className="w-8 h-8 border-2 border-slate-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-3"></div>
            <p className="text-slate-500 text-xs">Loading classes...</p>
          </div>
        ) : classes.length === 0 ? (
          <EmptyState
            title="No classes created yet"
            description="Create your first class cohort to invite students and assign classroom quizzes."
            action={{ label: 'Create First Class', onClick: () => setShowCreate(true) }}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {classes.map(cls => <ClassCard key={cls.id} cls={cls} role="teacher" />)}
          </div>
        )}
      </main>
    </div>
  )
}

export default function TeacherClasses() {
  return (
    <RoleGate role={ROLES.TEACHER}>
      <TeacherClassesContent />
    </RoleGate>
  )
}
