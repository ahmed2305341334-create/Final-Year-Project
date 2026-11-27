"use client"
import { useState, useEffect } from 'react'
import YouTubePlayer, { validateOptionalYouTubeUrl } from './YouTubePlayer'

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
      className="bg-slate-50 border border-slate-200 rounded-lg p-4 sm:p-5 space-y-4"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-6 h-6 rounded bg-slate-800 text-white text-xs font-bold flex items-center justify-center">
            {stepNumber}
          </span>
          <h4 className="text-sm font-bold text-slate-900">
            {initialStep ? `Edit Lesson ${stepNumber}` : `Add Lesson ${stepNumber}`}
          </h4>
        </div>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="text-xs font-medium text-slate-500 hover:text-slate-800"
          >
            Cancel
          </button>
        )}
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-md p-3 text-xs font-medium flex items-center justify-between">
          <span>{error}</span>
          <button type="button" onClick={() => setError('')} className="ml-2 font-bold">
            Close
          </button>
        </div>
      )}

      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1">
          Lesson Title (Required)
        </label>
        <input
          type="text"
          className="input text-sm bg-white"
          placeholder="e.g. Lesson 1: Introduction to HTML and Document Structure"
          value={title}
          onChange={e => setTitle(e.target.value)}
          required
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1">
          Lesson Notes and Instructions (Required)
        </label>
        <textarea
          className="input text-sm min-h-[90px] bg-white"
          placeholder="Write the lesson summary, reading notes, and exercises for this step..."
          value={description}
          onChange={e => setDescription(e.target.value)}
          required
        />
      </div>

      <div>
        <div className="flex items-center justify-between mb-1">
          <label className="block text-xs font-semibold text-slate-700">
            YouTube Video URL (Optional, plays inside lesson page)
          </label>
          {youtubeUrl.trim() && (
            <span
              className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${
                ytValidation.isValid
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-red-50 text-red-800 border-red-200'
              }`}
            >
              {ytValidation.isValid ? 'Valid YouTube URL' : 'Invalid URL format'}
            </span>
          )}
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            className="input text-sm bg-white flex-1"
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
              className="btn-secondary text-xs px-3.5 py-2 shrink-0"
            >
              {showPreview ? 'Hide Preview' : 'Preview Video'}
            </button>
          )}
        </div>
        <p className="text-[11px] text-slate-500 mt-1">
          Supported formats: youtube.com/watch?v=ID, youtu.be/ID, youtube.com/shorts/ID, youtube.com/embed/ID
        </p>
      </div>

      {showPreview && youtubeUrl.trim() && ytValidation.isValid && (
        <div className="pt-2">
          <p className="text-xs font-semibold text-slate-700 mb-2">
            Embedded Video Preview:
          </p>
          <YouTubePlayer url={youtubeUrl} title={title || 'Lesson preview video'} />
        </div>
      )}

      <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className="btn-secondary text-xs px-4 py-2"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={saving}
          className="btn-primary text-xs px-5 py-2"
        >
          {saving ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  )
}
