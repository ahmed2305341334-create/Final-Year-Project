"use client"
import { useState, useRef, useEffect } from 'react'
import { useAuth } from '@/context/AuthContext'

const CHATBOT_API_KEY = process.env.NEXT_PUBLIC_GEMINI_CHATBOT_KEY
const CHATBOT_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent"

function getSystemPrompt(role, name) {
  return `You are "Platform Support Assistant", a helpful academic platform assistant. Your job is to help users navigate the learning portal and answer questions about how to use its tools.

Current user: ${name} (Role: ${role})

## Platform Overview
This is an academic learning platform with 3 roles: Student, Teacher, and Admin.

## Student Features (role: student)
- Overview (/student/dashboard): Summary of completed quizzes, average scores, and enrolled classes
- Course Quizzes (/student/courses): Select a course, subject, topic, and difficulty to take verified course exams
- Topic Practice (/student/practice): Self-practice mode with 20 timed multiple-choice questions and topic diagnostics
- Notes to Quiz (/student/notes-quiz): Upload lecture PDFs or paste study notes to generate practice questions
- Classrooms (/student/classes): Join teacher classrooms using a 6-character class code and password
- Course Roadmaps (/student/course-roadmaps): Follow step-by-step teacher course roadmaps with embedded video lessons
- Study Plans (/student/roadmaps): Generate study plans targeting weak areas from quiz results
- History (/student/quiz-history): Review past quiz attempts and answer explanations

## Teacher Features (role: teacher)
- Overview (/teacher/dashboard): Summary of active classes, students, and question bank items
- Classrooms (/teacher/classes): Create classes, share join codes, assign quizzes, and review student results
- Question Bank (/teacher/questions): Manage manual multiple-choice questions by course, subject, and topic
- Course Roadmaps (/teacher/roadmaps): Build ordered course lessons with embedded YouTube tutorials

## Admin Features (role: admin)
- Overview (/admin/dashboard): Platform summary metrics
- Courses & Subjects (/admin/courses): Manage academic courses and subjects
- Topics (/admin/topics): Manage topics and subtopics
- Question Bank (/admin/questions): Review and manage all instructor questions
- Users (/admin/users): Manage student, teacher, and admin accounts

## Rules for Responses:
1. Keep answers concise and practical (2-4 sentences unless detail is requested).
2. Provide clear step-by-step navigation instructions when asked how to do something.
3. Do not use emojis or markdown formatting symbols. Use plain text only.`
}

export default function Chatbot() {
  const { user, profile } = useAuth()
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [hasNewMessage, setHasNewMessage] = useState(false)
  const messagesEndRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages])

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus()
    }
  }, [isOpen])

  useEffect(() => {
    if (isOpen && messages.length === 0 && profile) {
      const name = profile.name || user?.email?.split('@')[0] || 'there'
      setMessages([{
        role: 'assistant',
        content: `Hello ${name}. I can help you navigate courses, practice quizzes, classrooms, and study roadmaps. What do you need help with?`
      }])
    }
  }, [isOpen, profile])

  async function sendMessage(e) {
    e.preventDefault()
    const text = input.trim()
    if (!text || loading) return

    const userMsg = { role: 'user', content: text }
    setMessages(prev => [...prev, userMsg])
    setInput('')
    setLoading(true)

    try {
      const role = profile?.role || 'student'
      const name = profile?.name || user?.email?.split('@')[0] || 'User'
      const systemPrompt = getSystemPrompt(role, name)

      const recentMessages = [...messages.slice(-10), userMsg]
      const conversationText = recentMessages
        .map(m => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
        .join('\n')

      const prompt = `${systemPrompt}\n\n## Conversation:\n${conversationText}\n\nAssistant:`

      const res = await fetch(`${CHATBOT_URL}?key=${CHATBOT_API_KEY}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.5,
            maxOutputTokens: 500,
          },
        }),
      })

      if (!res.ok) {
        throw new Error(`API Error: ${res.status}`)
      }

      const data = await res.json()
      const reply = data.candidates?.[0]?.content?.parts?.[0]?.text || "Sorry, I could not process that request. Please try again."

      setMessages(prev => [...prev, { role: 'assistant', content: reply.trim() }])
    } catch (err) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: "Support assistant is temporarily unavailable. Please try again shortly."
      }])
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      {!isOpen && (
        <button
          type="button"
          onClick={() => { setIsOpen(true); setHasNewMessage(false) }}
          className="chatbot-fab"
          aria-label="Open portal feedback and AI help assistant"
          id="chatbot-toggle"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
            <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-3 9H7V9h10v2zm-4 3H7v-2h6v2zm4-6H7V6h10v2z" />
          </svg>
          <span>Academic Support & Help</span>
          {hasNewMessage && <span className="chatbot-fab-badge" />}
        </button>
      )}

      {isOpen && (
        <div className="chatbot-window" role="dialog" aria-label="Platform Help Assistant">
          <div className="chatbot-header">
            <div className="chatbot-header-info">
              <div className="chatbot-avatar">
                <span>AL</span>
              </div>
              <div>
                <h3 className="chatbot-title">Platform Help</h3>
                <span className="chatbot-status">
                  <span className="chatbot-status-dot" />
                  Support Assistant
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="chatbot-close"
              aria-label="Close help assistant"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>

          <div className="chatbot-messages">
            {messages.map((msg, i) => (
              <div key={i} className={`chatbot-msg ${msg.role === 'user' ? 'chatbot-msg-user' : 'chatbot-msg-bot'}`}>
                {msg.role === 'assistant' && (
                  <div className="chatbot-msg-avatar">AL</div>
                )}
                <div className={`chatbot-msg-bubble ${msg.role === 'user' ? 'chatbot-bubble-user' : 'chatbot-bubble-bot'}`}>
                  {msg.content}
                </div>
              </div>
            ))}
            {loading && (
              <div className="chatbot-msg chatbot-msg-bot">
                <div className="chatbot-msg-avatar">AL</div>
                <div className="chatbot-bubble-bot chatbot-typing">
                  <span className="chatbot-dot" />
                  <span className="chatbot-dot" />
                  <span className="chatbot-dot" />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {messages.length <= 1 && (
            <div className="chatbot-quick-actions">
              {[
                (!profile || profile.role === 'student') ? 'How do I take a practice quiz?' : null,
                (!profile || profile.role === 'student') ? 'How do I use the RAG Study Hub?' : null,
                profile?.role === 'teacher' ? 'How do I create a class quiz?' : null,
                profile?.role === 'teacher' ? 'How do I add manual questions?' : null,
                profile?.role === 'admin' ? 'How do I manage courses and topics?' : null,
                'What features are available?',
              ].filter(Boolean).map((q, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    setInput(q)
                    setTimeout(() => {
                      const form = document.getElementById('chatbot-form')
                      if (form) form.requestSubmit()
                    }, 50)
                  }}
                  className="chatbot-quick-btn"
                >
                  {q}
                </button>
              ))}
            </div>
          )}

          <form id="chatbot-form" onSubmit={sendMessage} className="chatbot-input-area">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="Ask a question about the platform..."
              className="chatbot-input"
              disabled={loading}
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="chatbot-send"
              aria-label="Send message"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="22" y1="2" x2="11" y2="13" />
                <polygon points="22 2 15 22 11 13 2 9 22 2" />
              </svg>
            </button>
          </form>
        </div>
      )}
    </>
  )
}
