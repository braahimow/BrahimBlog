import { useRef, useState } from "react"
import { FiImage, FiPlus, FiTrash2, FiUpload, FiX } from "react-icons/fi"

const emptyLesson = () => ({ title: "", content: "", videoUrl: "" })
const emptyQuestion = () => ({ prompt: "", options: ["", ""], correctOptionIndex: 0 })
const emptyQuiz = () => ({ title: "Course quiz", questions: [emptyQuestion()] })
const slugify = (value) => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
const MAX_THUMBNAIL_SIZE = 6 * 1024 * 1024

const getThumbnailUrl = (value) => {
  if (!value) return ""

  try {
    const url = new URL(value)
    const host = url.hostname.toLowerCase()
    let videoId = ""

    if (host === "youtu.be" || host === "www.youtu.be") {
      videoId = url.pathname.split("/").filter(Boolean)[0] || ""
    } else if (["youtube.com", "www.youtube.com", "m.youtube.com"].includes(host)) {
      const segments = url.pathname.split("/").filter(Boolean)
      if (url.pathname === "/watch") videoId = url.searchParams.get("v") || ""
      else if (["embed", "shorts", "live"].includes(segments[0])) videoId = segments[1] || ""
    }

    if (/^[\w-]{11}$/.test(videoId)) {
      return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`
    }
  } catch {
    return value
  }

  return value
}

const initialCourse = (course) => ({
  title: course?.title || "",
  slug: course?.slug || "",
  description: course?.description || "",
  category: course?.category || "",
  level: course?.level || "Beginner",
  duration: course?.duration || "",
  priceUsd: course?.priceUsd ?? 0,
  pricingConfirmed: course?.pricingConfirmed ?? false,
  thumbnailUrl: course?.thumbnailUrl || "",
  paymentInstructions: course?.paymentInstructions || "",
  isPublished: course?.isPublished ?? false,
  lessons: course?.lessons?.length
    ? course.lessons.map(({ title, content, videoUrl }) => ({ title, content, videoUrl }))
    : [emptyLesson()],
  quizzes: course?.quizzes?.length
    ? course.quizzes.map((quiz) => ({
      title: quiz.title || "",
      questions: quiz.questions?.length
        ? quiz.questions.map((question) => ({
          prompt: question.prompt || "",
          options: question.options?.length ? [...question.options] : ["", ""],
          correctOptionIndex: question.correctOptionIndex ?? 0,
        }))
        : [emptyQuestion()],
    }))
    : [],
})

const CourseEditor = ({ course, onSave, onCancel, isSaving }) => {
  const [form, setForm] = useState(() => initialCourse(course))
  const [formError, setFormError] = useState("")
  const [slugEdited, setSlugEdited] = useState(Boolean(course?.slug))
  const [thumbnailUpload, setThumbnailUpload] = useState("")
  const [thumbnailName, setThumbnailName] = useState("")
  const [thumbnailPreviewError, setThumbnailPreviewError] = useState("")
  const thumbnailInputRef = useRef(null)

  const updateField = (field, value) =>
    setForm((current) => ({
      ...current,
      [field]: value,
      ...(["priceUsd", "duration"].includes(field) && value !== current[field]
        ? { pricingConfirmed: false }
        : {}),
    }))

  const updateLesson = (index, field, value) =>
    setForm((current) => ({
      ...current,
      lessons: current.lessons.map((lesson, lessonIndex) =>
        lessonIndex === index ? { ...lesson, [field]: value } : lesson,
      ),
    }))

  const updateQuiz = (index, field, value) =>
    setForm((current) => ({
      ...current,
      quizzes: current.quizzes.map((quiz, quizIndex) =>
        quizIndex === index ? { ...quiz, [field]: value } : quiz,
      ),
    }))

  const updateQuestion = (quizIndex, questionIndex, field, value) =>
    setForm((current) => ({
      ...current,
      quizzes: current.quizzes.map((quiz, index) => index !== quizIndex
        ? quiz
        : {
          ...quiz,
          questions: quiz.questions.map((question, itemIndex) =>
            itemIndex === questionIndex ? { ...question, [field]: value } : question,
          ),
        }),
    }))

  const updateOption = (quizIndex, questionIndex, optionIndex, value) =>
    setForm((current) => ({
      ...current,
      quizzes: current.quizzes.map((quiz, index) => index !== quizIndex
        ? quiz
        : {
          ...quiz,
          questions: quiz.questions.map((question, itemIndex) =>
            itemIndex !== questionIndex
              ? question
              : {
                ...question,
                options: question.options.map((option, currentOptionIndex) =>
                  currentOptionIndex === optionIndex ? value : option,
                ),
              },
          ),
        }),
    }))

  const handleThumbnailFileChange = (event) => {
    const file = event.target.files?.[0]
    if (!file) return

    if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
      setFormError("Choose a JPG, PNG, WebP, or GIF image.")
      event.target.value = ""
      return
    }

    if (file.size > MAX_THUMBNAIL_SIZE) {
      setFormError("Choose an image smaller than 6 MB.")
      event.target.value = ""
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        setFormError("The image could not be opened. Try another file.")
        return
      }
      setThumbnailUpload(reader.result)
      setThumbnailName(file.name)
      setThumbnailPreviewError("")
      setFormError("")
    }
    reader.onerror = () => setFormError("The image could not be opened. Try another file.")
    reader.readAsDataURL(file)
  }

  const removeThumbnail = () => {
    setThumbnailUpload("")
    setThumbnailName("")
    setThumbnailPreviewError("")
    updateField("thumbnailUrl", "")
    if (thumbnailInputRef.current) thumbnailInputRef.current.value = ""
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    setFormError("")
    const slug = slugify(form.slug || form.title)

    if (!slug) {
      setFormError("Enter a course title using English letters or numbers so a URL slug can be created.")
      return
    }

    if (form.isPublished && Number(form.priceUsd) > 0 && !form.pricingConfirmed) {
      setFormError("Confirm the course price and duration before publishing a paid course.")
      return
    }

    const lessons = form.lessons.filter((lesson) => lesson.title.trim() || lesson.content.trim() || lesson.videoUrl.trim())
    const quizzes = form.quizzes
      .map((quiz) => ({
        ...quiz,
        questions: quiz.questions.filter((question) =>
          question.prompt.trim() && question.options.filter((option) => option.trim()).length >= 2,
        ),
      }))
      .filter((quiz) => quiz.questions.length)

    if (!lessons.length) {
      setFormError("Add at least one lesson before saving this course.")
      return
    }

    onSave({
      ...form,
      slug,
      thumbnailUrl: thumbnailUpload || getThumbnailUrl(form.thumbnailUrl.trim()),
      lessons,
      quizzes,
      priceUsd: Number(form.priceUsd),
    })
  }

  const fieldClass = "mt-1 w-full rounded-xl border border-brand-primary/15 bg-white px-3 py-2.5 text-sm text-brand-primary outline-none focus:border-brand-secondary focus:ring-2 focus:ring-brand-sky/30"
  const labelClass = "block text-sm font-medium text-brand-primary"

  return (
    <form onSubmit={handleSubmit} className="space-y-7 rounded-2xl border border-brand-primary/15 bg-white/80 p-5 sm:p-7">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-secondary">
            {course ? "Edit course" : "New course"}
          </p>
          <h2 className="mt-1 text-xl font-semibold text-brand-primary">
            Course details and learning content
          </h2>
        </div>
        <label className="inline-flex items-center gap-2 text-sm font-semibold text-brand-primary">
          <input
            type="checkbox"
            checked={form.isPublished}
            onChange={(event) => updateField("isPublished", event.target.checked)}
            className="size-4 accent-brand-primary"
          />
          Published
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className={labelClass}>
          Course title
          <input
            className={fieldClass}
            value={form.title}
            required
            maxLength={120}
            onChange={(event) => {
              const title = event.target.value
              setForm((current) => ({
                ...current,
                title,
                ...(!slugEdited ? { slug: slugify(title) } : {}),
              }))
            }}
          />
        </label>
        <label className={labelClass}>
          URL slug
          <input
            className={fieldClass}
            value={form.slug}
            maxLength={140}
            onChange={(event) => {
              setSlugEdited(true)
              updateField("slug", event.target.value)
            }}
            onBlur={() => updateField("slug", slugify(form.slug) || slugify(form.title))}
            placeholder="Generated from the course title"
          />
          <span className="mt-1 block text-xs font-normal text-slate-500">Generated from the title; edit it if you want a custom course URL.</span>
        </label>
        <label className={labelClass}>
          Category
          <input className={fieldClass} value={form.category} required maxLength={80} onChange={(event) => updateField("category", event.target.value)} placeholder="Python Programming" />
        </label>
        <label className={labelClass}>
          Level
          <select className={fieldClass} value={form.level} onChange={(event) => updateField("level", event.target.value)}>
            <option>Beginner</option>
            <option>Intermediate</option>
            <option>Advanced</option>
          </select>
        </label>
        <label className={labelClass}>
          Duration
          <input className={fieldClass} value={form.duration} required maxLength={120} onChange={(event) => updateField("duration", event.target.value)} placeholder="4 weeks" />
        </label>
        <div>
          <label className={labelClass} htmlFor="course-price">Price (USD)</label>
          <input id="course-price" className={fieldClass} type="number" min="0" step="0.01" value={form.priceUsd} onChange={(event) => updateField("priceUsd", event.target.value)} />
          <p className="mt-1 text-xs leading-5 text-slate-500">Set the price to 0 for free account registration with no payment.</p>
        </div>
        <div className="sm:col-span-2">
          <label className={labelClass} htmlFor="course-thumbnail-url">
            <FiImage aria-hidden="true" className="mr-1 inline size-4" /> Course thumbnail (optional)
          </label>
          <input
            id="course-thumbnail-url"
            className={fieldClass}
            type="url"
            value={form.thumbnailUrl}
            onChange={(event) => {
              updateField("thumbnailUrl", event.target.value)
              setThumbnailUpload("")
              setThumbnailName("")
              setThumbnailPreviewError("")
              if (thumbnailInputRef.current) thumbnailInputRef.current.value = ""
            }}
            placeholder="Paste a direct image URL or YouTube video URL"
          />
          <p className="mt-1 text-xs text-slate-500">
            YouTube video links are converted to their thumbnails. Or upload a JPG, PNG, WebP, or GIF (up to 6 MB); the uploaded file takes priority.
          </p>
          <label htmlFor="course-thumbnail-file" className="mt-3 inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-lg border border-brand-primary/15 px-3 text-sm font-semibold text-brand-primary hover:bg-brand-sky/15">
            <FiUpload aria-hidden="true" className="size-4" /> Choose image file
          </label>
          <input
            ref={thumbnailInputRef}
            id="course-thumbnail-file"
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            onChange={handleThumbnailFileChange}
            className="sr-only"
          />
          {(thumbnailUpload || form.thumbnailUrl) && (
            <div className="mt-3 flex items-start gap-3 rounded-xl border border-brand-primary/10 bg-white p-3">
              {!thumbnailPreviewError && (
                <img
                  src={thumbnailUpload || getThumbnailUrl(form.thumbnailUrl)}
                  alt="Course thumbnail preview"
                  className="size-20 rounded-lg object-cover"
                  onError={() => setThumbnailPreviewError("This thumbnail URL could not be previewed. Use a direct image URL or a YouTube video link.")}
                />
              )}
              <div className="min-w-0 flex-1 pt-1">
                <p className="truncate text-sm font-medium text-brand-primary">
                  {thumbnailUpload ? thumbnailName : "Thumbnail preview"}
                </p>
                {thumbnailPreviewError
                  ? <p role="alert" className="mt-1 text-xs text-red-700">{thumbnailPreviewError}</p>
                  : <p className="mt-1 text-xs text-slate-500">This image will appear on the course card.</p>}
              </div>
              <button
                type="button"
                onClick={removeThumbnail}
                aria-label="Remove course thumbnail"
                title="Remove course thumbnail"
                className="flex size-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-700"
              >
                <FiX aria-hidden="true" className="size-4" />
              </button>
            </div>
          )}
        </div>
        <label className={`${labelClass} sm:col-span-2`}>
          Course description
          <textarea className={fieldClass} rows={3} value={form.description} required maxLength={1200} onChange={(event) => updateField("description", event.target.value)} />
        </label>
        <label className={`${labelClass} sm:col-span-2`}>
          Manual payment instructions (optional)
          <textarea className={fieldClass} rows={3} value={form.paymentInstructions} maxLength={1200} onChange={(event) => updateField("paymentInstructions", event.target.value)} placeholder="Optional manual-payment instructions. Online checkout uses the website's Stripe configuration." />
        </label>
        {Number(form.priceUsd) > 0 && (
          <label className="flex items-start gap-2 text-sm leading-6 text-brand-primary sm:col-span-2">
            <input
              type="checkbox"
              checked={form.pricingConfirmed}
              onChange={(event) => updateField("pricingConfirmed", event.target.checked)}
              className="mt-1 size-4 accent-brand-primary"
            />
            I confirm the current price and duration are accurate for this paid course.
          </label>
        )}
      </div>

      <section aria-labelledby="course-lessons-heading">
        <div className="flex items-center justify-between gap-3 border-b border-brand-primary/10 pb-3">
          <div>
            <h3 id="course-lessons-heading" className="font-semibold text-brand-primary">Lessons</h3>
            <p className="mt-1 text-xs text-slate-500">Lesson content is visible only to approved learners.</p>
          </div>
          <button type="button" onClick={() => updateField("lessons", [...form.lessons, emptyLesson()])} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-brand-primary/15 px-3 text-xs font-semibold text-brand-primary hover:bg-brand-sky/20">
            <FiPlus aria-hidden="true" className="size-3.5" /> Add lesson
          </button>
        </div>
        <div className="mt-4 space-y-4">
          {form.lessons.map((lesson, index) => (
            <fieldset key={index} className="rounded-xl border border-brand-primary/10 p-4">
              <div className="flex items-center justify-between gap-3">
                <legend className="px-1 text-sm font-semibold text-brand-primary">Lesson {index + 1}</legend>
                {form.lessons.length > 1 && (
                  <button type="button" aria-label={`Remove lesson ${index + 1}`} onClick={() => updateField("lessons", form.lessons.filter((_, itemIndex) => itemIndex !== index))} className="flex size-8 items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-700">
                    <FiTrash2 aria-hidden="true" className="size-4" />
                  </button>
                )}
              </div>
              <label className={`${labelClass} mt-2`}>
                Lesson title
                <input className={fieldClass} value={lesson.title} required maxLength={160} onChange={(event) => updateLesson(index, "title", event.target.value)} />
              </label>
              <label className={`${labelClass} mt-3`}>
                Lesson content
                <textarea className={fieldClass} rows={5} value={lesson.content} required maxLength={20000} onChange={(event) => updateLesson(index, "content", event.target.value)} placeholder="Write the lesson content here." />
              </label>
              <label className={`${labelClass} mt-3`}>
                Lesson video URL (optional)
                <input className={fieldClass} type="url" value={lesson.videoUrl} onChange={(event) => updateLesson(index, "videoUrl", event.target.value)} placeholder="Paste a YouTube, Vimeo, or direct video link" />
              </label>
              <p className="mt-1 text-xs text-slate-500">
                YouTube and Vimeo videos play in the lesson. Direct MP4, WebM, or OGG links use the built-in player.
              </p>
            </fieldset>
          ))}
        </div>
      </section>

      <section aria-labelledby="course-quizzes-heading">
        <div className="flex items-center justify-between gap-3 border-b border-brand-primary/10 pb-3">
          <div>
            <h3 id="course-quizzes-heading" className="font-semibold text-brand-primary">Quizzes</h3>
            <p className="mt-1 text-xs text-slate-500">Learners need at least 70% to pass.</p>
          </div>
          <button type="button" onClick={() => updateField("quizzes", [...form.quizzes, emptyQuiz()])} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-brand-primary/15 px-3 text-xs font-semibold text-brand-primary hover:bg-brand-sky/20">
            <FiPlus aria-hidden="true" className="size-3.5" /> Add quiz
          </button>
        </div>
        {form.quizzes.length ? (
          <div className="mt-4 space-y-4">
            {form.quizzes.map((quiz, quizIndex) => (
              <fieldset key={quizIndex} className="rounded-xl border border-brand-primary/10 p-4">
                <div className="flex items-center justify-between gap-3">
                  <legend className="px-1 text-sm font-semibold text-brand-primary">Quiz {quizIndex + 1}</legend>
                  <button type="button" aria-label={`Remove quiz ${quizIndex + 1}`} onClick={() => updateField("quizzes", form.quizzes.filter((_, index) => index !== quizIndex))} className="flex size-8 items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-700">
                    <FiTrash2 aria-hidden="true" className="size-4" />
                  </button>
                </div>
                <label className={`${labelClass} mt-2`}>
                  Quiz title
                  <input className={fieldClass} value={quiz.title} required maxLength={120} onChange={(event) => updateQuiz(quizIndex, "title", event.target.value)} />
                </label>
                {quiz.questions.map((question, questionIndex) => (
                  <div key={questionIndex} className="mt-4 rounded-lg bg-slate-50 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Question {questionIndex + 1}</p>
                      {quiz.questions.length > 1 && (
                        <button type="button" aria-label={`Remove question ${questionIndex + 1}`} onClick={() => updateQuiz(quizIndex, "questions", quiz.questions.filter((_, index) => index !== questionIndex))} className="text-xs font-semibold text-red-700 hover:underline">
                          Remove
                        </button>
                      )}
                    </div>
                    <label className={`${labelClass} mt-2`}>
                      Question
                      <input className={fieldClass} value={question.prompt} required maxLength={500} onChange={(event) => updateQuestion(quizIndex, questionIndex, "prompt", event.target.value)} />
                    </label>
                    <div className="mt-3 space-y-2">
                      {question.options.map((option, optionIndex) => (
                        <label key={optionIndex} className="flex items-center gap-2">
                          <input type="radio" name={`correct-${quizIndex}-${questionIndex}`} checked={question.correctOptionIndex === optionIndex} onChange={() => updateQuestion(quizIndex, questionIndex, "correctOptionIndex", optionIndex)} className="accent-brand-primary" aria-label={`Mark option ${optionIndex + 1} as correct`} />
                          <input className={`${fieldClass} mt-0`} value={option} required maxLength={300} onChange={(event) => updateOption(quizIndex, questionIndex, optionIndex, event.target.value)} placeholder={`Answer option ${optionIndex + 1}`} />
                          {question.options.length > 2 && (
                            <button type="button" aria-label={`Remove option ${optionIndex + 1}`} onClick={() => {
                              const options = question.options.filter((_, index) => index !== optionIndex)
                              const correctOptionIndex = question.correctOptionIndex > optionIndex
                                ? question.correctOptionIndex - 1
                                : Math.min(question.correctOptionIndex, options.length - 1)
                              updateQuestion(quizIndex, questionIndex, "options", options)
                              updateQuestion(quizIndex, questionIndex, "correctOptionIndex", correctOptionIndex)
                            }} className="flex size-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-700">
                              <FiTrash2 aria-hidden="true" className="size-4" />
                            </button>
                          )}
                        </label>
                      ))}
                    </div>
                    <div className="mt-3 flex flex-wrap gap-3">
                      <button type="button" onClick={() => updateQuestion(quizIndex, questionIndex, "options", [...question.options, ""])} className="text-xs font-semibold text-brand-primary hover:underline">Add answer option</button>
                      <button type="button" onClick={() => updateQuiz(quizIndex, "questions", [...quiz.questions, emptyQuestion()])} className="text-xs font-semibold text-brand-primary hover:underline">Add question</button>
                    </div>
                  </div>
                ))}
              </fieldset>
            ))}
          </div>
        ) : (
          <p className="mt-4 text-sm text-slate-500">No quizzes added. Lessons alone can complete a course.</p>
        )}
      </section>

      {formError && <p role="alert" className="text-sm text-red-700">{formError}</p>}
      <div className="flex flex-wrap justify-end gap-3 border-t border-brand-primary/10 pt-5">
        <button type="button" onClick={onCancel} className="min-h-10 rounded-xl border border-brand-primary/15 px-4 text-sm font-semibold text-brand-primary hover:bg-slate-50">
          Cancel
        </button>
        <button type="submit" disabled={isSaving} className="min-h-10 rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-secondary disabled:cursor-wait disabled:opacity-60">
          {isSaving ? "Saving..." : course ? "Save course" : "Create course"}
        </button>
      </div>
    </form>
  )
}

export default CourseEditor
