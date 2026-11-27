"use client"
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useAuth } from '@/context/AuthContext'
import ProtectedRoute from '@/components/ProtectedRoute'
import Navbar from '@/components/Navbar'
import { getStudentClasses, joinClass } from '@/services/enrollmentService'

function ClassesContent() {
  const { user } = useAuth()
  const [classes, setClasses] = useState([])
  const [loading, setLoading] = useState(true)
  const [showJoin, setShowJoin] = useState(false)
  const [classCode, setClassCode] = useState('')
  const [classPassword, setClassPassword] = useState('')
  const [joinError, setJoinError] = useState('')
  const [joinLoading, setJoinLoading] = useState(false)
  const [joinSuccess, setJoinSuccess] = useState('')

  useEffect(() => {
    if (!user) return
    loadClasses()
  }, [user])

  async function loadClasses() {
    const data = await getStudentClasses(user.id)
    setClasses(data)
    setLoading(false)
  }

  async function handleJoin(e) {
    e.preventDefault()
    setJoinLoading(true)
    setJoinError('')
    setJoinSuccess('')

    const result = await joinClass(user.id, classCode.trim(), classPassword)

    if (result.success) {
      setJoinSuccess('Successfully joined the class.')
      setClassCode('')
      setClassPassword('')
      setShowJoin(false)
      await loadClasses()
    } else {
      setJoinError(result.error)
    }
    setJoinLoading(false)
  }

  return (
    <div className="page-container min-h-screen">
      <Navbar />
      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 mb-1">
              Academic Sections
            </p>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">My Classes</h1>
            <p className="text-slate-600 text-xs sm:text-sm mt-0.5">{classes.length} classes enrolled</p>
          </div>
          <button
            onClick={() => setShowJoin(!showJoin)}
            className="btn-primary text-xs sm:text-sm px-4 py-2.5 font-semibold"
          >
            {showJoin ? 'Cancel' : 'Join Class'}
          </button>
        </div>

        {joinSuccess && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-md p-3.5 mb-5 text-xs font-semibold">
            {joinSuccess}
          </div>
        )}

        {showJoin && (
          <div className="card mb-6 border border-slate-200 bg-white p-6 rounded-lg">
            <h2 className="text-base font-bold text-slate-900 mb-1">Join a Classroom</h2>
            <p className="text-slate-600 text-xs mb-4">Enter the 6-character code and password provided by your instructor.</p>
            {joinError && (
              <div className="bg-red-50 border border-red-200 text-red-700 rounded-md p-3 mb-4 text-xs font-medium">
                {joinError}
              </div>
            )}
            <form onSubmit={handleJoin} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Class Code</label>
                <input
                  className="input uppercase tracking-wider font-mono font-semibold"
                  type="text"
                  placeholder="e.g. X7KR3P"
                  value={classCode}
                  onChange={e => setClassCode(e.target.value.toUpperCase())}
                  maxLength={6}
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
              <button type="submit" disabled={joinLoading} className="btn-primary w-full py-2.5 text-sm font-semibold">
                {joinLoading ? 'Connecting to class...' : 'Enroll in Class'}
              </button>
            </form>
          </div>
        )}

        {loading ? (
          <div className="text-center py-20">
            <div className="w-8 h-8 border-2 border-slate-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-3"></div>
            <p className="text-slate-500 text-xs font-medium">Loading your enrolled classes...</p>
          </div>
        ) : classes.length === 0 ? (
          <div className="card text-center py-14 bg-white border border-slate-200 rounded-lg">
            <p className="text-base font-bold text-slate-900 mb-1">No enrolled classes yet</p>
            <p className="text-slate-500 text-xs mb-4">Join a classroom using the class code and password given by your instructor.</p>
            <button onClick={() => setShowJoin(true)} className="btn-primary text-xs px-5 py-2.5 font-semibold">
              Join Your First Class
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {classes.map((enrollment) => {
              const cls = enrollment.classes
              if (!cls) return null
              return (
                <Link
                  key={enrollment.id}
                  href={`/student/classes/${cls.id}`}
                  className="card-hover block bg-white border border-slate-200 p-5 rounded-lg"
                >
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-mono text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                          {cls.class_code}
                        </span>
                        <h3 className="font-bold text-slate-900 text-base">{cls.class_name}</h3>
                      </div>
                      <p className="text-slate-600 text-xs">
                        Instructor: <span className="font-medium text-slate-800">{cls.profiles?.name || 'Instructor'}</span>
                      </p>
                      {cls.description && (
                        <p className="text-slate-500 text-xs mt-1 line-clamp-1">{cls.description}</p>
                      )}
                    </div>
                    <span className="text-emerald-700 text-xs font-semibold shrink-0">Open Class</span>
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}

export default function StudentClasses() {
  return (
    <ProtectedRoute role="student">
      <ClassesContent />
    </ProtectedRoute>
  )
}
