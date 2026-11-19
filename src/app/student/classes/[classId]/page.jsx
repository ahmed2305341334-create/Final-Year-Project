"use client"
import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import ProtectedRoute from '@/components/ProtectedRoute'
import Navbar from '@/components/Navbar'
import { getClassById } from '@/services/classService'
import { getClassQuizzes } from '@/services/quizService'
import { getStudentAttemptForQuiz } from '@/services/attemptService'

function ClassDetailContent() {
  const { classId } = useParams()
  const { user } = useAuth()
  const router = useRouter()
  const [cls, setCls] = useState(null)
  const [quizzes, setQuizzes] = useState([])
  const [attempts, setAttempts] = useState({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!classId || !user) return
    async function load() {
      const [classData, quizData] = await Promise.all([
        getClassById(classId),
        getClassQuizzes(classId),
      ])
      setCls(classData)
      // Only show published quizzes to students
      const published = quizData.filter(q => q.is_published)
      setQuizzes(published)

      // Check which quizzes student already attempted
      const attemptMap = {}
      for (const quiz of published) {
        const attempt = await getStudentAttemptForQuiz(quiz.id, user.id)
        if (attempt) attemptMap[quiz.id] = attempt
      }
      setAttempts(attemptMap)
      setLoading(false)
    }
    load()
  }, [classId, user])

  if (loading) return (
    <div className="page-container min-h-screen">
      <Navbar />
      <div className="flex items-center justify-center py-24">
        <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
      </div>
    </div>
  )

  if (!cls) return (
    <div className="page-container min-h-screen">
      <Navbar />
      <div className="text-center py-20 px-4">
        <div className="card max-w-sm mx-auto p-8 border border-slate-200 bg-white shadow-xs">
          <p className="text-4xl mb-3">❌</p>
          <p className="text-base font-bold text-slate-800">Class not found</p>
          <button onClick={() => router.push('/student/classes')} className="btn-primary mt-4 text-xs px-6 py-2.5 font-bold">
            ← Back to Classes
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="page-container min-h-screen">
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Class Header */}
        <div className="card mb-6 fade-in border border-slate-200 bg-white shadow-xs p-6">
          <div className="flex items-center gap-4 mb-3">
            <div className="w-14 h-14 rounded-2xl bg-purple-50 border border-purple-100 flex items-center justify-center text-2xl shadow-xs shrink-0">
              🏫
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">{cls.class_name}</h1>
              <p className="text-slate-500 text-xs sm:text-sm mt-0.5">
                Instructor: <span className="font-semibold text-slate-700">{cls.profiles?.name || 'Unknown'}</span> • Code: <span className="font-mono font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">{cls.class_code}</span>
              </p>
            </div>
          </div>
          {cls.description && <p className="text-slate-600 text-xs sm:text-sm border-t border-slate-100 pt-3 mt-3">{cls.description}</p>}
        </div>

        {/* Quizzes List */}
        <div className="mb-4 fade-in">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <span>📝</span> Assigned Classroom Quizzes ({quizzes.length})
          </h2>
        </div>

        {quizzes.length === 0 ? (
          <div className="card text-center py-12 bg-white border border-slate-200">
            <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center text-2xl mx-auto mb-2.5">
              📭
            </div>
            <p className="text-sm font-bold text-slate-800">No quizzes available yet</p>
            <p className="text-slate-400 text-xs mt-0.5">Your teacher has not published any quizzes for this class yet.</p>
          </div>
        ) : (
          <div className="space-y-3 stagger">
            {quizzes.map(quiz => {
              const attempt = attempts[quiz.id]
              return (
                <div key={quiz.id} className="card-hover bg-white border border-slate-200 p-5 rounded-2xl">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl shrink-0 ${
                        attempt ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-indigo-50 text-indigo-600 border border-indigo-100'
                      }`}>
                        {attempt ? '✅' : '📝'}
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-900 text-base">{quiz.title}</h3>
                        <p className="text-slate-500 text-xs mt-0.5">
                          {quiz.topic} • <span className="font-semibold">{quiz.difficulty}</span> • ⏱️ {quiz.timer_minutes} mins
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      {attempt ? (
                        <div>
                          <p className={`text-xl font-extrabold ${
                            attempt.percentage >= 70 ? 'text-emerald-600' : attempt.percentage >= 40 ? 'text-amber-600' : 'text-rose-600'
                          }`}>{attempt.percentage}%</p>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Completed</p>
                        </div>
                      ) : (
                        <button
                          onClick={() => router.push(`/student/classes/${classId}/quiz/${quiz.id}`)}
                          className="btn-primary text-xs px-5 py-2.5 font-bold"
                        >
                          Start Exam →
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        <button onClick={() => router.push('/student/classes')}
          className="btn-secondary w-full py-3 mt-6 text-xs sm:text-sm font-bold">
          ← Back to All Classes
        </button>
      </div>
    </div>
  )
}

export default function StudentClassDetail() {
  return (
    <ProtectedRoute role="student">
      <ClassDetailContent />
    </ProtectedRoute>
  )
}
