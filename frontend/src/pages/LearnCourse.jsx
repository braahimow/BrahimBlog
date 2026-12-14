import { useEffect, useState } from "react"
import { Link, Navigate, useParams } from "react-router-dom"
import { useSelector } from "react-redux"
import { FiArrowLeft, FiAward, FiCheck, FiClock, FiExternalLink, FiRefreshCw } from "react-icons/fi"
import { selectCurrentUser } from "../redux/UserSlice"
import { getLessonVideoSource } from "../utils/courseVideo"

const LearnCourse = () => {
  const { slug } = useParams()
  const user = useSelector(selectCurrentUser)
  const [course, setCourse] = useState(null)
  const [enrollment, setEnrollment] = useState(null)
  const [lessons, setLessons] = useState([])
  const [quizzes, setQuizzes] = useState([])
  const [answers, setAnswers] = useState({})
  const [quizResults, setQuizResults] = useState({})
  const [certificate, setCertificate] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [activeAction, setActiveAction] = useState("")
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (!user) return undefined

    const controller = new AbortController()
    const loadCourse = async () => {
      setIsLoading(true)
      setError("")
      try {
        const response = await fetch(`/api/courses/${encodeURIComponent(slug)}/learn`, {
          credentials: "include",
          signal: controller.signal,
        })
        const result = await response.json()
        if (!response.ok) throw new Error(result.error || "Course lessons could not be loaded.")

        const loadedCourse = result.course || result
        setCourse(loadedCourse)
        setEnrollment(result.enrollment || null)
        setLessons(result.lessons || loadedCourse.lessons || [])
        setQuizzes(result.quizzes || loadedCourse.quizzes || [])
      } catch (requestError) {
        if (requestError.name !== "AbortError") {
          setError(requestError.message || "Course lessons could not be loaded.")
        }
      } finally {
        if (!controller.signal.aborted) setIsLoading(false)
      }
    }

    loadCourse()
    return () => controller.abort()
  }, [user, slug, reloadKey])

  if (!user) return <Navigate to="/signin" replace state={{ from: `/learn/${slug}` }} />

  const completedLessons = new Set(
    (enrollment?.completedLessons || []).map((lesson) =>
      typeof lesson === "string" ? lesson : lesson._id,
    ),
  )
  const persistedPassedQuizIds = new Set(
    (enrollment?.quizAttempts || [])
      .filter((attempt) => attempt.passed)
      .map((attempt) => String(attempt.quizId || attempt.quiz?._id || attempt.quiz)),
  )

  const markLessonComplete = async (lesson) => {
    setActiveAction(`lesson-${lesson._id}`)
    setError("")
    setNotice("")
    try {
      const response = await fetch(`/api/courses/${encodeURIComponent(slug)}/lessons/${encodeURIComponent(lesson._id)}/progress`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ completed: true }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || "Lesson progress could not be saved.")
      setEnrollment(result.enrollment || result)
      setNotice("Lesson marked complete.")
    } catch (requestError) {
      setError(requestError.message || "Lesson progress could not be saved.")
    } finally {
      setActiveAction("")
    }
  }

  const submitQuiz = async (quiz) => {
    const quizAnswers = quiz.questions.map((question) => ({
      questionId: question._id,
      answerIndex: answers[question._id],
    }))
    if (quizAnswers.some((answer) => !Number.isInteger(answer.answerIndex))) {
      setError("Answer every question before submitting the quiz.")
      return
    }

    setActiveAction(`quiz-${quiz._id}`)
    setError("")
    setNotice("")
    try {
      const response = await fetch(`/api/courses/${encodeURIComponent(slug)}/quiz`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quizId: quiz._id, answers: quizAnswers }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || "Quiz results could not be saved.")
      setQuizResults((current) => ({ ...current, [quiz._id]: result }))
      if (result.enrollment) setEnrollment(result.enrollment)
      setNotice(result.passed ? "Quiz passed. Your result has been saved." : "Your score is saved. Review the lessons and try again.")
    } catch (requestError) {
      setError(requestError.message || "Quiz results could not be saved.")
    } finally {
      setActiveAction("")
    }
  }

  const loadCertificate = async () => {
    setActiveAction("certificate")
    setError("")
    try {
      const response = await fetch(`/api/courses/${encodeURIComponent(slug)}/certificate`, {
        credentials: "include",
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || "Certificate is not available yet.")
      setCertificate(result.certificate || result)
    } catch (requestError) {
      setError(requestError.message || "Certificate is not available yet.")
    } finally {
      setActiveAction("")
    }
  }

  const allQuizzesPassed = quizzes.every((quiz) =>
    quizResults[quiz._id]?.passed || persistedPassedQuizIds.has(String(quiz._id)),
  )
  const isComplete = lessons.length > 0
    && completedLessons.size >= lessons.length
    && (quizzes.length === 0 || allQuizzesPassed)
  const progress = lessons.length
    ? Math.round((Math.min(completedLessons.size, lessons.length) / lessons.length) * 100)
    : 0

  return (
    <main className="px-4 pb-20 pt-9 sm:px-6 sm:pt-14">
      <div className="mx-auto max-w-4xl">
        <Link to="/my-courses" className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-brand-primary hover:text-brand-secondary">
          <FiArrowLeft aria-hidden="true" className="size-4" /> My courses
        </Link>

        {error && (
          <div role="alert" className="mt-5 flex flex-col items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 sm:flex-row sm:items-center">
            <p className="text-sm text-red-800">{error}</p>
            <button type="button" onClick={() => setReloadKey((key) => key + 1)} className="inline-flex items-center gap-2 text-sm font-semibold text-red-800">
              <FiRefreshCw aria-hidden="true" className="size-4" /> Retry
            </button>
          </div>
        )}
        {notice && <p role="status" className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}

        {isLoading ? (
          <div className="mt-6 h-96 animate-pulse rounded-3xl bg-brand-sky/15" aria-label="Loading course" />
        ) : !error && course ? (
          <>
            <header className="mt-5 rounded-3xl bg-brand-primary p-6 text-white sm:p-9">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-sky">{course.category}</p>
              <h1 className="mt-2 text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">{course.title}</h1>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-white/75">{course.description}</p>
              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 text-sm text-white/75">
                <span className="inline-flex items-center gap-2"><FiClock aria-hidden="true" className="size-4" /> {course.duration || "Self-paced"}</span>
                <span>{completedLessons.size} of {lessons.length} lessons complete</span>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/15">
                <div className="h-full rounded-full bg-[#d6f27a] transition-[width]" style={{ width: `${progress}%` }} />
              </div>
            </header>

            {lessons.length ? (
              <section aria-labelledby="lessons-heading" className="mt-9">
                <div className="flex items-end justify-between gap-4 border-b border-brand-primary/10 pb-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-secondary">Your learning path</p>
                    <h2 id="lessons-heading" className="mt-1 text-2xl font-semibold text-brand-primary">Lessons</h2>
                  </div>
                  <span className="text-sm text-slate-500">{progress}% complete</span>
                </div>
                <div className="mt-5 space-y-4">
                  {lessons.map((lesson, index) => {
                    const isCompleted = completedLessons.has(lesson._id)
                    const videoSource = lesson.videoUrl ? getLessonVideoSource(lesson.videoUrl) : null
                    return (
                      <article key={lesson._id} className="rounded-2xl border border-brand-primary/10 bg-white/85 p-5 sm:p-6">
                        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brand-secondary">Lesson {index + 1}</p>
                            <h3 className="mt-1 text-lg font-semibold text-brand-primary">{lesson.title}</h3>
                          </div>
                          {isCompleted ? (
                            <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
                              <FiCheck aria-hidden="true" className="size-3.5" /> Completed
                            </span>
                          ) : (
                            <button type="button" disabled={Boolean(activeAction)} onClick={() => markLessonComplete(lesson)} className="inline-flex min-h-9 items-center justify-center gap-2 self-start rounded-lg border border-brand-primary/15 px-3 text-xs font-semibold text-brand-primary hover:bg-brand-sky/15 disabled:opacity-60">
                              <FiCheck aria-hidden="true" className="size-4" />
                              {activeAction === `lesson-${lesson._id}` ? "Saving..." : "Mark complete"}
                            </button>
                          )}
                        </div>
                        {lesson.videoUrl && (
                          videoSource?.type === "embed" ? (
                            <div className="mt-4 aspect-video overflow-hidden rounded-xl bg-black">
                              <iframe
                                src={videoSource.src}
                                title={`${lesson.title} video`}
                                loading="lazy"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                allowFullScreen
                                referrerPolicy="strict-origin-when-cross-origin"
                                className="size-full"
                              />
                            </div>
                          ) : videoSource?.type === "file" ? (
                            <video
                              controls
                              playsInline
                              preload="metadata"
                              className="mt-4 aspect-video w-full rounded-xl bg-black object-contain"
                            >
                              <source src={videoSource.src} />
                              Your browser does not support this video format.
                            </video>
                          ) : (
                            <a
                              href={lesson.videoUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-brand-primary underline underline-offset-4 hover:text-brand-secondary"
                            >
                              <FiExternalLink aria-hidden="true" className="size-4" /> Open lesson video
                            </a>
                          )
                        )}
                        <div className="course-lesson-content mt-4 whitespace-pre-wrap text-sm leading-7 text-slate-700">
                          {lesson.content}
                        </div>
                      </article>
                    )
                  })}
                </div>
              </section>
            ) : (
              <p className="mt-7 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm leading-6 text-amber-900">
                Course lessons have not been added yet. Please check back later or contact the course administrator.
              </p>
            )}

            {quizzes.length > 0 && (
              <section aria-labelledby="quizzes-heading" className="mt-10">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-secondary">Check your understanding</p>
                <h2 id="quizzes-heading" className="mt-1 text-2xl font-semibold text-brand-primary">Course quizzes</h2>
                <div className="mt-5 space-y-5">
                  {quizzes.map((quiz) => (
                    <form key={quiz._id} onSubmit={(event) => { event.preventDefault(); submitQuiz(quiz) }} className="rounded-2xl border border-brand-primary/10 bg-white/85 p-5 sm:p-6">
                      <h3 className="text-lg font-semibold text-brand-primary">{quiz.title}</h3>
                      <div className="mt-4 space-y-5">
                        {quiz.questions?.map((question, index) => (
                          <fieldset key={question._id} className="border-t border-brand-primary/10 pt-4">
                            <legend className="max-w-full text-sm font-semibold leading-6 text-brand-primary">{index + 1}. {question.prompt}</legend>
                            <div className="mt-3 space-y-2">
                              {question.options?.map((option, optionIndex) => (
                                <label key={optionIndex} className="flex cursor-pointer items-start gap-3 rounded-xl border border-brand-primary/10 px-3 py-2.5 text-sm text-slate-700 hover:bg-brand-sky/10">
                                  <input
                                    type="radio"
                                    name={`${quiz._id}-${question._id}`}
                                    checked={answers[question._id] === optionIndex}
                                    onChange={() => setAnswers((current) => ({ ...current, [question._id]: optionIndex }))}
                                    className="mt-0.5 accent-brand-primary"
                                  />
                                  {option}
                                </label>
                              ))}
                            </div>
                          </fieldset>
                        ))}
                      </div>
                      {quizResults[quiz._id] && (
                        <p className={`mt-4 text-sm font-semibold ${quizResults[quiz._id].passed ? "text-emerald-800" : "text-amber-800"}`}>
                          Latest result: {quizResults[quiz._id].score}% — {quizResults[quiz._id].passed ? "Passed" : "Not passed yet"}
                        </p>
                      )}
                      <button type="submit" disabled={Boolean(activeAction)} className="mt-5 inline-flex min-h-10 items-center gap-2 rounded-xl bg-brand-primary px-4 text-sm font-semibold text-white hover:bg-brand-secondary disabled:opacity-60">
                        {activeAction === `quiz-${quiz._id}` ? "Submitting..." : "Submit quiz"}
                      </button>
                    </form>
                  ))}
                </div>
              </section>
            )}

            <section aria-labelledby="certificate-heading" className="mt-10 rounded-2xl border border-brand-primary/10 bg-white/75 p-5 sm:p-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                    <FiAward aria-hidden="true" className="size-5" />
                  </span>
                  <div>
                    <h2 id="certificate-heading" className="font-semibold text-brand-primary">Completion certificate</h2>
                    <p className="mt-1 text-sm leading-6 text-slate-500">
                      Complete every lesson and pass all course quizzes to unlock your certificate.
                    </p>
                  </div>
                </div>
                {isComplete && (
                  <button type="button" disabled={activeAction === "certificate"} onClick={loadCertificate} className="min-h-10 shrink-0 rounded-xl bg-brand-primary px-4 text-sm font-semibold text-white hover:bg-brand-secondary disabled:opacity-60">
                    {activeAction === "certificate" ? "Preparing..." : "Get certificate"}
                  </button>
                )}
              </div>
              {certificate && (
                <div className="course-certificate-print mt-5 rounded-xl border-2 border-brand-secondary/30 bg-brand-sky/10 p-6 text-center">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-secondary">Certificate of completion</p>
                  <h3 className="mt-3 text-2xl font-semibold text-brand-primary">{course.title}</h3>
                  <p className="mt-2 text-sm text-slate-600">Awarded to {certificate.learnerName || certificate.learner?.fullName || user.fullName || user.username}</p>
                  <p className="mt-3 text-xs text-slate-500">Certificate ID: {certificate.certificateId || certificate.identifier || certificate.id}</p>
                  <button type="button" onClick={() => window.print()} className="mt-4 text-sm font-semibold text-brand-primary underline underline-offset-4 hover:text-brand-secondary">
                    Print or save certificate
                  </button>
                </div>
              )}
            </section>
          </>
        ) : null}
      </div>
    </main>
  )
}

export default LearnCourse
