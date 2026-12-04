import { Link, useParams } from "react-router-dom"
import { FiArrowLeft, FiArrowRight, FiClock } from "react-icons/fi"
import CourseCard from "../components/CourseCard"
import { courses } from "../data/courses"

const CourseDetail = () => {
  const { slug } = useParams()
  const course = courses.find((item) => item.slug === slug)

  if (!course) {
    return (
      <main className="px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-3xl rounded-2xl border border-brand-primary/10 bg-white/80 p-8 text-center">
          <h1 className="text-2xl font-semibold text-brand-primary">Course not found</h1>
          <p className="mt-2 text-sm text-slate-600">This course may have been moved or is not available.</p>
          <Link to="/courses" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-brand-primary hover:text-brand-secondary">
            <FiArrowLeft aria-hidden="true" className="size-4" /> Browse courses
          </Link>
        </div>
      </main>
    )
  }

  const CategoryIcon = course.categoryIcon
  const relatedCourses = courses
    .filter((item) => item.categorySlug === course.categorySlug && item.slug !== course.slug)
    .slice(0, 3)
  const enrollmentLink = `/contact?topic=${encodeURIComponent("Course enrollment")}&course=${encodeURIComponent(course.title)}`

  return (
    <main className="px-4 pb-20 pt-9 sm:px-6 sm:pt-14">
      <div className="mx-auto max-w-6xl">
        <Link to="/courses" className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-brand-primary transition-colors hover:text-brand-secondary">
          <FiArrowLeft aria-hidden="true" className="size-4" /> All courses
        </Link>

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
                  <dt className="inline-flex items-center gap-2 text-sm text-slate-500"><FiClock aria-hidden="true" className="size-4" /> Sample duration</dt>
                  <dd className="text-sm font-semibold text-brand-primary">{course.duration}</dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-4">
                  <dt className="text-sm text-slate-500">Sample price</dt>
                  <dd className="text-sm font-semibold text-brand-primary">${course.priceUsd} USD</dd>
                </div>
              </dl>
              <p className="mt-4 text-xs leading-5 text-slate-500">
                Duration and price are estimates. Contact us to confirm current availability and enrollment details.
              </p>
            </div>
            <Link
              to={enrollmentLink}
              className="mt-7 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
            >
              Get started <FiArrowRight aria-hidden="true" className="size-4" />
            </Link>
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
