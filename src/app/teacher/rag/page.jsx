"use client"
import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { useAuth } from '@/context/AuthContext'
import ProtectedRoute from '@/components/ProtectedRoute'
import Navbar from '@/components/Navbar'
import { extractTextFromDocument } from '@/lib/documentParser'
import { getCourses, getSubjects } from '@/services/courseService'
import { getTopics } from '@/services/topicService'
import { getTeacherClasses } from '@/services/classService'
import { saveManualQuestion } from '@/services/questionService'
import { createQuiz } from '@/services/quizService'
import { createCourseRoadmap } from '@/services/courseRoadmapService'
import {
  indexRagDocument,
  getAuthorizedRagDocuments,
  updateRagDocumentPublishStatus,
  saveStudyGuideToDocument,
  deleteRagDocument,
  askRagTutor,
  generateFromRag,
} from '@/services/ragService'

const TEACHER_SAMPLE_LECTURE = {
  title: 'CS-301 Lecture 5: Virtual Memory, Paging, and Page Replacement Algorithms',
  fileName: 'CS301_Virtual_Memory_Lecture5.pdf',
  text: `[--- Page 1 ---]
CS-301 OPERATING SYSTEMS: VIRTUAL MEMORY AND PAGING ARCHITECTURE
1. Overview of Virtual Memory:
Virtual memory is a storage allocation scheme in which secondary memory (disk/SSD) can be addressed as though it were part of main memory (RAM). It separates logical memory as perceived by users from physical memory.
Key benefits include:
- Programs larger than physical memory can still execute because only active pages need to reside in RAM.
- Higher degree of multiprogramming since each process consumes less physical RAM at any instant.
- Process isolation and memory protection via hardware page tables.

2. Demand Paging and Page Faults:
Demand paging loads pages into physical memory only when they are referenced during execution.
When a process references a page whose valid-invalid bit in the Page Table Entry (PTE) is marked invalid ('i'), the MMU triggers a Page Fault trap to the Operating System kernel:
Step 1: The OS checks an internal PCB memory table to determine whether the reference was a valid virtual address or an illegal memory access.
Step 2: If valid but not yet in RAM, the OS locates a free physical frame from the free-frame list.
Step 3: The OS schedules a disk I/O read operation to fetch the desired page from swap space into the newly allocated physical frame.
Step 4: Once disk I/O completes, the page table entry is updated with the frame number and the valid bit is set to 'v'.
Step 5: The interrupted instruction is restarted transparently.

[--- Page 2 ---]
3. Effective Access Time (EAT) in Demand Paging:
Let 'p' be the page fault rate (0 <= p <= 1), 'ma' be the memory access time (typically 100 nanoseconds), and 'pft' be the page fault service time (typically 8 milliseconds = 8,000,000 nanoseconds).
Formula: EAT = (1 - p) * ma + p * pft.
Because page fault service time is dominated by disk/storage latency, even a small page fault rate (e.g., p = 0.001) degrades Effective Access Time by more than 80x. Minimizing page faults is therefore critical.

4. Page Replacement Algorithms:
When a page fault occurs and zero free physical frames are available, the OS must select a victim frame to evict:
- FIFO (First-In, First-Out): Replaces the oldest resident page. Simple to implement with a queue, but suffers from Belady's Anomaly (increasing the number of physical frames can paradoxically increase page faults for reference strings like 1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5).
- Optimal (OPT / MIN): Replaces the page that will not be used for the longest period of time in the future. Guarantees the lowest possible page fault rate and never suffers from Belady's Anomaly, but is impossible to implement in practice because it requires future knowledge. Used as a theoretical benchmark.
- LRU (Least Recently Used): Replaces the page that has not been referenced for the longest time in the past. Approximates Optimal well and is a stack algorithm (free from Belady's Anomaly), but requires hardware support (counters or reference bits such as the Clock / Second-Chance algorithm).

[--- Page 3 ---]
5. Thrashing and the Working-Set Model:
Thrashing occurs when a process spends more time paging (swapping pages in and out of disk) than executing CPU instructions.
Cause: As the degree of multiprogramming increases too far, each process receives fewer frames than its minimum working set of active pages, causing continuous page faults and collapsing CPU utilization.
Prevention:
- Peter Denning's Working-Set Model defines W(t, Delta) as the set of unique pages referenced in the most recent Delta virtual time references. The OS allocates a process enough frames to hold its entire working set; if the sum of all working sets exceeds total physical frames, one process is suspended.
- Page-Fault Frequency (PFF) control directly monitors the page fault rate per process: if the rate exceeds an upper threshold, allocate another frame; if it falls below a lower threshold, reclaim a frame.`,
}

function TeacherRagStudioContent() {
  const { user, profile } = useAuth()
  const fileInputRef = useRef(null)

  const [activeTab, setActiveTab] = useState('vault') // 'vault' | 'questions' | 'handouts' | 'tutor'
  const [documents, setDocuments] = useState([])
  const [courses, setCourses] = useState([])
  const [subjects, setSubjects] = useState([])
  const [topics, setTopics] = useState([])
  const [classes, setClasses] = useState([])
  const [loading, setLoading] = useState(true)
  const [supabaseTableReady, setSupabaseTableReady] = useState(true)

  // Upload Form State
  const [docTitle, setDocTitle] = useState('')
  const [docText, setDocText] = useState('')
  const [fileMeta, setFileMeta] = useState(null)
  const [courseId, setCourseId] = useState('')
  const [subjectId, setSubjectId] = useState('')
  const [topicId, setTopicId] = useState('')
  const [classId, setClassId] = useState('')
  const [publishImmediately, setPublishImmediately] = useState(true)
  const [parsingFile, setParsingFile] = useState(false)
  const [indexing, setIndexing] = useState(false)

  // Selected Document IDs for RAG Generation / Chat
  const [selectedDocIds, setSelectedDocIds] = useState([])

  // Question Bank & Class Quiz Generator State
  const [genTopicFocus, setGenTopicFocus] = useState('')
  const [genDifficulty, setGenDifficulty] = useState('Normal')
  const [genCount, setGenCount] = useState(10)
  const [generatingQuiz, setGeneratingQuiz] = useState(false)
  const [draftQuestions, setDraftQuestions] = useState([])
  const [targetTopicIdForBank, setTargetTopicIdForBank] = useState('')
  const [targetClassIdForQuiz, setTargetClassIdForQuiz] = useState('')
  const [classQuizTitle, setClassQuizTitle] = useState('')
  const [publishingToBank, setPublishingToBank] = useState(false)
  const [publishingToClass, setPublishingToClass] = useState(false)

  // Study Handout & Roadmap Drafter State
  const [handoutFocus, setHandoutFocus] = useState('')
  const [generatingHandout, setGeneratingHandout] = useState(false)
  const [generatedGuide, setGeneratedGuide] = useState(null)
  const [savingGuideDocId, setSavingGuideDocId] = useState('')
  const [generatingSteps, setGeneratingSteps] = useState(false)
  const [draftSteps, setDraftSteps] = useState([])
  const [roadmapCourseId, setRoadmapCourseId] = useState('')
  const [roadmapTitle, setRoadmapTitle] = useState('')
  const [savingRoadmap, setSavingRoadmap] = useState(false)

  // Verify Tutor Chat State
  const [chatHistory, setChatHistory] = useState([])
  const [chatInput, setChatInput] = useState('')
  const [chatLoading, setChatLoading] = useState(false)

  // Notifications
  const [message, setMessage] = useState({ text: '', type: '' })

  useEffect(() => {
    if (!user?.id) return
    loadAll()
  }, [user])

  function notify(text, type = 'success') {
    setMessage({ text, type })
    setTimeout(() => setMessage({ text: '', type: '' }), 5000)
  }

  async function loadAll() {
    setLoading(true)
    try {
      const [docRes, cData, sData, tData, clsData] = await Promise.all([
        getAuthorizedRagDocuments({ userId: user.id, role: profile?.role || 'teacher' }),
        getCourses(),
        getSubjects(),
        getTopics(),
        getTeacherClasses(user.id),
      ])
      const officialDocs = (docRes.documents || []).filter(
        d => d.scope === 'official' || d.uploader_id === user.id
      )
      setDocuments(officialDocs)
      setSupabaseTableReady(docRes.supabaseTableReady)
      setCourses(cData || [])
      setSubjects(sData || [])
      setTopics(tData || [])
      setClasses(clsData || [])

      if (officialDocs.length > 0 && selectedDocIds.length === 0) {
        setSelectedDocIds([officialDocs[0].id])
        setSavingGuideDocId(officialDocs[0].id)
      }
      if (tData?.length > 0 && !targetTopicIdForBank) {
        setTargetTopicIdForBank(tData[0].id)
      }
      if (clsData?.length > 0 && !targetClassIdForQuiz) {
        setTargetClassIdForQuiz(clsData[0].id)
      }
      if (cData?.length > 0 && !roadmapCourseId) {
        setRoadmapCourseId(cData[0].id)
      }
    } catch (err) {
      notify(err.message || 'Failed to load RAG Studio data.', 'error')
    } finally {
      setLoading(false)
    }
  }

  // Reuses existing documentParser.js without modifying it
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
      notify(err.message || 'Failed to parse document.', 'error')
    } finally {
      setParsingFile(false)
    }
  }

  function handleLoadSampleLecture() {
    setDocTitle(TEACHER_SAMPLE_LECTURE.title)
    setDocText(TEACHER_SAMPLE_LECTURE.text)
    setFileMeta({
      fileName: TEACHER_SAMPLE_LECTURE.fileName,
      formattedSize: '4 KB',
      pageCount: 3,
      wordCount: TEACHER_SAMPLE_LECTURE.text.split(/\s+/).length,
    })
    notify('Loaded sample university lecture notes. Click "Chunk, Embed & Index Document" to add to your Knowledge Base.')
  }

  async function handleIndexDocument(e) {
    e.preventDefault()
    if (!docText.trim() || docText.trim().length < 40) {
      notify('Please upload a PDF or provide at least 40 characters of lecture notes.', 'error')
      return
    }
    setIndexing(true)
    try {
      const res = await indexRagDocument({
        uploaderId: user.id,
        uploaderRole: profile?.role || 'teacher',
        scope: 'official',
        courseId: courseId || null,
        subjectId: subjectId || null,
        topicId: topicId || null,
        classId: classId || null,
        title: docTitle.trim() || fileMeta?.fileName || 'Official Course Lecture Notes',
        fileName: fileMeta?.fileName || 'lecture_notes.txt',
        fileSizeKb: Math.round(docText.length / 1024),
        pageCount: fileMeta?.pageCount || 1,
        wordCount: fileMeta?.wordCount || docText.split(/\s+/).length,
        text: docText,
        isPublished: publishImmediately,
      })

      notify(
        `Indexed "${res.document.title}" into ${res.chunkCount} vector chunks (768-dim).`
      )
      setDocTitle('')
      setDocText('')
      setFileMeta(null)
      await loadAll()
      setSelectedDocIds(prev => Array.from(new Set([res.document.id, ...prev])))
      setSavingGuideDocId(res.document.id)
    } catch (err) {
      notify(err.message || 'Failed to index document.', 'error')
    } finally {
      setIndexing(false)
    }
  }

  function toggleSelectDoc(docId) {
    setSelectedDocIds(prev =>
      prev.includes(docId) ? prev.filter(id => id !== docId) : [...prev, docId]
    )
  }

  async function handleTogglePublishDoc(doc) {
    await updateRagDocumentPublishStatus(doc.id, !doc.is_published)
    notify(
      !doc.is_published
        ? `"${doc.title}" is now Published and accessible to students in RAG Tutor and RAG Quizzes.`
        : `"${doc.title}" moved to Draft.`
    )
    await loadAll()
  }

  async function handleDeleteDoc(doc) {
    if (!confirm(`Delete "${doc.title}" and all its vector chunks?`)) return
    await deleteRagDocument(doc.id)
    setSelectedDocIds(prev => prev.filter(id => id !== doc.id))
    notify(`Deleted "${doc.title}".`)
    await loadAll()
  }

  // TAB 2: Generate RAG-Grounded MCQs for Question Bank or Class Quiz
  async function handleGenerateDraftMcqs() {
    if (selectedDocIds.length === 0) {
      notify('Please select at least one indexed document from your Knowledge Base.', 'error')
      return
    }
    setGeneratingQuiz(true)
    try {
      const res = await generateFromRag({
        userId: user.id,
        mode: 'quiz',
        topicFocus: genTopicFocus,
        difficulty: genDifficulty,
        count: genCount,
        documentIds: selectedDocIds,
        includePersonal: false,
        includeOfficial: true,
      })
      setDraftQuestions(res.questions || [])
      if (!classQuizTitle) {
        const firstDoc = documents.find(d => selectedDocIds.includes(d.id))
        setClassQuizTitle(`${firstDoc?.title || 'Course Document'} Assessment`)
      }
      notify(`Generated ${res.questions?.length || 0} cited MCQs grounded in ${res.sourcesUsed} document chunks.`)
    } catch (err) {
      notify(err.message, 'error')
    } finally {
      setGeneratingQuiz(false)
    }
  }

  async function handlePublishAllToQuestionBank() {
    if (!targetTopicIdForBank) {
      notify('Please select a target Topic for the Course Question Bank.', 'error')
      return
    }
    if (draftQuestions.length === 0) return

    setPublishingToBank(true)
    let savedCount = 0
    try {
      for (const q of draftQuestions) {
        const opts = q.options.map(o => o.trim())
        const cIdx = Math.max(0, opts.findIndex(o => o === q.answer?.trim()))
        const explanationWithCitation = q.sourceCitation
          ? `${q.explanation} (Source: ${q.sourceCitation})`
          : q.explanation

        await saveManualQuestion({
          questionId: null,
          topicId: targetTopicIdForBank,
          questionText: q.question,
          difficulty: genDifficulty === 'Medium' ? 'Normal' : genDifficulty,
          status: 'Published',
          subtopic: q.subtopic || genTopicFocus || 'Lecture Concept',
          options: opts,
          correctIndex: cIdx,
          explanation: explanationWithCitation,
        })
        savedCount++
      }
      notify(`Published ${savedCount} RAG-grounded questions to the Course Question Bank.`)
    } catch (err) {
      notify(`Saved ${savedCount} questions before error: ${err.message}`, 'error')
    } finally {
      setPublishingToBank(false)
    }
  }

  async function handlePublishToClassroomQuiz() {
    if (!targetClassIdForQuiz || !classQuizTitle.trim()) {
      notify('Please select a Classroom and enter a Quiz Title.', 'error')
      return
    }
    if (draftQuestions.length === 0) return

    setPublishingToClass(true)
    try {
      const targetTopicObj = topics.find(t => t.id === targetTopicIdForBank)
      const created = await createQuiz(
        {
          title: classQuizTitle.trim(),
          quizType: 'classroom',
          classId: targetClassIdForQuiz,
          topic: targetTopicObj?.topic_name || 'Course Document Quiz',
          subtopic: genTopicFocus || 'RAG Grounded Assessment',
          difficulty: genDifficulty,
          creatorId: user.id,
          timerMinutes: Math.max(10, draftQuestions.length),
          isPublished: true,
        },
        draftQuestions.map(q => ({
          question: q.question,
          options: q.options,
          answer: q.answer,
          subtopic: q.subtopic || 'Lecture Concept',
          explanation: q.sourceCitation ? `${q.explanation} (Source: ${q.sourceCitation})` : q.explanation,
        }))
      )
      if (created) {
        notify(`Assigned and published "${created.title}" (${draftQuestions.length} questions) to your classroom.`)
      }
    } catch (err) {
      notify(err.message, 'error')
    } finally {
      setPublishingToClass(false)
    }
  }

  // TAB 3: Generate Study Handout or Course Roadmap Steps
  async function handleGenerateStudyHandout() {
    if (selectedDocIds.length === 0) {
      notify('Select at least one indexed document first.', 'error')
      return
    }
    setGeneratingHandout(true)
    try {
      const res = await generateFromRag({
        userId: user.id,
        mode: 'study_guide',
        topicFocus: handoutFocus,
        documentIds: selectedDocIds,
        includePersonal: false,
        includeOfficial: true,
      })
      setGeneratedGuide(res.studyGuide)
      notify('Generated RAG Study Handout with document citations.')
    } catch (err) {
      notify(err.message, 'error')
    } finally {
      setGeneratingHandout(false)
    }
  }

  async function handlePublishHandoutToStudents() {
    const docId = savingGuideDocId || selectedDocIds[0]
    if (!docId || !generatedGuide) return
    await saveStudyGuideToDocument(docId, generatedGuide)
    await updateRagDocumentPublishStatus(docId, true)
    notify('Published Study Handout to students in the RAG Study Hub.')
    await loadAll()
  }

  async function handleGenerateRoadmapSteps() {
    if (selectedDocIds.length === 0) {
      notify('Select at least one indexed document first.', 'error')
      return
    }
    setGeneratingSteps(true)
    try {
      const res = await generateFromRag({
        userId: user.id,
        mode: 'roadmap_steps',
        count: 5,
        documentIds: selectedDocIds,
        includePersonal: false,
        includeOfficial: true,
      })
      setDraftSteps(res.steps || [])
      const firstDoc = documents.find(d => selectedDocIds.includes(d.id))
      if (!roadmapTitle && firstDoc) {
        setRoadmapTitle(`${firstDoc.title} Learning Path`)
      }
      notify(`Drafted ${res.steps?.length || 0} ordered course lessons from your document.`)
    } catch (err) {
      notify(err.message, 'error')
    } finally {
      setGeneratingSteps(false)
    }
  }

  async function handleSaveDraftCourseRoadmap() {
    if (!roadmapCourseId || !roadmapTitle.trim() || draftSteps.length === 0) {
      notify('Please select a Course and enter a Roadmap Title.', 'error')
      return
    }
    setSavingRoadmap(true)
    try {
      const saved = await createCourseRoadmap({
        courseId: roadmapCourseId,
        teacherId: user.id,
        title: roadmapTitle.trim(),
        description: `Structured learning path grounded in official course documentation (${draftSteps.length} modules).`,
        isPublished: true,
        steps: draftSteps.map((s, idx) => ({
          title: s.title,
          description: s.citation ? `${s.description}\n\nReference: ${s.citation}` : s.description,
          youtube_url: null,
          step_order: idx + 1,
        })),
      })
      if (saved) {
        notify(`Created and published Course Roadmap "${saved.title}" with ${draftSteps.length} steps.`)
      }
    } catch (err) {
      notify(err.message, 'error')
    } finally {
      setSavingRoadmap(false)
    }
  }

  // TAB 4: Verify RAG Tutor Chat
  async function handleSendTutorQuestion(e) {
    e.preventDefault()
    if (!chatInput.trim() || chatLoading) return
    if (selectedDocIds.length === 0) {
      notify('Select at least one document on the left to query.', 'error')
      return
    }

    const q = chatInput.trim()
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
        includePersonal: false,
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

  const availableSubjects = courseId
    ? subjects.filter(s => s.course_id === courseId)
    : subjects
  const availableTopics = subjectId
    ? topics.filter(t => t.subject_id === subjectId)
    : topics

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
                  <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
                  <polyline points="14 2 14 8 20 8" />
                </svg>
                <span>Retrieval-Augmented Generation (768-Dim Vector Engine)</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                Instructor RAG Knowledge Base & Content Studio
              </h1>
              <p className="text-slate-300 text-xs sm:text-sm mt-1 max-w-2xl">
                Upload official course PDFs once. Generate cited Question Bank MCQs, Classroom Exams, Student Study Handouts, and Course Roadmap lessons strictly grounded in your lecture material.
              </p>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <div className="bg-slate-800/90 border border-slate-700 rounded-lg px-3.5 py-2 text-right">
                <p className="text-xs font-bold text-white">{documents.length} Indexed Docs</p>
                <p className="text-[11px] text-blue-400">
                  {documents.reduce((acc, d) => acc + (d.chunk_count || 0), 0)} Vector Chunks
                </p>
              </div>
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

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 mb-6 border-b border-[#DCE5EC] pb-3">
          {[
            { id: 'vault', label: '1. Course PDF Knowledge Base' },
            { id: 'questions', label: '2. Generate Cited MCQs (Bank & Class)' },
            { id: 'handouts', label: '3. Generate Study Handouts & Roadmaps' },
            { id: 'tutor', label: '4. Test Student RAG Tutor' },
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
          {/* Left Column: Active Indexed Documents Selector (4 cols) */}
          <div className="lg:col-span-4 space-y-4">
            <div className="card bg-white border border-slate-200 p-5">
              <div className="flex items-center justify-between mb-3 pb-2.5 border-b border-slate-100">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Indexed Course Documents</h2>
                  <p className="text-[11px] text-slate-500">Select documents to use as RAG source context</p>
                </div>
                <span className="badge-blue">{selectedDocIds.length} Selected</span>
              </div>

              {loading ? (
                <div className="py-10 text-center">
                  <div className="w-6 h-6 border-2 border-slate-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-2" />
                  <p className="text-xs text-slate-500">Loading documents...</p>
                </div>
              ) : documents.length === 0 ? (
                <div className="text-center py-8 bg-slate-50 rounded-lg border border-dashed border-slate-200 p-4">
                  <p className="text-xs font-semibold text-slate-700 mb-1">No course PDFs indexed yet</p>
                  <p className="text-[11px] text-slate-500 mb-3">
                    Upload a course PDF or load the 1-click sample lecture to start generating RAG materials.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('vault')
                      handleLoadSampleLecture()
                    }}
                    className="btn-primary text-xs py-1.5 px-3"
                  >
                    Load Sample Lecture
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[480px] overflow-y-auto pr-1">
                  {documents.map(doc => {
                    const isSelected = selectedDocIds.includes(doc.id)
                    return (
                      <div
                        key={doc.id}
                        className={`p-3 rounded-lg border transition-colors ${
                          isSelected
                            ? 'border-blue-600 bg-blue-50/50'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelectDoc(doc.id)}
                            className="mt-1 w-4 h-4 accent-blue-600 cursor-pointer"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-1.5">
                              <p
                                onClick={() => toggleSelectDoc(doc.id)}
                                className="text-xs font-bold text-slate-900 truncate cursor-pointer"
                              >
                                {doc.title}
                              </p>
                              <span
                                className={`text-[10px] font-semibold px-1.5 py-0.5 rounded shrink-0 ${
                                  doc.is_published
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : 'bg-slate-100 text-slate-600'
                                }`}
                              >
                                {doc.is_published ? 'Published' : 'Draft'}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              {doc.page_count || 1} page(s) | {doc.chunk_count || 0} chunks
                              {doc.study_guide ? ' | Guide Attached' : ''}
                            </p>
                            <div className="flex items-center gap-2 mt-2 pt-2 border-t border-slate-100">
                              <button
                                type="button"
                                onClick={() => handleTogglePublishDoc(doc)}
                                className="text-[11px] font-semibold text-blue-600 hover:underline"
                              >
                                {doc.is_published ? 'Move to Draft' : 'Publish to Students'}
                              </button>
                              <span className="text-slate-300">|</span>
                              <button
                                type="button"
                                onClick={() => handleDeleteDoc(doc)}
                                className="text-[11px] font-semibold text-red-600 hover:underline"
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Active Studio Workspace (8 cols) */}
          <div className="lg:col-span-8">
            {/* TAB 1: UPLOAD & INDEX OFFICIAL COURSE DOCUMENTS */}
            {activeTab === 'vault' && (
              <form onSubmit={handleIndexDocument} className="card bg-white border border-slate-200 p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      Upload Official Course or Classroom PDF
                    </h2>
                    <p className="text-xs text-slate-500">
                      Extracts text by page, splits into overlapping chunks, and indexes 768-dim vector embeddings
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleLoadSampleLecture}
                    className="btn-secondary text-xs py-1.5 px-3 self-start sm:self-center"
                  >
                    Load Sample Lecture Notes
                  </button>
                </div>

                {/* File Dropzone */}
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-slate-300 hover:border-blue-600 bg-slate-50/60 hover:bg-blue-50/20 rounded-xl p-6 text-center cursor-pointer transition-colors"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.txt,.md,.csv,.json"
                    onChange={e => handleFileSelect(e.target.files?.[0])}
                    className="hidden"
                  />
                  <div className="w-10 h-10 rounded-lg bg-[#0f172a] text-blue-400 flex items-center justify-center mx-auto mb-2.5">
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                      <polyline points="17 8 12 3 7 8" />
                      <line x1="12" x2="12" y1="3" y2="15" />
                    </svg>
                  </div>
                  <p className="text-sm font-semibold text-slate-900">
                    {parsingFile ? 'Extracting pages from document...' : 'Click to select a PDF, TXT, or Markdown lecture file'}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Page boundaries are preserved automatically for page-level RAG citations
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Document Title *
                    </label>
                    <input
                      type="text"
                      className="input text-xs sm:text-sm"
                      placeholder="e.g. CS-301 Lecture 5: Virtual Memory & Paging"
                      value={docTitle}
                      onChange={e => setDocTitle(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Attach to Classroom Cohort (Optional)
                    </label>
                    <select
                      value={classId}
                      onChange={e => setClassId(e.target.value)}
                      className="input text-xs sm:text-sm"
                    >
                      <option value="">All Students (General Course Material)</option>
                      {classes.map(cls => (
                        <option key={cls.id} value={cls.id}>
                          {cls.class_name} ({cls.class_code})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Course (Optional)</label>
                    <select
                      value={courseId}
                      onChange={e => {
                        setCourseId(e.target.value)
                        setSubjectId('')
                        setTopicId('')
                      }}
                      className="input text-xs"
                    >
                      <option value="">Select Course...</option>
                      {courses.map(c => (
                        <option key={c.id} value={c.id}>{c.course_name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Subject (Optional)</label>
                    <select
                      value={subjectId}
                      onChange={e => {
                        setSubjectId(e.target.value)
                        setTopicId('')
                      }}
                      className="input text-xs"
                    >
                      <option value="">Select Subject...</option>
                      {availableSubjects.map(s => (
                        <option key={s.id} value={s.id}>{s.subject_name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Topic (Optional)</label>
                    <select
                      value={topicId}
                      onChange={e => setTopicId(e.target.value)}
                      className="input text-xs"
                    >
                      <option value="">Select Topic...</option>
                      {availableTopics.map(t => (
                        <option key={t.id} value={t.id}>{t.topic_name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-slate-700">
                      Extracted Document Text / Lecture Notes *
                    </label>
                    <span className="text-[11px] text-slate-500">
                      {docText.split(/\s+/).filter(Boolean).length} words
                    </span>
                  </div>
                  <textarea
                    value={docText}
                    onChange={e => setDocText(e.target.value)}
                    placeholder="Upload a PDF above or paste your official course lecture notes here..."
                    className="input text-xs font-mono min-h-[170px]"
                    required
                  />
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={publishImmediately}
                      onChange={e => setPublishImmediately(e.target.checked)}
                      className="w-4 h-4 accent-blue-600"
                    />
                    <span>Publish immediately so students can query this document</span>
                  </label>

                  <button type="submit" disabled={indexing} className="btn-primary text-xs sm:text-sm px-6 py-2.5">
                    {indexing ? 'Chunking & Computing 768-Dim Vectors...' : 'Chunk, Embed & Index Document'}
                  </button>
                </div>
              </form>
            )}

            {/* TAB 2: GENERATE CITED MCQS FOR QUESTION BANK OR CLASSROOM EXAM */}
            {activeTab === 'questions' && (
              <div className="space-y-5">
                <div className="card bg-white border border-slate-200 p-6 space-y-4">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      RAG-to-Question-Bank & Classroom Quiz Generator
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Generates multiple-choice questions strictly from your selected course documents, complete with page citations.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Concept / Subtopic Focus (Optional)
                      </label>
                      <input
                        type="text"
                        className="input text-xs"
                        placeholder="e.g. Page Replacement, Deadlocks"
                        value={genTopicFocus}
                        onChange={e => setGenTopicFocus(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Difficulty Level
                      </label>
                      <select
                        value={genDifficulty}
                        onChange={e => setGenDifficulty(e.target.value)}
                        className="input text-xs"
                      >
                        <option value="Easy">Easy</option>
                        <option value="Normal">Normal</option>
                        <option value="Hard">Hard</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Number of Questions
                      </label>
                      <select
                        value={genCount}
                        onChange={e => setGenCount(Number(e.target.value))}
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
                    onClick={handleGenerateDraftMcqs}
                    disabled={generatingQuiz || selectedDocIds.length === 0}
                    className="btn-primary w-full py-2.5 text-xs sm:text-sm"
                  >
                    {generatingQuiz
                      ? 'Retrieving Chunks & Formulating Cited Questions...'
                      : `Generate ${genCount} Grounded MCQs from Selected PDFs`}
                  </button>
                </div>

                {draftQuestions.length > 0 && (
                  <div className="card bg-white border border-slate-200 p-6 space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
                      <div>
                        <h3 className="text-base font-bold text-slate-900">
                          Generated Draft Questions ({draftQuestions.length})
                        </h3>
                        <p className="text-xs text-slate-500">
                          Every question includes its verified source citation from your uploaded PDF
                        </p>
                      </div>
                    </div>

                    {/* 1-Click Publish to Question Bank or Classroom Exam */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
                      <div className="space-y-2.5">
                        <p className="text-xs font-bold text-slate-900">
                          Option A: Publish to Course Question Bank
                        </p>
                        <select
                          value={targetTopicIdForBank}
                          onChange={e => setTargetTopicIdForBank(e.target.value)}
                          className="input text-xs py-2 bg-white"
                        >
                          <option value="">Select Target Topic...</option>
                          {topics.map(t => (
                            <option key={t.id} value={t.id}>{t.topic_name}</option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={handlePublishAllToQuestionBank}
                          disabled={publishingToBank || !targetTopicIdForBank}
                          className="btn-primary w-full text-xs py-2"
                        >
                          {publishingToBank
                            ? 'Publishing to Question Bank...'
                            : `Publish All ${draftQuestions.length} to Question Bank`}
                        </button>
                      </div>

                      <div className="space-y-2.5">
                        <p className="text-xs font-bold text-slate-900">
                          Option B: Assign as Classroom Exam
                        </p>
                        <div className="grid grid-cols-2 gap-2">
                          <select
                            value={targetClassIdForQuiz}
                            onChange={e => setTargetClassIdForQuiz(e.target.value)}
                            className="input text-xs py-2 bg-white"
                          >
                            <option value="">Select Class...</option>
                            {classes.map(c => (
                              <option key={c.id} value={c.id}>{c.class_name}</option>
                            ))}
                          </select>
                          <input
                            type="text"
                            placeholder="Exam Title"
                            value={classQuizTitle}
                            onChange={e => setClassQuizTitle(e.target.value)}
                            className="input text-xs py-2 bg-white"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={handlePublishToClassroomQuiz}
                          disabled={publishingToClass || !targetClassIdForQuiz}
                          className="btn-navy w-full text-xs py-2"
                        >
                          {publishingToClass
                            ? 'Assigning Exam to Classroom...'
                            : 'Assign & Publish to Classroom'}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
                      {draftQuestions.map((q, idx) => (
                        <div key={idx} className="p-4 rounded-xl border border-slate-200 bg-white space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs sm:text-sm font-bold text-slate-900">
                              {idx + 1}. {q.question}
                            </p>
                            {q.sourceCitation && (
                              <span className="text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 rounded shrink-0">
                                {q.sourceCitation}
                              </span>
                            )}
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {q.options?.map((opt, oi) => (
                              <div
                                key={oi}
                                className={`px-3 py-2 rounded-lg text-xs border ${
                                  opt === q.answer
                                    ? 'border-emerald-300 bg-emerald-50 text-emerald-950 font-semibold'
                                    : 'border-slate-200 bg-slate-50 text-slate-700'
                                }`}
                              >
                                <span className="font-bold mr-1.5">{['A', 'B', 'C', 'D'][oi]}.</span>
                                {opt}
                              </div>
                            ))}
                          </div>
                          {q.explanation && (
                            <p className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                              <strong className="text-slate-900">Grounded Explanation:</strong> {q.explanation}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: GENERATE STUDENT STUDY HANDOUTS & COURSE ROADMAP STEPS */}
            {activeTab === 'handouts' && (
              <div className="space-y-6">
                {/* Part A: Study Handout Generator */}
                <div className="card bg-white border border-slate-200 p-6 space-y-4">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      Generate Student Study Handout / Revision Cheat Sheet
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Synthesizes key definitions, formulas, exam tips, and revision checklists from your selected PDFs so you can publish them to students.
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3">
                    <input
                      type="text"
                      placeholder="Optional weak-area or chapter focus (e.g. Virtual Memory & Thrashing)..."
                      value={handoutFocus}
                      onChange={e => setHandoutFocus(e.target.value)}
                      className="input text-xs sm:text-sm flex-1"
                    />
                    <button
                      type="button"
                      onClick={handleGenerateStudyHandout}
                      disabled={generatingHandout || selectedDocIds.length === 0}
                      className="btn-primary text-xs px-5 py-2.5 shrink-0"
                    >
                      {generatingHandout ? 'Synthesizing Handout...' : 'Generate Study Handout'}
                    </button>
                  </div>

                  {generatedGuide && (
                    <div className="mt-4 pt-4 border-t border-slate-200 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-blue-50/60 border border-blue-200 rounded-xl p-4">
                        <div>
                          <span className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
                            Ready to Share with Students
                          </span>
                          <h3 className="text-base font-bold text-slate-900">{generatedGuide.title}</h3>
                        </div>
                        <button
                          type="button"
                          onClick={handlePublishHandoutToStudents}
                          className="btn-primary text-xs px-4 py-2 shrink-0"
                        >
                          Publish Handout to Student Portal
                        </button>
                      </div>

                      <p className="text-xs sm:text-sm text-slate-700 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-200">
                        {generatedGuide.overview}
                      </p>

                      {generatedGuide.keyDefinitions?.length > 0 && (
                        <div>
                          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                            Key Definitions & Formulas
                          </h4>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {generatedGuide.keyDefinitions.map((d, i) => (
                              <div key={i} className="p-3 rounded-lg border border-slate-200 bg-white">
                                <div className="flex items-center justify-between gap-2 mb-1">
                                  <span className="text-xs font-bold text-slate-900">{d.term}</span>
                                  {d.citation && (
                                    <span className="text-[10px] font-semibold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded">
                                      {d.citation}
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs text-slate-600">{d.definition}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {generatedGuide.coreSections?.length > 0 && (
                        <div className="space-y-2.5">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                            Core Concept Breakdown
                          </h4>
                          {generatedGuide.coreSections.map((sec, i) => (
                            <div key={i} className="p-4 rounded-xl border border-slate-200 bg-slate-50">
                              <div className="flex items-center justify-between gap-2 mb-1">
                                <h5 className="text-sm font-bold text-slate-900">{sec.heading}</h5>
                                {sec.citation && (
                                  <span className="text-[10px] font-semibold text-blue-700 bg-white border border-blue-200 px-2 py-0.5 rounded">
                                    {sec.citation}
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-slate-700 leading-relaxed">{sec.summary}</p>
                              {sec.examTip && (
                                <p className="text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5 mt-2">
                                  <strong>Exam Tip:</strong> {sec.examTip}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Part B: Course Roadmap Step Drafter */}
                <div className="card bg-white border border-slate-200 p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h2 className="text-base font-bold text-slate-900">
                        RAG Lecture-to-Course-Roadmap Drafter
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Automatically extract ordered lesson steps and reading notes from your uploaded syllabus or chapter PDF.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleGenerateRoadmapSteps}
                      disabled={generatingSteps || selectedDocIds.length === 0}
                      className="btn-navy text-xs px-4 py-2.5 shrink-0"
                    >
                      {generatingSteps ? 'Drafting Lesson Steps...' : 'Draft 5 Ordered Roadmap Lessons'}
                    </button>
                  </div>

                  {draftSteps.length > 0 && (
                    <div className="space-y-4 pt-3 border-t border-slate-200">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                        <select
                          value={roadmapCourseId}
                          onChange={e => setRoadmapCourseId(e.target.value)}
                          className="input text-xs bg-white"
                        >
                          <option value="">Select Course...</option>
                          {courses.map(c => (
                            <option key={c.id} value={c.id}>{c.course_name}</option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={roadmapTitle}
                          onChange={e => setRoadmapTitle(e.target.value)}
                          placeholder="Course Roadmap Title"
                          className="input text-xs bg-white"
                        />
                        <button
                          type="button"
                          onClick={handleSaveDraftCourseRoadmap}
                          disabled={savingRoadmap}
                          className="btn-primary text-xs py-2"
                        >
                          {savingRoadmap ? 'Saving Roadmap...' : 'Publish to Course Roadmaps'}
                        </button>
                      </div>

                      <div className="space-y-2.5">
                        {draftSteps.map((s, i) => (
                          <div key={i} className="p-3.5 rounded-lg border border-slate-200 bg-white">
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <span className="text-xs font-bold text-slate-900">
                                Step {i + 1}: {s.title}
                              </span>
                              {s.citation && (
                                <span className="text-[10px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                                  {s.citation}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-600 leading-relaxed">{s.description}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 4: TEST STUDENT RAG TUTOR */}
            {activeTab === 'tutor' && (
              <div className="card bg-white border border-slate-200 p-6 space-y-4">
                <div className="pb-3 border-b border-slate-200">
                  <h2 className="text-base font-bold text-slate-900">
                    Test Student RAG Document Tutor (With Page Citations)
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Verify how the AI tutor answers student questions using your selected course documents.
                  </p>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 h-[380px] overflow-y-auto space-y-3">
                  {chatHistory.length === 0 ? (
                    <div className="text-center py-16">
                      <p className="text-xs font-semibold text-slate-700 mb-1">
                        Ask a question to test retrieval and page citations
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Example: "How does a page fault work and what is Belady's Anomaly?"
                      </p>
                    </div>
                  ) : (
                    chatHistory.map((msg, i) => (
                      <div
                        key={i}
                        className={`p-3.5 rounded-xl text-xs leading-relaxed ${
                          msg.role === 'user'
                            ? 'bg-[#2563eb] text-white ml-auto max-w-[80%]'
                            : 'bg-white border border-slate-200 text-slate-800 max-w-[92%]'
                        }`}
                      >
                        <p className="whitespace-pre-line">{msg.content}</p>
                        {msg.citations?.length > 0 && (
                          <div className="mt-3 pt-2.5 border-t border-slate-100 space-y-1.5">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-blue-600">
                              Verified Source Chunks ({msg.citations.length})
                            </p>
                            {msg.citations.slice(0, 3).map((cit, ci) => (
                              <div key={ci} className="bg-slate-50 border border-slate-200 rounded-lg p-2 text-[11px]">
                                <div className="flex items-center justify-between font-semibold text-slate-900">
                                  <span>
                                    [Source {cit.sourceNumber}] {cit.documentTitle} (Page {cit.pageNumber})
                                  </span>
                                  <span className="text-blue-600">{Math.round(cit.similarity * 100)}% match</span>
                                </div>
                                <p className="text-slate-500 mt-0.5 line-clamp-2">{cit.excerpt}</p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                  {chatLoading && (
                    <div className="text-xs text-slate-500 italic">
                      Retrieving top-K vector chunks and generating cited answer...
                    </div>
                  )}
                </div>

                <form onSubmit={handleSendTutorQuestion} className="flex gap-2">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={e => setChatInput(e.target.value)}
                    placeholder="Ask a question about the selected course documents..."
                    className="input text-xs sm:text-sm flex-1"
                  />
                  <button
                    type="submit"
                    disabled={chatLoading || !chatInput.trim()}
                    className="btn-primary text-xs px-5"
                  >
                    Ask RAG Tutor
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}

export default function TeacherRagStudioPage() {
  return (
    <ProtectedRoute role="teacher">
      <TeacherRagStudioContent />
    </ProtectedRoute>
  )
}
