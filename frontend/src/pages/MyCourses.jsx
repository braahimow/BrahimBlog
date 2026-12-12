import { useEffect, useState } from "react"
import { Link, Navigate } from "react-router-dom"
import { useSelector } from "react-redux"
import { FiArrowRight, FiBookOpen, FiClock, FiRefreshCw } from "react-icons/fi"
import { selectCurrentUser } from "../redux/UserSlice"

const MyCourses = () => {
  const user = useSelector(selectCurrentUser)
  const [enrollments, setEnrollments] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState("")
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (!user) return undefined

    const controller = new AbortController()
    const loadEnrollments = async () => {
      setIsLoading(true)
      setError("")
      try {
        const response = await fetch("/api/courses/me/enrollments", {
          credentials: "include",
          signal: controller.signal,
        })
        const result = await response.json()
        if (!response.ok) throw new Error(result.error || "Your courses could not be loaded.")
        setEnrollments(Array.isArray(result) ? result : result.enrollments || [])
      } catch (requestError) {
        if (requestError.name !== "AbortError") {
          setError(requestError.message || "Your courses could not be loaded.")
        }
      } finally {
        if (!controller.signal.aborted) setIsLoading(false)
      }
    }

    loadEnrollments()
    return () => controller.abort()
  }, [user, reloadKey])

  if (!user) return <Navigate to="/signin" replace state={{ from: "/my-courses" }} />

  return (
    <main className="px-4 pb-20 pt-9 sm:px-6 sm:pt-14">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-col justify-between gap-4 border-b border-brand-primary/10 pb-8 sm:flex-row sm:items-end sm:pb-10">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-secondary">Your learning space</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-brand-primary sm:text-4xl">My courses</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
              Continue learning, check enrollment status, and find your completion certificates.
            </p>
          </div>
          <Link to="/courses" className="inline-flex min-h-10 items-center gap-2 self-start text-sm font-semibold text-brand-primary hover:text-brand-secondary sm:self-auto">
            Browse courses <FiArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </header>

        {error && (
          <div role="alert" className="mt-6 flex flex-col items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 sm:flex-row sm:items-center">
            <p className="text-sm text-red-800">{error}</p>
            <button type="button" onClick={() => setReloadKey((key) => key + 1)} className="inline-flex items-center gap-2 text-sm font-semibold text-red-800">
              <FiRefreshCw aria-hidden="true" className="size-4" /> Retry
            </button>
          </div>
        )}

        {isLoading ? (
          <div className="mt-6 grid gap-4 md:grid-cols-2" aria-label="Loading courses">
            {[0, 1].map((item) => <div key={item} className="h-52 animate-pulse rounded-2xl bg-brand-sky/15" />)}
          </div>
        ) : enrollments.length ? (
          <div className="mt-7 grid gap-5 md:grid-cols-2">
            {enrollments.map((enrollment) => {
              const course = enrollment.course || {}
              const lessonsCount = course.lessonCount ?? course.lessonsCount ?? course.lessons?.length ?? 0
              const completedCount = enrollment.completedLessons?.length ?? enrollment.progress?.completedLessons?.length ?? 0
              const progress = lessonsCount ? Math.min(100, Math.round((completedCount / lessonsCount) * 100)) : 0
              const isApproved = enrollment.status === "approved"
              const canResumeStripe = ["pending", "rejected"].includes(enrollment.status)
                && enrollment.paymentProvider === "stripe"

              return (
                <article key={enrollment._id} className="rounded-2xl border border-brand-primary/10 bg-white/85 p-5 shadow-[0_12px_35px_-28px_rgba(8,98,136,0.35)] sm:p-6">
                  <div className="flex items-start justify-between gap-3">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-sky/20 text-brand-primary">
                      <FiBookOpen aria-hidden="true" className="size-5" />
                    </span>
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${isApproved ? "bg-emerald-50 text-emerald-800" : enrollment.status === "rejected" ? "bg-red-50 text-red-800" : "bg-amber-50 text-amber-800"}`}>
                      {enrollment.status}
                    </span>
                  </div>
                  <p className="mt-4 text-xs font-semibold uppercase tracking-[0.13em] text-brand-secondary">{course.category || "Maalmo course"}</p>
                  <h2 className="mt-1 text-xl font-semibold leading-snug text-brand-primary">{course.title || "Course"}</h2>
                  {course.duration && (
                    <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-slate-500">
                      <FiClock aria-hidden="true" className="size-3.5" /> {course.duration}
                    </p>
                  )}

                  {isApproved ? (
                    <>
                      <div className="mt-5">
                        <div className="flex justify-between text-xs text-slate-500">
                          <span>Course progress</span>
                          <span>{progress}%</span>
                        </div>
                        <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                          <div className="h-full rounded-full bg-brand-secondary transition-[width]" style={{ width: `${progress}%` }} />
                        </div>
                      </div>
                      <Link to={`/learn/${course.slug}`} className="mt-5 inline-flex min-h-10 items-center gap-2 rounded-xl bg-brand-primary px-4 text-sm font-semibold text-white hover:bg-brand-secondary">
                        Continue learning <FiArrowRight aria-hidden="true" className="size-4" />
                      </Link>
                    </>
                  ) : (
                    <>
                      <p className="mt-4 text-sm leading-6 text-slate-600">
                        {canResumeStripe
                          ? enrollment.status === "pending"
                            ? "Your Stripe checkout is not complete yet. Finish payment to unlock the course."
                            : "The previous Stripe checkout was not completed. You can try paying again."
                          : enrollment.status === "pending"
                            ? "Your enrollment is awaiting admin approval. You’ll be able to open the lessons once it is approved."
                            : "This enrollment was not approved. Contact us or submit a new request from the course page."}
                      </p>
                      {canResumeStripe && course.slug && (
                        <Link to={`/courses/${course.slug}`} className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-xl border border-brand-primary/15 px-4 text-sm font-semibold text-brand-primary hover:bg-brand-sky/15">
                          {enrollment.status === "pending" ? "Continue checkout" : "Try payment again"} <FiArrowRight aria-hidden="true" className="size-4" />
                        </Link>
                      )}
                    </>
                  )}
                  {(enrollment.certificate?.certificateId || enrollment.certificate?.identifier) && (
                    <Link to={`/learn/${course.slug}`} className="ml-3 text-sm font-semibold text-brand-primary underline underline-offset-4 hover:text-brand-secondary">
                      View certificate
                    </Link>
                  )}
                </article>
              )
            })}
          </div>
        ) : (
          <section className="mt-8 rounded-2xl border border-dashed border-brand-primary/20 bg-white/65 px-5 py-12 text-center">
            <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-brand-sky/20 text-brand-primary">
              <FiBookOpen aria-hidden="true" className="size-6" />
            </span>
            <h2 className="mt-4 text-xl font-semibold text-brand-primary">Your learning starts here.</h2>
            <p className="mt-2 text-sm text-slate-500">Browse the catalog and request enrollment in a course that interests you.</p>
            <Link to="/courses" className="mt-5 inline-flex min-h-10 items-center gap-2 rounded-xl bg-brand-primary px-4 text-sm font-semibold text-white hover:bg-brand-secondary">
              Browse courses <FiArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </section>
        )}
      </div>
    </main>
  )
}

export default MyCourses
