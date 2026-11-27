"use client"
import { useState, useEffect, useRef } from 'react'
import { useAuth } from '@/context/AuthContext'
import ProtectedRoute from '@/components/ProtectedRoute'
import Navbar from '@/components/Navbar'
import { extractTextFromDocument } from '@/lib/documentParser'
import { saveQuizAttempt } from '@/services/attemptService'
import { calculatePercentage } from '@/lib/utils'
import {
  indexRagDocument,
  getAuthorizedRagDocuments,
  deleteRagDocument,
  askRagTutor,
  generateFromRag,
} from '@/services/ragService'

const STUDENT_SAMPLE_NOTES = {
  title: 'DBMS Study Notes: ACID Transactions, Concurrency & B+ Tree Indexing',
  fileName: 'DBMS_Exam_Notes.pdf',
  text: `[--- Page 1 ---]
DATABASE MANAGEMENT SYSTEMS: TRANSACTIONS AND CONCURRENCY CONTROL
1. ACID Properties of Database Transactions:
A transaction is a single logical unit of work that accesses and updates database items. To preserve data integrity, the DBMS guarantees four ACID properties:
- Atomicity (All-or-Nothing): Either all operations of the transaction are reflected properly in the database, or none are. Managed by the Transaction Recovery Subsystem using Write-Ahead Logging (WAL) and undo records.
- Consistency: Execution of a transaction in isolation preserves the consistency of the database, ensuring all primary keys, foreign keys, and check constraints hold true.
- Isolation: Even though multiple transactions may execute concurrently, each transaction is unaware of other concurrently executing transactions. Intermediate transaction results are hidden from other concurrent transactions. Achieved by the Concurrency Control Manager via Two-Phase Locking (2PL) or Multi-Version Concurrency Control (MVCC).
- Durability: After a transaction completes successfully (commits), the changes it has made to the database persist permanently, even if there are software crashes or power failures.

[--- Page 2 ---]
2. Concurrency Anomalies and SQL Isolation Levels:
When transactions run concurrently without strict isolation, three read anomalies can occur:
- Dirty Read: Transaction T2 reads data written by Transaction T1 before T1 commits; if T1 later rolls back, T2 has read invalid data.
- Non-Repeatable Read: Transaction T1 reads the same row twice and gets different values because Transaction T2 modified and committed that row in between.
- Phantom Read: Transaction T1 re-executes a range query and sees new rows inserted by Transaction T2.
SQL Standard Isolation Levels:
1. Read Uncommitted: Allows dirty reads, non-repeatable reads, and phantom reads.
2. Read Committed: Prevents dirty reads using short-duration read locks or statement-level snapshots (default in PostgreSQL).
3. Repeatable Read: Prevents dirty reads and non-repeatable reads (default in MySQL InnoDB).
4. Serializable: Highest isolation level; prevents all three anomalies so concurrent execution is equivalent to a serial schedule.

[--- Page 3 ---]
3. Database Indexing: B+ Trees vs Hash Indexes:
- B+ Tree Index: A balanced multi-level search tree where all data pointers (or row records in a clustered index) reside exclusively in the leaf nodes, and leaf nodes are linked together as a doubly linked list.
  Time Complexity: O(log N) for equality lookups, insertions, and deletions. Because leaf nodes are linked sequentially, B+ Trees excel at range queries (WHERE age BETWEEN 18 AND 25, ORDER BY, >, <).
- Hash Index: Maps search keys to buckets using a deterministic hash function.
  Time Complexity: O(1) average lookup time for exact equality comparisons (WHERE id = 500), but cannot support range scans, prefix matching, or sorted traversal.`,
}

function StudentRagHubContent() {
  const { user, profile } = useAuth()
  const fileInputRef = useRef(null)

  const [activeTab, setActiveTab] = useState('tutor') // 'tutor' | 'quiz' | 'guides' | 'flashcards'
  const [documents, setDocuments] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedDocIds, setSelectedDocIds] = useState([])

  // Private Student Vault Upload Modal / Drawer
  const [showUpload, setShowUpload] = useState(false)
  const [docTitle, setDocTitle] = useState('')
  const [docText, setDocText] = useState('')
  const [fileMeta, setFileMeta] = useState(null)
  const [parsingFile, setParsingFile] = useState(false)
  const [indexing, setIndexing] = useState(false)

  // Tab 1: RAG Tutor Chat with Citations
  const [chatHistory, setChatHistory] = useState([])
  const [chatInput, setChatInput] = useState('')
  const [chatLoading, setChatLoading] = useState(false)

  // Tab 2: RAG Course & Notes Quiz + Wrong-Answer Explainer
  const [quizStep, setQuizStep] = useState('setup') // 'setup' | 'loading' | 'quiz' | 'results'
  const [quizTopicFocus, setQuizTopicFocus] = useState('')
  const [quizDifficulty, setQuizDifficulty] = useState('Normal')
  const [quizCount, setQuizCount] = useState(10)
  const [quizQuestions, setQuizQuestions] = useState([])
  const [quizAnswers, setQuizAnswers] = useState({})
  const [quizResults, setQuizResults] = useState(null)
  const [explainingIdx, setExplainingIdx] = useState(null)
  const [ragExplanations, setRagExplanations] = useState({})

  // Tab 3: Study Guides & Exam Cheat Sheets
  const [guideFocus, setGuideFocus] = useState('')
  const [generatingGuide, setGeneratingGuide] = useState(false)
  const [activeGuide, setActiveGuide] = useState(null)

  // Tab 4: Active-Recall Flashcards
  const [generatingCards, setGeneratingCards] = useState(false)
  const [flashcards, setFlashcards] = useState([])
  const [currentCardIdx, setCurrentCardIdx] = useState(0)
  const [isFlipped, setIsFlipped] = useState(false)

  // Toast
  const [message, setMessage] = useState({ text: '', type: '' })

  useEffect(() => {
    if (!user?.id) return
    loadDocuments()
  }, [user])

  function notify(text, type = 'success') {
    setMessage({ text, type })
    setTimeout(() => setMessage({ text: '', type: '' }), 5000)
  }

  async function loadDocuments() {
    setLoading(true)
    try {
      const res = await getAuthorizedRagDocuments({
        userId: user.id,
        role: profile?.role || 'student',
      })
      const docs = res.documents || []
      setDocuments(docs)

      if (docs.length > 0 && selectedDocIds.length === 0) {
        setSelectedDocIds(docs.map(d => d.id))
        const docWithGuide = docs.find(d => d.study_guide)
        if (docWithGuide) setActiveGuide(docWithGuide.study_guide)
      }
    } catch (err) {
      notify(err.message || 'Failed to load study documents.', 'error')
    } finally {
      setLoading(false)
    }
  }

  async function handleFileSelect(file) {
    if (!file) return
    setParsingFile(true)
    try {
      const parsed = await extractTextFromDocument(file)
      setDocText(parsed.text)
      setFileMeta(parsed)
      if (!docTitle.trim()) {
        setDocTitle(parsed.detectedTitle || file.name)
      }
      notify(`Extracted ${parsed.wordCount} words across ${parsed.pageCount} page(s).`)
    } catch (err) {
      notify(err.message, 'error')
    } finally {
      setParsingFile(false)
    }
  }

  async function handleQuickIndexSample() {
    setIndexing(true)
    try {
      const res = await indexRagDocument({
        uploaderId: user.id,
        uploaderRole: 'student',
        scope: 'personal',
        title: STUDENT_SAMPLE_NOTES.title,
        fileName: STUDENT_SAMPLE_NOTES.fileName,
        fileSizeKb: 4,
        pageCount: 3,
        wordCount: STUDENT_SAMPLE_NOTES.text.split(/\s+/).length,
        text: STUDENT_SAMPLE_NOTES.text,
        isPublished: false,
      })
      notify(`Added "${res.document.title}" (${res.chunkCount} vector chunks) to your Private Study Vault.`)
      await loadDocuments()
      setSelectedDocIds(prev => Array.from(new Set([res.document.id, ...prev])))
    } catch (err) {
      notify(err.message, 'error')
    } finally {
      setIndexing(false)
    }
  }

  async function handleUploadPersonalDoc(e) {
    e.preventDefault()
    if (!docText.trim() || docText.trim().length < 40) {
      notify('Please upload a PDF or paste at least 40 characters of notes.', 'error')
      return
    }
    setIndexing(true)
    try {
      const res = await indexRagDocument({
        uploaderId: user.id,
        uploaderRole: 'student',
        scope: 'personal',
        title: docTitle.trim() || fileMeta?.fileName || 'Personal Study Notes',
        fileName: fileMeta?.fileName || 'personal_notes.txt',
        fileSizeKb: Math.round(docText.length / 1024),
        pageCount: fileMeta?.pageCount || 1,
        wordCount: fileMeta?.wordCount || docText.split(/\s+/).length,
        text: docText,
        isPublished: false,
      })
      notify(`Indexed "${res.document.title}" into ${res.chunkCount} private vector chunks.`)
      setDocTitle('')
      setDocText('')
      setFileMeta(null)
      setShowUpload(false)
      await loadDocuments()
      setSelectedDocIds(prev => Array.from(new Set([res.document.id, ...prev])))
    } catch (err) {
      notify(err.message, 'error')
    } finally {
      setIndexing(false)
    }
  }

  async function handleDeletePersonalDoc(doc) {
    if (doc.uploader_id !== user.id) return
    if (!confirm(`Remove "${doc.title}" from your private vault?`)) return
    await deleteRagDocument(doc.id)
    setSelectedDocIds(prev => prev.filter(id => id !== doc.id))
    notify('Removed document from your private study vault.')
    await loadDocuments()
  }

  function toggleSelectDoc(docId) {
    setSelectedDocIds(prev =>
      prev.includes(docId) ? prev.filter(id => id !== docId) : [...prev, docId]
    )
  }

  // TAB 1: RAG Tutor Q&A
  async function handleAskQuestion(e, customQuestion = null) {
    if (e) e.preventDefault()
    const q = (customQuestion || chatInput).trim()
    if (!q || chatLoading) return
    if (selectedDocIds.length === 0) {
      notify('Please select or upload at least one document on the left.', 'error')
      return
    }

    setChatInput('')
    const nextHistory = [...chatHistory, { role: 'user', content: q }]
    setChatHistory(nextHistory)
    setChatLoading(true)

    try {
      const res = await askRagTutor({
        userId: user.id,
        question: q,
        history: nextHistory,
        documentIds: selectedDocIds,
        includePersonal: true,
        includeOfficial: true,
      })
      setChatHistory(prev => [
        ...prev,
        {
          role: 'assistant',
          content: res.answer,
          citations: res.citations || [],
        },
      ])
    } catch (err) {
      setChatHistory(prev => [
        ...prev,
        {
          role: 'assistant',
          content: `Error: ${err.message}`,
          citations: [],
        },
      ])
    } finally {
      setChatLoading(false)
    }
  }

  // TAB 2: RAG Quiz Generation & Submission
  async function handleStartRagQuiz() {
    if (selectedDocIds.length === 0) {
      notify('Select or upload at least one document first.', 'error')
      return
    }
    setQuizStep('loading')
    setRagExplanations({})
    try {
      const res = await generateFromRag({
        userId: user.id,
        mode: 'quiz',
        topicFocus: quizTopicFocus,
        difficulty: quizDifficulty,
        count: quizCount,
        documentIds: selectedDocIds,
        includePersonal: true,
        includeOfficial: true,
      })

      if (!res.questions || res.questions.length === 0) {
        throw new Error('Could not generate questions from the selected documents.')
      }

      setQuizQuestions(res.questions)
      setQuizAnswers({})
      setQuizResults(null)
      setQuizStep('quiz')
    } catch (err) {
      notify(err.message, 'error')
      setQuizStep('setup')
    }
  }

  async function handleSubmitRagQuiz() {
    let score = 0
    const subtopicMap = {}

    quizQuestions.forEach((q, idx) => {
      const st = q.subtopic || 'Core Concepts'
      if (!subtopicMap[st]) subtopicMap[st] = { correct: 0, total: 0 }
      subtopicMap[st].total++
      if (quizAnswers[idx] === q.answer) {
        score++
        subtopicMap[st].correct++
      }
    })

    const subtopicResults = Object.entries(subtopicMap)
      .map(([name, d]) => ({
        name,
        correct: d.correct,
        total: d.total,
        percentage: calculatePercentage(d.correct, d.total),
      }))
      .sort((a, b) => b.percentage - a.percentage)

    const strongAreas = subtopicResults.filter(s => s.percentage >= 70)
    const weakAreas = subtopicResults.filter(s => s.percentage < 70)
    const percentage = calculatePercentage(score, quizQuestions.length)
    const firstDoc = documents.find(d => selectedDocIds.includes(d.id))

    const resultPayload = {
      title: firstDoc?.title || 'RAG Course Document Quiz',
      score,
      total: quizQuestions.length,
      percentage,
      strongAreas,
      weakAreas,
      difficulty: quizDifficulty,
    }

    setQuizResults(resultPayload)
    setQuizStep('results')

    try {
      await saveQuizAttempt({
        studentId: user.id,
        score,
        total: quizQuestions.length,
        percentage,
        timeTaken: quizQuestions.length * 30,
        autoSubmit: false,
        answers: quizAnswers,
        strongAreas,
        weakAreas,
        topic: `RAG: ${resultPayload.title}`,
        subtopic: quizTopicFocus || 'Cited Document Quiz',
        difficulty: quizDifficulty,
        quizType: 'rag_quiz',
        questions: quizQuestions,
      })
    } catch {
      // Non-blocking history save
    }
  }

  async function handleExplainWrongAnswerWithRag(q, idx) {
    setExplainingIdx(idx)
    try {
      const res = await askRagTutor({
        userId: user.id,
        question: `Explain why "${q.answer}" is the correct answer for: "${q.question}"`,
        documentIds: selectedDocIds,
        includePersonal: true,
        includeOfficial: true,
        mode: 'explain_wrong_answer',
        wrongAnswerContext: {
          question: q.question,
          userAnswer: quizAnswers[idx] || 'Skipped',
          correctAnswer: q.answer,
          subtopic: q.subtopic,
        },
      })
      setRagExplanations(prev => ({
        ...prev,
        [idx]: {
          answer: res.answer,
          citations: res.citations || [],
        },
      }))
    } catch (err) {
      notify(err.message, 'error')
    } finally {
      setExplainingIdx(null)
    }
  }

  // TAB 3: Generate Cheat Sheet / Study Guide
  async function handleGenerateStudyGuide() {
    if (selectedDocIds.length === 0) {
      notify('Select at least one document on the left first.', 'error')
      return
    }
    setGeneratingGuide(true)
    try {
      const res = await generateFromRag({
        userId: user.id,
        mode: 'study_guide',
        topicFocus: guideFocus,
        documentIds: selectedDocIds,
        includePersonal: true,
        includeOfficial: true,
      })
      setActiveGuide(res.studyGuide)
      notify('Generated RAG Cheat Sheet & Revision Guide with page citations.')
    } catch (err) {
      notify(err.message, 'error')
    } finally {
      setGeneratingGuide(false)
    }
  }

  // TAB 4: Generate Active-Recall Flashcards
  async function handleGenerateFlashcards() {
    if (selectedDocIds.length === 0) {
      notify('Select at least one document on the left first.', 'error')
      return
    }
    setGeneratingCards(true)
    try {
      const res = await generateFromRag({
        userId: user.id,
        mode: 'flashcards',
        topicFocus: guideFocus,
        count: 10,
        documentIds: selectedDocIds,
        includePersonal: true,
        includeOfficial: true,
      })
      setFlashcards(res.flashcards || [])
      setCurrentCardIdx(0)
      setIsFlipped(false)
      notify(`Generated ${res.flashcards?.length || 0} cited flashcards.`)
    } catch (err) {
      notify(err.message, 'error')
    } finally {
      setGeneratingCards(false)
    }
  }

  const officialDocs = documents.filter(d => d.scope === 'official')
  const personalDocs = documents.filter(d => d.scope === 'personal' && d.uploader_id === user?.id)

  return (
    <div className="page-container min-h-screen">
      <Navbar />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        {/* Navy Welcome Banner */}
        <section className="welcome-banner mb-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-blue-500/15 border border-blue-400/30 text-blue-300 text-xs font-semibold mb-2.5">
                <svg className="w-3.5 h-3.5 text-blue-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                  <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
                </svg>
                <span>RAG Study Companion (Cited Course & Personal Vault)</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                AI Document Tutor, Cited Quizzes & Exam Cheat Sheets
              </h1>
              <p className="text-slate-300 text-xs sm:text-sm mt-1 max-w-2xl">
                Study from official instructor-published course PDFs or upload your own private study documents. Get page-cited answers, take grounded practice exams, and review flashcards.
              </p>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setShowUpload(!showUpload)}
                className="btn-primary text-xs px-4 py-2.5"
              >
                {showUpload ? 'Close Upload' : 'Upload to Private Vault'}
              </button>
            </div>
          </div>
        </section>

        {message.text && (
          <div
            className={`rounded-lg p-3.5 mb-5 text-xs font-semibold flex items-center justify-between ${
              message.type === 'error'
                ? 'bg-red-50 border border-red-200 text-red-700'
                : 'bg-blue-50 border border-blue-200 text-blue-800'
            }`}
          >
            <span>{message.text}</span>
            <button type="button" onClick={() => setMessage({ text: '', type: '' })} className="ml-3 font-bold">
              Close
            </button>
          </div>
        )}

        {/* Private Student Document Upload Panel */}
        {showUpload && (
          <form onSubmit={handleUploadPersonalDoc} className="card bg-white border border-blue-200 p-6 mb-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div>
                <span className="badge-blue mb-1">Private to Your Account</span>
                <h2 className="text-base font-bold text-slate-900">
                  Add PDF or Study Notes to Your Personal Vault
                </h2>
                <p className="text-xs text-slate-500">
                  Personal study documents are strictly private and never visible to other students.
                </p>
              </div>
              <button
                type="button"
                onClick={handleQuickIndexSample}
                disabled={indexing}
                className="btn-secondary text-xs py-1.5 px-3"
              >
                Load Sample DBMS Notes
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-300 hover:border-blue-600 bg-slate-50 rounded-xl p-6 text-center cursor-pointer flex flex-col items-center justify-center"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.txt,.md,.csv"
                  onChange={e => handleFileSelect(e.target.files?.[0])}
                  className="hidden"
                />
                <p className="text-xs sm:text-sm font-semibold text-slate-900">
                  {parsingFile ? 'Extracting pages...' : 'Click to upload a PDF or text file'}
                </p>
                <p className="text-[11px] text-slate-500 mt-1">
                  {fileMeta ? `${fileMeta.fileName} (${fileMeta.pageCount} pages)` : 'Supports .pdf, .txt, .md'}
                </p>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Document Title *</label>
                  <input
                    type="text"
                    value={docTitle}
                    onChange={e => setDocTitle(e.target.value)}
                    placeholder="e.g. Operating Systems Midterm Notes"
                    className="input text-xs"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Or Paste Lecture Notes Directly *
                  </label>
                  <textarea
                    value={docText}
                    onChange={e => setDocText(e.target.value)}
                    placeholder="Paste study text here..."
                    className="input text-xs font-mono min-h-[90px]"
                    required
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button type="button" onClick={() => setShowUpload(false)} className="btn-secondary text-xs px-4 py-2">
                Cancel
              </button>
              <button type="submit" disabled={indexing} className="btn-primary text-xs px-5 py-2">
                {indexing ? 'Indexing 768-Dim Vectors...' : 'Save & Index in Private Vault'}
              </button>
            </div>
          </form>
        )}

        {/* Feature Mode Tabs */}
        <div className="flex flex-wrap gap-2 mb-6 border-b border-[#DCE5EC] pb-3">
          {[
            { id: 'tutor', label: '1. AI Document Tutor (Cited Q&A)' },
            { id: 'quiz', label: '2. RAG Practice Quiz & Wrong-Answer Explainer' },
            { id: 'guides', label: '3. Exam Cheat Sheets & Teacher Handouts' },
            { id: 'flashcards', label: '4. Active-Recall Flashcards' },
          ].map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2.5 rounded-md text-xs font-semibold transition-colors ${
                activeTab === tab.id
                  ? 'bg-[#B6A77A] text-[#12334A] shadow-sm border border-[#B6A77A]'
                  : 'bg-white border border-[#DCE5EC] text-[#263746] hover:bg-[#F2F4F7]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Knowledge Sources (Official Course Docs + Private Student Vault) (4 cols) */}
          <div className="lg:col-span-4 space-y-4">
            {/* Official Teacher Course Docs */}
            <div className="card bg-white border border-slate-200 p-5">
              <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Official Course Documents</h2>
                  <p className="text-[11px] text-slate-500">Published by your instructors</p>
                </div>
                <span className="badge-blue">{officialDocs.length}</span>
              </div>

              {officialDocs.length === 0 ? (
                <p className="text-xs text-slate-500 py-3">
                  No official course PDFs published yet. You can upload your own notes below or load the sample study pack.
                </p>
              ) : (
                <div className="space-y-2 max-h-[240px] overflow-y-auto pr-1">
                  {officialDocs.map(doc => {
                    const isSelected = selectedDocIds.includes(doc.id)
                    return (
                      <div
                        key={doc.id}
                        className={`p-3 rounded-lg border transition-colors ${
                          isSelected ? 'border-blue-600 bg-blue-50/50' : 'border-slate-200 bg-white'
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelectDoc(doc.id)}
                            className="mt-0.5 w-4 h-4 accent-blue-600 cursor-pointer"
                          />
                          <div className="flex-1 min-w-0">
                            <p
                              onClick={() => toggleSelectDoc(doc.id)}
                              className="text-xs font-bold text-slate-900 truncate cursor-pointer"
                            >
                              {doc.title}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {doc.page_count || 1} pages | {doc.chunk_count || 0} chunks
                            </p>
                            {doc.study_guide && (
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveGuide(doc.study_guide)
                                  setActiveTab('guides')
                                }}
                                className="mt-1.5 text-[11px] font-semibold text-blue-600 hover:underline block"
                              >
                                View Instructor Study Handout
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Student Private Study Vault */}
            <div className="card bg-white border border-slate-200 p-5">
              <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">My Private Study Vault</h2>
                  <p className="text-[11px] text-slate-500">Visible only to you</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowUpload(true)}
                  className="text-xs font-semibold text-blue-600 hover:underline"
                >
                  + Add PDF
                </button>
              </div>

              {personalDocs.length === 0 ? (
                <div className="text-center py-6 bg-slate-50 rounded-lg border border-dashed border-slate-200 p-3">
                  <p className="text-xs font-semibold text-slate-700 mb-1">Your private vault is empty</p>
                  <p className="text-[11px] text-slate-500 mb-3">
                    Upload your lecture slides or load the sample DBMS notes to test RAG chat, quizzes, and flashcards.
                  </p>
                  <button
                    type="button"
                    onClick={handleQuickIndexSample}
                    disabled={indexing}
                    className="btn-primary text-xs py-1.5 px-3"
                  >
                    {indexing ? 'Indexing...' : 'Load Sample DBMS Notes'}
                  </button>
                </div>
              ) : (
                <div className="space-y-2 max-h-[240px] overflow-y-auto pr-1">
                  {personalDocs.map(doc => {
                    const isSelected = selectedDocIds.includes(doc.id)
                    return (
                      <div
                        key={doc.id}
                        className={`p-3 rounded-lg border transition-colors ${
                          isSelected ? 'border-blue-600 bg-blue-50/50' : 'border-slate-200 bg-white'
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelectDoc(doc.id)}
                            className="mt-0.5 w-4 h-4 accent-blue-600 cursor-pointer"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-1">
                              <p
                                onClick={() => toggleSelectDoc(doc.id)}
                                className="text-xs font-bold text-slate-900 truncate cursor-pointer"
                              >
                                {doc.title}
                              </p>
                              <button
                                type="button"
                                onClick={() => handleDeletePersonalDoc(doc)}
                                className="text-[10px] font-semibold text-red-600 hover:underline shrink-0"
                              >
                                Remove
                              </button>
                            </div>
                            <p className="text-[11px] text-slate-500">
                              Private | {doc.page_count || 1} pages | {doc.chunk_count || 0} chunks
                            </p>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Active Study Tool (8 cols) */}
          <div className="lg:col-span-8">
            {/* TAB 1: RAG DOCUMENT TUTOR */}
            {activeTab === 'tutor' && (
              <div className="card bg-white border border-slate-200 p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      Ask Your Course Documents & Lecture Notes
                    </h2>
                    <p className="text-xs text-slate-500">
                      Answers are strictly grounded in your {selectedDocIds.length} selected document(s) with exact page citations
                    </p>
                  </div>
                </div>

                {/* Quick Study Prompts */}
                <div className="flex flex-wrap gap-1.5">
                  {[
                    'Summarize the core concepts and exam takeaways',
                    'List all key definitions and formulas with page numbers',
                    'What are the most common exam pitfalls in this material?',
                    'Compare the main algorithms or methods covered',
                  ].map((promptText, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleAskQuestion(null, promptText)}
                      disabled={chatLoading}
                      className="text-[11px] font-medium bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 px-2.5 py-1.5 rounded-md border border-slate-200 hover:border-blue-200 transition-colors"
                    >
                      {promptText}
                    </button>
                  ))}
                </div>

                {/* Messages Container */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 h-[410px] overflow-y-auto space-y-3">
                  {chatHistory.length === 0 ? (
                    <div className="text-center py-20">
                      <p className="text-sm font-bold text-slate-800 mb-1">
                        Your RAG Document Tutor is ready
                      </p>
                      <p className="text-xs text-slate-500 max-w-md mx-auto">
                        Select any official course PDF or personal study document on the left, then click a quick prompt above or type your own question below.
                      </p>
                    </div>
                  ) : (
                    chatHistory.map((msg, i) => (
                      <div
                        key={i}
                        className={`p-4 rounded-xl text-xs sm:text-sm leading-relaxed ${
                          msg.role === 'user'
                            ? 'bg-[#2563eb] text-white ml-auto max-w-[82%]'
                            : 'bg-white border border-slate-200 text-slate-800 max-w-[95%]'
                        }`}
                      >
                        <p className="whitespace-pre-line">{msg.content}</p>

                        {msg.citations?.length > 0 && (
                          <div className="mt-3 pt-3 border-t border-slate-100 space-y-1.5">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-blue-600">
                              Verified Document Citations ({msg.citations.length})
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {msg.citations.slice(0, 4).map((cit, ci) => (
                                <div key={ci} className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-[11px]">
                                  <div className="flex items-center justify-between font-bold text-slate-900 mb-0.5">
                                    <span className="truncate">
                                      [{cit.sourceNumber}] {cit.documentTitle} (Page {cit.pageNumber})
                                    </span>
                                    <span className="text-blue-600 shrink-0 ml-1">
                                      {Math.round(cit.similarity * 100)}%
                                    </span>
                                  </div>
                                  <p className="text-slate-500 line-clamp-2">{cit.excerpt}</p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                  {chatLoading && (
                    <div className="text-xs text-slate-500 italic">
                      Searching 768-dim vector chunks and formulating cited explanation...
                    </div>
                  )}
                </div>

                <form onSubmit={e => handleAskQuestion(e)} className="flex gap-2">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={e => setChatInput(e.target.value)}
                    placeholder="Ask any question about your selected course PDFs or notes..."
                    className="input text-xs sm:text-sm flex-1"
                  />
                  <button
                    type="submit"
                    disabled={chatLoading || !chatInput.trim()}
                    className="btn-primary text-xs px-5"
                  >
                    Ask Tutor
                  </button>
                </form>
              </div>
            )}

            {/* TAB 2: RAG PRACTICE QUIZ & WRONG-ANSWER EXPLAINER */}
            {activeTab === 'quiz' && (
              <div className="card bg-white border border-slate-200 p-6 space-y-5">
                {quizStep === 'setup' && (
                  <>
                    <div className="pb-3 border-b border-slate-200">
                      <h2 className="text-base font-bold text-slate-900">
                        Generate Cited RAG Practice Quiz
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Builds an interactive practice test strictly from your selected official course PDFs or personal study vault.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Subtopic / Weak-Area Focus (Optional)
                        </label>
                        <input
                          type="text"
                          value={quizTopicFocus}
                          onChange={e => setQuizTopicFocus(e.target.value)}
                          placeholder="e.g. ACID, B+ Trees, Paging"
                          className="input text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Difficulty Level
                        </label>
                        <select
                          value={quizDifficulty}
                          onChange={e => setQuizDifficulty(e.target.value)}
                          className="input text-xs"
                        >
                          <option value="Easy">Easy</option>
                          <option value="Normal">Normal</option>
                          <option value="Hard">Hard</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Question Count
                        </label>
                        <select
                          value={quizCount}
                          onChange={e => setQuizCount(Number(e.target.value))}
                          className="input text-xs"
                        >
                          <option value={5}>5 Questions</option>
                          <option value={10}>10 Questions</option>
                          <option value={15}>15 Questions</option>
                          <option value={20}>20 Questions</option>
                        </select>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleStartRagQuiz}
                      disabled={selectedDocIds.length === 0}
                      className="btn-primary w-full py-3 text-sm"
                    >
                      Generate & Start Cited RAG Quiz ({quizCount} MCQs)
                    </button>
                  </>
                )}

                {quizStep === 'loading' && (
                  <div className="py-16 text-center">
                    <div className="w-8 h-8 border-2 border-slate-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-3" />
                    <p className="text-sm font-bold text-slate-900">
                      Retrieving Document Chunks & Generating Cited Questions...
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      Grounding {quizCount} {quizDifficulty} questions in your selected PDFs
                    </p>
                  </div>
                )}

                {quizStep === 'quiz' && (
                  <div className="space-y-5">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                      <div>
                        <h3 className="text-base font-bold text-slate-900">
                          RAG Document Practice Quiz ({Object.keys(quizAnswers).length}/{quizQuestions.length} Answered)
                        </h3>
                        <p className="text-xs text-slate-500">
                          Select the best option for each question below
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleSubmitRagQuiz}
                        className="btn-primary text-xs px-5 py-2"
                      >
                        Submit Quiz
                      </button>
                    </div>

                    <div className="space-y-4">
                      {quizQuestions.map((q, idx) => (
                        <div key={idx} className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-bold text-slate-900">
                              {idx + 1}. {q.question}
                            </p>
                            {q.subtopic && (
                              <span className="text-[11px] font-semibold bg-white border border-slate-200 text-slate-600 px-2 py-0.5 rounded shrink-0">
                                {q.subtopic}
                              </span>
                            )}
                          </div>
                          <div className="grid grid-cols-1 gap-2">
                            {q.options?.map((opt, oi) => {
                              const isSelected = quizAnswers[idx] === opt
                              return (
                                <button
                                  key={oi}
                                  type="button"
                                  onClick={() => setQuizAnswers(prev => ({ ...prev, [idx]: opt }))}
                                  className={`text-left px-3.5 py-2.5 rounded-lg border text-xs sm:text-sm transition-colors flex items-center justify-between ${
                                    isSelected
                                      ? 'border-blue-600 bg-blue-50 text-blue-950 font-semibold'
                                      : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                                  }`}
                                >
                                  <span>
                                    <strong className="mr-2">{['A', 'B', 'C', 'D'][oi]}.</strong>
                                    {opt}
                                  </span>
                                  {isSelected && <span className="text-xs font-bold text-blue-600">Selected</span>}
                                </button>
                              )
                            })}
                          </div>
                        </div>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={handleSubmitRagQuiz}
                      className="btn-primary w-full py-3 text-sm"
                    >
                      Submit & View Cited Explanations
                    </button>
                  </div>
                )}

                {quizStep === 'results' && quizResults && (
                  <div className="space-y-5">
                    <div className="bg-[#0f172a] text-white rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <span className="text-xs font-semibold uppercase tracking-wider text-blue-300">
                          RAG Assessment Complete
                        </span>
                        <h3 className="text-xl font-bold text-white mt-0.5">
                          You scored {quizResults.percentage}% ({quizResults.score}/{quizResults.total})
                        </h3>
                        <p className="text-xs text-slate-300 mt-1">
                          Click "Explain with RAG Tutor" on any question below to retrieve the exact paragraph from your lecture notes.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setQuizStep('setup')}
                        className="btn-primary text-xs px-4 py-2.5 shrink-0"
                      >
                        New RAG Quiz
                      </button>
                    </div>

                    <div className="space-y-4">
                      {quizQuestions.map((q, idx) => {
                        const userAns = quizAnswers[idx]
                        const isCorrect = userAns === q.answer
                        const deepExp = ragExplanations[idx]

                        return (
                          <div
                            key={idx}
                            className={`p-4 rounded-xl border space-y-3 ${
                              isCorrect ? 'border-emerald-200 bg-emerald-50/20' : 'border-red-200 bg-red-50/20'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-sm font-bold text-slate-900">
                                {idx + 1}. {q.question}
                              </p>
                              <div className="flex items-center gap-1.5 shrink-0">
                                {q.sourceCitation && (
                                  <span className="text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 rounded">
                                    {q.sourceCitation}
                                  </span>
                                )}
                                <span
                                  className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                                    isCorrect ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                                  }`}
                                >
                                  {isCorrect ? 'Correct' : 'Incorrect'}
                                </span>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {q.options?.map((opt, oi) => (
                                <div
                                  key={oi}
                                  className={`px-3 py-2 rounded-lg text-xs border flex items-center justify-between ${
                                    opt === q.answer
                                      ? 'border-emerald-300 bg-emerald-50 text-emerald-950 font-semibold'
                                      : opt === userAns && !isCorrect
                                      ? 'border-red-300 bg-red-50 text-red-950 font-medium'
                                      : 'border-slate-200 bg-white text-slate-600'
                                  }`}
                                >
                                  <span>{['A', 'B', 'C', 'D'][oi]}. {opt}</span>
                                  {opt === q.answer && <span className="text-[10px] font-bold text-emerald-700">Correct</span>}
                                  {opt === userAns && !isCorrect && <span className="text-[10px] font-bold text-red-700">Your Choice</span>}
                                </div>
                              ))}
                            </div>

                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white p-3 rounded-lg border border-slate-200 text-xs">
                              <p className="text-slate-700">
                                <strong className="text-slate-900">Summary:</strong> {q.explanation}
                              </p>
                              <button
                                type="button"
                                onClick={() => handleExplainWrongAnswerWithRag(q, idx)}
                                disabled={explainingIdx === idx}
                                className="btn-secondary text-xs py-1.5 px-3 shrink-0"
                              >
                                {explainingIdx === idx
                                  ? 'Retrieving PDF Chunk...'
                                  : 'Explain from Course Notes (RAG)'}
                              </button>
                            </div>

                            {deepExp && (
                              <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-3.5 text-xs space-y-2">
                                <p className="font-bold text-blue-950">
                                  RAG Tutor Deep Explanation from Document Chunks:
                                </p>
                                <p className="text-slate-800 leading-relaxed whitespace-pre-line">
                                  {deepExp.answer}
                                </p>
                                {deepExp.citations?.length > 0 && (
                                  <div className="pt-2 border-t border-blue-200/70 flex flex-wrap gap-2">
                                    {deepExp.citations.slice(0, 2).map((c, ci) => (
                                      <span key={ci} className="text-[11px] font-semibold bg-white border border-blue-200 text-blue-700 px-2 py-0.5 rounded">
                                        Verified Source: {c.documentTitle} (Page {c.pageNumber})
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: EXAM CHEAT SHEETS & TEACHER STUDY HANDOUTS */}
            {activeTab === 'guides' && (
              <div className="card bg-white border border-slate-200 p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      1-Page Exam Cheat Sheets & Weak-Area Study Guides
                    </h2>
                    <p className="text-xs text-slate-500">
                      Generate a structured revision sheet with definitions, formulas, and page citations from your selected PDFs.
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    value={guideFocus}
                    onChange={e => setGuideFocus(e.target.value)}
                    placeholder="Optional topic or weak-area focus (e.g. Concurrency Control, Indexing)..."
                    className="input text-xs sm:text-sm flex-1"
                  />
                  <button
                    type="button"
                    onClick={handleGenerateStudyGuide}
                    disabled={generatingGuide || selectedDocIds.length === 0}
                    className="btn-primary text-xs px-5 py-2.5 shrink-0"
                  >
                    {generatingGuide ? 'Building Cheat Sheet...' : 'Generate Exam Cheat Sheet'}
                  </button>
                </div>

                {!activeGuide ? (
                  <div className="text-center py-14 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                    <p className="text-sm font-bold text-slate-800 mb-1">No study guide loaded yet</p>
                    <p className="text-xs text-slate-500">
                      Click "Generate Exam Cheat Sheet" above or select an Instructor Study Handout from the left panel.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4 pt-2">
                    <div className="bg-[#0f172a] text-white p-5 rounded-xl">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-300">
                        RAG Exam Revision Sheet
                      </span>
                      <h3 className="text-lg font-bold text-white mt-0.5">{activeGuide.title}</h3>
                      <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">{activeGuide.overview}</p>
                    </div>

                    {activeGuide.keyDefinitions?.length > 0 && (
                      <div>
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                          Key Definitions & Formulas
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {activeGuide.keyDefinitions.map((d, i) => (
                            <div key={i} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50">
                              <div className="flex items-center justify-between gap-2 mb-1">
                                <span className="text-xs font-bold text-slate-900">{d.term}</span>
                                {d.citation && (
                                  <span className="text-[10px] font-semibold text-blue-700 bg-white border border-blue-200 px-1.5 py-0.5 rounded">
                                    {d.citation}
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-slate-600 leading-relaxed">{d.definition}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {activeGuide.coreSections?.length > 0 && (
                      <div className="space-y-3">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Core Concepts & Exam Tips
                        </h4>
                        {activeGuide.coreSections.map((sec, i) => (
                          <div key={i} className="p-4 rounded-xl border border-slate-200 bg-white space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <h5 className="text-sm font-bold text-slate-900">{sec.heading}</h5>
                              {sec.citation && (
                                <span className="text-[10px] font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded">
                                  {sec.citation}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-700 leading-relaxed">{sec.summary}</p>
                            {sec.examTip && (
                              <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-lg px-3 py-2 text-xs">
                                <strong>Exam Focus:</strong> {sec.examTip}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {activeGuide.quickChecklist?.length > 0 && (
                      <div className="bg-blue-50/50 border border-blue-200 rounded-xl p-4">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-blue-800 mb-2">
                          Self-Check Revision Checklist
                        </h4>
                        <ul className="space-y-1.5 text-xs text-slate-700">
                          {activeGuide.quickChecklist.map((item, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <span className="font-bold text-blue-600">{i + 1}.</span>
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: ACTIVE-RECALL FLASHCARDS */}
            {activeTab === 'flashcards' && (
              <div className="card bg-white border border-slate-200 p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      RAG Active-Recall Flashcards
                    </h2>
                    <p className="text-xs text-slate-500">
                      Generate question-and-answer study cards with page citations from your selected PDFs
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleGenerateFlashcards}
                    disabled={generatingCards || selectedDocIds.length === 0}
                    className="btn-primary text-xs px-5 py-2.5 shrink-0"
                  >
                    {generatingCards ? 'Generating Flashcards...' : 'Generate 10 Flashcards'}
                  </button>
                </div>

                {flashcards.length === 0 ? (
                  <div className="text-center py-16 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                    <p className="text-sm font-bold text-slate-800 mb-1">No flashcards generated yet</p>
                    <p className="text-xs text-slate-500">
                      Click "Generate 10 Flashcards" above to create active-recall cards from your selected documents.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>
                        Card <strong>{currentCardIdx + 1}</strong> of <strong>{flashcards.length}</strong>
                      </span>
                      {flashcards[currentCardIdx]?.citation && (
                        <span className="font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded">
                          Source: {flashcards[currentCardIdx].citation}
                        </span>
                      )}
                    </div>

                    <div
                      onClick={() => setIsFlipped(!isFlipped)}
                      className={`min-h-[220px] rounded-xl p-8 border-2 cursor-pointer transition-all flex flex-col items-center justify-center text-center select-none ${
                        isFlipped
                          ? 'bg-[#0f172a] text-white border-[#0f172a]'
                          : 'bg-slate-50 text-slate-900 border-blue-200 hover:border-blue-400'
                      }`}
                    >
                      <span
                        className={`text-[11px] font-bold uppercase tracking-wider mb-3 px-2.5 py-0.5 rounded ${
                          isFlipped ? 'bg-blue-500/20 text-blue-300' : 'bg-blue-100 text-blue-800'
                        }`}
                      >
                        {isFlipped ? 'Grounded Answer (Back)' : 'Question / Term (Front) - Click to Flip'}
                      </span>
                      <p className="text-base sm:text-lg font-bold max-w-xl leading-relaxed">
                        {isFlipped
                          ? flashcards[currentCardIdx]?.back
                          : flashcards[currentCardIdx]?.front}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <button
                        type="button"
                        disabled={currentCardIdx === 0}
                        onClick={() => {
                          setCurrentCardIdx(prev => Math.max(0, prev - 1))
                          setIsFlipped(false)
                        }}
                        className="btn-secondary text-xs px-4 py-2"
                      >
                        Previous Card
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsFlipped(!isFlipped)}
                        className="btn-navy text-xs px-5 py-2"
                      >
                        {isFlipped ? 'Show Question' : 'Flip to Answer'}
                      </button>
                      <button
                        type="button"
                        disabled={currentCardIdx === flashcards.length - 1}
                        onClick={() => {
                          setCurrentCardIdx(prev => Math.min(flashcards.length - 1, prev + 1))
                          setIsFlipped(false)
                        }}
                        className="btn-primary text-xs px-4 py-2"
                      >
                        Next Card
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}

export default function StudentRagHubPage() {
  return (
    <ProtectedRoute role="student">
      <StudentRagHubContent />
    </ProtectedRoute>
  )
}
