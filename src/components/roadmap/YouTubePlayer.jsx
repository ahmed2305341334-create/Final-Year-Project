"use client"
import { useState } from 'react'

export function extractYouTubeVideoId(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null

  const trimmed = rawUrl.trim()
  if (!trimmed) return null

  if (
    trimmed.includes('<') ||
    trimmed.includes('>') ||
    /\s/.test(trimmed) ||
    trimmed.toLowerCase().includes('<iframe') ||
    trimmed.toLowerCase().startsWith('javascript:')
  ) {
    return null
  }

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
    const segments = parsed.pathname.split('/').filter(Boolean)
    if (segments.length === 1) {
      candidateId = segments[0]
    }
  } else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    const pathname = parsed.pathname.replace(/\/+$/, '')
    const segments = pathname.split('/').filter(Boolean)

    if (pathname === '/watch') {
      candidateId = parsed.searchParams.get('v')
    } else if (segments.length === 2 && segments[0] === 'shorts') {
      candidateId = segments[1]
    } else if (segments.length === 2 && segments[0] === 'embed') {
      candidateId = segments[1]
    }
  } else {
    return null
  }

  if (!candidateId || !/^[a-zA-Z0-9_-]{11}$/.test(candidateId)) {
    return null
  }

  return candidateId
}

export function getYouTubeEmbedUrl(rawUrl) {
  const videoId = extractYouTubeVideoId(rawUrl)
  if (!videoId) return null
  return `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&modestbranding=1`
}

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

export default function YouTubePlayer({
  url,
  title = 'Roadmap lesson video',
  showEmptyMessage = false,
  className = '',
}) {
  const [iframeLoaded, setIframeLoaded] = useState(false)
  const [iframeError, setIframeError] = useState(false)

  if (!url || !String(url).trim()) {
    if (!showEmptyMessage) return null
    return (
      <div className="rounded-md border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
        Text lesson only. No video is attached to this step.
      </div>
    )
  }

  const videoId = extractYouTubeVideoId(url)

  if (!videoId) {
    return (
      <div className="rounded-md border border-red-200 bg-red-50 p-4 text-xs text-red-800">
        <p className="font-bold text-red-900">Invalid YouTube Video URL</p>
        <p className="mt-1 text-red-700 leading-relaxed">
          This video cannot be loaded because the link format is not recognized. Use a standard youtube.com/watch?v=... or youtu.be/... link.
        </p>
      </div>
    )
  }

  const embedUrl = `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&modestbranding=1`

  return (
    <div className={`w-full ${className}`}>
      <div className="relative w-full aspect-video rounded-lg overflow-hidden bg-slate-900 border border-slate-200">
        {!iframeLoaded && !iframeError && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900 text-slate-300 text-xs gap-2 z-10 pointer-events-none">
            <div className="w-7 h-7 border-2 border-slate-600 border-t-white rounded-full animate-spin" />
            <span>Loading video player...</span>
          </div>
        )}

        {iframeError ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900 text-slate-200 p-6 text-center">
            <p className="text-sm font-bold text-white">Video Embedding Unavailable</p>
            <p className="text-xs text-slate-400 mt-1 max-w-md">
              The owner of this YouTube video has restricted playback inside embedded players.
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
      <div className="flex items-center justify-between mt-1.5 px-1 text-[11px] text-slate-500">
        <span>Embedded video player</span>
        <span>Plays directly inside this lesson</span>
      </div>
    </div>
  )
}
