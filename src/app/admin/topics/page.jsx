"use client"
import { useState, useEffect } from 'react'
import ProtectedRoute from '@/components/ProtectedRoute'
import Navbar from '@/components/Navbar'
import ConfirmModal from '@/components/ConfirmModal'
import {
  getTopics,
  addTopic,
  updateTopic,
  deleteTopic,
  addSubtopic,
  updateSubtopic,
  deleteSubtopic,
  assignTopicToSubject,
} from '@/services/topicService'
import { getSubjects } from '@/services/courseService'

function TopicsContent() {
  const [topics, setTopics] = useState([])
  const [subjects, setSubjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [expandedTopic, setExpandedTopic] = useState(null)
  const [subjectFilter, setSubjectFilter] = useState('All')
  const [message, setMessage] = useState({ text: '', type: '' })

  // Topic form
  const [showAddTopic, setShowAddTopic] = useState(false)
  const [newTopicName, setNewTopicName] = useState('')
  const [newTopicIcon, setNewTopicIcon] = useState('📚')
  const [newTopicSubjectId, setNewTopicSubjectId] = useState('')
  const [editingTopic, setEditingTopic] = useState(null)

  // Subtopic form
  const [addingSubtopicFor, setAddingSubtopicFor] = useState(null)
  const [newSubtopicName, setNewSubtopicName] = useState('')
  const [editingSubtopic, setEditingSubtopic] = useState(null)

  // Confirm Modal
  const [confirmState, setConfirmState] = useState({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: null,
  })
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    loadAll()
  }, [])

  function showToast(text, type = 'success') {
    setMessage({ text, type })
    setTimeout(() => setMessage({ text: '', type: '' }), 4000)
  }

  async function loadAll() {
    const [topicData, subjectData] = await Promise.all([
      getTopics(),
      getSubjects(),
    ])
    setTopics(topicData || [])
    setSubjects(subjectData || [])
    setLoading(false)
  }

  // Topic CRUD
  async function handleAddTopic() {
    if (!newTopicName.trim()) return
    const created = await addTopic(newTopicName.trim(), newTopicIcon, newTopicSubjectId || null)
    if (created) {
      showToast(`✅ Topic "${created.topic_name}" added!`)
      setNewTopicName('')
      setNewTopicIcon('📚')
      setNewTopicSubjectId('')
      setShowAddTopic(false)
      await loadAll()
    } else {
      showToast('❌ Failed to add topic.', 'error')
    }
  }

  async function handleUpdateTopic(topicId) {
    if (!editingTopic?.topic_name?.trim()) return
    const updated = await updateTopic(topicId, {
      topic_name: editingTopic.topic_name.trim(),
      icon: editingTopic.icon,
      subject_id: editingTopic.subject_id || null,
    })
    if (updated) {
      showToast('✅ Topic updated!')
      setEditingTopic(null)
      await loadAll()
    } else {
      showToast('❌ Failed to update topic.', 'error')
    }
  }

  async function handleAssignSubject(topicId, subjectId) {
    const res = await assignTopicToSubject(topicId, subjectId || null)
    if (res) {
      showToast('✅ Topic assigned to subject!')
      await loadAll()
    } else {
      showToast('❌ Failed to assign subject.', 'error')
    }
  }

  function promptDeleteTopic(topic) {
    setConfirmState({
      isOpen: true,
      title: `Delete Topic "${topic.topic_name}"?`,
      message: `This will permanently delete "${topic.topic_name}" along with all ${topic.subtopics?.length || 0} subtopics and any questions attached to it.`,
      onConfirm: async () => {
        setDeleting(true)
        const ok = await deleteTopic(topic.id)
        setDeleting(false)
        setConfirmState({ isOpen: false, title: '', message: '', onConfirm: null })
        if (ok) {
          showToast(`✅ Topic "${topic.topic_name}" deleted.`)
          await loadAll()
        } else {
          showToast('❌ Failed to delete topic.', 'error')
        }
      },
    })
  }

  // Subtopic CRUD
  async function handleAddSubtopic(topicId) {
    if (!newSubtopicName.trim()) return
    await addSubtopic(topicId, newSubtopicName.trim())
    showToast('✅ Subtopic added!')
    setNewSubtopicName('')
    setAddingSubtopicFor(null)
    await loadAll()
  }

  async function handleUpdateSubtopic(subtopicId) {
    if (!editingSubtopic?.subtopic_name?.trim()) return
    await updateSubtopic(subtopicId, { subtopic_name: editingSubtopic.subtopic_name })
    showToast('✅ Subtopic updated!')
    setEditingSubtopic(null)
    await loadAll()
  }

  function promptDeleteSubtopic(sub) {
    setConfirmState({
      isOpen: true,
      title: `Delete Subtopic "${sub.subtopic_name}"?`,
      message: `Are you sure you want to delete the subtopic "${sub.subtopic_name}"?`,
      onConfirm: async () => {
        setDeleting(true)
        await deleteSubtopic(sub.id)
        setDeleting(false)
        setConfirmState({ isOpen: false, title: '', message: '', onConfirm: null })
        showToast('✅ Subtopic deleted.')
        await loadAll()
      },
    })
  }

  const filteredTopics = topics.filter(t => {
    if (subjectFilter === 'All') return true
    if (subjectFilter === 'Unassigned') return !t.subject_id
    return t.subject_id === subjectFilter
  })

  return (
    <div className="page-container min-h-screen">
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 fade-in">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-bold uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-full border border-indigo-100">
                Curriculum Manager
              </span>
            </div>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">📚 Manage Topics</h1>
            <p className="text-slate-500 text-xs sm:text-sm mt-0.5">
              {topics.length} topics • {topics.reduce((s, t) => s + (t.subtopics?.length || 0), 0)} subtopics • Assign topics to subjects
            </p>
          </div>
          <button onClick={() => setShowAddTopic(!showAddTopic)} className="btn-primary text-xs sm:text-sm px-5 py-2.5 font-bold">
            {showAddTopic ? '✕ Cancel' : '➕ Add Topic'}
          </button>
        </div>

        {message.text && (
          <div className={`rounded-xl p-3.5 mb-5 text-xs font-bold fade-in flex items-center justify-between ${
            message.type === 'error'
              ? 'bg-rose-50 border border-rose-200 text-rose-700'
              : 'bg-emerald-50 border border-emerald-200 text-emerald-800'
          }`}>
            <span>{message.text}</span>
            <button onClick={() => setMessage({ text: '', type: '' })} className="ml-3">✕</button>
          </div>
        )}

        {/* Filter by Subject */}
        {subjects.length > 0 && (
          <div className="flex items-center gap-2 mb-5 overflow-x-auto pb-1">
            <button
              onClick={() => setSubjectFilter('All')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-all ${
                subjectFilter === 'All'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              All Topics ({topics.length})
            </button>
            {subjects.map(s => (
              <button
                key={s.id}
                onClick={() => setSubjectFilter(s.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-all ${
                  subjectFilter === s.id
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {s.icon || '📘'} {s.subject_name}
              </button>
            ))}
            <button
              onClick={() => setSubjectFilter('Unassigned')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-all ${
                subjectFilter === 'Unassigned'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              Unassigned ({topics.filter(t => !t.subject_id).length})
            </button>
          </div>
        )}

        {/* Add Topic Form */}
        {showAddTopic && (
          <div className="card mb-5 fade-in bg-white border border-slate-200 shadow-sm p-6 space-y-3">
            <h3 className="font-bold text-slate-900 text-base">Add New Topic & Assign to Subject</h3>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                className="input w-16 text-center text-xl"
                value={newTopicIcon}
                onChange={e => setNewTopicIcon(e.target.value)}
                maxLength={2}
              />
              <input
                className="input flex-1 text-xs sm:text-sm"
                placeholder="e.g. Physics, Data Structures, Economics..."
                value={newTopicName}
                onChange={e => setNewTopicName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleAddTopic()}
              />
              <select
                value={newTopicSubjectId}
                onChange={e => setNewTopicSubjectId(e.target.value)}
                className="input sm:w-64 text-xs sm:text-sm"
              >
                <option value="">Assign to Subject (optional)</option>
                {subjects.map(s => (
                  <option key={s.id} value={s.id}>
                    {s.courses?.course_code ? `[${s.courses.course_code}] ` : ''}{s.subject_name}
                  </option>
                ))}
              </select>
              <button onClick={handleAddTopic} className="btn-primary px-6 font-bold text-sm">
                Add
              </button>
            </div>
          </div>
        )}

        {loading ? (
          <div className="text-center py-20">
            <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mx-auto mb-3"></div>
            <p className="text-slate-400 text-xs">Loading curriculum topics...</p>
          </div>
        ) : (
          <div className="space-y-3 stagger">
            {filteredTopics.map(topic => (
              <div key={topic.id} className="card bg-white border border-slate-200 p-5 rounded-2xl shadow-xs">
                {/* Topic Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  {editingTopic?.id === topic.id ? (
                    <div className="flex flex-wrap gap-2 flex-1">
                      <input
                        className="input w-14 text-center text-xl py-1.5"
                        value={editingTopic.icon}
                        onChange={e => setEditingTopic({ ...editingTopic, icon: e.target.value })}
                      />
                      <input
                        className="input flex-1 min-w-[180px] text-xs sm:text-sm py-1.5"
                        value={editingTopic.topic_name}
                        onChange={e => setEditingTopic({ ...editingTopic, topic_name: e.target.value })}
                        onKeyDown={e => e.key === 'Enter' && handleUpdateTopic(topic.id)}
                      />
                      <select
                        value={editingTopic.subject_id || ''}
                        onChange={e => setEditingTopic({ ...editingTopic, subject_id: e.target.value || null })}
                        className="input sm:w-56 text-xs py-1.5"
                      >
                        <option value="">Unassigned Subject</option>
                        {subjects.map(s => (
                          <option key={s.id} value={s.id}>
                            {s.subject_name} {s.courses?.course_name ? `(${s.courses.course_name})` : ''}
                          </option>
                        ))}
                      </select>
                      <button onClick={() => handleUpdateTopic(topic.id)} className="btn-primary px-4 py-1.5 text-xs font-bold">
                        Save
                      </button>
                      <button onClick={() => setEditingTopic(null)} className="btn-secondary px-4 py-1.5 text-xs font-bold">
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <>
                      <button
                        onClick={() => setExpandedTopic(expandedTopic === topic.id ? null : topic.id)}
                        className="flex items-center gap-3 flex-1 text-left group"
                      >
                        <span className="text-2xl shrink-0 group-hover:scale-110 transition-transform">{topic.icon}</span>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-bold text-slate-900 text-base group-hover:text-indigo-600 transition-colors">
                              {topic.topic_name}
                            </h3>
                            {topic.subjects ? (
                              <span className="text-[11px] font-semibold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full border border-indigo-200">
                                📘 {topic.subjects.subject_name}
                                {topic.subjects.courses?.course_code ? ` • ${topic.subjects.courses.course_code}` : ''}
                              </span>
                            ) : (
                              <span className="text-[11px] font-semibold bg-amber-50 text-amber-700 px-2 py-0.5 rounded-full border border-amber-200">
                                Unassigned Subject
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-400 mt-0.5">
                            {topic.subtopics?.length || 0} subtopics configured
                          </p>
                        </div>
                        <span className={`text-slate-400 text-xs ml-2 transition-transform duration-200 ${expandedTopic === topic.id ? 'rotate-90 text-indigo-600' : ''}`}>
                          ▶
                        </span>
                      </button>

                      <div className="flex items-center gap-1.5 flex-wrap">
                        {/* Quick Subject Assignment Selector */}
                        {subjects.length > 0 && (
                          <select
                            value={topic.subject_id || ''}
                            onChange={e => handleAssignSubject(topic.id, e.target.value)}
                            className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 focus:outline-none focus:border-indigo-500 max-w-[165px] truncate"
                            title="Assign Topic to Subject"
                          >
                            <option value="">Assign Subject...</option>
                            {subjects.map(s => (
                              <option key={s.id} value={s.id}>
                                {s.subject_name}
                              </option>
                            ))}
                          </select>
                        )}
                        <button
                          onClick={() => setEditingTopic({
                            id: topic.id,
                            topic_name: topic.topic_name,
                            icon: topic.icon,
                            subject_id: topic.subject_id || '',
                          })}
                          className="text-xs px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-bold border border-indigo-200 transition-all"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => promptDeleteTopic(topic)}
                          className="text-xs px-3 py-1.5 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 font-bold border border-rose-200 transition-all"
                        >
                          Delete
                        </button>
                        <button
                          onClick={() => { setAddingSubtopicFor(topic.id); setExpandedTopic(topic.id) }}
                          className="text-xs px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 hover:bg-emerald-100 font-bold border border-emerald-200 transition-all"
                        >
                          + Subtopic
                        </button>
                      </div>
                    </>
                  )}
                </div>

                {/* Subtopics dropdown */}
                {expandedTopic === topic.id && (
                  <div className="mt-4 pt-3 border-t border-slate-100 pl-4 sm:pl-8 space-y-2 fade-in">
                    {addingSubtopicFor === topic.id && (
                      <div className="flex gap-2 mb-2">
                        <input
                          className="input flex-1 text-xs py-2"
                          placeholder="e.g. Binary Search Trees"
                          value={newSubtopicName}
                          onChange={e => setNewSubtopicName(e.target.value)}
                          onKeyDown={e => e.key === 'Enter' && handleAddSubtopic(topic.id)}
                          autoFocus
                        />
                        <button onClick={() => handleAddSubtopic(topic.id)} className="btn-primary text-xs px-4 font-bold">
                          Add
                        </button>
                        <button onClick={() => setAddingSubtopicFor(null)} className="btn-secondary text-xs px-4 font-bold">
                          Cancel
                        </button>
                      </div>
                    )}

                    {topic.subtopics?.length === 0 && (
                      <p className="text-slate-400 text-xs italic py-1">
                        No subtopics added yet. Click "+ Subtopic" to add one.
                      </p>
                    )}

                    {topic.subtopics?.map(sub => (
                      <div key={sub.id} className="flex items-center justify-between bg-slate-50 rounded-xl px-3.5 py-2.5 border border-slate-100">
                        {editingSubtopic?.id === sub.id ? (
                          <div className="flex gap-2 flex-1">
                            <input
                              className="input flex-1 text-xs py-1.5"
                              value={editingSubtopic.subtopic_name}
                              onChange={e => setEditingSubtopic({ ...editingSubtopic, subtopic_name: e.target.value })}
                              onKeyDown={e => e.key === 'Enter' && handleUpdateSubtopic(sub.id)}
                              autoFocus
                            />
                            <button onClick={() => handleUpdateSubtopic(sub.id)} className="btn-primary text-xs px-3 font-bold">
                              Save
                            </button>
                            <button onClick={() => setEditingSubtopic(null)} className="btn-secondary text-xs px-3 font-bold">
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <>
                            <span className="text-xs font-semibold text-slate-800">{sub.subtopic_name}</span>
                            <div className="flex gap-1">
                              <button
                                onClick={() => setEditingSubtopic({ id: sub.id, subtopic_name: sub.subtopic_name })}
                                className="text-[11px] px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-slate-900 font-bold"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => promptDeleteSubtopic(sub)}
                                className="text-[11px] px-2.5 py-1 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100 font-bold"
                              >
                                Del
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmModal
        isOpen={confirmState.isOpen}
        title={confirmState.title}
        message={confirmState.message}
        loading={deleting}
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState({ isOpen: false, title: '', message: '', onConfirm: null })}
      />
    </div>
  )
}

export default function AdminTopics() {
  return (
    <ProtectedRoute role="admin">
      <TopicsContent />
    </ProtectedRoute>
  )
}
