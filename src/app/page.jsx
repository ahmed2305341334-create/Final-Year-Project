"use client"
import Link from 'next/link'
import { useAuth } from '@/context/AuthContext'

export default function Home() {
  const { user, profile } = useAuth()

  const dashboardLink = profile
    ? profile.role === 'admin' ? '/admin/dashboard'
      : profile.role === 'teacher' ? '/teacher/dashboard'
      : '/student/dashboard'
    : null

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col selection:bg-indigo-100 selection:text-indigo-900">
      {/* ══════════════════════════════════════ */}
      {/* NAVBAR                                 */}
      {/* ══════════════════════════════════════ */}
      <header className="sticky top-0 z-50 bg-white/85 backdrop-blur-xl border-b border-slate-200/80 shadow-xs">
        <nav className="flex justify-between items-center px-6 py-3.5 max-w-7xl mx-auto w-full">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-purple-600 flex items-center justify-center text-white text-lg shadow-sm shadow-indigo-500/20 group-hover:scale-105 transition-transform">
              🎓
            </div>
            <div>
              <span className="font-extrabold text-slate-900 text-base tracking-tight block leading-none">
                AI Learning
              </span>
              <span className="text-[10px] text-indigo-600 font-semibold tracking-wide uppercase block mt-0.5">
                Companion
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            {user ? (
              <Link href={dashboardLink || '/student/dashboard'} className="btn-primary text-xs sm:text-sm px-5 py-2">
                Go to Dashboard →
              </Link>
            ) : (
              <>
                <Link href="/login" className="btn-secondary text-xs sm:text-sm px-4 py-2 font-semibold">
                  Sign In
                </Link>
                <Link href="/register" className="btn-primary text-xs sm:text-sm px-5 py-2 font-bold">
                  Get Started Free
                </Link>
              </>
            )}
          </div>
        </nav>
      </header>

      {/* ══════════════════════════════════════ */}
      {/* HERO SECTION                           */}
      {/* ══════════════════════════════════════ */}
      <section className="relative overflow-hidden pt-12 pb-20 md:pt-20 md:pb-28 hero-mesh border-b border-slate-200/60">
        <div className="max-w-5xl mx-auto px-4 text-center relative z-10">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-50 border border-indigo-200/80 text-indigo-700 text-xs font-bold mb-6 shadow-xs fade-in">
            <span className="flex h-2 w-2 rounded-full bg-indigo-600 animate-ping" />
            <span>✨ AI-Powered Adaptive Learning Platform</span>
          </div>

          {/* Title */}
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold text-slate-900 mb-6 leading-tight tracking-tight fade-in-up">
            Master Any Topic with <br className="hidden sm:inline" />
            <span className="gradient-text">Personalized AI Quizzes</span> & Roadmaps
          </h1>

          {/* Subtitle */}
          <p className="text-slate-600 text-base sm:text-lg md:text-xl mb-8 max-w-2xl mx-auto leading-relaxed fade-in-up">
            Test yourself with 20 AI-generated MCQs, uncover weak areas instantly, and receive tailor-made learning roadmaps to achieve mastery faster.
          </p>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-3.5 justify-center items-center mb-16 fade-in-up">
            {user ? (
              <Link href={dashboardLink || '/student/dashboard'} className="btn-primary text-base px-8 py-3.5 w-full sm:w-auto font-bold shadow-lg shadow-indigo-600/20">
                🚀 Open Your Dashboard
              </Link>
            ) : (
              <>
                <Link href="/register" className="btn-primary text-base px-8 py-3.5 w-full sm:w-auto font-bold shadow-lg shadow-indigo-600/20">
                  🚀 Start Learning Free
                </Link>
                <Link href="/login" className="btn-secondary text-base px-8 py-3.5 w-full sm:w-auto font-bold">
                  Sign In to Account
                </Link>
              </>
            )}
          </div>

          {/* Stats Ribbon */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 max-w-3xl mx-auto stagger">
            <div className="bg-white/90 backdrop-blur-md rounded-2xl p-4 border border-slate-200/80 shadow-xs text-center">
              <p className="text-2xl sm:text-3xl font-extrabold text-indigo-600">20 MCQs</p>
              <p className="text-xs font-medium text-slate-500 mt-0.5">Per AI Quiz Session</p>
            </div>
            <div className="bg-white/90 backdrop-blur-md rounded-2xl p-4 border border-slate-200/80 shadow-xs text-center">
              <p className="text-2xl sm:text-3xl font-extrabold text-emerald-600">Instant</p>
              <p className="text-xs font-medium text-slate-500 mt-0.5">Weak Area Detection</p>
            </div>
            <div className="bg-white/90 backdrop-blur-md rounded-2xl p-4 border border-slate-200/80 shadow-xs text-center">
              <p className="text-2xl sm:text-3xl font-extrabold text-purple-600">AI Plans</p>
              <p className="text-xs font-medium text-slate-500 mt-0.5">Custom Roadmaps</p>
            </div>
            <div className="bg-white/90 backdrop-blur-md rounded-2xl p-4 border border-slate-200/80 shadow-xs text-center">
              <p className="text-2xl sm:text-3xl font-extrabold text-amber-600">100% Free</p>
              <p className="text-xs font-medium text-slate-500 mt-0.5">For Self-Learners</p>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════ */}
      {/* FEATURES SECTION                       */}
      {/* ══════════════════════════════════════ */}
      <section className="py-16 md:py-24 bg-slate-50">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-xs font-bold text-indigo-600 uppercase tracking-widest mb-2">Features</h2>
            <p className="text-3xl font-extrabold text-slate-900 tracking-tight">Everything You Need to Excel</p>
            <p className="text-slate-500 text-sm mt-2">Designed for adaptive mastery learning with state-of-the-art AI technology.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 stagger">
            {[
              { 
                icon: '🧠', 
                title: 'Adaptive AI Quizzes', 
                desc: 'Select your topic, subtopic and difficulty level. AI dynamically generates 20 targeted MCQs with timers and instant explanations.', 
                tag: 'Practice Mode',
                color: 'bg-indigo-50 text-indigo-700 border-indigo-200' 
              },
              { 
                icon: '📊', 
                title: 'Weak Area AI Detection', 
                desc: 'After every quiz, AI analyzes your answers, breaking down topic strengths and pinpointing exact weak areas to focus your revisions.', 
                tag: 'Analytics',
                color: 'bg-rose-50 text-rose-700 border-rose-200' 
              },
              { 
                icon: '🗺️', 
                title: 'Personalized Roadmaps', 
                desc: 'Get custom multi-phase learning roadmaps tailored to your quiz score with curated YouTube links, articles, and daily study schedules.', 
                tag: 'AI Coach',
                color: 'bg-purple-50 text-purple-700 border-purple-200' 
              },
            ].map((f, i) => (
              <div key={i} className="card-hover bg-white p-7 border border-slate-200/80 rounded-2xl flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center text-2xl shadow-xs">
                      {f.icon}
                    </span>
                    <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${f.color}`}>
                      {f.tag}
                    </span>
                  </div>
                  <h3 className="text-slate-900 font-bold text-lg mb-2">{f.title}</h3>
                  <p className="text-slate-600 text-xs sm:text-sm leading-relaxed">{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════ */}
      {/* ROLES SECTION                          */}
      {/* ══════════════════════════════════════ */}
      <section className="py-16 bg-white border-t border-slate-200/60">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-xs font-bold text-indigo-600 uppercase tracking-widest mb-2">User Roles</h2>
            <p className="text-3xl font-extrabold text-slate-900 tracking-tight">Built for Every Educational Need</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 stagger">
            {[
              {
                icon: '📖',
                role: 'Students',
                badge: 'badge-student',
                desc: 'Practice on-demand AI quizzes, join teacher-led classes with simple passcodes, track test scores over time, and build personalized roadmaps.',
              },
              {
                icon: '👩‍🏫',
                role: 'Teachers',
                badge: 'badge-teacher',
                desc: 'Create secure classrooms with join codes, generate quizzes using Gemini AI, assign timed exams, and analyze student test scores.',
              },
              {
                icon: '⚙️',
                role: 'Administrators',
                badge: 'badge-admin',
                desc: 'Manage syllabus topics, add new subject areas and subtopics, and monitor user accounts and platform statistics across the entire platform.',
              },
            ].map((r, i) => (
              <div key={i} className="card-hover bg-slate-50/50 p-6 border border-slate-200/80 rounded-2xl">
                <div className="flex items-center gap-3 mb-3">
                  <span className="text-2xl">{r.icon}</span>
                  <span className={r.badge}>{r.role}</span>
                </div>
                <p className="text-slate-600 text-xs sm:text-sm leading-relaxed">{r.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════ */}
      {/* CTA SECTION                            */}
      {/* ══════════════════════════════════════ */}
      <section className="py-16 bg-gradient-to-br from-indigo-600 to-purple-700 text-white text-center">
        <div className="max-w-3xl mx-auto px-4">
          <h2 className="text-3xl sm:text-4xl font-extrabold mb-4">Ready to Accelerate Your Learning?</h2>
          <p className="text-indigo-100 text-sm sm:text-base mb-8 max-w-xl mx-auto">
            Join now and experience how adaptive AI practice quizzes can transform your study routine.
          </p>
          <Link href="/register" className="inline-block bg-white hover:bg-slate-50 text-indigo-700 font-extrabold text-base px-9 py-3.5 rounded-xl shadow-lg hover:shadow-xl transition-all">
            Get Started for Free 🚀
          </Link>
        </div>
      </section>

      {/* ══════════════════════════════════════ */}
      {/* FOOTER                                 */}
      {/* ══════════════════════════════════════ */}
      <footer className="mt-auto bg-white border-t border-slate-200 py-8 px-6 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="text-lg">🎓</span>
            <span className="font-bold text-slate-800">AI Learning Companion</span>
          </div>
          <p>© {new Date().getFullYear()} AI Learning Companion — Built with Next.js, Supabase & Gemini AI</p>
        </div>
      </footer>
    </div>
  )
}