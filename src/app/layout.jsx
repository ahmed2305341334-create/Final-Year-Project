import './globals.css'
import { AuthProvider } from '@/context/AuthContext'
import ChatbotWrapper from '@/components/ChatbotWrapper'

export const metadata = {
  title: 'Adaptive Learning Companion | Online Courses, Practice Tests & Study Plans',
  description: 'Structured course quizzes, topic practice exams, teacher classrooms, and guided study roadmaps for university and high-school learners.',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          {children}
          <ChatbotWrapper />
        </AuthProvider>
      </body>
    </html>
  )
}
