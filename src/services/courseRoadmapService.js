import { supabase } from '../lib/supabase'
import { validateOptionalYouTubeUrl } from '../components/roadmap/YouTubePlayer'

// ══════════════════════════════════════════════════════════════════════════
// SYSTEM B: TEACHER-CREATED MANUAL COURSE ROADMAP SERVICE
// (Strictly separate from `roadmapService.js` which manages AI Roadmaps)
// ══════════════════════════════════════════════════════════════════════════

/**
 * Calculate completion percentage:
 * Progress Percentage = (Completed Steps / Total Steps) * 100
 */
export function getRoadmapCompletionPercentage(totalSteps, completedSteps) {
  const total = Number(totalSteps) || 0
  const completed = Number(completedSteps) || 0
  if (total <= 0) return 0
  return Math.min(100, Math.max(0, Math.round((completed / total) * 100)))
}

function formatSupabaseError(error) {
  const msg = error?.message || 'Database request failed.'
  if (msg.includes('course_roadmaps') && msg.includes('schema cache')) {
    return 'Database tables for Manual Course Roadmaps are not created yet. Please run "supabase_manual_roadmap_schema.sql" in your Supabase Dashboard → SQL Editor.'
  }
  return msg
}

// ══════════════════════════════════════════════════════════════════════════
// 1. TEACHER ROADMAP FUNCTIONS
// ══════════════════════════════════════════════════════════════════════════

/**
 * Fetch all manual course roadmaps created by a specific teacher,
 * including the linked course details and ordered learning steps.
 */
export async function getTeacherRoadmaps(teacherId) {
  if (!teacherId) return []

  const { data, error } = await supabase
    .from('course_roadmaps')
    .select(`
      *,
      courses:course_id (
        id,
        course_name,
        course_code,
        description,
        icon,
        is_active
      ),
      roadmap_steps (*)
    `)
    .eq('teacher_id', teacherId)
    .order('created_at', { ascending: false })

  if (error) {
    console.error('getTeacherRoadmaps:', error.message)
    throw new Error(formatSupabaseError(error))
  }

  return (data || []).map(roadmap => ({
    ...roadmap,
    roadmap_steps: [...(roadmap.roadmap_steps || [])].sort(
      (a, b) => (a.step_order || 0) - (b.step_order || 0)
    ),
  }))
}

/**
 * Create a new manual course roadmap (and optional initial steps).
 */
export async function createCourseRoadmap({
  courseId,
  teacherId,
  title,
  description = '',
  isPublished = false,
  steps = [],
}) {
  if (!courseId) throw new Error('Please select a course.')
  if (!title || !title.trim()) throw new Error('Roadmap title is required.')
  if (!description || !description.trim()) throw new Error('Roadmap description is required.')

  // Validate all initial steps before inserting
  for (let i = 0; i < steps.length; i++) {
    const step = steps[i]
    if (!step.title || !step.title.trim()) {
      throw new Error(`Step ${i + 1}: Step title is required.`)
    }
    if (!step.description || !step.description.trim()) {
      throw new Error(`Step ${i + 1}: Step description is required.`)
    }
    const ytCheck = validateOptionalYouTubeUrl(step.youtube_url ?? step.youtubeUrl)
    if (!ytCheck.isValid) {
      throw new Error(`Step ${i + 1}: ${ytCheck.error}`)
    }
  }

  let resolvedTeacherId = teacherId
  if (!resolvedTeacherId) {
    const { data: { session } } = await supabase.auth.getSession()
    resolvedTeacherId = session?.user?.id
  }
  if (!resolvedTeacherId) {
    throw new Error('Authentication required to create a roadmap.')
  }

  const { data: roadmap, error } = await supabase
    .from('course_roadmaps')
    .insert({
      course_id: courseId,
      teacher_id: resolvedTeacherId,
      title: title.trim(),
      description: description.trim(),
      is_published: Boolean(isPublished),
    })
    .select(`
      *,
      courses:course_id (id, course_name, course_code, icon)
    `)
    .single()

  if (error) {
    console.error('createCourseRoadmap:', error.message)
    throw new Error(error.message)
  }

  // Insert steps if provided
  let insertedSteps = []
  if (steps.length > 0) {
    const stepPayloads = steps.map((s, idx) => {
      const ytCheck = validateOptionalYouTubeUrl(s.youtube_url ?? s.youtubeUrl)
      return {
        roadmap_id: roadmap.id,
        title: s.title.trim(),
        description: s.description.trim(),
        youtube_url: ytCheck.cleanUrl,
        step_order: idx + 1,
      }
    })

    const { data: sData, error: sErr } = await supabase
      .from('roadmap_steps')
      .insert(stepPayloads)
      .select()

    if (sErr) {
      console.error('createCourseRoadmap steps:', sErr.message)
      throw new Error(sErr.message)
    }
    insertedSteps = (sData || []).sort((a, b) => a.step_order - b.step_order)
  }

  return {
    ...roadmap,
    roadmap_steps: insertedSteps,
  }
}

/**
 * Update a manual course roadmap's metadata (course, title, description, is_published).
 */
export async function updateCourseRoadmap(roadmapId, updates = {}) {
  if (!roadmapId) throw new Error('Roadmap ID is required.')

  const payload = {}
  if (updates.course_id !== undefined || updates.courseId !== undefined) {
    payload.course_id = updates.course_id ?? updates.courseId
    if (!payload.course_id) throw new Error('Please select a course.')
  }
  if (updates.title !== undefined) {
    if (!updates.title.trim()) throw new Error('Roadmap title is required.')
    payload.title = updates.title.trim()
  }
  if (updates.description !== undefined) {
    if (!updates.description.trim()) throw new Error('Roadmap description is required.')
    payload.description = updates.description.trim()
  }
  if (updates.is_published !== undefined || updates.isPublished !== undefined) {
    payload.is_published = Boolean(updates.is_published ?? updates.isPublished)
  }

  const { data, error } = await supabase
    .from('course_roadmaps')
    .update(payload)
    .eq('id', roadmapId)
    .select(`
      *,
      courses:course_id (id, course_name, course_code, icon),
      roadmap_steps (*)
    `)
    .single()

  if (error) {
    console.error('updateCourseRoadmap:', error.message)
    throw new Error(error.message)
  }

  return {
    ...data,
    roadmap_steps: [...(data.roadmap_steps || [])].sort(
      (a, b) => (a.step_order || 0) - (b.step_order || 0)
    ),
  }
}

/**
 * Delete a manual course roadmap (and cascade delete its steps and progress).
 */
export async function deleteCourseRoadmap(roadmapId) {
  if (!roadmapId) throw new Error('Roadmap ID is required.')

  const { data, error } = await supabase
    .from('course_roadmaps')
    .delete()
    .eq('id', roadmapId)
    .select('id')

  if (error) {
    console.error('deleteCourseRoadmap:', error.message)
    throw new Error(error.message)
  }

  if (!Array.isArray(data) || data.length === 0) {
    throw new Error('Unauthorized or roadmap not found.')
  }

  return true
}

/**
 * Publish a manual course roadmap.
 */
export async function publishCourseRoadmap(roadmapId) {
  return updateCourseRoadmap(roadmapId, { is_published: true })
}

/**
 * Unpublish a manual course roadmap (revert to Draft).
 */
export async function unpublishCourseRoadmap(roadmapId) {
  return updateCourseRoadmap(roadmapId, { is_published: false })
}

// ══════════════════════════════════════════════════════════════════════════
// 2. TEACHER ROADMAP STEP FUNCTIONS
// ══════════════════════════════════════════════════════════════════════════

/**
 * Add a new step to an existing roadmap.
 */
export async function addRoadmapStep({
  roadmapId,
  title,
  description,
  youtubeUrl = null,
  stepOrder = null,
}) {
  if (!roadmapId) throw new Error('Roadmap ID is required.')
  if (!title || !title.trim()) throw new Error('Step title is required.')
  if (!description || !description.trim()) throw new Error('Step description is required.')

  const ytCheck = validateOptionalYouTubeUrl(youtubeUrl)
  if (!ytCheck.isValid) {
    throw new Error(ytCheck.error)
  }

  let nextOrder = Number(stepOrder)
  if (!nextOrder || nextOrder < 1) {
    const { data: existing } = await supabase
      .from('roadmap_steps')
      .select('step_order')
      .eq('roadmap_id', roadmapId)
      .order('step_order', { ascending: false })
      .limit(1)

    nextOrder = existing && existing.length > 0 ? (existing[0].step_order || 0) + 1 : 1
  }

  const { data, error } = await supabase
    .from('roadmap_steps')
    .insert({
      roadmap_id: roadmapId,
      title: title.trim(),
      description: description.trim(),
      youtube_url: ytCheck.cleanUrl,
      step_order: nextOrder,
    })
    .select()
    .single()

  if (error) {
    console.error('addRoadmapStep:', error.message)
    throw new Error(error.message)
  }

  return data
}

/**
 * Update an existing roadmap step.
 */
export async function updateRoadmapStep(stepId, updates = {}) {
  if (!stepId) throw new Error('Step ID is required.')

  const payload = {}
  if (updates.title !== undefined) {
    if (!updates.title.trim()) throw new Error('Step title is required.')
    payload.title = updates.title.trim()
  }
  if (updates.description !== undefined) {
    if (!updates.description.trim()) throw new Error('Step description is required.')
    payload.description = updates.description.trim()
  }
  if (updates.youtube_url !== undefined || updates.youtubeUrl !== undefined) {
    const rawYt = updates.youtube_url ?? updates.youtubeUrl
    const ytCheck = validateOptionalYouTubeUrl(rawYt)
    if (!ytCheck.isValid) {
      throw new Error(ytCheck.error)
    }
    payload.youtube_url = ytCheck.cleanUrl
  }
  if (updates.step_order !== undefined || updates.stepOrder !== undefined) {
    const ord = Number(updates.step_order ?? updates.stepOrder)
    if (ord >= 1) payload.step_order = ord
  }

  const { data, error } = await supabase
    .from('roadmap_steps')
    .update(payload)
    .eq('id', stepId)
    .select()
    .single()

  if (error) {
    console.error('updateRoadmapStep:', error.message)
    throw new Error(error.message)
  }

  return data
}

/**
 * Delete a roadmap step and re-normalize the remaining step_order numbers.
 */
export async function deleteRoadmapStep(stepId, roadmapId = null) {
  if (!stepId) throw new Error('Step ID is required.')

  const { data: deleted, error } = await supabase
    .from('roadmap_steps')
    .delete()
    .eq('id', stepId)
    .select('id, roadmap_id')

  if (error) {
    console.error('deleteRoadmapStep:', error.message)
    throw new Error(error.message)
  }

  if (!Array.isArray(deleted) || deleted.length === 0) {
    throw new Error('Unauthorized or step not found.')
  }

  const targetRoadmapId = roadmapId || deleted[0]?.roadmap_id
  if (targetRoadmapId) {
    const remaining = await getRoadmapSteps(targetRoadmapId)
    if (remaining.length > 0) {
      await reorderRoadmapSteps(
        targetRoadmapId,
        remaining.map((s, idx) => ({ id: s.id, step_order: idx + 1 }))
      )
    }
  }

  return true
}

/**
 * Reorder roadmap steps in bulk.
 * Accepts an array of steps (or { id }) in their desired order and assigns step_order 1..N.
 */
export async function reorderRoadmapSteps(roadmapId, orderedSteps = []) {
  if (!roadmapId || !Array.isArray(orderedSteps) || orderedSteps.length === 0) {
    return []
  }

  const updates = await Promise.all(
    orderedSteps.map((step, index) =>
      supabase
        .from('roadmap_steps')
        .update({ step_order: index + 1 })
        .eq('id', step.id)
        .eq('roadmap_id', roadmapId)
        .select()
        .single()
    )
  )

  const firstError = updates.find(u => u.error)?.error
  if (firstError) {
    console.error('reorderRoadmapSteps:', firstError.message)
    throw new Error(firstError.message)
  }

  return updates
    .map(u => u.data)
    .filter(Boolean)
    .sort((a, b) => a.step_order - b.step_order)
}

// ══════════════════════════════════════════════════════════════════════════
// 3. STUDENT ROADMAP & PROGRESS FUNCTIONS
// ══════════════════════════════════════════════════════════════════════════

/**
 * Fetch all published course roadmaps for students, enriched with course info,
 * teacher name, ordered steps, and the student's current progress summary.
 */
export async function getPublishedCourseRoadmaps(studentId = null) {
  const { data: roadmaps, error } = await supabase
    .from('course_roadmaps')
    .select(`
      *,
      courses:course_id (
        id,
        course_name,
        course_code,
        description,
        icon,
        is_active
      ),
      profiles:teacher_id (
        id,
        name,
        email
      ),
      roadmap_steps (
        id,
        roadmap_id,
        title,
        description,
        youtube_url,
        step_order
      )
    `)
    .eq('is_published', true)
    .order('created_at', { ascending: false })

  if (error) {
    console.error('getPublishedCourseRoadmaps:', error.message)
    throw new Error(formatSupabaseError(error))
  }

  const activeRoadmaps = (roadmaps || [])
    .filter(r => r.courses?.is_active !== false)
    .map(r => ({
      ...r,
      roadmap_steps: [...(r.roadmap_steps || [])].sort(
        (a, b) => (a.step_order || 0) - (b.step_order || 0)
      ),
    }))

  if (!studentId || activeRoadmaps.length === 0) {
    return activeRoadmaps.map(r => ({
      ...r,
      total_steps: r.roadmap_steps.length,
      completed_steps: 0,
      progress_percentage: 0,
    }))
  }

  // Fetch all progress rows for this student across all steps in these roadmaps
  const allStepIds = activeRoadmaps.flatMap(r => r.roadmap_steps.map(s => s.id))
  let completedStepIdSet = new Set()

  if (allStepIds.length > 0) {
    const { data: progressRows } = await supabase
      .from('roadmap_step_progress')
      .select('step_id, is_completed')
      .eq('student_id', studentId)
      .eq('is_completed', true)
      .in('step_id', allStepIds)

    completedStepIdSet = new Set((progressRows || []).map(p => p.step_id))
  }

  return activeRoadmaps.map(r => {
    const totalSteps = r.roadmap_steps.length
    const completedSteps = r.roadmap_steps.filter(s => completedStepIdSet.has(s.id)).length
    return {
      ...r,
      total_steps: totalSteps,
      completed_steps: completedSteps,
      progress_percentage: getRoadmapCompletionPercentage(totalSteps, completedSteps),
    }
  })
}

/**
 * Fetch a single course roadmap by ID with its course info, teacher info, and ordered steps.
 */
export async function getCourseRoadmapById(roadmapId) {
  if (!roadmapId) return null

  const { data, error } = await supabase
    .from('course_roadmaps')
    .select(`
      *,
      courses:course_id (
        id,
        course_name,
        course_code,
        description,
        icon,
        is_active
      ),
      profiles:teacher_id (
        id,
        name,
        email
      ),
      roadmap_steps (*)
    `)
    .eq('id', roadmapId)
    .single()

  if (error || !data) {
    console.error('getCourseRoadmapById:', error?.message)
    return null
  }

  return {
    ...data,
    roadmap_steps: [...(data.roadmap_steps || [])].sort(
      (a, b) => (a.step_order || 0) - (b.step_order || 0)
    ),
  }
}

/**
 * Fetch ordered steps for a roadmap.
 */
export async function getRoadmapSteps(roadmapId) {
  if (!roadmapId) return []

  const { data, error } = await supabase
    .from('roadmap_steps')
    .select('*')
    .eq('roadmap_id', roadmapId)
    .order('step_order', { ascending: true })

  if (error) {
    console.error('getRoadmapSteps:', error.message)
    throw new Error(error.message)
  }

  return data || []
}

/**
 * Fetch a student's progress records for a given roadmap (or list of stepIds).
 * Returns a map of { [step_id]: { id, step_id, student_id, is_completed, completed_at } }.
 */
export async function getStudentRoadmapProgress(studentId, roadmapIdOrStepIds) {
  if (!studentId || !roadmapIdOrStepIds) return {}

  let stepIds = []
  if (Array.isArray(roadmapIdOrStepIds)) {
    stepIds = roadmapIdOrStepIds
  } else {
    const steps = await getRoadmapSteps(roadmapIdOrStepIds)
    stepIds = steps.map(s => s.id)
  }

  if (stepIds.length === 0) return {}

  const { data, error } = await supabase
    .from('roadmap_step_progress')
    .select('*')
    .eq('student_id', studentId)
    .in('step_id', stepIds)

  if (error) {
    console.error('getStudentRoadmapProgress:', error.message)
    throw new Error(error.message)
  }

  const progressMap = {}
  ;(data || []).forEach(row => {
    progressMap[row.step_id] = row
  })
  return progressMap
}

/**
 * Mark a step as completed or incomplete for a specific student in Supabase.
 * Uses UPSERT on the UNIQUE(student_id, step_id) constraint.
 */
export async function updateStepProgress({ studentId, stepId, isCompleted }) {
  if (!studentId) throw new Error('Student authentication required.')
  if (!stepId) throw new Error('Step ID is required.')

  const completedBool = Boolean(isCompleted)
  const payload = {
    student_id: studentId,
    step_id: stepId,
    is_completed: completedBool,
    completed_at: completedBool ? new Date().toISOString() : null,
  }

  const { data, error } = await supabase
    .from('roadmap_step_progress')
    .upsert(payload, { onConflict: 'student_id,step_id' })
    .select()
    .single()

  if (error) {
    console.error('updateStepProgress:', error.message)
    throw new Error(error.message)
  }

  return data
}
