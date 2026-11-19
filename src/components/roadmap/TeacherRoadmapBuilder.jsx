"use client"
import { useState, useEffect } from 'react'
import ConfirmModal from '@/components/ConfirmModal'
import RoadmapStepForm from './RoadmapStepForm'
import RoadmapStepList from './RoadmapStepList'
import {
  createCourseRoadmap,
  updateCourseRoadmap,
  addRoadmapStep,
  updateRoadmapStep,
  deleteRoadmapStep,
  reorderRoadmapSteps,
} from '@/services/courseRoadmapService'

/**
 * Complete Teacher Roadmap Builder Component.
 * Supports both creating a brand-new roadmap (with multiple ordered steps) and
 * editing an existing roadmap (metadata, adding/editing/deleting/reordering steps,
 * saving as Draft, and Publishing/Unpublishing with confirmation).
 */
export default function TeacherRoadmapBuilder({
  courses = [],
  teacherId,
  initialRoadmap = null,
  onSaved,
  onCancel,
}) {
  const isEditMode = Boolean(initialRoadmap?.id)

  const [courseId, setCourseId] = useState('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [isPublished, setIsPublished] = useState(false)
  const [steps, setSteps] = useState([])

  // UI state
  const [showAddStepForm, setShowAddStepForm] = useState(false)
  const [savingRoadmap, setSavingRoadmap] = useState(false)
  const [savingStep, setSavingStep] = useState(false)
  const [reordering, setReordering] = useState(false)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')

  // Confirmation modal state (for deleting a step or publishing roadmap)
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    confirmLabel: 'Confirm',
    variant: 'danger',
    onConfirm: null,
  })
  const [confirmLoading, setConfirmLoading] = useState(false)

  useEffect(() => {
    if (initialRoadmap) {
      setCourseId(initialRoadmap.course_id || '')
      setTitle(initialRoadmap.title || '')
      setDescription(initialRoadmap.description || '')
      setIsPublished(Boolean(initialRoadmap.is_published))
      setSteps(
        [...(initialRoadmap.roadmap_steps || [])].sort(
          (a, b) => (a.step_order || 0) - (b.step_order || 0)
        )
      )
      setShowAddStepForm(false)
    } else {
      setCourseId(courses[0]?.id || '')
      setTitle('')
      setDescription('')
      setIsPublished(false)
      setSteps([])
      setShowAddStepForm(true)
    }
    setError('')
  }, [initialRoadmap, courses])

  function notify(msg) {
    setToast(msg)
    setTimeout(() => setToast(''), 4000)
  }

  // ── Add Step Handler ──
  async function handleAddStep(stepData) {
    setError('')
    if (isEditMode) {
      setSavingStep(true)
      try {
        const createdStep = await addRoadmapStep({
          roadmapId: initialRoadmap.id,
          title: stepData.title,
          description: stepData.description,
          youtubeUrl: stepData.youtube_url,
          stepOrder: steps.length + 1,
        })
        setSteps(prev => [...prev, createdStep])
        setShowAddStepForm(false)
        notify('✅ Learning step added to roadmap!')
      } finally {
        setSavingStep(false)
      }
    } else {
      // Local draft step while creating a new roadmap
      setSteps(prev => [
        ...prev,
        {
          title: stepData.title,
          description: stepData.description,
          youtube_url: stepData.youtube_url,
          step_order: prev.length + 1,
        },
      ])
      notify(`✅ Step #${steps.length + 1} added to builder!`)
    }
  }

  // ── Update Step Handler ──
  async function handleUpdateStep(step, index, updatedFields) {
    setError('')
    if (isEditMode && step.id) {
      setSavingStep(true)
      try {
        const updated = await updateRoadmapStep(step.id, updatedFields)
        setSteps(prev => prev.map((s, i) => (i === index ? updated : s)))
        notify('✅ Step updated!')
      } finally {
        setSavingStep(false)
      }
    } else {
      setSteps(prev =>
        prev.map((s, i) =>
          i === index
            ? {
                ...s,
                ...updatedFields,
              }
            : s
        )
      )
      notify('✅ Step updated!')
    }
  }

  // ── Delete Step Handler (with confirmation) ──
  function promptDeleteStep(step, index) {
    setConfirmModal({
      isOpen: true,
      title: `Delete Step #${index + 1}: "${step.title}"?`,
      message:
        'Are you sure you want to delete this learning step? Subsequent steps will be automatically renumbered.',
      confirmLabel: 'Delete Step',
      variant: 'danger',
      onConfirm: async () => {
        setConfirmLoading(true)
        try {
          if (isEditMode && step.id) {
            await deleteRoadmapStep(step.id, initialRoadmap.id)
          }
          setSteps(prev =>
            prev
              .filter((_, i) => i !== index)
              .map((s, idx) => ({ ...s, step_order: idx + 1 }))
          )
          notify('✅ Step deleted and order updated.')
        } catch (err) {
          setError(err.message || 'Failed to delete step.')
        } finally {
          setConfirmLoading(false)
          setConfirmModal(prev => ({ ...prev, isOpen: false }))
        }
      },
    })
  }

  // ── Reorder Step Handler ──
  async function handleMoveStep(index, direction) {
    const targetIndex = index + direction
    if (targetIndex < 0 || targetIndex >= steps.length) return

    const reordered = [...steps]
    const [moved] = reordered.splice(index, 1)
    reordered.splice(targetIndex, 0, moved)
    const normalized = reordered.map((s, idx) => ({ ...s, step_order: idx + 1 }))
    setSteps(normalized)

    if (isEditMode && initialRoadmap?.id) {
      setReordering(true)
      try {
        const savedOrder = await reorderRoadmapSteps(initialRoadmap.id, normalized)
        if (savedOrder.length > 0) setSteps(savedOrder)
        notify('✅ Step order saved!')
      } catch (err) {
        setError(err.message || 'Failed to save step order.')
      } finally {
        setReordering(false)
      }
    }
  }

  // ── Save Roadmap (Draft or Published) ──
  async function executeSaveRoadmap(targetPublishedState) {
    setError('')
    if (!courseId) {
      setError('Please select a course.')
      return
    }
    if (!title.trim()) {
      setError('Please enter a roadmap title.')
      return
    }
    if (!description.trim()) {
      setError('Please enter a roadmap description.')
      return
    }
    if (targetPublishedState && steps.length === 0) {
      setError('Please add at least one learning step before publishing this roadmap.')
      return
    }

    setSavingRoadmap(true)
    try {
      let saved
      if (isEditMode) {
        saved = await updateCourseRoadmap(initialRoadmap.id, {
          course_id: courseId,
          title: title.trim(),
          description: description.trim(),
          is_published: targetPublishedState,
        })
      } else {
        saved = await createCourseRoadmap({
          courseId,
          teacherId,
          title: title.trim(),
          description: description.trim(),
          isPublished: targetPublishedState,
          steps,
        })
      }
      if (onSaved) onSaved(saved, targetPublishedState)
    } catch (err) {
      setError(err.message || 'Failed to save course roadmap.')
    } finally {
      setSavingRoadmap(false)
    }
  }

  function handlePublishClick() {
    if (!courseId || !title.trim() || !description.trim()) {
      setError('Please fill in Course, Roadmap Title, and Roadmap Description first.')
      return
    }
    if (steps.length === 0) {
      setError('Please add at least one learning step before publishing.')
      return
    }

    setConfirmModal({
      isOpen: true,
      title: 'Publish This Course Roadmap?',
      message: `Publishing "${title.trim()}" will make all ${steps.length} learning step${
        steps.length !== 1 ? 's' : ''
      } immediately visible to students in the Student Course Roadmaps portal.`,
      confirmLabel: '🚀 Publish Roadmap',
      variant: 'primary',
      onConfirm: async () => {
        setConfirmLoading(true)
        await executeSaveRoadmap(true)
        setConfirmLoading(false)
        setConfirmModal(prev => ({ ...prev, isOpen: false }))
      },
    })
  }

  return (
    <div className="card bg-white border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6 fade-in">
      {/* Builder Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-100">
              {isEditMode ? 'Edit Course Roadmap' : 'New Course Roadmap'}
            </span>
            <span
              className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                isPublished
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-slate-100 text-slate-600 border-slate-200'
              }`}
            >
              {isPublished ? '🟢 Published' : '⚪ Draft'}
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
            {isEditMode ? `✏️ ${initialRoadmap.title}` : '🧭 Create Manual Course Roadmap'}
          </h2>
        </div>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="btn-secondary text-xs px-4 py-2 font-bold self-start sm:self-center"
          >
            ← Back to My Roadmaps
          </button>
        )}
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-xl p-3.5 text-xs font-bold flex items-center justify-between fade-in">
          <span>⚠️ {error}</span>
          <button type="button" onClick={() => setError('')} className="ml-3">
            ✕
          </button>
        </div>
      )}

      {toast && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl p-3 text-xs font-bold flex items-center justify-between fade-in">
          <span>{toast}</span>
          <button type="button" onClick={() => setToast('')} className="ml-3">
            ✕
          </button>
        </div>
      )}

      {/* 1. Roadmap Metadata Form (Course, Title, Description) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5">
            Select Course *
          </label>
          <select
            value={courseId}
            onChange={e => setCourseId(e.target.value)}
            className="input text-xs sm:text-sm py-2.5 font-semibold"
            required
          >
            <option value="">-- Choose a Course --</option>
            {courses.map(course => (
              <option key={course.id} value={course.id}>
                {course.icon || '🎓'} {course.course_name}
                {course.course_code ? ` (${course.course_code})` : ''}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5">
            Roadmap Title *
          </label>
          <input
            type="text"
            className="input text-xs sm:text-sm py-2.5"
            placeholder="e.g. Complete Web Development Roadmap"
            value={title}
            onChange={e => setTitle(e.target.value)}
            required
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold text-slate-700 mb-1.5">
          Roadmap Description *
        </label>
        <textarea
          className="input text-xs sm:text-sm min-h-[85px]"
          placeholder="Describe the learning objectives, target outcomes, and how students should follow this roadmap..."
          value={description}
          onChange={e => setDescription(e.target.value)}
          required
        />
      </div>

      {/* 2. Ordered Learning Steps Section */}
      <div className="pt-4 border-t border-slate-100 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
              <span>📚</span> Ordered Learning Steps ({steps.length})
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Add lessons in sequence. Use ↑ and ↓ buttons to reorder steps at any time.
            </p>
          </div>
          {!showAddStepForm && (
            <button
              type="button"
              onClick={() => setShowAddStepForm(true)}
              className="btn-primary text-xs px-4 py-2 font-bold self-start sm:self-center"
            >
              ➕ Add Step
            </button>
          )}
        </div>

        {/* Existing Steps List */}
        <RoadmapStepList
          steps={steps}
          onUpdateStep={handleUpdateStep}
          onDeleteStep={promptDeleteStep}
          onMoveStep={handleMoveStep}
          reordering={reordering}
          savingStepId={savingStep}
        />

        {/* Add New Step Form */}
        {showAddStepForm ? (
          <RoadmapStepForm
            stepNumber={steps.length + 1}
            saving={savingStep}
            submitLabel={`➕ Add Step #${steps.length + 1}`}
            onCancel={steps.length > 0 ? () => setShowAddStepForm(false) : null}
            onSave={handleAddStep}
          />
        ) : (
          <button
            type="button"
            onClick={() => setShowAddStepForm(true)}
            className="w-full py-3 rounded-2xl border-2 border-dashed border-indigo-200 hover:border-indigo-400 bg-indigo-50/40 hover:bg-indigo-50 text-indigo-700 text-xs font-extrabold transition-all"
          >
            ➕ Add Another Learning Step (Step #{steps.length + 1})
          </button>
        )}
      </div>

      {/* 3. Footer Actions: Save Draft / Publish / Unpublish */}
      <div className="pt-5 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2 w-full sm:w-auto">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              disabled={savingRoadmap}
              className="btn-secondary text-xs sm:text-sm px-5 py-3 font-bold w-full sm:w-auto"
            >
              Cancel
            </button>
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-2.5 w-full sm:w-auto">
          <button
            type="button"
            disabled={savingRoadmap}
            onClick={() => executeSaveRoadmap(false)}
            className="btn-secondary text-xs sm:text-sm px-5 py-3 font-bold w-full sm:w-auto"
          >
            {savingRoadmap ? 'Saving...' : isPublished ? '📝 Unpublish & Save as Draft' : '📝 Save as Draft'}
          </button>

          {isPublished && (
            <button
              type="button"
              disabled={savingRoadmap}
              onClick={() => executeSaveRoadmap(true)}
              className="btn-primary text-xs sm:text-sm px-6 py-3 font-bold w-full sm:w-auto"
            >
              {savingRoadmap ? 'Updating...' : '✓ Save Changes (Keep Published)'}
            </button>
          )}

          {!isPublished && (
            <button
              type="button"
              disabled={savingRoadmap}
              onClick={handlePublishClick}
              className="btn-success text-xs sm:text-sm px-6 py-3 font-bold shadow-md shadow-emerald-600/20 w-full sm:w-auto"
            >
              🚀 Publish Roadmap
            </button>
          )}
        </div>
      </div>

      <ConfirmModal
        isOpen={confirmModal.isOpen}
        title={confirmModal.title}
        message={confirmModal.message}
        confirmLabel={confirmModal.confirmLabel}
        variant={confirmModal.variant}
        loading={confirmLoading}
        onConfirm={confirmModal.onConfirm}
        onCancel={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
      />
    </div>
  )
}
