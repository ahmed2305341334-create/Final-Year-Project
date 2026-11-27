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
      const published = quizData.filter(q => q.is_published)
      setQuizzes(published)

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
        <div className="w-8 h-8 border-2 border-slate-200 border-t-blue-600 rounded-full animate-spin"></div>
      </div>
    </div>
  )

  if (!cls) return (
    <div className="page-container min-h-screen">
      <Navbar />
      <div className="text-center py-20 px-4">
        <div className="card max-w-sm mx-auto p-8 border border-slate-200 bg-white rounded-lg">
          <p className="text-base font-bold text-slate-900">Class not found</p>
          <p className="text-xs text-slate-500 mt-1">This class may have been removed or you may not have access.</p>
          <button onClick={() => router.push('/student/classes')} className="btn-primary mt-4 text-xs px-5 py-2.5 font-semibold">
            Back to Classes
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="page-container min-h-screen">
      <Navbar />
      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className="card mb-6 border border-slate-200 bg-white p-6 rounded-lg">
          <div className="flex items-center gap-2 mb-1.5">
            <span className="font-mono text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
              {cls.class_code}
            </span>
            <span className="text-xs text-slate-500">
              Instructor: <strong className="text-slate-700">{cls.profiles?.name || 'Instructor'}</strong>
            </span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{cls.class_name}</h1>
          {cls.description && (
            <p className="text-slate-600 text-xs sm:text-sm border-t border-slate-100 pt-3 mt-3">{cls.description}</p>
          )}
        </div>

        <div className="mb-4">
          <h2 className="text-base font-bold text-slate-900">
            Assigned Classroom Quizzes ({quizzes.length})
          </h2>
        </div>

        {quizzes.length === 0 ? (
          <div className="card text-center py-12 bg-white border border-slate-200 rounded-lg">
            <p className="text-sm font-bold text-slate-900">No quizzes assigned yet</p>
            <p className="text-slate-500 text-xs mt-1">Your instructor has not published any quizzes for this class yet.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {quizzes.map(quiz => {
              const attempt = attempts[quiz.id]
              return (
                <div key={quiz.id} className="card bg-white border border-slate-200 p-5 rounded-lg">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-bold text-slate-900 text-base">{quiz.title}</h3>
                        <span className={`text-[11px] font-semibold px-2 py-0.5 rounded ${
                          attempt ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-700'
                        }`}>
                          {attempt ? 'Completed' : 'Pending'}
                        </span>
                      </div>
                      <p className="text-slate-600 text-xs">
                        {quiz.topic} | <span className="font-medium">{quiz.difficulty}</span> | {quiz.timer_minutes} mins
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      {attempt ? (
                        <div>
                          <p className={`text-lg font-bold ${
                            attempt.percentage >= 70 ? 'text-emerald-700' : attempt.percentage >= 40 ? 'text-amber-600' : 'text-red-600'
                          }`}>{attempt.percentage}%</p>
                          <p className="text-[11px] text-slate-500">Score</p>
                        </div>
                      ) : (
                        <button
                          onClick={() => router.push(`/student/classes/${classId}/quiz/${quiz.id}`)}
                          className="btn-primary text-xs px-5 py-2.5 font-semibold"
                        >
                          Start Exam
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        <button
          onClick={() => router.push('/student/classes')}
          className="btn-secondary w-full py-2.5 mt-6 text-xs sm:text-sm font-semibold"
        >
          Back to All Classes
        </button>
      </main>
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
