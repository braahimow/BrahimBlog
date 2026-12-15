import { useEffect, useState } from "react"
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom"
import { useSelector } from "react-redux"
import { FiArrowLeft, FiArrowRight, FiArrowUpRight, FiBookOpen, FiClock } from "react-icons/fi"
import CourseCard from "../components/CourseCard"
import { courses as localCourses, decorateCourse } from "../data/courses"
import { selectCurrentUser } from "../redux/UserSlice"
import { hasPermission } from "../utils/permissions"

const CourseDetail = () => {
  const { slug } = useParams()
  const user = useSelector(selectCurrentUser)
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [course, setCourse] = useState(null)
  const [relatedCourses, setRelatedCourses] = useState([])
  const [enrollment, setEnrollment] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isPreview, setIsPreview] = useState(false)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const [paymentReference, setPaymentReference] = useState("")
  const [paymentNote, setPaymentNote] = useState("")
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    const loadCourse = async () => {
      setIsLoading(true)
      setError("")
      setNotice("")
      try {
        const courseResponse = await fetch(`/api/courses/${encodeURIComponent(slug)}`, { signal: controller.signal })
        const courseResult = await courseResponse.json()
        let currentCourse
        if (!courseResponse.ok) {
          if (courseResponse.status === 404) {
            const preview = localCourses.find((item) => item.slug === slug)
            if (preview) {
              currentCourse = decorateCourse(preview)
              setCourse(currentCourse)
              setIsPreview(true)
            } else {
              throw new Error(courseResult.error || "Course not found.")
            }
          } else {
            throw new Error(courseResult.error || "Course could not be loaded.")
          }
        } else {
          currentCourse = decorateCourse(courseResult.course || courseResult)
          setCourse(currentCourse)
          setIsPreview(false)
        }

        const catalogResponse = await fetch("/api/courses", { signal: controller.signal })
        if (catalogResponse.ok) {
          const catalogResult = await catalogResponse.json()
          const catalog = Array.isArray(catalogResult) ? catalogResult : catalogResult.courses || []
          setRelatedCourses(catalog
            .map(decorateCourse)
            .filter((item) => item.categorySlug === currentCourse.categorySlug && item.slug !== slug)
            .slice(0, 3))
        } else {
          const localCategorySlug = currentCourse.categorySlug
          setRelatedCourses(localCourses.filter((item) =>
            item.categorySlug === localCategorySlug && item.slug !== slug,
          ).map(decorateCourse).slice(0, 3))
          const catalogResult = await catalogResponse.json()
          setError(catalogResult.error || "Related courses could not be loaded.")
        }
      } catch (requestError) {
        if (requestError.name !== "AbortError") {
          setError(requestError.message || "Course could not be loaded.")
        }
      } finally {
        if (!controller.signal.aborted) setIsLoading(false)
      }
    }

    loadCourse()
    return () => controller.abort()
  }, [slug, reloadKey])

  useEffect(() => {
    if (!user) {
      return undefined
    }

    const controller = new AbortController()
    const loadEnrollment = async () => {
      try {
        const response = await fetch("/api/courses/me/enrollments", {
          credentials: "include",
          signal: controller.signal,
        })
        const result = await response.json()
        if (!response.ok) throw new Error(result.error || "Your enrollment status could not be loaded.")
        const enrollments = Array.isArray(result) ? result : result.enrollments || []
        const currentEnrollment = enrollments.find((item) =>
          item.course?.slug === slug || item.courseSlug === slug,
        )
        setEnrollment(currentEnrollment || null)
      } catch (requestError) {
        if (requestError.name !== "AbortError") {
          setError(requestError.message || "Your enrollment status could not be loaded.")
        }
      }
    }

    loadEnrollment()
    return () => controller.abort()
  }, [user, slug, reloadKey])

  const handleEnrollment = async (event) => {
    event.preventDefault()
    if (!user) {
      navigate("/signin", { state: { returnTo: `/courses/${slug}` } })
      return
    }
    if (isPreview) return

    setIsSubmitting(true)
    setError("")
    setNotice("")
    try {
      const response = await fetch(`/api/courses/${encodeURIComponent(slug)}/enroll`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentReference, paymentNote }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || "Your enrollment request could not be submitted.")
      const newEnrollment = result.enrollment || result
      setEnrollment(newEnrollment)
      setNotice(newEnrollment.status === "approved"
        ? "You’re enrolled. Open your course to start learning."
        : "Your request was submitted. Course access will open after an administrator approves it.")
      setPaymentReference("")
      setPaymentNote("")
    } catch (requestError) {
      setError(requestError.message || "Your enrollment request could not be submitted.")
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleStripeCheckout = async () => {
    if (!user) {
      navigate("/signin", { state: { returnTo: `/courses/${slug}` } })
      return
    }

    setIsSubmitting(true)
    setError("")
    try {
      const response = await fetch(`/api/payments/courses/${encodeURIComponent(slug)}/checkout`, {
        method: "POST",
        credentials: "include",
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || "Secure checkout could not be started.")
      if (!result.url) throw new Error("Stripe did not return a checkout link.")
      window.location.assign(result.url)
    } catch (requestError) {
      setError(requestError.message || "Secure checkout could not be started.")
      setIsSubmitting(false)
    }
  }

  if (isLoading) {
    return (
      <main className="px-4 py-10 sm:px-6">
        <div className="mx-auto h-96 max-w-6xl animate-pulse rounded-3xl bg-brand-sky/15" aria-label="Loading course" />
      </main>
    )
  }

  if (error && !course) {
    return (
      <main className="px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-3xl rounded-2xl border border-red-200 bg-red-50 p-8 text-center">
          <h1 className="text-2xl font-semibold text-brand-primary">Course unavailable</h1>
          <p role="alert" className="mt-2 text-sm text-red-800">{error}</p>
          <button type="button" onClick={() => setReloadKey((key) => key + 1)} className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-brand-primary hover:text-brand-secondary">
            Retry <FiArrowRight aria-hidden="true" className="size-4" />
          </button>
        </div>
      </main>
    )
  }

  if (!course) return null

  const CategoryIcon = course.categoryIcon
  const isApproved = enrollment?.status === "approved"
  const isPending = enrollment?.status === "pending" && enrollment.paymentProvider !== "stripe"
  const isRejected = enrollment?.status === "rejected"
  const isFree = Number(course.priceUsd) === 0
  const canRequestPaidEnrollment = Boolean(course.paymentInstructions?.trim())
  const checkoutCancelled = searchParams.get("checkout") === "cancelled"
  const enrollmentLink = `/contact?topic=${encodeURIComponent("Course enrollment")}&course=${encodeURIComponent(course.title)}`

  return (
    <main className="px-4 pb-20 pt-9 sm:px-6 sm:pt-14">
      <div className="mx-auto max-w-6xl">
        <Link to="/courses" className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-brand-primary transition-colors hover:text-brand-secondary">
          <FiArrowLeft aria-hidden="true" className="size-4" /> All courses
        </Link>

        {isPreview && (
          <p role="status" className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">
            This is a catalog preview. Enrollment and lessons will become available when an administrator imports and publishes this course.
          </p>
        )}
        {error && <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
        {notice && <p role="status" className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}
        {checkoutCancelled && (
          <p role="status" className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            Stripe checkout was canceled. No new course payment was completed.
          </p>
        )}

        <section className="mt-5 grid overflow-hidden rounded-3xl border border-brand-primary/10 bg-white/85 shadow-[0_18px_55px_-38px_rgba(8,98,136,0.45)] lg:grid-cols-[minmax(0,1.25fr)_minmax(19rem,0.75fr)]">
          <div className={`relative flex min-h-72 flex-col justify-between overflow-hidden p-6 sm:min-h-96 sm:p-10 ${course.theme.background}`}>
            <span aria-hidden="true" className={`absolute -right-16 -top-20 size-72 rounded-full blur-3xl ${course.theme.glow}`} />
            <span aria-hidden="true" className={`absolute -bottom-24 left-1/4 size-64 rounded-full blur-3xl ${course.theme.glow}`} />
            <p className="relative text-xs font-semibold uppercase tracking-[0.18em] text-brand-primary/70">
              MAALMO · COURSE DETAILS
            </p>
            <div className="relative mt-12">
              <span className={`mb-5 inline-flex size-14 items-center justify-center rounded-2xl bg-white/85 shadow-sm ${course.theme.foreground}`}>
                <CategoryIcon aria-hidden="true" className="size-7" />
              </span>
              <p className={`text-xs font-semibold uppercase tracking-[0.15em] ${course.theme.foreground}`}>{course.category}</p>
              <h1 className="mt-2 max-w-3xl text-3xl font-semibold leading-tight tracking-tight text-brand-primary sm:text-4xl">
                {course.title}
              </h1>
              <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-700 sm:text-base">{course.description}</p>
            </div>
          </div>

          <aside className="flex flex-col justify-between p-6 sm:p-8 lg:p-9">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-secondary">Course overview</p>
              <h2 className="mt-2 text-xl font-semibold text-brand-primary">Your next skill starts here.</h2>
              <dl className="mt-6 divide-y divide-brand-primary/10 border-y border-brand-primary/10">
                <div className="flex items-center justify-between gap-4 py-4">
                  <dt className="text-sm text-slate-500">Level</dt>
                  <dd className="text-sm font-semibold text-brand-primary">{course.level}</dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-4">
                  <dt className="inline-flex items-center gap-2 text-sm text-slate-500"><FiClock aria-hidden="true" className="size-4" /> Duration</dt>
                  <dd className="text-sm font-semibold text-brand-primary">{course.duration || "Self-paced"}</dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-4">
                  <dt className="text-sm text-slate-500">Course price</dt>
                  <dd className="text-sm font-semibold text-brand-primary">{isFree ? "Free" : `$${Number(course.priceUsd).toFixed(2)} USD`}</dd>
                </div>
              </dl>
              {isPreview && (
                <p className="mt-3 text-xs leading-5 text-amber-800">
                  Displayed price and duration are sample estimates for this preview.
                </p>
              )}

              {isPreview ? (
                <p className="mt-4 text-sm leading-6 text-slate-500">Enrollment is not available for previews.</p>
              ) : isApproved ? (
                <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm leading-6 text-emerald-900">
                  Your enrollment is approved. Course lessons are ready.
                </p>
              ) : isPending ? (
                <p className="mt-4 rounded-xl bg-amber-50 p-3 text-sm leading-6 text-amber-900">
                  Your payment request is awaiting administrator approval.
                </p>
              ) : isRejected ? (
                <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm leading-6 text-red-900">
                  {enrollment.paymentProvider === "stripe"
                    ? "The previous Stripe checkout was not completed. You can try paying again."
                    : "Your previous request was not approved. Review the instructions and submit a new request."}
                </p>
              ) : (
                <div className="mt-4 text-sm leading-6 text-slate-600">
                  {isFree ? (
                    <p>Enroll for free and start learning right away.</p>
                  ) : (
                    <p>Pay securely with Stripe Checkout. Your course access opens after Stripe confirms payment.</p>
                  )}
                </div>
              )}
            </div>

            {isApproved ? (
              <Link to={`/learn/${course.slug}`} className="mt-7 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-secondary">
                <FiBookOpen aria-hidden="true" className="size-4" /> Go to course
              </Link>
            ) : isPending ? (
              <Link to="/my-courses" className="mt-7 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-brand-primary/15 px-5 text-sm font-semibold text-brand-primary hover:bg-brand-sky/15">
                Check enrollment status <FiArrowRight aria-hidden="true" className="size-4" />
              </Link>
            ) : isPreview ? (
              hasPermission(user, "roles", "manage") && (
                <Link to="/admin/courses" className="mt-7 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white hover:bg-brand-secondary">
                  Configure this course <FiArrowUpRight aria-hidden="true" className="size-4" />
                </Link>
              )
            ) : isFree ? (
              user ? (
                <form onSubmit={handleEnrollment} className="mt-6 space-y-3">
                  <button type="submit" disabled={isSubmitting} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-secondary disabled:cursor-wait disabled:opacity-60">
                    <FiArrowRight aria-hidden="true" className="size-4" />
                    {isSubmitting ? "Enrolling..." : "Enroll for free"}
                  </button>
                  <p className="text-xs leading-5 text-slate-500">Free enrollment gives immediate access.</p>
                </form>
              ) : (
                <div className="mt-6 space-y-3">
                  <Link
                    to="/signup"
                    state={{ returnTo: `/courses/${slug}` }}
                    className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-secondary"
                  >
                    Create a free account <FiArrowRight aria-hidden="true" className="size-4" />
                  </Link>
                  <Link
                    to="/signin"
                    state={{ returnTo: `/courses/${slug}` }}
                    className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-brand-primary/15 px-5 text-sm font-semibold text-brand-primary transition-colors hover:bg-brand-sky/15"
                  >
                    Already have an account? Sign in
                  </Link>
                  <p className="text-xs leading-5 text-slate-500">No payment required. Create an account, then enroll to start learning.</p>
                </div>
              )
            ) : (
              <div className="mt-6 space-y-3">
                {!user ? (
                  <button
                    type="button"
                    onClick={() => navigate("/signin", { state: { returnTo: `/courses/${slug}` } })}
                    className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-secondary"
                  >
                    Sign in to purchase <FiArrowRight aria-hidden="true" className="size-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleStripeCheckout}
                    disabled={isSubmitting}
                    className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-secondary disabled:cursor-wait disabled:opacity-60"
                  >
                    <FiArrowRight aria-hidden="true" className="size-4" />
                    {isSubmitting ? "Opening secure checkout..." : "Pay securely with Stripe"}
                  </button>
                )}
                <p className="text-xs leading-5 text-slate-500">
                  Card and other available payment methods are collected securely by Stripe.
                </p>
                {user && canRequestPaidEnrollment && (
                  <details className="rounded-xl border border-brand-primary/10 px-4 py-3">
                    <summary className="cursor-pointer text-sm font-semibold text-brand-primary">
                      Pay manually instead
                    </summary>
                    <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-600">{course.paymentInstructions}</p>
                    <form onSubmit={handleEnrollment} className="mt-4 space-y-3">
                      <label className="block text-xs font-semibold text-brand-primary" htmlFor="payment-reference">
                        Payment reference
                        <input
                          id="payment-reference"
                          value={paymentReference}
                          onChange={(event) => setPaymentReference(event.target.value)}
                          required
                          maxLength={120}
                          className="mt-1 min-h-10 w-full rounded-lg border border-brand-primary/15 bg-white px-3 text-sm font-normal outline-none focus:border-brand-secondary focus:ring-2 focus:ring-brand-sky/30"
                          placeholder="Reference or transaction ID"
                        />
                      </label>
                      <label className="block text-xs font-semibold text-brand-primary" htmlFor="payment-note">
                        Note (optional)
                        <textarea
                          id="payment-note"
                          value={paymentNote}
                          onChange={(event) => setPaymentNote(event.target.value)}
                          maxLength={500}
                          rows={2}
                          className="mt-1 w-full rounded-lg border border-brand-primary/15 bg-white px-3 py-2 text-sm font-normal outline-none focus:border-brand-secondary focus:ring-2 focus:ring-brand-sky/30"
                          placeholder="Add any useful payment details"
                        />
                      </label>
                      <button type="submit" disabled={isSubmitting} className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-brand-primary/15 px-4 text-sm font-semibold text-brand-primary hover:bg-brand-sky/15 disabled:cursor-wait disabled:opacity-60">
                        {isSubmitting ? "Submitting..." : "Submit manual payment for review"}
                      </button>
                    </form>
                  </details>
                )}
                {!canRequestPaidEnrollment && (
                  <Link to={enrollmentLink} className="text-sm font-semibold text-brand-primary underline underline-offset-4 hover:text-brand-secondary">
                    Ask a question about this course
                  </Link>
                )}
              </div>
            )}
          </aside>
        </section>

        {relatedCourses.length > 0 && (
          <section aria-labelledby="related-courses-heading" className="mt-12 sm:mt-16">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-secondary">Keep learning</p>
                <h2 id="related-courses-heading" className="mt-2 text-2xl font-semibold tracking-tight text-brand-primary">
                  More in {course.category}
                </h2>
              </div>
              <Link to="/courses" className="inline-flex min-h-10 items-center gap-2 self-start text-sm font-semibold text-brand-primary hover:text-brand-secondary sm:self-auto">
                Browse all courses <FiArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </div>
            <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {relatedCourses.map((relatedCourse) => (
                <CourseCard key={relatedCourse.slug} course={relatedCourse} />
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  )
}

export default CourseDetail
