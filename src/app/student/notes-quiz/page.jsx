"use client"
import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/context/AuthContext'
import ProtectedRoute from '@/components/ProtectedRoute'
import Navbar from '@/components/Navbar'
import { extractTextFromDocument } from '@/lib/documentParser'
import { generateQuizFromNotes } from '@/lib/gemini'
import { saveQuizAttempt } from '@/services/attemptService'
import { calculatePercentage } from '@/lib/utils'

const SAMPLE_NOTES = [
  {
    title: 'Operating Systems: Deadlocks and Concurrency',
    code: 'CS-301',
    text: `OPERATING SYSTEMS: CONCURRENCY AND DEADLOCKS
1. Concurrency and Race Conditions:
A race condition occurs when multiple threads or processes access and manipulate shared data concurrently, and the outcome depends on the particular order in which access takes place. To prevent race conditions, critical sections must be protected using mutual exclusion.
The Critical Section Problem requires three conditions: Mutual Exclusion, Progress, and Bounded Waiting.
Semaphores are synchronization tools. A counting semaphore can range over an unrestricted domain, whereas a binary semaphore (mutex) can range only between 0 and 1.
Wait() (P operation) decrements the semaphore; Signal() (V operation) increments it.

2. Deadlock Definition:
A deadlock is a situation where a set of processes are blocked because each process is holding a resource and waiting for another resource acquired by some other process.

3. Four Necessary Conditions for Deadlock (Coffman Conditions):
- Mutual Exclusion: At least one resource must be held in a non-shareable mode.
- Hold and Wait: A process must be holding at least one resource and waiting to acquire additional resources that are currently being held by other processes.
- No Preemption: Resources cannot be preempted; a resource can only be released voluntarily by the process holding it after completing its task.
- Circular Wait: A closed chain of processes exists such that each process holds at least one resource needed by the next process in the chain.

4. Deadlock Handling Methods:
- Deadlock Prevention: Negating one of the four Coffman conditions (e.g., ordering all resources numerically to prevent circular wait).
- Deadlock Avoidance: Banker's Algorithm (Dijkstra) ensures the system never enters an unsafe state. A safe state guarantees there exists at least one safe execution sequence where all processes can finish.
- Deadlock Detection and Recovery: Using Resource Allocation Graphs (RAG) to detect cycles and terminating processes or preempting resources to recover.
- Deadlock Ignorance (Ostrich Algorithm): Assume deadlocks never occur (used in most general-purpose OS like Windows and Linux due to performance trade-offs).`
  },
  {
    title: 'Computer Networks: OSI Model and TCP/IP',
    code: 'CS-304',
    text: `COMPUTER NETWORKING: ARCHITECTURE AND PROTOCOLS
1. The OSI 7-Layer Reference Model:
- Layer 7 (Application): HTTP, HTTPS, FTP, SMTP, DNS. Interface for end-user applications.
- Layer 6 (Presentation): Data translation, encryption (SSL/TLS), compression.
- Layer 5 (Session): Manages communication sessions between computers (RPC, NetBIOS).
- Layer 4 (Transport): End-to-end communication, segmentation, flow control, error checking. Protocols: TCP (reliable, connection-oriented) and UDP (unreliable, connectionless, low-latency).
- Layer 3 (Network): Logical addressing (IP addresses) and path determination (Routing). Protocols: IPv4, IPv6, ICMP, OSPF, BGP. Packets are the PDU.
- Layer 2 (Data Link): Physical addressing (MAC addresses), framing, error detection (CRC). Protocols: Ethernet (IEEE 802.3), Wi-Fi (IEEE 802.11). Frames are the PDU.
- Layer 1 (Physical): Transmission of raw bit stream over physical medium (cables, radio waves). Bits are the PDU.

2. TCP Three-Way Handshake:
1. SYN: Client sends a Synchronize packet with initial sequence number (ISN_c).
2. SYN-ACK: Server responds with Synchronize-Acknowledgment packet (ISN_s, ACK = ISN_c + 1).
3. ACK: Client sends Acknowledgment (ACK = ISN_s + 1). Connection established.
TCP Termination uses a 4-way handshake (FIN -> ACK -> FIN -> ACK).

3. IP Addressing and Subnetting:
IPv4 uses 32 bits (4 octets), allowing ~4.3 billion unique addresses.
Classless Inter-Domain Routing (CIDR) uses slash notation (e.g., /24 means 24 network bits, 8 host bits = 256 addresses, 254 usable).
Subnet Mask separates Network ID from Host ID.
NAT (Network Address Translation) maps multiple private IP addresses (RFC 1918) to a single public IP to conserve address space.`
  },
  {
    title: 'Database Systems: ACID and Indexing',
    code: 'CS-205',
    text: `DATABASE MANAGEMENT SYSTEMS: TRANSACTIONS AND INDEXING
1. ACID Properties of Transactions:
- Atomicity: The "all-or-nothing" property. Either all operations in a transaction execute successfully, or the transaction is completely rolled back. Managed by the DBMS recovery subsystem and write-ahead logging (WAL).
- Consistency: A transaction must transform the database from one valid state to another, preserving all schema constraints, foreign keys, and integrity rules.
- Isolation: Concurrent execution of transactions yields the same result as if transactions were executed serially. Controlled by concurrency control protocols (e.g., Two-Phase Locking, MVCC).
- Durability: Once a transaction commits, its changes survive permanently, even in the event of a system crash or power outage. Ensured via transaction logs on non-volatile storage.

2. Transaction Isolation Levels (SQL Standard):
- Read Uncommitted: Allows dirty reads, non-repeatable reads, phantom reads.
- Read Committed: Prevents dirty reads; allows non-repeatable reads.
- Repeatable Read: Prevents dirty reads and non-repeatable reads; allows phantom reads (default in MySQL InnoDB).
- Serializable: Highest isolation level; prevents all anomalies using strict locking or serialization graph checking.

3. Database Indexing Structures:
- B+ Trees: Self-balancing tree data structure widely used in relational databases (PostgreSQL, MySQL). All leaf nodes are linked at the same depth for efficient range queries. Search, insert, and delete take O(log N) time.
- Hash Indexes: O(1) average lookup time for exact equality queries ('='), but cannot be used for range scans (BETWEEN, '>', '<').
- Clustered vs Non-Clustered Index: A clustered index defines the physical order of data rows on disk (only 1 per table, usually Primary Key). Non-clustered indexes create a separate lookup table with pointers to data rows.`
  }
]

function NotesQuizContent() {
  const { user } = useAuth()
  const router = useRouter()
  const topRef = useRef(null)
  const fileInputRef = useRef(null)
  const timerIntervalRef = useRef(null)

  const [step, setStep] = useState('input')
  const [activeTab, setActiveTab] = useState('upload')

  const [notesText, setNotesText] = useState('')
  const [docTitle, setDocTitle] = useState('')
  const [fileMeta, setFileMeta] = useState(null)
  const [questionCount, setQuestionCount] = useState(10)
  const [difficulty, setDifficulty] = useState('Medium')
  const [timerMinutes, setTimerMinutes] = useState(10)

  const [parsingFile, setParsingFile] = useState(false)
  const [generatingPhase, setGeneratingPhase] = useState('')
  const [error, setError] = useState('')

  const [questions, setQuestions] = useState([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [answers, setAnswers] = useState({})
  const [timeLeft, setTimeLeft] = useState(0)
  const [timeTaken, setTimeTaken] = useState(0)
  const [quizResults, setQuizResults] = useState(null)
  const [savedAttemptId, setSavedAttemptId] = useState(null)

  const [isDragging, setIsDragging] = useState(false)

  useEffect(() => {
    if (step !== 'quiz' || timerMinutes === 0) return

    timerIntervalRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timerIntervalRef.current)
          handleAutoSubmit()
          return 0
        }
        return prev - 1
      })
      setTimeTaken(prev => prev + 1)
    }, 1000)

    return () => clearInterval(timerIntervalRef.current)
  }, [step, timerMinutes])

  async function handleFile(file) {
    if (!file) return
    setError('')
    setParsingFile(true)

    try {
      const parsed = await extractTextFromDocument(file)
      setNotesText(parsed.text)
      setFileMeta(parsed)
      if (!docTitle.trim()) {
        setDocTitle(parsed.detectedTitle || file.name)
      }
      setActiveTab('upload')
    } catch (err) {
      setError(err.message || 'Failed to extract text from document')
    } finally {
      setParsingFile(false)
    }
  }

  function handleDrop(e) {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) handleFile(file)
  }

  function handleSampleSelect(sample) {
    setNotesText(sample.text)
    setDocTitle(sample.title)
    setFileMeta({
      fileName: `${sample.title}.txt`,
      formattedSize: `${Math.round(sample.text.length / 1024)} KB`,
      pageCount: 1,
      wordCount: sample.text.split(/\s+/).length,
      characterCount: sample.text.length,
      readingTimeMinutes: 2,
    })
    setActiveTab('paste')
  }

  async function handleGenerateQuiz() {
    if (!notesText.trim() || notesText.length < 50) {
      setError('Please provide at least 50 characters of study notes or upload a PDF document.')
      return
    }

    setError('')
    setStep('generating')
    setGeneratingPhase('Analyzing course notes and key concepts...')

    try {
      setTimeout(() => {
        setGeneratingPhase('Formulating multiple-choice questions and distractors...')
      }, 1800)

      setTimeout(() => {
        setGeneratingPhase('Generating contextual explanations grounded in notes...')
      }, 3600)

      const title = docTitle.trim() || 'Study Notes Quiz'
      const generated = await generateQuizFromNotes(notesText, {
        topicTitle: title,
        count: Number(questionCount),
        difficulty,
      })

      if (!Array.isArray(generated) || generated.length === 0) {
        throw new Error('Could not generate questions from this content. Please verify your notes contain sufficient explanatory material.')
      }

      setQuestions(generated)
      setAnswers({})
      setCurrentIndex(0)
      setTimeTaken(0)
      const totalSeconds = timerMinutes > 0 ? timerMinutes * 60 : 0
      setTimeLeft(totalSeconds)

      setStep('quiz')
      setTimeout(() => topRef.current?.scrollIntoView({ behavior: 'smooth' }), 100)
    } catch (err) {
      console.error(err)
      setError(`Failed to generate quiz: ${err.message}`)
      setStep('input')
    }
  }

  function handleSelectOption(opt) {
    setAnswers(prev => ({ ...prev, [currentIndex]: opt }))
  }

  function handleAutoSubmit() {
    handleSubmitQuiz(true)
  }

  async function handleSubmitQuiz(autoSubmit = false) {
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current)

    let score = 0
    const subtopicMap = {}

    questions.forEach((q, i) => {
      const st = q.subtopic || 'General Concepts'
      if (!subtopicMap[st]) subtopicMap[st] = { correct: 0, total: 0 }
      subtopicMap[st].total++

      if (answers[i] === q.answer) {
        score++
        subtopicMap[st].correct++
      }
    })

    const subtopicResults = Object.entries(subtopicMap).map(([name, data]) => ({
      name,
      correct: data.correct,
      total: data.total,
      percentage: calculatePercentage(data.correct, data.total),
    })).sort((a, b) => b.percentage - a.percentage)

    const strongAreas = subtopicResults.filter(s => s.percentage >= 70)
    const weakAreas = subtopicResults.filter(s => s.percentage < 70)
    const percentage = calculatePercentage(score, questions.length)
    const finalTitle = docTitle.trim() || 'Notes Study Material'

    const resultData = {
      title: finalTitle,
      score,
      total: questions.length,
      percentage,
      timeTaken: timeTaken || (timerMinutes * 60 - timeLeft),
      autoSubmit,
      strongAreas,
      weakAreas,
      subtopicResults,
      questions,
      answers,
      difficulty,
    }

    setQuizResults(resultData)
    setStep('results')
    setTimeout(() => topRef.current?.scrollIntoView({ behavior: 'smooth' }), 100)

    try {
      if (user?.id) {
        const saved = await saveQuizAttempt({
          studentId: user.id,
          score,
          total: questions.length,
          percentage,
          timeTaken: resultData.timeTaken,
          autoSubmit,
          answers,
          strongAreas,
          weakAreas,
          topic: `Notes: ${finalTitle}`,
          subtopic: 'Document Extracted Quiz',
          difficulty,
          quizType: 'notes_quiz',
          questions,
        })
        if (saved?.id) setSavedAttemptId(saved.id)
      }
    } catch (err) {
      console.error('Failed to save attempt record:', err)
    }
  }

  function handleReset() {
    setStep('input')
    setQuestions([])
    setAnswers({})
    setQuizResults(null)
    setError('')
  }

  function formatTime(seconds) {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  const currentQ = questions[currentIndex]

  return (
    <div className="page-container min-h-screen">
      <Navbar />
      <main ref={topRef} className="max-w-5xl mx-auto px-4 py-8">

        {step === 'input' && (
          <div className="space-y-6">
            <div className="flex bg-slate-100 p-1 rounded-md max-w-3xl gap-1 border border-slate-200">
              <Link
                href="/student/practice"
                className="flex-1 py-2.5 rounded text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors text-center"
              >
                Topic Practice
              </Link>
              <button className="flex-1 py-2.5 rounded text-xs font-semibold bg-white text-slate-900 shadow-xs">
                Generate from Notes or PDF
              </button>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 mb-1">
                Document Assessment
              </p>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
                Generate Quiz from PDFs and Lecture Notes
              </h1>
              <p className="text-slate-600 text-sm mt-1 max-w-2xl">
                Upload lecture slides, syllabus readings, or paste study notes to create practice questions with explanations grounded directly in your material.
              </p>
            </div>

            {error && (
              <div className="rounded-md p-3.5 bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm font-medium flex items-center justify-between">
                <span>{error}</span>
                <button onClick={() => setError('')} className="text-red-500 hover:text-red-700 font-semibold ml-3">Close</button>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-4">
                <div className="flex bg-slate-100 p-1 rounded-md gap-1 border border-slate-200">
                  <button
                    onClick={() => setActiveTab('upload')}
                    className={`flex-1 py-2 rounded text-xs font-semibold transition-colors ${
                      activeTab === 'upload' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Upload PDF or File
                  </button>
                  <button
                    onClick={() => setActiveTab('paste')}
                    className={`flex-1 py-2 rounded text-xs font-semibold transition-colors ${
                      activeTab === 'paste' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Paste Study Text
                  </button>
                  <button
                    onClick={() => setActiveTab('samples')}
                    className={`flex-1 py-2 rounded text-xs font-semibold transition-colors ${
                      activeTab === 'samples' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Sample Notes
                  </button>
                </div>

                {activeTab === 'upload' && (
                  <div className="card bg-white border border-slate-200 p-6 rounded-lg space-y-4">
                    <div
                      onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
                      onDragLeave={() => setIsDragging(false)}
                      onDrop={handleDrop}
                      onClick={() => fileInputRef.current?.click()}
                      className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
                        isDragging
                          ? 'border-blue-600 bg-blue-50/40'
                          : 'border-slate-300 hover:border-blue-600 bg-slate-50/50'
                      }`}
                    >
                      <input
                        type="file"
                        ref={fileInputRef}
                        onChange={(e) => handleFile(e.target.files?.[0])}
                        accept=".pdf,.txt,.md,.json,.csv"
                        className="hidden"
                      />
                      <div className="w-11 h-11 rounded-md bg-white border border-slate-200 flex items-center justify-center text-xs font-bold text-emerald-700 mx-auto mb-3">
                        {parsingFile ? '...' : 'PDF'}
                      </div>
                      <p className="text-sm font-semibold text-slate-900">
                        {parsingFile ? 'Extracting text from document...' : 'Click to upload or drag and drop your document'}
                      </p>
                      <p className="text-slate-500 text-xs mt-1">
                        Supports PDF (.pdf), Plain Text (.txt), Markdown (.md)
                      </p>
                    </div>

                    {fileMeta && (
                      <div className="bg-slate-50 border border-slate-200 rounded-md p-4 flex items-center justify-between">
                        <div>
                          <p className="text-xs font-semibold text-slate-900">{fileMeta.fileName}</p>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            {fileMeta.formattedSize} | {fileMeta.pageCount} page(s) | {fileMeta.wordCount} words
                          </p>
                        </div>
                        <button
                          onClick={() => { setNotesText(''); setFileMeta(null); setDocTitle('') }}
                          className="text-xs font-semibold text-red-600 hover:text-red-700 px-3 py-1 rounded bg-red-50 border border-red-200"
                        >
                          Remove
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'paste' && (
                  <div className="card bg-white border border-slate-200 p-6 rounded-lg space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-slate-700">Paste Lecture Notes or Textbook Excerpts</label>
                      {notesText && (
                        <button
                          onClick={() => setNotesText('')}
                          className="text-xs font-semibold text-red-600 hover:underline"
                        >
                          Clear Text
                        </button>
                      )}
                    </div>
                    <textarea
                      value={notesText}
                      onChange={(e) => setNotesText(e.target.value)}
                      placeholder="Paste your course notes, slide transcripts, or study summary here (minimum 50 characters)..."
                      className="input text-xs sm:text-sm font-mono min-h-[220px] resize-y"
                    />
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>{notesText.split(/\s+/).filter(Boolean).length} words | {notesText.length} characters</span>
                      <span>Minimum 50 characters required</span>
                    </div>
                  </div>
                )}

                {activeTab === 'samples' && (
                  <div className="card bg-white border border-slate-200 p-6 rounded-lg space-y-3">
                    <p className="text-xs font-semibold text-slate-700">Select a university course sample to test:</p>
                    <div className="grid grid-cols-1 gap-2.5">
                      {SAMPLE_NOTES.map((sample, i) => (
                        <button
                          key={i}
                          onClick={() => handleSampleSelect(sample)}
                          className="text-left p-4 rounded-md border border-slate-200 hover:border-blue-600 hover:bg-emerald-50/30 transition-colors flex items-center justify-between group"
                        >
                          <div>
                            <span className="text-[11px] font-mono font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                              {sample.code}
                            </span>
                            <p className="text-sm font-semibold text-slate-900 mt-1.5">
                              {sample.title}
                            </p>
                            <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">
                              {sample.text.slice(0, 100)}...
                            </p>
                          </div>
                          <span className="text-xs font-semibold text-emerald-700 shrink-0 ml-3">
                            Load Sample
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-4">
                <div className="card bg-white border border-slate-200 p-6 rounded-lg space-y-4">
                  <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
                    Quiz Configuration
                  </h2>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Topic or Notes Title</label>
                    <input
                      type="text"
                      className="input text-xs"
                      placeholder="e.g. CS301 Lecture 4: Deadlocks"
                      value={docTitle}
                      onChange={(e) => setDocTitle(e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">Number of Questions</label>
                    <div className="grid grid-cols-4 gap-1.5">
                      {[5, 10, 15, 20].map(cnt => (
                        <button
                          key={cnt}
                          type="button"
                          onClick={() => setQuestionCount(cnt)}
                          className={`py-2 rounded-md text-xs font-semibold transition-colors ${
                            questionCount === cnt
                              ? 'bg-blue-600 text-white'
                              : 'bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {cnt} Qs
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">Difficulty Level</label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {['Easy', 'Medium', 'Hard', 'Mixed'].map(diff => (
                        <button
                          key={diff}
                          type="button"
                          onClick={() => setDifficulty(diff)}
                          className={`py-2 px-2.5 rounded-md text-xs font-semibold transition-colors ${
                            difficulty === diff
                              ? 'bg-blue-600 text-white'
                              : 'bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {diff}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">Timer Duration</label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[
                        { label: '5 min', val: 5 },
                        { label: '10 min', val: 10 },
                        { label: '15 min', val: 15 },
                        { label: '20 min', val: 20 },
                        { label: 'Untimed', val: 0 },
                      ].map(t => (
                        <button
                          key={t.val}
                          type="button"
                          onClick={() => setTimerMinutes(t.val)}
                          className={`py-1.5 rounded-md text-xs font-semibold transition-colors ${
                            timerMinutes === t.val
                              ? 'bg-slate-900 text-white'
                              : 'bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    onClick={handleGenerateQuiz}
                    disabled={!notesText.trim()}
                    className="btn-primary w-full py-3 text-xs sm:text-sm font-semibold disabled:opacity-50 mt-2"
                  >
                    Generate Quiz from Notes
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {step === 'generating' && (
          <div className="card bg-white border border-slate-200 p-10 max-w-md mx-auto text-center rounded-lg my-12">
            <div className="w-10 h-10 border-2 border-slate-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-5"></div>
            <h2 className="text-lg font-bold text-slate-900 mb-2">Preparing Your Quiz</h2>
            <p className="text-xs sm:text-sm text-emerald-700 font-semibold min-h-[24px]">
              {generatingPhase}
            </p>
            <p className="text-slate-500 text-xs mt-2">
              Creating {questionCount} {difficulty} questions grounded in "{docTitle || 'Study Material'}".
            </p>
          </div>
        )}

        {step === 'quiz' && currentQ && (
          <div className="space-y-6">
            <div className="card bg-white border border-slate-200 p-5 rounded-lg">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div>
                  <h2 className="text-sm sm:text-base font-bold text-slate-900">{docTitle || 'Notes Practice Quiz'}</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Question <span className="font-semibold text-slate-900">{currentIndex + 1}</span> of {questions.length} | {difficulty}
                  </p>
                </div>

                <div className="flex items-center gap-2.5">
                  {timerMinutes > 0 ? (
                    <div className={`px-3 py-1.5 rounded-md text-xs font-mono font-semibold border ${
                      timeLeft < 60
                        ? 'bg-red-50 text-red-700 border-red-200'
                        : 'bg-slate-50 text-slate-800 border-slate-200'
                    }`}>
                      Time: {formatTime(timeLeft)}
                    </div>
                  ) : (
                    <span className="px-3 py-1 rounded-md bg-slate-100 text-slate-600 text-xs font-semibold">
                      Untimed Practice
                    </span>
                  )}
                  <button
                    onClick={() => handleSubmitQuiz(false)}
                    className="btn-primary text-xs px-4 py-2 font-semibold"
                  >
                    Submit Quiz
                  </button>
                </div>
              </div>

              <div className="w-full bg-slate-100 rounded-full h-1.5 mt-4 overflow-hidden">
                <div
                  className="bg-emerald-700 h-full rounded-full transition-all duration-300"
                  style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
                />
              </div>

              <div className="flex flex-wrap gap-1.5 mt-4 pt-3 border-t border-slate-100">
                {questions.map((_, idx) => {
                  const isAnswered = answers[idx] !== undefined
                  const isCurrent = idx === currentIndex
                  return (
                    <button
                      key={idx}
                      onClick={() => setCurrentIndex(idx)}
                      className={`w-7 h-7 rounded text-xs font-semibold transition-colors ${
                        isCurrent
                          ? 'bg-slate-900 text-white'
                          : isAnswered
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="card bg-white border border-slate-200 p-6 rounded-lg">
              <div className="flex items-start gap-3 mb-6">
                <span className="w-7 h-7 rounded bg-slate-100 border border-slate-200 text-slate-800 flex items-center justify-center text-xs font-bold shrink-0">
                  {currentIndex + 1}
                </span>
                <div>
                  <h3 className="text-base font-semibold text-slate-900 leading-relaxed">
                    {currentQ.question}
                  </h3>
                  {currentQ.subtopic && (
                    <span className="inline-block mt-2 text-[11px] font-medium text-slate-500 bg-slate-50 px-2 py-0.5 rounded border border-slate-200">
                      Concept: {currentQ.subtopic}
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-2.5">
                {currentQ.options?.map((opt, oi) => {
                  const letter = String.fromCharCode(65 + oi)
                  const isSelected = answers[currentIndex] === opt
                  return (
                    <button
                      key={oi}
                      onClick={() => handleSelectOption(opt)}
                      className={`w-full text-left p-3.5 rounded-md border text-xs sm:text-sm transition-colors flex items-center justify-between ${
                        isSelected
                          ? 'border-blue-600 bg-blue-50/50 text-slate-900 font-semibold'
                          : 'border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className={`w-6 h-6 rounded flex items-center justify-center text-xs font-bold shrink-0 ${
                          isSelected
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-100 text-slate-600'
                        }`}>
                          {letter}
                        </span>
                        <span>{opt}</span>
                      </div>
                      {isSelected && (
                        <span className="text-xs font-semibold text-emerald-700">Selected</span>
                      )}
                    </button>
                  )
                })}
              </div>

              <div className="flex items-center justify-between mt-8 pt-4 border-t border-slate-100">
                <button
                  onClick={() => setCurrentIndex(prev => Math.max(0, prev - 1))}
                  disabled={currentIndex === 0}
                  className="btn-secondary text-xs px-4 py-2 font-semibold disabled:opacity-40"
                >
                  Previous
                </button>
                {currentIndex < questions.length - 1 ? (
                  <button
                    onClick={() => setCurrentIndex(prev => Math.min(questions.length - 1, prev + 1))}
                    className="btn-primary text-xs px-6 py-2.5 font-semibold"
                  >
                    Next Question
                  </button>
                ) : (
                  <button
                    onClick={() => handleSubmitQuiz(false)}
                    className="btn-primary text-xs px-6 py-2.5 font-semibold"
                  >
                    Finish and View Results
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {step === 'results' && quizResults && (
          <div className="space-y-6">
            <div className="card bg-white border border-slate-200 p-8 text-center rounded-lg">
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 mb-1">
                Assessment Summary
              </p>
              <h1 className="text-2xl font-bold text-slate-900">
                Quiz Results: {quizResults.title}
              </h1>
              <p className="text-slate-500 text-xs sm:text-sm mt-1">
                Generated from your study material | {quizResults.difficulty} Difficulty
              </p>

              {quizResults.autoSubmit && (
                <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-md px-3.5 py-1 text-xs font-medium my-4 inline-block">
                  Auto-submitted when timer expired
                </div>
              )}

              <div className="grid grid-cols-3 gap-3 my-6 max-w-lg mx-auto">
                <div className="bg-slate-50 border border-slate-200 rounded-md p-4">
                  <p className="text-2xl font-bold text-slate-900">{quizResults.percentage}%</p>
                  <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mt-0.5">Score</p>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-md p-4">
                  <p className="text-2xl font-bold text-slate-900">{quizResults.score}/{quizResults.total}</p>
                  <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mt-0.5">Correct</p>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-md p-4">
                  <p className="text-2xl font-bold text-slate-900">
                    {Math.floor(quizResults.timeTaken / 60)}m {quizResults.timeTaken % 60}s
                  </p>
                  <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mt-0.5">Time Taken</p>
                </div>
              </div>

              <div className="w-full max-w-lg mx-auto bg-slate-100 rounded-full h-2 overflow-hidden mb-2">
                <div
                  className={`h-full rounded-full ${
                    quizResults.percentage >= 70 ? 'bg-emerald-600' : quizResults.percentage >= 40 ? 'bg-amber-500' : 'bg-red-500'
                  }`}
                  style={{ width: `${quizResults.percentage}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white border border-slate-200 rounded-lg p-5">
                <h3 className="text-sm font-bold text-slate-900 mb-3">
                  Mastered Concepts (70% or higher)
                </h3>
                {quizResults.strongAreas?.length > 0 ? (
                  <div className="space-y-2">
                    {quizResults.strongAreas.map((a, i) => (
                      <div key={i} className="bg-emerald-50/50 border border-emerald-200 rounded-md px-3.5 py-2 flex items-center justify-between">
                        <span className="text-xs font-medium text-slate-900">{a.name}</span>
                        <span className="text-xs font-bold text-emerald-700">{a.percentage}%</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-slate-500 text-xs">Review the notes and try another quiz to build mastery.</p>
                )}
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-5">
                <h3 className="text-sm font-bold text-slate-900 mb-3">
                  Concepts Requiring Review
                </h3>
                {quizResults.weakAreas?.length > 0 ? (
                  <div className="space-y-2">
                    {quizResults.weakAreas.map((a, i) => (
                      <div key={i} className="bg-red-50/50 border border-red-200 rounded-md px-3.5 py-2 flex items-center justify-between">
                        <span className="text-xs font-medium text-slate-900">{a.name}</span>
                        <span className="text-xs font-bold text-red-700">{a.percentage}%</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-emerald-700 text-xs font-medium py-2">Strong performance across all tested concepts.</p>
                )}
              </div>
            </div>

            <div className="card bg-white border border-slate-200 p-6 rounded-lg">
              <h3 className="text-base font-bold text-slate-900 mb-4 pb-3 border-b border-slate-100">
                Question Review and Grounded Explanations
              </h3>

              <div className="space-y-4">
                {quizResults.questions.map((q, i) => {
                  const userAns = quizResults.answers[i]
                  const isCorrect = userAns === q.answer
                  return (
                    <div
                      key={i}
                      className={`rounded-lg p-5 border ${
                        !userAns ? 'border-slate-200 bg-slate-50' :
                        isCorrect ? 'border-emerald-200 bg-emerald-50/20' :
                        'border-red-200 bg-red-50/20'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <div>
                          <p className="font-semibold text-xs sm:text-sm text-slate-900">{i + 1}. {q.question}</p>
                          {q.subtopic && <span className="text-[11px] text-slate-500 mt-0.5 block">Concept: {q.subtopic}</span>}
                        </div>
                        <span className={`text-[11px] font-semibold px-2 py-0.5 rounded shrink-0 ${
                          !userAns ? 'bg-slate-200 text-slate-700' :
                          isCorrect ? 'bg-emerald-100 text-emerald-800' :
                          'bg-red-100 text-red-800'
                        }`}>
                          {!userAns ? 'Skipped' : isCorrect ? 'Correct' : 'Incorrect'}
                        </span>
                      </div>

                      <div className="space-y-1.5 mb-3">
                        {q.options?.map((opt, oi) => (
                          <div
                            key={oi}
                            className={`text-xs px-3.5 py-2 rounded-md border flex justify-between items-center ${
                              opt === q.answer ? 'bg-emerald-50 text-emerald-950 font-semibold border-emerald-300' :
                              opt === userAns && !isCorrect ? 'bg-red-50 text-red-950 font-medium border-red-300' :
                              'text-slate-600 bg-white border-slate-200'
                            }`}
                          >
                            <span>{['A','B','C','D'][oi]}. {opt}</span>
                            <span>
                              {opt === q.answer && <span className="font-semibold text-emerald-700">Correct Answer</span>}
                              {opt === userAns && !isCorrect && <span className="font-semibold text-red-700">Your Answer</span>}
                            </span>
                          </div>
                        ))}
                      </div>

                      {q.explanation && (
                        <div className="bg-slate-50 rounded-md p-3 text-xs text-slate-700 border border-slate-200">
                          <span className="font-semibold text-slate-900">Explanation: </span>
                          {q.explanation}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button onClick={() => setStep('quiz')} className="btn-secondary py-3 text-xs font-semibold">
                Retake This Quiz
              </button>
              <button onClick={handleReset} className="btn-primary py-3 text-xs font-semibold">
                Upload Another Document
              </button>
              <button onClick={() => router.push('/student/quiz-history')} className="btn-secondary py-3 text-xs font-semibold">
                View in Quiz History
              </button>
            </div>
          </div>
        )}

      </main>
    </div>
  )
}

export default function NotesQuizPage() {
  return (
    <ProtectedRoute role="student">
      <NotesQuizContent />
    </ProtectedRoute>
  )
}
