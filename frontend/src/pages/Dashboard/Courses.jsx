import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { FiBookOpen, FiCheck, FiEdit3, FiPlus, FiRefreshCw, FiTrash2, FiUsers, FiX } from "react-icons/fi"
import CourseEditor from "../../components/CourseEditor"
import { courses as catalogCourses } from "../../data/courses"
import AdminNav from "./AdminNav"

const requestJson = async (url, options = {}) => {
  const response = await fetch(url, {
    credentials: "include",
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  })
  const responseText = await response.text()
  let result = {}

  if (responseText) {
    try {
      result = JSON.parse(responseText)
    } catch {
      if (!response.ok) throw new Error(`Request failed with status ${response.status}.`)
      throw new Error("The server returned an invalid response.")
    }
  }

  if (!response.ok) {
    const message = result && typeof result === "object" && typeof result.error === "string"
      ? result.error
      : `Request failed with status ${response.status}.`
    throw new Error(message)
  }

  return result
}

const Courses = () => {
  const [courses, setCourses] = useState([])
  const [enrollments, setEnrollments] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isImporting, setIsImporting] = useState(false)
  const [updatingEnrollmentId, setUpdatingEnrollmentId] = useState("")
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const [editorCourse, setEditorCourse] = useState(null)
  const [isCreating, setIsCreating] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const pendingEnrollments = enrollments.filter((enrollment) =>
    enrollment.status === "pending" && enrollment.paymentProvider !== "stripe",
  )

  useEffect(() => {
    const controller = new AbortController()
    const loadData = async () => {
      setIsLoading(true)
      setError("")

      try {
        const [courseResult, enrollmentResult] = await Promise.all([
          requestJson("/api/admin/courses", { signal: controller.signal }),
          requestJson("/api/admin/course-enrollments", { signal: controller.signal }),
        ])
        setCourses(Array.isArray(courseResult) ? courseResult : courseResult.courses || [])
        setEnrollments(Array.isArray(enrollmentResult) ? enrollmentResult : enrollmentResult.enrollments || [])
      } catch (requestError) {
        if (requestError.name !== "AbortError") {
          setError(requestError.message || "Course administration data could not be loaded.")
        }
      } finally {
        if (!controller.signal.aborted) setIsLoading(false)
      }
    }

    loadData()
    return () => controller.abort()
  }, [reloadKey])

  const handleSaveCourse = async (courseData) => {
    setIsSaving(true)
    setError("")
    setNotice("")

    try {
      const isEditing = Boolean(editorCourse?._id)
      const savedCourse = await requestJson(
        isEditing ? `/api/admin/courses/${editorCourse._id}` : "/api/admin/courses",
        {
          method: isEditing ? "PATCH" : "POST",
          body: JSON.stringify(courseData),
        },
      )
      setCourses((current) => {
        const updated = savedCourse.course || savedCourse
        return isEditing
          ? current.map((course) => course._id === updated._id ? updated : course)
          : [updated, ...current]
      })
      setEditorCourse(null)
      setIsCreating(false)
      setNotice(isEditing ? "Course saved." : "Course created.")
    } catch (requestError) {
      setError(requestError.message || "The course could not be saved.")
    } finally {
      setIsSaving(false)
    }
  }

  const handleImportCatalog = async () => {
    if (!window.confirm(`Add any missing courses from the ${catalogCourses.length}-course preview catalog? Existing course content will not be overwritten.`)) return

    setIsImporting(true)
    setError("")
    setNotice("")
    try {
      const imported = await requestJson("/api/admin/courses/import", {
        method: "POST",
        body: JSON.stringify({
          courses: catalogCourses.map((course) => {
            const {
              slug,
              title,
              description,
              category,
              categorySlug,
              level,
              duration,
              priceUsd,
              featured,
            } = course

            return {
              slug,
              title,
              description,
              category,
              categorySlug,
              level,
              duration,
              priceUsd,
              featured,
              isPublished: false,
            }
          }),
        }),
      })
      setNotice(`${imported.message || "Added missing catalog courses as drafts."} Edit each draft to set its real price and duration, add lessons and video links, then publish it.`)
      setReloadKey((key) => key + 1)
    } catch (requestError) {
      setError(requestError.message || "The course catalog could not be imported.")
    } finally {
      setIsImporting(false)
    }
  }

  const handlePublishToggle = async (course) => {
    setError("")
    try {
      const result = await requestJson(`/api/admin/courses/${course._id}`, {
        method: "PATCH",
        body: JSON.stringify({ isPublished: !course.isPublished }),
      })
      const updated = result.course || result
      setCourses((current) => current.map((item) => item._id === course._id ? updated : item))
    } catch (requestError) {
      setError(requestError.message || "The course status could not be changed.")
    }
  }

  const handleDeleteCourse = async (course) => {
    if (!window.confirm(`Delete "${course.title}"? Courses with learner enrollments cannot be deleted.`)) return

    setError("")
    try {
      await requestJson(`/api/admin/courses/${course._id}`, { method: "DELETE" })
      setCourses((current) => current.filter((item) => item._id !== course._id))
      setNotice("Course deleted.")
    } catch (requestError) {
      setError(requestError.message || "The course could not be deleted.")
    }
  }

  const handleEnrollmentStatus = async (enrollment, status) => {
    setUpdatingEnrollmentId(enrollment._id)
    setError("")
    try {
      const result = await requestJson(`/api/admin/course-enrollments/${enrollment._id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      })
      const updated = result.enrollment || result
      setEnrollments((current) => current.map((item) => item._id === enrollment._id ? updated : item))
    } catch (requestError) {
      setError(requestError.message || "The enrollment status could not be updated.")
    } finally {
      setUpdatingEnrollmentId("")
    }
  }

  const closeEditor = () => {
    setEditorCourse(null)
    setIsCreating(false)
  }

  return (
    <main className="px-4 pb-20 pt-9 sm:px-6 sm:pt-14">
      <div className="mx-auto max-w-6xl">
        <Link to="/dashboard" className="mb-7 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-brand-primary">
          <FiBookOpen aria-hidden="true" className="size-4" /> Back to dashboard
        </Link>
        <header className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.17em] text-brand-secondary">Administration</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-brand-primary sm:text-4xl">Manage courses</h1>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Build course content, publish learning paths, and track payments and enrollment requests.
            </p>
          </div>
          {!isLoading && !error && (
            <p className="text-sm text-slate-500">{courses.length} courses · {pendingEnrollments.length} pending enrollments</p>
          )}
        </header>

        <AdminNav />

        {error && (
          <div role="alert" className="mb-5 flex flex-col items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 sm:flex-row sm:items-center">
            <p className="text-sm text-red-800">{error}</p>
            <button type="button" onClick={() => setReloadKey((key) => key + 1)} className="inline-flex items-center gap-2 text-sm font-semibold text-red-800">
              <FiRefreshCw aria-hidden="true" className="size-4" /> Retry
            </button>
          </div>
        )}
        {notice && <p role="status" className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}

        {(isCreating || editorCourse) ? (
          <CourseEditor course={editorCourse} onSave={handleSaveCourse} onCancel={closeEditor} isSaving={isSaving} />
        ) : (
          <>
            <section aria-labelledby="admin-courses-heading" className="mb-12">
              <div className="flex flex-col justify-between gap-3 border-b border-brand-primary/10 pb-4 sm:flex-row sm:items-center">
                <div>
                  <h2 id="admin-courses-heading" className="text-xl font-semibold text-brand-primary">Course catalog</h2>
                  <p className="mt-1 text-sm text-slate-500">Manage course details, lessons, quizzes, and visibility.</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={handleImportCatalog} disabled={isImporting} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-brand-primary/15 px-4 text-sm font-semibold text-brand-primary hover:bg-brand-sky/15 disabled:opacity-60">
                    <FiRefreshCw aria-hidden="true" className="size-4" />
                    {isImporting ? "Importing..." : "Add missing catalog courses"}
                  </button>
                  <button type="button" onClick={() => setIsCreating(true)} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-brand-primary px-4 text-sm font-semibold text-white hover:bg-brand-secondary">
                    <FiPlus aria-hidden="true" className="size-4" /> New course
                  </button>
                </div>
              </div>

              {isLoading ? (
                <p className="border-b border-brand-primary/10 py-6 text-sm text-slate-500">Loading courses...</p>
              ) : courses.length ? (
                <div className="divide-y divide-brand-primary/10">
                  {courses.map((course) => (
                    <article key={course._id || course.slug} className="flex flex-col justify-between gap-4 py-5 sm:flex-row sm:items-center">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-brand-sky/20 px-2.5 py-1 text-[11px] font-semibold text-brand-primary">{course.category}</span>
                          <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${course.isPublished ? "bg-emerald-50 text-emerald-800" : "bg-slate-100 text-slate-600"}`}>
                            {course.isPublished ? "Published" : "Draft"}
                          </span>
                          <span className="text-xs text-slate-500">{course.lessons?.length || 0} lessons · {course.quizzes?.length || 0} quizzes</span>
                        </div>
                        <h3 className="mt-2 truncate text-lg font-semibold text-brand-primary">{course.title}</h3>
                        <p className="mt-1 line-clamp-2 text-sm text-slate-500">{course.description}</p>
                      </div>
                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <Link to={`/courses/${course.slug}`} className="inline-flex min-h-9 items-center rounded-lg border border-brand-primary/15 px-3 text-sm font-semibold text-brand-primary hover:bg-brand-sky/15">
                          Preview
                        </Link>
                        <button type="button" onClick={() => setEditorCourse(course)} className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-brand-primary/15 px-3 text-sm font-semibold text-brand-primary hover:bg-brand-sky/15">
                          <FiEdit3 aria-hidden="true" className="size-4" /> Edit
                        </button>
                        <button type="button" onClick={() => handlePublishToggle(course)} className="inline-flex min-h-9 items-center rounded-lg border border-brand-primary/15 px-3 text-sm font-semibold text-brand-primary hover:bg-brand-sky/15">
                          {course.isPublished ? "Unpublish" : "Publish"}
                        </button>
                        <button type="button" aria-label={`Delete ${course.title}`} onClick={() => handleDeleteCourse(course)} className="inline-flex size-9 items-center justify-center rounded-lg border border-red-200 text-red-700 hover:bg-red-50">
                          <FiTrash2 aria-hidden="true" className="size-4" />
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="border-b border-brand-primary/10 py-8">
                  <h3 className="font-semibold text-brand-primary">No courses are in the database yet.</h3>
                  <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                    Import the current public catalog to start managing it here. Add lesson content and quizzes before publishing courses for learners.
                  </p>
                </div>
              )}
            </section>

            <section aria-labelledby="enrollments-heading">
              <div className="flex items-center justify-between gap-4 border-b border-brand-primary/10 pb-4">
                <div>
                  <h2 id="enrollments-heading" className="inline-flex items-center gap-2 text-xl font-semibold text-brand-primary">
                    <FiUsers aria-hidden="true" className="size-5" /> Enrollment requests
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">Stripe payments approve access automatically; review manual payment requests here.</p>
                </div>
                {!isLoading && <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">{pendingEnrollments.length} pending</span>}
              </div>

              {isLoading ? (
                <p className="border-b border-brand-primary/10 py-6 text-sm text-slate-500">Loading enrollments...</p>
              ) : enrollments.length ? (
                <div className="divide-y divide-brand-primary/10">
                  {enrollments.map((enrollment) => (
                    <article key={enrollment._id} className="flex flex-col justify-between gap-4 py-5 sm:flex-row sm:items-center">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${enrollment.status === "approved" ? "bg-emerald-50 text-emerald-800" : enrollment.status === "rejected" ? "bg-red-50 text-red-800" : "bg-amber-50 text-amber-800"}`}>
                            {enrollment.status}
                          </span>
                          <span className="text-xs text-slate-500">{enrollment.user?.fullName || enrollment.user?.username || "Learner"} · {enrollment.user?.email || "No email"}</span>
                        </div>
                        <h3 className="mt-2 font-semibold text-brand-primary">{enrollment.course?.title || "Course"}</h3>
                        <p className="mt-1 text-sm text-slate-600">
                          {enrollment.paymentProvider === "stripe"
                            ? enrollment.amountPaidUsd !== null
                              ? `Paid with Stripe · $${Number(enrollment.amountPaidUsd).toFixed(2)} ${enrollment.currency || "USD"}`
                              : enrollment.status === "rejected"
                                ? "Stripe checkout was not completed"
                                : "Stripe checkout started; awaiting payment"
                            : enrollment.paymentProvider === "free"
                              ? "Free enrollment"
                              : `Manual payment reference: ${enrollment.paymentReference || "Not provided"}`}
                        </p>
                        {enrollment.paymentNote && <p className="mt-1 text-sm text-slate-500">{enrollment.paymentNote}</p>}
                      </div>
                      {enrollment.status === "pending" && enrollment.paymentProvider !== "stripe" && (
                        <div className="flex shrink-0 gap-2">
                          <button type="button" disabled={Boolean(updatingEnrollmentId)} onClick={() => handleEnrollmentStatus(enrollment, "approved")} className="inline-flex min-h-9 items-center gap-2 rounded-lg bg-emerald-700 px-3 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60">
                            <FiCheck aria-hidden="true" className="size-4" />
                            {updatingEnrollmentId === enrollment._id ? "Updating..." : "Approve"}
                          </button>
                          <button type="button" disabled={Boolean(updatingEnrollmentId)} onClick={() => handleEnrollmentStatus(enrollment, "rejected")} className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-red-200 px-3 text-sm font-semibold text-red-800 hover:bg-red-50 disabled:opacity-60">
                            <FiX aria-hidden="true" className="size-4" /> Reject
                          </button>
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              ) : (
                <p className="border-b border-brand-primary/10 py-8 text-sm text-slate-500">No enrollment requests yet.</p>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  )
}

export default Courses
