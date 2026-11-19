"use client"
import { useState, useEffect } from 'react'
import YouTubePlayer, { validateOptionalYouTubeUrl } from './YouTubePlayer'

/**
 * Reusable form for adding or editing a single learning step inside a Manual Course Roadmap.
 * Includes live YouTube URL validation and instant embedded video preview.
 */
export default function RoadmapStepForm({
  initialStep = null,
  stepNumber = 1,
  onSave,
  onCancel,
  saving = false,
  submitLabel = 'Save Step',
}) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [youtubeUrl, setYoutubeUrl] = useState('')
  const [error, setError] = useState('')
  const [showPreview, setShowPreview] = useState(false)

  useEffect(() => {
    if (initialStep) {
      setTitle(initialStep.title || '')
      setDescription(initialStep.description || '')
      setYoutubeUrl(initialStep.youtube_url || initialStep.youtubeUrl || '')
      setShowPreview(Boolean(initialStep.youtube_url || initialStep.youtubeUrl))
    } else {
      setTitle('')
      setDescription('')
      setYoutubeUrl('')
      setShowPreview(false)
    }
    setError('')
  }, [initialStep])

  const ytValidation = validateOptionalYouTubeUrl(youtubeUrl)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (!title.trim()) {
      setError('Step title is required.')
      return
    }
    if (!description.trim()) {
      setError('Step description is required.')
      return
    }
    if (!ytValidation.isValid) {
      setError(ytValidation.error)
      return
    }

    try {
      await onSave({
        title: title.trim(),
        description: description.trim(),
        youtube_url: ytValidation.cleanUrl,
      })
      if (!initialStep) {
        setTitle('')
        setDescription('')
        setYoutubeUrl('')
        setShowPreview(false)
      }
    } catch (err) {
      setError(err.message || 'Failed to save learning step.')
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-slate-50/90 border border-indigo-200/80 rounded-2xl p-4 sm:p-5 space-y-4 fade-in"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-7 h-7 rounded-lg bg-indigo-600 text-white text-xs font-extrabold flex items-center justify-center">
            {stepNumber}
          </span>
          <h4 className="text-sm font-extrabold text-slate-900">
            {initialStep ? `Edit Step #${stepNumber}` : `Add Learning Step #${stepNumber}`}
          </h4>
        </div>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="text-xs font-bold text-slate-400 hover:text-slate-700"
          >
            ✕ Cancel
          </button>
        )}
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-xl p-3 text-xs font-bold flex items-center justify-between">
          <span>⚠️ {error}</span>
          <button type="button" onClick={() => setError('')} className="ml-2">
            ✕
          </button>
        </div>
      )}

      <div>
        <label className="block text-xs font-bold text-slate-700 mb-1">
          Step Title *
        </label>
        <input
          type="text"
          className="input text-xs sm:text-sm bg-white"
          placeholder="e.g. Step 1: Introduction to HTML & Webpage Structure"
          value={title}
          onChange={e => setTitle(e.target.value)}
          required
        />
      </div>

      <div>
        <label className="block text-xs font-bold text-slate-700 mb-1">
          Step Description / Lesson Instructions *
        </label>
        <textarea
          className="input text-xs sm:text-sm min-h-[90px] bg-white"
          placeholder="Explain what students will learn in this step, key concepts to focus on, and any practice instructions..."
          value={description}
          onChange={e => setDescription(e.target.value)}
          required
        />
      </div>

      <div>
        <div className="flex items-center justify-between mb-1">
          <label className="block text-xs font-bold text-slate-700">
            YouTube Video URL <span className="text-slate-400 font-normal">(Optional — embeds inside student lesson)</span>
          </label>
          {youtubeUrl.trim() && (
            <span
              className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${
                ytValidation.isValid
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-rose-50 text-rose-700 border-rose-200'
              }`}
            >
              {ytValidation.isValid ? '✓ Valid YouTube URL' : '✕ Invalid URL Format'}
            </span>
          )}
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            className="input text-xs sm:text-sm bg-white flex-1"
            placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
            value={youtubeUrl}
            onChange={e => {
              setYoutubeUrl(e.target.value)
              if (!e.target.value.trim()) setShowPreview(false)
            }}
          />
          {youtubeUrl.trim() && ytValidation.isValid && (
            <button
              type="button"
              onClick={() => setShowPreview(!showPreview)}
              className="btn-secondary text-xs px-3.5 py-2 font-bold shrink-0"
            >
              {showPreview ? '🙈 Hide Preview' : '▶️ Preview Embed'}
            </button>
          )}
        </div>
        <p className="text-[11px] text-slate-400 mt-1">
          Supported: <code className="bg-white px-1 py-0.5 rounded border">youtube.com/watch?v=ID</code>,{' '}
          <code className="bg-white px-1 py-0.5 rounded border">youtu.be/ID</code>,{' '}
          <code className="bg-white px-1 py-0.5 rounded border">youtube.com/shorts/ID</code>, or{' '}
          <code className="bg-white px-1 py-0.5 rounded border">youtube.com/embed/ID</code>
        </p>
      </div>

      {/* Live Embedded Player Preview for Teacher */}
      {showPreview && youtubeUrl.trim() && ytValidation.isValid && (
        <div className="pt-2">
          <p className="text-xs font-bold text-slate-700 mb-2">
            🎬 Embedded Video Preview (as students will see it):
          </p>
          <YouTubePlayer url={youtubeUrl} title={title || 'Step preview video'} />
        </div>
      )}

      <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200/70">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className="btn-secondary text-xs px-4 py-2 font-bold"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={saving}
          className="btn-primary text-xs px-5 py-2.5 font-bold"
        >
          {saving ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  )
}
