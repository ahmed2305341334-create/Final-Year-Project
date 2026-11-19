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

// Sample lecture notes for instant testing
const SAMPLE_NOTES = [
  {
    title: 'Operating Systems: Deadlocks & Concurrency',
    icon: '💻',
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
    title: 'Computer Networks: OSI Model & TCP/IP',
    icon: '🌐',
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
    title: 'Database Systems: ACID & Indexing',
    icon: '🗄️',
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

  // Step state: 'input' | 'generating' | 'quiz' | 'results'
  const [step, setStep] = useState('input')
  const [activeTab, setActiveTab] = useState('upload') // 'upload' | 'paste' | 'samples'

  // Input Data
  const [notesText, setNotesText] = useState('')
  const [docTitle, setDocTitle] = useState('')
  const [fileMeta, setFileMeta] = useState(null)
  const [questionCount, setQuestionCount] = useState(10)
  const [difficulty, setDifficulty] = useState('Medium')
  const [timerMinutes, setTimerMinutes] = useState(10) // 0 for untimed

  // Processing & Error
  const [parsingFile, setParsingFile] = useState(false)
  const [generatingPhase, setGeneratingPhase] = useState('')
  const [error, setError] = useState('')

  // Quiz State
  const [questions, setQuestions] = useState([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [answers, setAnswers] = useState({})
  const [timeLeft, setTimeLeft] = useState(0)
  const [timeTaken, setTimeTaken] = useState(0)
  const [quizResults, setQuizResults] = useState(null)
  const [savedAttemptId, setSavedAttemptId] = useState(null)

  // Drag & drop state
  const [isDragging, setIsDragging] = useState(false)

  // Timer Effect during Quiz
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

  // Handle File Drop / Select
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

  // Start AI Generation
  async function handleGenerateQuiz() {
    if (!notesText.trim() || notesText.length < 50) {
      setError('Please provide at least 50 characters of study notes or upload a PDF document.')
      return
    }

    setError('')
    setStep('generating')
    setGeneratingPhase('Analyzing course notes & key concepts...')

    try {
      setTimeout(() => {
        setGeneratingPhase('Formulating multiple-choice questions & distractors...')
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
        throw new Error('AI could not generate questions from this content. Please verify your notes contain sufficient explanatory material.')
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

  // Quiz Interaction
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

    // Persist in Supabase quiz_attempts table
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

  // Format time (MM:SS)
  function formatTime(seconds) {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  const currentQ = questions[currentIndex]

  return (
    <div className="page-container min-h-screen">
      <Navbar />
      <div ref={topRef} className="max-w-5xl mx-auto px-4 py-8">

        {/* ═════════════════════════════════════════════════════════════ */}
        {/* STEP 1: INPUT & CUSTOMIZE */}
        {/* ═════════════════════════════════════════════════════════════ */}
        {step === 'input' && (
          <div className="fade-in space-y-6">
            {/* Header */}
            <div className="bg-gradient-to-br from-indigo-50 via-white to-purple-50 border border-indigo-100 rounded-3xl p-6 sm:p-8 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-100/80 border border-indigo-200 text-indigo-700 text-xs font-extrabold uppercase tracking-wider mb-2">
                    <span>✨</span> AI Document to Quiz
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                    Generate Quiz from <span className="gradient-text">PDFs & Lecture Notes</span> 📄
                  </h1>
                  <p className="text-slate-500 text-xs sm:text-sm mt-1 max-w-2xl">
                    Upload your university lecture slides, syllabus readings, or paste study notes. Google Gemini AI reads the material and builds targeted practice questions with full explanations.
                  </p>
                </div>
                <div className="hidden md:flex flex-col items-end shrink-0">
                  <span className="text-3xl">🧠⚡</span>
                  <span className="text-[11px] text-indigo-600 font-bold uppercase tracking-wider mt-1">Direct Grounding</span>
                </div>
              </div>
            </div>

            {error && (
              <div className="rounded-2xl p-4 bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm font-semibold flex items-center justify-between">
                <span>⚠️ {error}</span>
                <button onClick={() => setError('')} className="text-rose-500 hover:text-rose-700 font-bold ml-3">✕</button>
              </div>
            )}

            {/* Main Setup Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

              {/* Left Column: Input Material (2 cols) */}
              <div className="lg:col-span-2 space-y-4">
                {/* Tabs */}
                <div className="flex bg-slate-100 p-1 rounded-2xl gap-1">
                  <button
                    onClick={() => setActiveTab('upload')}
                    className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                      activeTab === 'upload' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span>📁</span> Upload PDF / File
                  </button>
                  <button
                    onClick={() => setActiveTab('paste')}
                    className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                      activeTab === 'paste' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span>✍️</span> Paste Study Text
                  </button>
                  <button
                    onClick={() => setActiveTab('samples')}
                    className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                      activeTab === 'samples' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span>⚡</span> 1-Click Samples
                  </button>
                </div>

                {/* Tab 1: Upload File */}
                {activeTab === 'upload' && (
                  <div className="card bg-white border border-slate-200 p-6 rounded-2xl shadow-xs space-y-4">
                    <div
                      onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
                      onDragLeave={() => setIsDragging(false)}
                      onDrop={handleDrop}
                      onClick={() => fileInputRef.current?.click()}
                      className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all ${
                        isDragging
                          ? 'border-indigo-500 bg-indigo-50/50 scale-[0.99]'
                          : 'border-slate-300 hover:border-indigo-400 bg-slate-50/50 hover:bg-indigo-50/20'
                      }`}
                    >
                      <input
                        type="file"
                        ref={fileInputRef}
                        onChange={(e) => handleFile(e.target.files?.[0])}
                        accept=".pdf,.txt,.md,.json,.csv"
                        className="hidden"
                      />
                      <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-3xl mx-auto mb-3 shadow-xs">
                        {parsingFile ? '⏳' : '📄'}
                      </div>
                      <p className="text-sm font-bold text-slate-800">
                        {parsingFile ? 'Extracting text from document...' : 'Click to upload or drag & drop your document'}
                      </p>
                      <p className="text-slate-400 text-xs mt-1">
                        Supports <b>PDF (.pdf)</b>, Plain Text (.txt), Markdown (.md)
                      </p>
                    </div>

                    {fileMeta && (
                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <span className="text-2xl">📑</span>
                          <div>
                            <p className="text-xs font-bold text-slate-800">{fileMeta.fileName}</p>
                            <p className="text-[11px] text-slate-400">
                              {fileMeta.formattedSize} • {fileMeta.pageCount} page(s) • ~{fileMeta.wordCount} words
                            </p>
                          </div>
                        </div>
                        <button
                          onClick={() => { setNotesText(''); setFileMeta(null); setDocTitle('') }}
                          className="text-xs font-bold text-rose-600 hover:text-rose-700 px-3 py-1 rounded-lg bg-rose-50 border border-rose-200"
                        >
                          Remove
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Tab 2: Paste Text */}
                {activeTab === 'paste' && (
                  <div className="card bg-white border border-slate-200 p-6 rounded-2xl shadow-xs space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-700">Paste Lecture Notes / Textbook Excerpts</label>
                      {notesText && (
                        <button
                          onClick={() => setNotesText('')}
                          className="text-[11px] font-semibold text-rose-600 hover:underline"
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
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span>{notesText.split(/\s+/).filter(Boolean).length} words • {notesText.length} characters</span>
                      <span>💡 Paste clear notes for highest question accuracy</span>
                    </div>
                  </div>
                )}

                {/* Tab 3: Sample Notes */}
                {activeTab === 'samples' && (
                  <div className="card bg-white border border-slate-200 p-6 rounded-2xl shadow-xs space-y-3">
                    <p className="text-xs font-bold text-slate-700">Select a pre-loaded university course sample to test instantly:</p>
                    <div className="grid grid-cols-1 gap-2.5">
                      {SAMPLE_NOTES.map((sample, i) => (
                        <button
                          key={i}
                          onClick={() => handleSampleSelect(sample)}
                          className="text-left p-4 rounded-xl border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40 transition-all flex items-center justify-between group"
                        >
                          <div className="flex items-center gap-3">
                            <span className="text-2xl group-hover:scale-110 transition-transform">{sample.icon}</span>
                            <div>
                              <p className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">
                                {sample.title}
                              </p>
                              <p className="text-[11px] text-slate-400 line-clamp-1">
                                {sample.text.slice(0, 100)}...
                              </p>
                            </div>
                          </div>
                          <span className="text-xs font-bold text-indigo-600 shrink-0 ml-2 bg-indigo-50 px-2.5 py-1 rounded-lg">
                            Load Sample →
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Right Column: Customization Settings (1 col) */}
              <div className="space-y-4">
                <div className="card bg-white border border-slate-200 p-6 rounded-2xl shadow-xs space-y-4">
                  <h2 className="text-sm font-extrabold text-slate-900 border-b border-slate-100 pb-2 flex items-center gap-2">
                    <span>⚙️</span> Quiz Settings
                  </h2>

                  {/* Document Title */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Topic / Notes Title</label>
                    <input
                      type="text"
                      className="input text-xs"
                      placeholder="e.g. CS301 Lecture 4 - Deadlocks"
                      value={docTitle}
                      onChange={(e) => setDocTitle(e.target.value)}
                    />
                  </div>

                  {/* Question Count */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">Number of Questions</label>
                    <div className="grid grid-cols-4 gap-1.5">
                      {[5, 10, 15, 20].map(cnt => (
                        <button
                          key={cnt}
                          type="button"
                          onClick={() => setQuestionCount(cnt)}
                          className={`py-2 rounded-xl text-xs font-bold transition-all ${
                            questionCount === cnt
                              ? 'bg-indigo-600 text-white shadow-xs'
                              : 'bg-slate-50 border border-slate-200 text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          {cnt} Qs
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Difficulty */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">Difficulty Level</label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {['Easy', 'Medium', 'Hard', 'Mixed'].map(diff => (
                        <button
                          key={diff}
                          type="button"
                          onClick={() => setDifficulty(diff)}
                          className={`py-2 px-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                            difficulty === diff
                              ? 'bg-indigo-600 text-white shadow-xs'
                              : 'bg-slate-50 border border-slate-200 text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          <span>{diff === 'Easy' ? '🟢' : diff === 'Medium' ? '🟡' : diff === 'Hard' ? '🔴' : '🟣'}</span>
                          <span>{diff}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Timer */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">Timer Duration</label>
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
                          className={`py-1.5 rounded-xl text-xs font-bold transition-all ${
                            timerMinutes === t.val
                              ? 'bg-purple-600 text-white shadow-xs'
                              : 'bg-slate-50 border border-slate-200 text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Generate Button */}
                  <button
                    onClick={handleGenerateQuiz}
                    disabled={!notesText.trim()}
                    className="btn-primary w-full py-3.5 text-xs sm:text-sm font-extrabold shadow-md shadow-indigo-600/20 disabled:opacity-50 mt-2"
                  >
                    🚀 Generate AI Quiz from Notes
                  </button>
                </div>
              </div>

            </div>
          </div>
        )}

        {/* ═════════════════════════════════════════════════════════════ */}
        {/* STEP 2: GENERATING SCREEN */}
        {/* ═════════════════════════════════════════════════════════════ */}
        {step === 'generating' && (
          <div className="card bg-white border border-slate-200 p-10 max-w-md mx-auto text-center rounded-3xl shadow-sm fade-in my-12">
            <div className="relative w-20 h-20 mx-auto mb-6">
              <div className="absolute inset-0 rounded-full bg-indigo-500/20 animate-ping"></div>
              <div className="relative w-20 h-20 rounded-full bg-gradient-to-tr from-indigo-600 to-purple-600 flex items-center justify-center text-3xl text-white shadow-lg shadow-indigo-500/30">
                📄
              </div>
            </div>
            <h2 className="text-xl font-extrabold text-slate-900 mb-2">Reading & Formulating Quiz</h2>
            <p className="text-xs sm:text-sm text-indigo-600 font-bold min-h-[24px] transition-all">
              {generatingPhase}
            </p>
            <p className="text-slate-400 text-xs mt-3">
              Crafting {questionCount} {difficulty} questions directly grounded in "{docTitle || 'Study Material'}"...
            </p>
          </div>
        )}

        {/* ═════════════════════════════════════════════════════════════ */}
        {/* STEP 3: QUIZ PLAYER */}
        {/* ═════════════════════════════════════════════════════════════ */}
        {step === 'quiz' && currentQ && (
          <div className="fade-in space-y-6">
            {/* Top Bar */}
            <div className="card bg-white border border-slate-200 p-4 sm:p-5 rounded-2xl shadow-xs">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div>
                  <h2 className="text-sm sm:text-base font-extrabold text-slate-900">{docTitle || 'Notes Practice Quiz'}</h2>
                  <p className="text-xs text-slate-500">
                    Question <span className="font-bold text-indigo-600">{currentIndex + 1}</span> of {questions.length} • {difficulty}
                  </p>
                </div>

                <div className="flex items-center gap-2.5">
                  {timerMinutes > 0 ? (
                    <div className={`px-3.5 py-1.5 rounded-full text-xs font-mono font-extrabold flex items-center gap-1.5 ${
                      timeLeft < 60
                        ? 'bg-rose-50 text-rose-700 border border-rose-200 animate-pulse'
                        : 'bg-indigo-50 text-indigo-700 border border-indigo-100'
                    }`}>
                      <span>⏱️</span>
                      <span>{formatTime(timeLeft)}</span>
                    </div>
                  ) : (
                    <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-bold">
                      ♾️ Untimed Practice
                    </span>
                  )}
                  <button
                    onClick={() => handleSubmitQuiz(false)}
                    className="btn-success text-xs px-4 py-2 font-bold shadow-xs"
                  >
                    Submit Quiz
                  </button>
                </div>
              </div>

              {/* Progress Track */}
              <div className="w-full bg-slate-100 rounded-full h-2 mt-4 overflow-hidden border border-slate-200/60">
                <div
                  className="bg-indigo-600 h-full rounded-full transition-all duration-300"
                  style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
                />
              </div>

              {/* Question Navigation Bubbles */}
              <div className="flex flex-wrap gap-1.5 mt-4 pt-3 border-t border-slate-100">
                {questions.map((_, idx) => {
                  const isAnswered = answers[idx] !== undefined
                  const isCurrent = idx === currentIndex
                  return (
                    <button
                      key={idx}
                      onClick={() => setCurrentIndex(idx)}
                      className={`w-7 h-7 rounded-lg text-xs font-bold transition-all ${
                        isCurrent
                          ? 'bg-indigo-600 text-white ring-2 ring-indigo-600/30'
                          : isAnswered
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Question Card */}
            <div className="card bg-white border border-slate-200 p-6 sm:p-8 rounded-3xl shadow-xs">
              <div className="flex items-start gap-3 mb-6">
                <span className="w-8 h-8 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-700 flex items-center justify-center text-xs font-extrabold shrink-0 shadow-xs">
                  {currentIndex + 1}
                </span>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 leading-relaxed">
                    {currentQ.question}
                  </h3>
                  {currentQ.subtopic && (
                    <span className="inline-block mt-2 text-[11px] font-bold text-slate-400 bg-slate-50 px-2 py-0.5 rounded border border-slate-200">
                      Concept: {currentQ.subtopic}
                    </span>
                  )}
                </div>
              </div>

              {/* Options */}
              <div className="space-y-3">
                {currentQ.options?.map((opt, oi) => {
                  const letter = String.fromCharCode(65 + oi)
                  const isSelected = answers[currentIndex] === opt
                  return (
                    <button
                      key={oi}
                      onClick={() => handleSelectOption(opt)}
                      className={`w-full text-left p-4 rounded-2xl border text-xs sm:text-sm font-medium transition-all flex items-center justify-between group ${
                        isSelected
                          ? 'border-indigo-600 bg-indigo-50/60 text-indigo-950 font-bold ring-2 ring-indigo-600/20 shadow-xs'
                          : 'border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50/60 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className={`w-7 h-7 rounded-xl flex items-center justify-center text-xs font-extrabold shrink-0 transition-all ${
                          isSelected
                            ? 'bg-indigo-600 text-white shadow-xs'
                            : 'bg-slate-100 text-slate-500 group-hover:bg-slate-200'
                        }`}>
                          {letter}
                        </span>
                        <span>{opt}</span>
                      </div>
                      <span className={`w-5 h-5 rounded-full border flex items-center justify-center text-[10px] ${
                        isSelected ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-300 bg-transparent'
                      }`}>
                        {isSelected && '✓'}
                      </span>
                    </button>
                  )
                })}
              </div>

              {/* Navigation controls */}
              <div className="flex items-center justify-between mt-8 pt-4 border-t border-slate-100">
                <button
                  onClick={() => setCurrentIndex(prev => Math.max(0, prev - 1))}
                  disabled={currentIndex === 0}
                  className="btn-secondary text-xs px-4 py-2 font-bold disabled:opacity-40"
                >
                  ← Previous
                </button>
                {currentIndex < questions.length - 1 ? (
                  <button
                    onClick={() => setCurrentIndex(prev => Math.min(questions.length - 1, prev + 1))}
                    className="btn-primary text-xs px-6 py-2.5 font-bold"
                  >
                    Next Question →
                  </button>
                ) : (
                  <button
                    onClick={() => handleSubmitQuiz(false)}
                    className="btn-success text-xs px-6 py-2.5 font-bold shadow-md shadow-emerald-600/20"
                  >
                    Finish & View Results ✓
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ═════════════════════════════════════════════════════════════ */}
        {/* STEP 4: RESULTS & DIAGNOSTICS */}
        {/* ═════════════════════════════════════════════════════════════ */}
        {step === 'results' && quizResults && (
          <div className="fade-in space-y-6">
            {/* Score Banner */}
            <div className="card bg-white border border-slate-200 p-8 text-center rounded-3xl shadow-xs">
              <p className="text-6xl mb-3">
                {quizResults.percentage >= 80 ? '🏆' : quizResults.percentage >= 60 ? '🌟' : quizResults.percentage >= 40 ? '📚' : '💪'}
              </p>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                Quiz Results: {quizResults.title}
              </h1>
              <p className="text-slate-400 text-xs sm:text-sm mt-1">
                Generated from your study material • {quizResults.difficulty} Difficulty
              </p>

              {quizResults.autoSubmit && (
                <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-xl px-3.5 py-1 text-xs font-semibold my-4 inline-block">
                  ⏱️ Auto-submitted on timer expiration
                </div>
              )}

              {/* Stats Bar */}
              <div className="grid grid-cols-3 gap-3 my-6 max-w-lg mx-auto">
                <div className="bg-emerald-50/70 border border-emerald-100 rounded-2xl p-4">
                  <p className="text-2xl sm:text-3xl font-extrabold text-emerald-600">{quizResults.percentage}%</p>
                  <p className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider mt-0.5">Score</p>
                </div>
                <div className="bg-indigo-50/70 border border-indigo-100 rounded-2xl p-4">
                  <p className="text-2xl sm:text-3xl font-extrabold text-indigo-600">{quizResults.score}/{quizResults.total}</p>
                  <p className="text-[11px] font-bold text-indigo-800 uppercase tracking-wider mt-0.5">Correct</p>
                </div>
                <div className="bg-purple-50/70 border border-purple-100 rounded-2xl p-4">
                  <p className="text-2xl sm:text-3xl font-extrabold text-purple-600">
                    {Math.floor(quizResults.timeTaken / 60)}m {quizResults.timeTaken % 60}s
                  </p>
                  <p className="text-[11px] font-bold text-purple-800 uppercase tracking-wider mt-0.5">Time Taken</p>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="w-full max-w-lg mx-auto bg-slate-100 rounded-full h-2.5 overflow-hidden border border-slate-200/60 mb-2">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    quizResults.percentage >= 70 ? 'bg-emerald-500' : quizResults.percentage >= 40 ? 'bg-amber-500' : 'bg-rose-500'
                  }`}
                  style={{ width: `${quizResults.percentage}%` }}
                />
              </div>
            </div>

            {/* Strength / Weakness Diagnostics */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 stagger">
              {/* Strong Areas */}
              <div className="bg-emerald-50/60 border border-emerald-200 rounded-2xl p-5">
                <h3 className="text-sm font-bold text-emerald-900 mb-3 flex items-center gap-1.5">
                  <span>💪</span> Mastered Concepts (From Notes)
                </h3>
                {quizResults.strongAreas?.length > 0 ? (
                  <div className="space-y-2">
                    {quizResults.strongAreas.map((a, i) => (
                      <div key={i} className="bg-white border border-emerald-100 rounded-xl px-3.5 py-2 flex items-center justify-between shadow-xs">
                        <span className="text-xs font-semibold text-emerald-950">{a.name}</span>
                        <span className="text-xs font-extrabold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">{a.percentage}%</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-slate-400 text-xs italic">Review the notes and try another quiz!</p>
                )}
              </div>

              {/* Weak Areas */}
              <div className="bg-rose-50/60 border border-rose-200 rounded-2xl p-5">
                <h3 className="text-sm font-bold text-rose-900 mb-3 flex items-center gap-1.5">
                  <span>📉</span> Concepts Requiring Review
                </h3>
                {quizResults.weakAreas?.length > 0 ? (
                  <div className="space-y-2">
                    {quizResults.weakAreas.map((a, i) => (
                      <div key={i} className="bg-white border border-rose-100 rounded-xl px-3.5 py-2 flex items-center justify-between shadow-xs">
                        <span className="text-xs font-semibold text-rose-950">{a.name}</span>
                        <span className="text-xs font-extrabold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full">{a.percentage}%</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-emerald-700 text-xs font-bold py-2">✨ Outstanding! Full mastery across all concepts.</p>
                )}
              </div>
            </div>

            {/* Question by Question Review */}
            <div className="card bg-white border border-slate-200 p-6 sm:p-8 rounded-3xl shadow-xs">
              <h3 className="text-base font-bold text-slate-900 mb-4 pb-3 border-b border-slate-100 flex items-center gap-2">
                <span>📋</span> Question Review & Grounded Explanations
              </h3>

              <div className="space-y-4">
                {quizResults.questions.map((q, i) => {
                  const userAns = quizResults.answers[i]
                  const isCorrect = userAns === q.answer
                  return (
                    <div
                      key={i}
                      className={`rounded-2xl p-5 border ${
                        !userAns ? 'border-slate-200 bg-slate-50' :
                        isCorrect ? 'border-emerald-200 bg-emerald-50/30' :
                        'border-rose-200 bg-rose-50/30'
                      }`}
                    >
                      <div className="flex items-start gap-2 mb-3">
                        <span className="text-sm">{!userAns ? '⬜' : isCorrect ? '✅' : '❌'}</span>
                        <div>
                          <p className="font-bold text-xs sm:text-sm text-slate-900">{i + 1}. {q.question}</p>
                          {q.subtopic && <span className="text-[10px] text-slate-400 font-semibold mt-0.5 block">Concept: {q.subtopic}</span>}
                        </div>
                      </div>

                      <div className="space-y-1.5 sm:ml-6 ml-0 mb-3">
                        {q.options?.map((opt, oi) => (
                          <div
                            key={oi}
                            className={`text-xs px-3.5 py-2 rounded-xl border flex justify-between items-center ${
                              opt === q.answer ? 'bg-emerald-100 text-emerald-950 font-bold border border-emerald-200' :
                              opt === userAns && !isCorrect ? 'bg-rose-100 text-rose-950 font-semibold border border-rose-200' :
                              'text-slate-600 bg-white border border-slate-200'
                            }`}
                          >
                            <span>{['A','B','C','D'][oi]}. {opt}</span>
                            <span>
                              {opt === q.answer && <span className="font-bold text-emerald-700">✓ Correct</span>}
                              {opt === userAns && !isCorrect && <span className="font-bold text-rose-700">✗ Your answer</span>}
                            </span>
                          </div>
                        ))}
                      </div>

                      {q.explanation && (
                        <div className="sm:ml-6 ml-0 bg-amber-50 rounded-xl p-3 text-xs text-amber-950 border-l-4 border-amber-500">
                          💡 <b>Grounded in Notes:</b> {q.explanation}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button onClick={() => setStep('quiz')} className="btn-secondary py-3 text-xs font-bold">
                🔄 Retake This Quiz
              </button>
              <button onClick={handleReset} className="btn-primary py-3 text-xs font-bold">
                📄 Upload Another Document
              </button>
              <button onClick={() => router.push('/student/quiz-history')} className="btn-secondary py-3 text-xs font-bold">
                📋 View in Quiz History
              </button>
            </div>
          </div>
        )}

      </div>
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
