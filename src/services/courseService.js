import { supabase } from '../lib/supabase'

// ══════════════════════════════════════════════════════════════════
// 1. COURSES CRUD
// ══════════════════════════════════════════════════════════════════

/**
 * Fetch all courses with their nested subjects, topics, and subtopics.
 */
export async function getCoursesWithHierarchy() {
  const { data, error } = await supabase
    .from('courses')
    .select(`
      *,
      subjects (
        *,
        topics (
          *,
          subtopics (*)
        )
      )
    `)
    .order('course_name', { ascending: true })

  if (error) {
    console.error('getCoursesWithHierarchy:', error.message)
    return []
  }
  return data || []
}

/**
 * Fetch flat list of courses.
 */
export async function getCourses() {
  const { data, error } = await supabase
    .from('courses')
    .select('*, subjects(count)')
    .order('course_name', { ascending: true })

  if (error) {
    console.error('getCourses:', error.message)
    return []
  }
  return data || []
}

/**
 * Create a new course.
 */
export async function createCourse({ courseName, courseCode = '', description = '', icon = '🎓', isActive = true }) {
  const { data: { session } } = await supabase.auth.getSession()
  const { data, error } = await supabase
    .from('courses')
    .insert({
      course_name: courseName.trim(),
      course_code: courseCode.trim() ? courseCode.trim().toUpperCase() : null,
      description: description.trim(),
      icon: icon || '🎓',
      is_active: isActive,
      created_by: session?.user?.id || null,
    })
    .select()
    .single()

  if (error) {
    console.error('createCourse:', error.message)
    throw new Error(error.message)
  }
  return data
}

/**
 * Update an existing course.
 */
export async function updateCourse(courseId, updates) {
  const payload = {}
  if (updates.course_name !== undefined) payload.course_name = updates.course_name.trim()
  if (updates.course_code !== undefined) payload.course_code = updates.course_code?.trim() ? updates.course_code.trim().toUpperCase() : null
  if (updates.description !== undefined) payload.description = updates.description.trim()
  if (updates.icon !== undefined) payload.icon = updates.icon
  if (updates.is_active !== undefined) payload.is_active = updates.is_active

  const { data, error } = await supabase
    .from('courses')
    .update(payload)
    .eq('id', courseId)
    .select()
    .single()

  if (error) {
    console.error('updateCourse:', error.message)
    throw new Error(error.message)
  }
  return data
}

/**
 * Delete a course.
 */
export async function deleteCourse(courseId) {
  const { error } = await supabase
    .from('courses')
    .delete()
    .eq('id', courseId)

  if (error) {
    console.error('deleteCourse:', error.message)
    throw new Error(error.message)
  }
  return true
}

// ══════════════════════════════════════════════════════════════════
// 2. SUBJECTS CRUD & COURSE ASSIGNMENT
// ══════════════════════════════════════════════════════════════════

/**
 * Fetch all subjects with their parent course and nested topics.
 */
export async function getSubjects(courseId = null) {
  let query = supabase
    .from('subjects')
    .select(`
      *,
      courses (id, course_name, course_code, icon),
      topics (id, topic_name, icon, subject_id, subtopics(*))
    `)
    .order('subject_name', { ascending: true })

  if (courseId) {
    query = query.eq('course_id', courseId)
  }

  const { data, error } = await query
  if (error) {
    console.error('getSubjects:', error.message)
    return []
  }
  return data || []
}

/**
 * Create a new subject assigned to a course.
 */
export async function createSubject({ courseId, subjectName, subjectCode = '', description = '', icon = '📘' }) {
  const { data: { session } } = await supabase.auth.getSession()
  const { data, error } = await supabase
    .from('subjects')
    .insert({
      course_id: courseId,
      subject_name: subjectName.trim(),
      subject_code: subjectCode.trim().toUpperCase(),
      description: description.trim(),
      icon: icon || '📘',
      created_by: session?.user?.id || null,
    })
    .select('*, courses(id, course_name, course_code, icon)')
    .single()

  if (error) {
    console.error('createSubject:', error.message)
    throw new Error(error.message)
  }
  return data
}

/**
 * Update a subject (including re-assigning to another course via course_id).
 */
export async function updateSubject(subjectId, updates) {
  const payload = {}
  if (updates.course_id !== undefined) payload.course_id = updates.course_id
  if (updates.subject_name !== undefined) payload.subject_name = updates.subject_name.trim()
  if (updates.subject_code !== undefined) payload.subject_code = updates.subject_code.trim().toUpperCase()
  if (updates.description !== undefined) payload.description = updates.description.trim()
  if (updates.icon !== undefined) payload.icon = updates.icon

  const { data, error } = await supabase
    .from('subjects')
    .update(payload)
    .eq('id', subjectId)
    .select('*, courses(id, course_name, course_code, icon)')
    .single()

  if (error) {
    console.error('updateSubject:', error.message)
    throw new Error(error.message)
  }
  return data
}

/**
 * Assign a subject to a course.
 */
export async function assignSubjectToCourse(subjectId, courseId) {
  return updateSubject(subjectId, { course_id: courseId })
}

/**
 * Delete a subject.
 */
export async function deleteSubject(subjectId) {
  const { error } = await supabase
    .from('subjects')
    .delete()
    .eq('id', subjectId)

  if (error) {
    console.error('deleteSubject:', error.message)
    throw new Error(error.message)
  }
  return true
}

