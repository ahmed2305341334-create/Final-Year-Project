"use client"
import { useState, useEffect } from 'react'
import { useAuth } from '@/context/AuthContext'
import ProtectedRoute from '@/components/ProtectedRoute'
import Navbar from '@/components/Navbar'
import { getTopics, addSubtopic, updateSubtopic, deleteSubtopic } from '@/services/topicService'

function SubtopicsContent() {
  const [topics, setTopics] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedTopic, setSelectedTopic] = useState(null)
  const [newName, setNewName] = useState('')
  const [editId, setEditId] = useState(null)
  const [editName, setEditName] = useState('')

  useEffect(() => {
    loadTopics()
  }, [])

  async function loadTopics() {
    const data = await getTopics()
    setTopics(data)
    if (data.length > 0 && !selectedTopic) {
      setSelectedTopic(data[0])
    } else if (selectedTopic) {
      setSelectedTopic(data.find(t => t.id === selectedTopic.id) || data[0])
    }
    setLoading(false)
  }

  async function handleAdd(e) {
    e.preventDefault()
    if (!newName.trim() || !selectedTopic) return
    await addSubtopic(selectedTopic.id, newName.trim())
    setNewName('')
    loadTopics()
  }

  async function handleUpdate(subtopicId) {
    if (!editName.trim()) return
    await updateSubtopic(subtopicId, { subtopic_name: editName.trim() })
    setEditId(null)
    setEditName('')
    loadTopics()
  }

  async function handleDelete(subtopicId) {
    if (!confirm('Delete this subtopic?')) return
    await deleteSubtopic(subtopicId)
    loadTopics()
  }

  const subtopics = selectedTopic?.subtopics || []

  return (
    <div className="page-container min-h-screen">
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="mb-8 fade-in">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-full border border-indigo-100">
              Taxonomy Structure
            </span>
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">📑 Manage Subtopics</h1>
          <p className="text-slate-500 text-xs sm:text-sm mt-0.5">Add, rename and organize subtopic concepts under each subject category</p>
        </div>

        {/* Topic Tabs */}
        <div className="flex flex-wrap gap-2 mb-6 stagger">
          {topics.map(t => (
            <button key={t.id} onClick={() => setSelectedTopic(t)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                selectedTopic?.id === t.id
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
              }`}>
              {t.icon} {t.topic_name}
              <span className="ml-1.5 text-xs opacity-75">({(t.subtopics || []).length})</span>
            </button>
          ))}
        </div>

        {/* Add Form */}
        {selectedTopic && (
          <form onSubmit={handleAdd} className="flex gap-2.5 mb-6 fade-in">
            <input className="input flex-1 text-xs sm:text-sm" placeholder={`Add new subtopic under ${selectedTopic.topic_name}...`} value={newName} onChange={e => setNewName(e.target.value)} />
            <button type="submit" className="btn-primary px-6 font-bold text-xs sm:text-sm">+ Add Subtopic</button>
          </form>
        )}

        {/* Subtopics List */}
        <div className="card bg-white border border-slate-200 p-6 rounded-2xl shadow-xs">
          <h2 className="text-base font-bold text-slate-900 mb-4 pb-3 border-b border-slate-100 flex items-center gap-2">
            <span>{selectedTopic?.icon || '📚'}</span>
            <span>{selectedTopic ? `${selectedTopic.topic_name} Subtopics` : 'Select a topic'}</span>
          </h2>
          {loading ? (
            <div className="text-center py-10">
              <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mx-auto mb-2"></div>
              <p className="text-slate-400 text-xs">Loading subtopics...</p>
            </div>
          ) : subtopics.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-slate-400 text-xs">No subtopics yet for this subject. Use the form above to add one!</p>
            </div>
          ) : (
            <div className="space-y-2">
              {subtopics.map(sub => (
                <div key={sub.id} className="flex items-center justify-between bg-slate-50 rounded-xl px-4 py-3 hover:bg-slate-100/70 transition-colors border border-slate-100">
                  {editId === sub.id ? (
                    <div className="flex items-center gap-2 flex-1">
                      <input className="input text-xs py-1.5 flex-1" value={editName} onChange={e => setEditName(e.target.value)} autoFocus onKeyDown={e => e.key === 'Enter' && handleUpdate(sub.id)} />
                      <button onClick={() => handleUpdate(sub.id)} className="text-emerald-700 hover:text-emerald-800 text-xs font-bold px-2 py-1 bg-emerald-100 rounded">Save</button>
                      <button onClick={() => { setEditId(null); setEditName('') }} className="text-slate-500 hover:text-slate-700 text-xs px-2 py-1">Cancel</button>
                    </div>
                  ) : (
                    <>
                      <span className="text-xs sm:text-sm font-semibold text-slate-800">{sub.subtopic_name}</span>
                      <div className="flex gap-1.5">
                        <button onClick={() => { setEditId(sub.id); setEditName(sub.subtopic_name) }} className="text-xs px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 hover:text-slate-900 font-bold">Edit</button>
                        <button onClick={() => handleDelete(sub.id)} className="text-xs px-2.5 py-1 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100 font-bold">Delete</button>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default function SubtopicsPage() {
  return (
    <ProtectedRoute role="admin">
      <SubtopicsContent />
    </ProtectedRoute>
  )
}
