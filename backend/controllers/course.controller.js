import { randomUUID } from "node:crypto"
import mongoose from "mongoose"
import { v2 as cloudinary } from "cloudinary"
import Course from "../models/course.model.js"
import Enrollment from "../models/enrollment.model.js"
import { deleteCloudinaryImage } from "../utils/cloudinaryImage.js"
import { canPermission } from "../utils/permissions.js"

const COURSE_FIELDS = [
  "title", "slug", "description", "category", "categorySlug", "level", "duration",
  "priceUsd", "thumbnailUrl", "paymentInstructions", "pricingConfirmed", "featured", "isPublished",
  "lessons", "quizzes",
]

const isPlainObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value)
const messageFrom = (error) => error?.message || "Unexpected server error"
const slugify = (value) => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")

const courseMetadata = (course) => ({
  _id: course._id,
  slug: course.slug,
  title: course.title,
  description: course.description,
  category: course.category,
  categorySlug: course.categorySlug || slugify(course.category),
  level: course.level,
  duration: course.duration,
  priceUsd: course.priceUsd,
  thumbnailUrl: course.thumbnailUrl || "",
  paymentInstructions: course.paymentInstructions || "",
  featured: Boolean(course.featured),
  isPublished: Boolean(course.isPublished),
})

const publicLessonTitles = (course) => course.lessons
  .slice()
  .sort((a, b) => a.order - b.order)
  .map(({ _id, title, order }) => ({ _id, title, order }))

const safeQuiz = (quiz) => ({
  _id: quiz._id,
  title: quiz.title,
  questions: quiz.questions.map(({ _id, prompt, options }) => ({ _id, prompt, options })),
})

const safeEnrollment = (enrollment) => {
  const record = enrollment.toObject ? enrollment.toObject() : enrollment
  const course = record.course && typeof record.course === "object" ? {
    _id: record.course._id,
    slug: record.course.slug,
    title: record.course.title,
    category: record.course.category,
    level: record.course.level,
    duration: record.course.duration,
    priceUsd: record.course.priceUsd,
    thumbnailUrl: record.course.thumbnailUrl || "",
  } : record.course
  const user = record.user && typeof record.user === "object" ? {
    _id: record.user._id,
    fullName: record.user.fullName,
    username: record.user.username,
    email: record.user.email,
  } : record.user

  return {
    _id: record._id,
    course,
    user,
    status: record.status,
    paymentProvider: record.paymentProvider || "manual",
    paymentReference: record.paymentReference || "",
    paymentNote: record.paymentNote || "",
    amountPaidUsd: record.amountPaidUsd ?? null,
    currency: record.currency || "USD",
    completedLessons: record.completedLessons || [],
    quizAttempts: record.quizAttempts || [],
    quizResults: record.quizResults || [],
    certificate: record.certificateId ? {
      certificateId: record.certificateId,
      identifier: record.certificateId,
      issuedAt: record.certificateIssuedAt,
    } : null,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  }
}

const populateEnrollmentForResponse = (enrollment) => enrollment.populate([
  { path: "course", select: "slug title category level duration priceUsd thumbnailUrl" },
  { path: "user", select: "fullName username email" },
])

const completionState = (course, enrollment) => {
  const completed = new Set(enrollment.completedLessons.map(String))
  const lessonsComplete = course.lessons.every((lesson) => completed.has(String(lesson._id)))
  const quizzesPassed = course.quizzes.every((quiz) => (
    enrollment.quizResults.some((result) =>
      String(result.quizId) === String(quiz._id) && result.bestPassed)
  ))
  return { lessonsComplete, quizzesPassed, complete: lessonsComplete && quizzesPassed }
}

const validateHttpUrl = (value, fieldName) => {
  if (!value) return null
  if (typeof value !== "string") return `${fieldName} must be a URL`
  try {
    const url = new URL(value)
    if (!["http:", "https:"].includes(url.protocol)) return `${fieldName} must use HTTP or HTTPS`
  } catch {
    return `${fieldName} must be a valid HTTP or HTTPS URL`
  }
  return null
}

const validateCourseThumbnail = (value) => {
  if (!value) return null
  if (typeof value !== "string") return "thumbnailUrl must be an image URL or uploaded image"

  const uploadedImage = /^data:image\/(jpeg|png|webp|gif);base64,([A-Za-z0-9+/]+={0,2})$/i.exec(value)
  if (uploadedImage) {
    if (Buffer.byteLength(uploadedImage[2], "base64") > 6 * 1024 * 1024) {
      return "Course thumbnail uploads must be 6 MB or smaller"
    }
    return null
  }
  if (value.startsWith("data:image/")) {
    return "Upload a JPG, PNG, WebP, or GIF image"
  }

  return validateHttpUrl(value, "thumbnailUrl")
}

const validateCourseInput = (input, { partial = false, importMode = false } = {}) => {
  if (!isPlainObject(input)) return { error: "Course must be an object" }
  const unknownFields = Object.keys(input).filter((key) => !COURSE_FIELDS.includes(key))
  if (unknownFields.length) return { error: `Unsupported course field: ${unknownFields[0]}` }

  const value = { ...input }
  if (!partial && !value.slug && typeof value.title === "string") value.slug = slugify(value.title)
  if (!partial && importMode) {
    value.isPublished = false
    value.pricingConfirmed = false
  }
  if (!partial && !importMode && value.isPublished === undefined) value.isPublished = false
  if (value.categorySlug === undefined && typeof value.category === "string" && !partial) {
    value.categorySlug = slugify(value.category)
  }
  if (value.categorySlug === undefined && typeof value.category === "string" && partial) {
    value.categorySlug = slugify(value.category)
  }

  const required = ["title", "slug", "description", "category", "level", "duration", "priceUsd"]
  for (const field of required) {
    if ((!partial || value[field] !== undefined) && (value[field] === undefined || value[field] === null || value[field] === "")) {
      return { error: `${field} is required` }
    }
  }
  if (value.slug !== undefined && (typeof value.slug !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(value.slug.trim()))) {
    return { error: "slug must contain only letters, numbers, and hyphens" }
  }
  if (value.level !== undefined && !["Beginner", "Intermediate", "Advanced"].includes(value.level)) {
    return { error: "level must be Beginner, Intermediate, or Advanced" }
  }
  if (value.priceUsd !== undefined && (typeof value.priceUsd !== "number" || !Number.isFinite(value.priceUsd) || value.priceUsd < 0)) {
    return { error: "priceUsd must be a non-negative number in USD" }
  }
  for (const field of ["featured", "isPublished", "pricingConfirmed"]) {
    if (value[field] !== undefined && typeof value[field] !== "boolean") {
      return { error: `${field} must be true or false` }
    }
  }
  const thumbnailError = validateCourseThumbnail(value.thumbnailUrl)
  if (thumbnailError) return { error: thumbnailError }
  if (value.lessons !== undefined) {
    if (!Array.isArray(value.lessons)) return { error: "lessons must be an array" }
    value.lessons = value.lessons.map((lesson, index) => {
      if (!isPlainObject(lesson)) return lesson
      return { ...lesson, order: lesson.order === undefined ? index : lesson.order }
    })
    for (const lesson of value.lessons) {
      if (!isPlainObject(lesson) || typeof lesson.title !== "string" || !lesson.title.trim()
        || typeof lesson.content !== "string" || !Number.isInteger(lesson.order) || lesson.order < 0) {
        return { error: "Each lesson requires a title, content, and non-negative integer order" }
      }
      const error = validateHttpUrl(lesson.videoUrl, "lesson videoUrl")
      if (error) return { error }
    }
    if (new Set(value.lessons.map((lesson) => lesson.order)).size !== value.lessons.length) {
      return { error: "Lesson order values must be unique" }
    }
  }
  if (value.quizzes !== undefined) {
    if (!Array.isArray(value.quizzes)) return { error: "quizzes must be an array" }
    for (const quiz of value.quizzes) {
      if (!isPlainObject(quiz) || typeof quiz.title !== "string" || !quiz.title.trim()
        || !Array.isArray(quiz.questions) || !quiz.questions.length) {
        return { error: "Each quiz requires a title and at least one question" }
      }
      for (const question of quiz.questions) {
        if (!isPlainObject(question) || typeof question.prompt !== "string" || !question.prompt.trim()
          || !Array.isArray(question.options) || question.options.length < 2
          || question.options.some((option) => typeof option !== "string" || !option.trim())
          || !Number.isInteger(question.correctOptionIndex)
          || question.correctOptionIndex < 0 || question.correctOptionIndex >= question.options.length) {
          return { error: "Each quiz question requires a prompt, at least two options, and a valid correctOptionIndex" }
        }
      }
    }
  }
  if (value.paymentInstructions !== undefined
    && (typeof value.paymentInstructions !== "string" || value.paymentInstructions.length > 5000)) {
    return { error: "paymentInstructions must be a string of at most 5000 characters" }
  }
  return { value }
}

const respondToError = (res, error, fallback) => {
  if (error?.code === 11000) return res.status(409).json({ error: "A course with that slug or certificate identifier already exists" })
  if (error?.name === "ValidationError") return res.status(400).json({ error: error.message })
  console.error(`${fallback}: ${messageFrom(error)}`)
  return res.status(500).json({ error: fallback })
}

const findPublishedCourse = async (slug) => Course.findOne({ slug, isPublished: true })
const findApprovedEnrollment = async (courseId, userId) => Enrollment.findOne({
  course: courseId,
  user: userId,
  status: "approved",
})

export const getPublishedCourses = async (_req, res) => {
  try {
    const courses = await Course.find({ isPublished: true }).sort({ createdAt: -1 }).lean()
    return res.status(200).json(courses.map(courseMetadata))
  } catch (error) {
    return respondToError(res, error, "Unable to load courses")
  }
}

export const getCourseBySlug = async (req, res) => {
  try {
    const course = await findPublishedCourse(req.params.slug)
    if (!course) return res.status(404).json({ error: "Course not found" })
    return res.status(200).json({
      ...courseMetadata(course),
      lessons: publicLessonTitles(course),
      quizzes: course.quizzes.map(({ _id, title }) => ({ _id, title })),
    })
  } catch (error) {
    return respondToError(res, error, "Unable to load course")
  }
}

export const getCourseEnrollments = async (req, res) => {
  try {
    const enrollments = await Enrollment.find({ user: req.user._id })
      .populate("course", "slug title category level duration priceUsd thumbnailUrl")
      .populate("user", "fullName username email")
      .sort({ createdAt: -1 })
    return res.status(200).json(enrollments.map(safeEnrollment))
  } catch (error) {
    return respondToError(res, error, "Unable to load enrollments")
  }
}

export const enrollInCourse = async (req, res) => {
  try {
    if (!isPlainObject(req.body)) return res.status(400).json({ error: "Request body must be an object" })
    const allowed = ["paymentReference", "paymentNote"]
    const unknownField = Object.keys(req.body).find((key) => !allowed.includes(key))
    if (unknownField) return res.status(400).json({ error: `Unsupported enrollment field: ${unknownField}` })
    const { paymentReference = "", paymentNote = "" } = req.body
    if (typeof paymentReference !== "string" || paymentReference.length > 300) {
      return res.status(400).json({ error: "paymentReference must be a string of at most 300 characters" })
    }
    if (typeof paymentNote !== "string" || paymentNote.length > 2000) {
      return res.status(400).json({ error: "paymentNote must be a string of at most 2000 characters" })
    }

    const course = await findPublishedCourse(req.params.slug)
    if (!course) return res.status(404).json({ error: "Published course not found" })
    let enrollment = await Enrollment.findOne({ user: req.user._id, course: course._id })
    const isFree = course.priceUsd === 0
    if (!isFree && (!course.pricingConfirmed || !course.paymentInstructions?.trim())) {
      return res.status(409).json({
        error: "This paid course is not ready for enrollment; an admin must confirm its price and duration and add payment instructions",
      })
    }
    if (!isFree && !paymentReference.trim()) {
      return res.status(400).json({ error: "A payment reference is required for paid-course enrollment" })
    }

    if (enrollment && enrollment.status !== "rejected") {
      await populateEnrollmentForResponse(enrollment)
      return res.status(200).json({
        message: "You already have an enrollment for this course",
        enrollment: safeEnrollment(enrollment),
      })
    }
    if (enrollment) {
      enrollment.status = isFree ? "approved" : "pending"
      enrollment.paymentProvider = isFree ? "free" : "manual"
      enrollment.paymentReference = paymentReference.trim()
      enrollment.paymentNote = paymentNote.trim()
      enrollment.completedLessons = []
      enrollment.quizAttempts = []
      enrollment.quizResults = []
      enrollment.certificateId = undefined
      enrollment.certificateIssuedAt = null
      await enrollment.save()
    } else {
      const reservedCourse = await Course.findOneAndUpdate(
        { _id: course._id, isPublished: true },
        { $inc: { enrollmentCount: 1 } },
        { new: true, select: "_id" },
      )
      if (!reservedCourse) return res.status(409).json({ error: "Course is no longer accepting enrollments" })
      try {
        enrollment = await Enrollment.create({
          user: req.user._id,
          course: course._id,
          status: isFree ? "approved" : "pending",
          paymentProvider: isFree ? "free" : "manual",
          paymentReference: paymentReference.trim(),
          paymentNote: paymentNote.trim(),
        })
      } catch (error) {
        try {
          await Course.updateOne({ _id: course._id }, { $inc: { enrollmentCount: -1 } })
        } catch (rollbackError) {
          console.error(`Unable to release enrollment reservation: ${messageFrom(rollbackError)}`)
        }
        if (error?.code !== 11000) throw error
        enrollment = await Enrollment.findOne({ user: req.user._id, course: course._id })
        if (!enrollment) throw error
        await populateEnrollmentForResponse(enrollment)
        return res.status(200).json({
          message: "You already have an enrollment for this course",
          enrollment: safeEnrollment(enrollment),
        })
      }
    }
    await populateEnrollmentForResponse(enrollment)
    return res.status(201).json({
      message: isFree ? "Enrollment approved" : "Enrollment submitted for admin approval",
      enrollment: safeEnrollment(enrollment),
    })
  } catch (error) {
    return respondToError(res, error, "Unable to enroll in course")
  }
}

export const getCourseLearningContent = async (req, res) => {
  try {
    const course = await Course.findOne({ slug: req.params.slug })
    if (!course) return res.status(404).json({ error: "Course not found" })
    const enrollment = await findApprovedEnrollment(course._id, req.user._id)
    if (!enrollment) return res.status(403).json({ error: "An approved enrollment is required to access course content" })
    await populateEnrollmentForResponse(enrollment)
    return res.status(200).json({
      course: courseMetadata(course),
      enrollment: safeEnrollment(enrollment),
      lessons: course.lessons.slice().sort((a, b) => a.order - b.order).map((lesson) => ({
        _id: lesson._id,
        title: lesson.title,
        content: lesson.content,
        videoUrl: lesson.videoUrl || "",
        order: lesson.order,
      })),
      quizzes: course.quizzes.map(safeQuiz),
    })
  } catch (error) {
    return respondToError(res, error, "Unable to load course content")
  }
}

export const markLessonComplete = async (req, res) => {
  try {
    if (!isPlainObject(req.body) || req.body.completed !== true) {
      return res.status(400).json({ error: "Request body must include completed: true" })
    }
    if (!mongoose.isValidObjectId(req.params.lessonId)) return res.status(400).json({ error: "Invalid lesson ID" })
    const course = await Course.findOne({ slug: req.params.slug })
    if (!course) return res.status(404).json({ error: "Course not found" })
    const lesson = course.lessons.id(req.params.lessonId)
    if (!lesson) return res.status(404).json({ error: "Lesson not found in this course" })
    const enrollment = await findApprovedEnrollment(course._id, req.user._id)
    if (!enrollment) return res.status(403).json({ error: "An approved enrollment is required" })
    if (!enrollment.completedLessons.some((id) => String(id) === String(lesson._id))) {
      enrollment.completedLessons.push(lesson._id)
      await enrollment.save()
    }
    await populateEnrollmentForResponse(enrollment)
    return res.status(200).json({
      completed: true,
      completedLessons: enrollment.completedLessons,
      completion: completionState(course, enrollment),
      enrollment: safeEnrollment(enrollment),
    })
  } catch (error) {
    return respondToError(res, error, "Unable to update lesson progress")
  }
}

export const submitCourseQuiz = async (req, res) => {
  try {
    if (!isPlainObject(req.body)) return res.status(400).json({ error: "Request body must be an object" })
    if (req.body.quizId !== undefined && !mongoose.isValidObjectId(req.body.quizId)) {
      return res.status(400).json({ error: "quizId must be a valid quiz ID" })
    }
    const { answers } = req.body
    if (!Array.isArray(answers)) return res.status(400).json({ error: "answers must be an array" })

    const course = await Course.findOne({ slug: req.params.slug })
    if (!course) return res.status(404).json({ error: "Course not found" })
    const enrollment = await findApprovedEnrollment(course._id, req.user._id)
    if (!enrollment) return res.status(403).json({ error: "An approved enrollment is required" })
    if (!req.body.quizId && course.quizzes.length !== 1) {
      return res.status(400).json({
        error: course.quizzes.length
          ? "quizId is required when the course contains multiple quizzes"
          : "This course has no quizzes",
      })
    }
    const quiz = req.body.quizId ? course.quizzes.id(req.body.quizId) : course.quizzes[0]
    if (!quiz) return res.status(404).json({ error: "Quiz not found in this course" })
    if (answers.length !== quiz.questions.length) {
      return res.status(400).json({ error: "Submit exactly one answer for every quiz question" })
    }
    const answerMap = new Map()
    for (const answer of answers) {
      if (!isPlainObject(answer) || !mongoose.isValidObjectId(answer.questionId)
        || !Number.isInteger(answer.answerIndex) || answer.answerIndex < 0) {
        return res.status(400).json({ error: "Each answer requires a questionId and non-negative answerIndex" })
      }
      if (answerMap.has(String(answer.questionId))) return res.status(400).json({ error: "Duplicate question answers are not allowed" })
      answerMap.set(String(answer.questionId), answer.answerIndex)
    }
    for (const question of quiz.questions) {
      const index = answerMap.get(String(question._id))
      if (index === undefined || index >= question.options.length) {
        return res.status(400).json({ error: "An answer is missing or has an invalid option index" })
      }
    }

    const correct = quiz.questions.reduce((total, question) => (
      total + (answerMap.get(String(question._id)) === question.correctOptionIndex ? 1 : 0)
    ), 0)
    const score = Math.round((correct / quiz.questions.length) * 100)
    const passed = score >= 70
    const submittedAt = new Date()
    enrollment.quizAttempts.push({ quizId: quiz._id, score, passed, submittedAt })
    const currentResult = enrollment.quizResults.find((result) => String(result.quizId) === String(quiz._id))
    if (currentResult) {
      if (score > currentResult.bestScore || (passed && !currentResult.bestPassed)) {
        currentResult.bestScore = score
        currentResult.bestPassed = passed
      }
      currentResult.latestScore = score
      currentResult.latestPassed = passed
      currentResult.latestSubmittedAt = submittedAt
    } else {
      enrollment.quizResults.push({
        quizId: quiz._id,
        bestScore: score,
        bestPassed: passed,
        latestScore: score,
        latestPassed: passed,
        latestSubmittedAt: submittedAt,
      })
    }
    await enrollment.save()
    return res.status(200).json({
      quizId: quiz._id,
      score,
      passed,
      passThreshold: 70,
      attempts: enrollment.quizAttempts.filter((attempt) => String(attempt.quizId) === String(quiz._id)).length,
      completion: completionState(course, enrollment),
    })
  } catch (error) {
    return respondToError(res, error, "Unable to submit quiz")
  }
}

export const getCourseCertificate = async (req, res) => {
  try {
    const course = await Course.findOne({ slug: req.params.slug })
    if (!course) return res.status(404).json({ error: "Course not found" })
    const enrollment = await findApprovedEnrollment(course._id, req.user._id)
    if (!enrollment) return res.status(403).json({ error: "An approved enrollment is required" })
    const completion = completionState(course, enrollment)
    if (!completion.complete) {
      return res.status(409).json({ error: "Complete every lesson and pass every quiz to receive a certificate", completion })
    }

    if (!enrollment.certificateId) {
      const issuedAt = new Date()
      await Enrollment.updateOne(
        { _id: enrollment._id, certificateId: { $exists: false } },
        { $set: { certificateId: randomUUID(), certificateIssuedAt: issuedAt } },
      )
    }
    const issuedEnrollment = await Enrollment.findById(enrollment._id)
    return res.status(200).json({
      certificate: {
        certificateId: issuedEnrollment.certificateId,
        identifier: issuedEnrollment.certificateId,
        issuedAt: issuedEnrollment.certificateIssuedAt,
        course: { _id: course._id, slug: course.slug, title: course.title },
        learnerName: req.user.fullName || req.user.username,
        learner: {
          _id: req.user._id,
          fullName: req.user.fullName,
          username: req.user.username,
        },
      },
    })
  } catch (error) {
    return respondToError(res, error, "Unable to issue certificate")
  }
}

export const getAdminCourses = async (req, res) => {
  try {
    const courses = await Course.find().sort({ createdAt: -1 })
    const canEdit = canPermission(req.user, "courses", "update")
    const canViewPaymentInstructions = canPermission(req.user, "payments", "read")
    return res.status(200).json(courses.map((course) => {
      const result = course.toObject()
      if (!canEdit) {
        result.lessons = result.lessons.map(({ _id, title, order }) => ({ _id, title, order }))
        result.quizzes = result.quizzes.map(({ _id, title }) => ({ _id, title }))
      }
      if (!canViewPaymentInstructions) delete result.paymentInstructions
      return result
    }))
  } catch (error) {
    return respondToError(res, error, "Unable to load admin courses")
  }
}

export const createAdminCourse = async (req, res) => {
  const validated = validateCourseInput(req.body)
  if (validated.error) return res.status(400).json({ error: validated.error })
  if (validated.value.isPublished === true && !canPermission(req.user, "courses", "publish")) {
    return res.status(403).json({ error: "Publishing permission is required" })
  }
  let uploadedThumbnailUrl = ""
  try {
    if (validated.value.thumbnailUrl?.startsWith("data:image/")) {
      const upload = await cloudinary.uploader.upload(validated.value.thumbnailUrl, {
        folder: "course-thumbnails",
        resource_type: "image",
      })
      validated.value.thumbnailUrl = upload.secure_url
      uploadedThumbnailUrl = upload.secure_url
    }
    const course = await Course.create(validated.value)
    return res.status(201).json(course)
  } catch (error) {
    if (uploadedThumbnailUrl) await deleteCloudinaryImage(uploadedThumbnailUrl)
    return respondToError(res, error, "Unable to create course")
  }
}

export const updateAdminCourse = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.courseId)) return res.status(400).json({ error: "Invalid course ID" })
  const validated = validateCourseInput(req.body, { partial: true })
  if (validated.error) return res.status(400).json({ error: validated.error })
  if (!Object.keys(validated.value).length) return res.status(400).json({ error: "Provide at least one course field to update" })
  let uploadedThumbnailUrl = ""
  try {
    const course = await Course.findById(req.params.courseId)
    if (!course) return res.status(404).json({ error: "Course not found" })
    const previousThumbnailUrl = course.thumbnailUrl
    const changedPriceOrDuration = ["priceUsd", "duration"].some((field) => (
      validated.value[field] !== undefined && validated.value[field] !== course[field]
    ))
    if (validated.value.thumbnailUrl?.startsWith("data:image/")) {
      const upload = await cloudinary.uploader.upload(validated.value.thumbnailUrl, {
        folder: "course-thumbnails",
        resource_type: "image",
      })
      validated.value.thumbnailUrl = upload.secure_url
      uploadedThumbnailUrl = upload.secure_url
    }
    for (const [field, value] of Object.entries(validated.value)) course.set(field, value)
    if (changedPriceOrDuration && validated.value.pricingConfirmed !== true) {
      course.pricingConfirmed = false
    }
    await course.save()
    if (Object.hasOwn(validated.value, "thumbnailUrl") && previousThumbnailUrl !== course.thumbnailUrl) {
      await deleteCloudinaryImage(previousThumbnailUrl)
    }
    return res.status(200).json(course)
  } catch (error) {
    if (uploadedThumbnailUrl) await deleteCloudinaryImage(uploadedThumbnailUrl)
    return respondToError(res, error, "Unable to update course")
  }
}

export const deleteAdminCourse = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.courseId)) return res.status(400).json({ error: "Invalid course ID" })
  try {
    const course = await Course.findById(req.params.courseId)
    if (!course) return res.status(404).json({ error: "Course not found" })
    const existingEnrollmentCount = await Enrollment.countDocuments({ course: course._id })
    if (existingEnrollmentCount) {
      return res.status(409).json({
        error: "Course has enrollment history and cannot be deleted; unpublish it instead",
        enrollmentCount: existingEnrollmentCount,
      })
    }
    const archivedCourse = await Course.findOneAndUpdate(
      {
        _id: course._id,
        $or: [{ enrollmentCount: 0 }, { enrollmentCount: { $exists: false } }],
      },
      { $set: { isPublished: false } },
      { new: true },
    )
    if (!archivedCourse) {
      const enrollmentCount = await Enrollment.countDocuments({ course: course._id })
      return res.status(409).json({
        error: "Course has enrollment history or active enrollment requests; unpublish it instead",
        enrollmentCount,
      })
    }
    const enrollmentCount = await Enrollment.countDocuments({ course: course._id })
    if (enrollmentCount) {
      return res.status(409).json({
        error: "Course has enrollment history and cannot be deleted; it has been unpublished",
        enrollmentCount,
      })
    }
    await course.deleteOne()
    await deleteCloudinaryImage(course.thumbnailUrl)
    return res.status(200).json({ message: "Course deleted" })
  } catch (error) {
    return respondToError(res, error, "Unable to delete course")
  }
}

export const importAdminCourses = async (req, res) => {
  const rawCourses = Array.isArray(req.body) ? req.body : isPlainObject(req.body) ? req.body.courses : undefined
  if (!Array.isArray(rawCourses)) {
    return res.status(400).json({ error: "courses must be an array" })
  }
  if (rawCourses.length > 500) return res.status(400).json({ error: "Import may contain at most 500 courses" })
  const candidates = []
  for (const raw of rawCourses) {
    const validated = validateCourseInput(raw, { importMode: true })
    if (validated.error) return res.status(400).json({ error: `Invalid course in import: ${validated.error}` })
    const course = new Course(validated.value)
    try {
      await course.validate()
    } catch (error) {
      return res.status(400).json({ error: `Invalid course in import: ${error.message}` })
    }
    candidates.push(validated.value)
  }

  try {
    const imported = []
    const skipped = []
    for (const candidate of candidates) {
      const existing = await Course.findOne({ slug: candidate.slug })
      if (existing) {
        skipped.push(candidate.slug)
      } else {
        try {
          imported.push(await Course.create(candidate))
        } catch (error) {
          if (error?.code !== 11000) throw error
          skipped.push(candidate.slug)
        }
      }
    }
    return res.status(200).json({
      createdCount: imported.length,
      skippedCount: skipped.length,
      createdSlugs: imported.map((course) => course.slug),
      skippedSlugs: skipped,
      message: `Imported ${imported.length} new draft course${imported.length === 1 ? "" : "s"}; skipped ${skipped.length} existing course${skipped.length === 1 ? "" : "s"}.`,
    })
  } catch (error) {
    return respondToError(res, error, "Unable to import courses")
  }
}

export const getAdminCourseEnrollments = async (_req, res) => {
  try {
    const enrollments = await Enrollment.find()
      .populate("course", "slug title category level duration priceUsd thumbnailUrl")
      .populate("user", "fullName username email")
      .sort({ createdAt: -1 })
    return res.status(200).json(enrollments.map(safeEnrollment))
  } catch (error) {
    return respondToError(res, error, "Unable to load course enrollments")
  }
}

export const updateAdminEnrollmentStatus = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.enrollmentId)) return res.status(400).json({ error: "Invalid enrollment ID" })
  const { status } = req.body || {}
  if (!["approved", "rejected"].includes(status)) {
    return res.status(400).json({ error: "status must be approved or rejected" })
  }
  try {
    const enrollment = await Enrollment.findById(req.params.enrollmentId)
    if (!enrollment) return res.status(404).json({ error: "Enrollment not found" })
    if (enrollment.paymentProvider === "stripe") {
      return res.status(409).json({ error: "Stripe enrollment status is managed automatically after payment confirmation." })
    }
    enrollment.status = status
    await enrollment.save()
    await enrollment.populate([
      { path: "course", select: "slug title category level duration priceUsd thumbnailUrl" },
      { path: "user", select: "fullName username email" },
    ])
    return res.status(200).json(safeEnrollment(enrollment))
  } catch (error) {
    return respondToError(res, error, "Unable to update enrollment status")
  }
}
