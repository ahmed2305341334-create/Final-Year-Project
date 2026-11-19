"use client"
import { useState } from 'react'

/**
 * Extracts a validated 11-character YouTube Video ID from supported YouTube URL formats:
 * 1. https://www.youtube.com/watch?v=VIDEO_ID
 * 2. https://youtu.be/VIDEO_ID
 * 3. https://www.youtube.com/shorts/VIDEO_ID
 * 4. https://www.youtube.com/embed/VIDEO_ID (and youtube-nocookie.com/embed/VIDEO_ID)
 *
 * Returns null if the URL is empty, malformed, not a YouTube domain, or contains HTML/iframe tags.
 */
export function extractYouTubeVideoId(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null

  const trimmed = rawUrl.trim()
  if (!trimmed) return null

  // Reject raw HTML, script, or iframe strings, or whitespace inside URL
  if (
    trimmed.includes('<') ||
    trimmed.includes('>') ||
    /\s/.test(trimmed) ||
    trimmed.toLowerCase().includes('<iframe') ||
    trimmed.toLowerCase().startsWith('javascript:')
  ) {
    return null
  }

  // Support both full https:// URLs and schemeless youtube.com / youtu.be URLs
  let normalizedUrl = trimmed
  if (/^(www\.|m\.)?(youtube\.com|youtu\.be|youtube-nocookie\.com)\//i.test(trimmed)) {
    normalizedUrl = `https://${trimmed}`
  }

  let parsed
  try {
    parsed = new URL(normalizedUrl)
  } catch {
    return null
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null
  }

  const host = parsed.hostname.toLowerCase().replace(/^www\./, '').replace(/^m\./, '')
  let candidateId = null

  if (host === 'youtu.be') {
    // Format: https://youtu.be/VIDEO_ID
    const segments = parsed.pathname.split('/').filter(Boolean)
    if (segments.length === 1) {
      candidateId = segments[0]
    }
  } else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    const pathname = parsed.pathname.replace(/\/+$/, '')
    const segments = pathname.split('/').filter(Boolean)

    if (pathname === '/watch') {
      // Format: https://www.youtube.com/watch?v=VIDEO_ID
      candidateId = parsed.searchParams.get('v')
    } else if (segments.length === 2 && segments[0] === 'shorts') {
      // Format: https://www.youtube.com/shorts/VIDEO_ID
      candidateId = segments[1]
    } else if (segments.length === 2 && segments[0] === 'embed') {
      // Format: https://www.youtube.com/embed/VIDEO_ID
      candidateId = segments[1]
    }
  } else {
    return null
  }

  // Strictly validate standard 11-character YouTube video ID
  if (!candidateId || !/^[a-zA-Z0-9_-]{11}$/.test(candidateId)) {
    return null
  }

  return candidateId
}

/**
 * Generates the privacy-enhanced YouTube embed URL from a valid YouTube URL or returns null.
 */
export function getYouTubeEmbedUrl(rawUrl) {
  const videoId = extractYouTubeVideoId(rawUrl)
  if (!videoId) return null
  return `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&modestbranding=1`
}

/**
 * Validates an optional YouTube URL.
 * Empty/null URLs are valid because videos are optional on roadmap steps.
 * Non-empty URLs must yield a valid 11-character YouTube video ID.
 */
export function validateOptionalYouTubeUrl(url) {
  if (!url || !String(url).trim()) {
    return { isValid: true, videoId: null, cleanUrl: null, error: null }
  }
  const trimmed = String(url).trim()
  const videoId = extractYouTubeVideoId(trimmed)
  if (!videoId) {
    return {
      isValid: false,
      videoId: null,
      cleanUrl: null,
      error:
        'Invalid YouTube URL. Supported formats: youtube.com/watch?v=ID, youtu.be/ID, youtube.com/shorts/ID, or youtube.com/embed/ID.',
    }
  }
  const normalizedCleanUrl = /^(https?:)?\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
  return {
    isValid: true,
    videoId,
    cleanUrl: normalizedCleanUrl,
    error: null,
  }
}

/**
 * Reusable embedded YouTube video player component.
 * Plays YouTube videos directly inside the website using youtube-nocookie.com/embed/VIDEO_ID.
 * Never redirects the student away from the website.
 */
export default function YouTubePlayer({
  url,
  title = 'Roadmap lesson video',
  showEmptyMessage = false,
  className = '',
}) {
  const [iframeLoaded, setIframeLoaded] = useState(false)
  const [iframeError, setIframeError] = useState(false)

  // If no URL is provided, render nothing (or optional empty state if requested)
  if (!url || !String(url).trim()) {
    if (!showEmptyMessage) return null
    return (
      <div className="rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-xs text-slate-500">
        📄 Text lesson only — no video attached to this step.
      </div>
    )
  }

  const videoId = extractYouTubeVideoId(url)

  // Friendly error message if the stored or previewed URL is invalid
  if (!videoId) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50/80 p-4 text-xs text-rose-800 flex items-start gap-3">
        <span className="text-lg shrink-0">⚠️</span>
        <div>
          <p className="font-bold text-rose-900">Invalid YouTube Video URL</p>
          <p className="mt-0.5 text-rose-700 leading-relaxed">
            This video cannot be loaded because the YouTube link format is not recognized. Please use a standard{' '}
            <code className="bg-white/80 px-1.5 py-0.5 rounded border border-rose-200">youtube.com/watch?v=...</code> or{' '}
            <code className="bg-white/80 px-1.5 py-0.5 rounded border border-rose-200">youtu.be/...</code> URL.
          </p>
        </div>
      </div>
    )
  }

  // Safely construct privacy-enhanced embed URL strictly from the validated 11-char videoId (no autoplay)
  const embedUrl = `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&modestbranding=1`

  return (
    <div className={`w-full ${className}`}>
      <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-slate-900 border border-slate-200 shadow-sm">
        {!iframeLoaded && !iframeError && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900 text-slate-300 text-xs gap-2 z-10 pointer-events-none">
            <div className="w-8 h-8 border-3 border-indigo-400/30 border-t-indigo-400 rounded-full animate-spin" />
            <span>Loading embedded video player...</span>
          </div>
        )}

        {iframeError ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900 text-slate-200 p-6 text-center">
            <span className="text-3xl mb-2">🎬</span>
            <p className="text-sm font-bold text-white">Video Embedding Unavailable</p>
            <p className="text-xs text-slate-400 mt-1 max-w-md">
              The owner of this YouTube video has disabled playback inside embedded players, or your network blocked the video stream.
            </p>
          </div>
        ) : (
          <iframe
            src={embedUrl}
            title={title || 'Roadmap lesson video'}
            onLoad={() => setIframeLoaded(true)}
            onError={() => setIframeError(true)}
            className="w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        )}
      </div>
      <div className="flex items-center justify-between mt-2 px-1 text-[11px] text-slate-500">
        <span className="flex items-center gap-1.5 font-medium">
          <span className="inline-block w-2 h-2 rounded-full bg-emerald-500" />
          Embedded Lesson Video (Plays directly on this page)
        </span>
        <span className="text-slate-400">
          Note: If playback shows unavailable, embedding may be restricted by the video owner.
        </span>
      </div>
    </div>
  )
}
