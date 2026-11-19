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
      setJoinSuccess('✅ Successfully joined the class!')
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
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6 fade-in">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-bold uppercase tracking-widest text-purple-600 bg-purple-50 px-2.5 py-1 rounded-full border border-purple-100">
                Classroom Hub
              </span>
            </div>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">🏫 My Classes</h1>
            <p className="text-slate-500 text-xs sm:text-sm mt-0.5">{classes.length} classes enrolled</p>
          </div>
          <button 
            onClick={() => setShowJoin(!showJoin)} 
            className="btn-primary text-xs sm:text-sm px-5 py-2.5 font-bold"
          >
            {showJoin ? '✕ Cancel' : '➕ Join Class'}
          </button>
        </div>

        {joinSuccess && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl p-3.5 mb-5 text-xs font-bold fade-in flex items-center gap-2">
            <span>🎉</span> {joinSuccess}
          </div>
        )}

        {/* Join Class Form */}
        {showJoin && (
          <div className="card mb-6 fade-in border border-slate-200 bg-white shadow-sm p-6">
            <h2 className="text-base font-bold text-slate-900 mb-1">Join a Classroom</h2>
            <p className="text-slate-500 text-xs mb-4">Enter the 6-character code and password provided by your teacher</p>
            {joinError && (
              <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-xl p-3 mb-4 text-xs font-semibold">
                ⚠️ {joinError}
              </div>
            )}
            <form onSubmit={handleJoin} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Class Code</label>
                <input 
                  className="input uppercase tracking-wider font-mono font-bold" 
                  type="text" 
                  placeholder="e.g. X7KR3P"
                  value={classCode} 
                  onChange={e => setClassCode(e.target.value.toUpperCase())}
                  maxLength={6} 
                  required 
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Class Password</label>
                <input 
                  className="input" 
                  type="password" 
                  placeholder="Enter class password"
                  value={classPassword} 
                  onChange={e => setClassPassword(e.target.value)} 
                  required 
                />
              </div>
              <button type="submit" disabled={joinLoading} className="btn-primary w-full py-3 text-sm font-bold">
                {joinLoading ? 'Connecting to class...' : '🔗 Enroll into Class'}
              </button>
            </form>
          </div>
        )}

        {/* Classes List */}
        {loading ? (
          <div className="text-center py-20">
            <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mx-auto mb-3"></div>
            <p className="text-slate-500 text-xs font-medium">Loading your enrolled classes...</p>
          </div>
        ) : classes.length === 0 ? (
          <div className="card text-center py-16 bg-white border border-slate-200">
            <div className="w-16 h-16 rounded-2xl bg-purple-50 border border-purple-100 flex items-center justify-center text-3xl mx-auto mb-3">
              🏫
            </div>
            <p className="text-lg font-bold text-slate-800 mb-1">No enrolled classes yet</p>
            <p className="text-slate-400 text-xs mb-4">Join a classroom using the class code & password given by your teacher</p>
            <button onClick={() => setShowJoin(true)} className="btn-primary text-xs px-6 py-2.5 font-bold">
              ➕ Join Your First Class
            </button>
          </div>
        ) : (
          <div className="space-y-3 stagger">
            {classes.map((enrollment) => {
              const cls = enrollment.classes
              if (!cls) return null
              return (
                <Link key={enrollment.id} href={`/student/classes/${cls.id}`}
                  className="card-hover block bg-white border border-slate-200 p-5 rounded-2xl">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-purple-50 border border-purple-100 flex items-center justify-center text-2xl shrink-0">
                        🏫
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-900 text-base">{cls.class_name}</h3>
                        <p className="text-slate-500 text-xs mt-0.5">
                          Teacher: <span className="font-semibold text-slate-700">{cls.profiles?.name || 'Instructor'}</span> • Code: <span className="font-mono font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">{cls.class_code}</span>
                        </p>
                        {cls.description && (
                          <p className="text-slate-400 text-xs mt-1 line-clamp-1">{cls.description}</p>
                        )}
                      </div>
                    </div>
                    <span className="text-slate-400 text-sm font-bold">View Class →</span>
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </div>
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
