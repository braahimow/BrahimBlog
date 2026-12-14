import { useState } from "react"
import { Link } from "react-router-dom"
import { FiArrowUpRight, FiClock } from "react-icons/fi"

const CourseCard = ({ course }) => {
  const CategoryIcon = course.categoryIcon
  const [failedThumbnailUrl, setFailedThumbnailUrl] = useState("")

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-brand-primary/10 bg-white/90 shadow-[0_12px_35px_-28px_rgba(8,98,136,0.5)] transition duration-300 hover:-translate-y-1 hover:border-brand-secondary/40 hover:shadow-[0_22px_48px_-30px_rgba(8,98,136,0.45)] motion-reduce:transform-none motion-reduce:transition-none">
      <Link
        to={`/courses/${course.slug}`}
        aria-label={`View ${course.title} course`}
        className={`relative flex aspect-[16/9] items-center justify-between overflow-hidden p-5 sm:p-6 ${course.theme.background}`}
      >
        {course.thumbnailUrl && failedThumbnailUrl !== course.thumbnailUrl ? (
          <img
            src={course.thumbnailUrl}
            alt=""
            loading="lazy"
            className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            onError={() => setFailedThumbnailUrl(course.thumbnailUrl)}
          />
        ) : (
          <>
            <span
              aria-hidden="true"
              className={`absolute -right-8 -top-10 size-40 rounded-full blur-2xl ${course.theme.glow}`}
            />
            <span
              aria-hidden="true"
              className={`absolute -bottom-14 left-1/3 size-36 rounded-full blur-2xl ${course.theme.glow}`}
            />
            <span className={`relative flex size-14 items-center justify-center rounded-2xl bg-white/80 shadow-sm sm:size-16 ${course.theme.foreground}`}>
              <CategoryIcon aria-hidden="true" className="size-7 sm:size-8" />
            </span>
            <span className="relative max-w-[55%] text-right text-xs font-semibold uppercase leading-5 tracking-[0.14em] text-slate-600/75">
              Learn<br />&amp; grow
            </span>
          </>
        )}
        <span className="absolute bottom-3 right-4 text-5xl font-semibold tracking-[-0.08em] text-slate-900/[0.06]" aria-hidden="true">
          M.
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className={`rounded-full px-3 py-1 text-[11px] font-semibold ${course.theme.background} ${course.theme.foreground}`}>
            {course.category}
          </span>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-medium text-slate-600">
            {course.level}
          </span>
        </div>
        <h2 className="mt-4 text-lg font-semibold leading-snug tracking-tight text-brand-primary">
          <Link to={`/courses/${course.slug}`} className="transition-colors hover:text-brand-secondary">
            {course.title}
          </Link>
        </h2>
        <p className="mt-2 line-clamp-3 text-sm leading-6 text-slate-600">{course.description}</p>

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-brand-primary/10 pt-4 mt-5">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <FiClock aria-hidden="true" className="size-3.5" />
            {course.duration}
          </span>
          <span className="text-sm font-bold text-brand-primary">${course.priceUsd} USD</span>
        </div>
        <Link
          to={`/courses/${course.slug}`}
          className="mt-4 inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-brand-primary px-4 text-sm font-semibold text-white transition-colors hover:bg-brand-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
        >
          View course <FiArrowUpRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
    </article>
  )
}

export default CourseCard
