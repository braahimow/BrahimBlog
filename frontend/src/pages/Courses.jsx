import { useEffect, useMemo, useState } from "react"
import { Link } from "react-router-dom"
import { useSelector } from "react-redux"
import { FiArrowUpRight, FiRefreshCw, FiSearch, FiX } from "react-icons/fi"
import CourseCard from "../components/CourseCard"
import { courseCategories, courses as localCourses, decorateCourse } from "../data/courses"
import { selectCurrentUser } from "../redux/UserSlice"
import { hasPermission } from "../utils/permissions"

const Courses = () => {
  const user = useSelector(selectCurrentUser)
  const [activeCategory, setActiveCategory] = useState("all")
  const [search, setSearch] = useState("")
  const [showAll, setShowAll] = useState(false)
  const [courses, setCourses] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState("")
  const [isUsingPreviewCatalog, setIsUsingPreviewCatalog] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const searchTerm = search.trim().toLocaleLowerCase()

  useEffect(() => {
    const controller = new AbortController()
    const loadCourses = async () => {
      setIsLoading(true)
      setError("")
      try {
        const response = await fetch("/api/courses", { signal: controller.signal })
        const result = await response.json()
        if (!response.ok) throw new Error(result.error || "Courses could not be loaded.")

        const availableCourses = Array.isArray(result) ? result : result.courses || []
        if (!availableCourses.length) {
          setCourses(localCourses.map(decorateCourse))
          setIsUsingPreviewCatalog(true)
        } else {
          setCourses(availableCourses.map(decorateCourse))
          setIsUsingPreviewCatalog(false)
        }
      } catch (requestError) {
        if (requestError.name !== "AbortError") {
          setError(requestError.message || "Courses could not be loaded.")
        }
      } finally {
        if (!controller.signal.aborted) setIsLoading(false)
      }
    }

    loadCourses()
    return () => controller.abort()
  }, [reloadKey])

  const matchingCourses = useMemo(
    () =>
      courses.filter((course) => {
        const matchesCategory = activeCategory === "all" || course.categorySlug === activeCategory
        const matchesSearch = !searchTerm
          || [course.title, course.category, course.description].some((value) =>
            value.toLocaleLowerCase().includes(searchTerm),
          )

        return matchesCategory && matchesSearch
      }),
    [courses, activeCategory, searchTerm],
  )

  const hasActiveFilter = activeCategory !== "all" || Boolean(searchTerm)
  const featuredCourses = matchingCourses.filter((course) => course.featured)
  const visibleCourses = hasActiveFilter || showAll
    ? matchingCourses
    : featuredCourses.length
      ? featuredCourses
      : matchingCourses.slice(0, 6)

  const resetFilters = () => {
    setActiveCategory("all")
    setSearch("")
    setShowAll(false)
  }

  return (
    <main className="px-4 pb-20 pt-9 sm:px-6 sm:pt-14">
      <div className="mx-auto max-w-6xl">
        <header className="border-b border-brand-primary/10 pb-8 sm:pb-10">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-secondary">
            MAALMO · LEARN &amp; GROW
          </p>
          <div className="mt-3 grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(18rem,0.9fr)] lg:items-end lg:gap-10">
            <h1 className="max-w-3xl text-4xl font-semibold leading-tight tracking-tight text-brand-primary sm:text-5xl">
              Learn Today. Build Tomorrow.
            </h1>
            <p className="max-w-2xl text-sm leading-7 text-slate-600 sm:text-base">
              Discover new skills, explore modern technologies, and learn from
              practical courses designed to prepare you for the future.
            </p>
          </div>
          <p className="mt-5 text-xs leading-5 text-slate-500">
            Course durations and prices are sample estimates. Contact us to confirm current availability and fees.
          </p>
        </header>

        <section aria-labelledby="course-catalog-heading" className="pt-8 sm:pt-10">
          {isUsingPreviewCatalog && (
            <p role="status" className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">
              Showing course previews while the administrator sets up the catalog. Enrollment opens when a course is published.
            </p>
          )}
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-secondary">
                Find your next skill
              </p>
              <h2 id="course-catalog-heading" className="mt-2 text-2xl font-semibold tracking-tight text-brand-primary sm:text-3xl">
                Explore courses
              </h2>
            </div>
            {hasPermission(user, "roles", "manage") && (
              <Link to="/admin/courses" className="inline-flex min-h-10 items-center gap-2 self-start text-sm font-semibold text-brand-primary hover:text-brand-secondary lg:self-auto">
                Manage courses <FiArrowUpRight aria-hidden="true" className="size-4" />
              </Link>
            )}
            <label className="relative block w-full lg:max-w-sm">
              <FiSearch aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-brand-secondary" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search courses"
                aria-label="Search courses"
                className="min-h-11 w-full rounded-xl border border-brand-primary/15 bg-white/90 pl-10 pr-10 text-sm text-brand-primary outline-none transition focus:border-brand-secondary focus:ring-2 focus:ring-brand-sky/40"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear course search"
                  className="absolute right-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-brand-sky/25 hover:text-brand-primary"
                >
                  <FiX aria-hidden="true" className="size-4" />
                </button>
              )}
            </label>
          </div>

          <div className="mt-6 flex flex-wrap gap-2" aria-label="Filter by course category">
            <button
              type="button"
              aria-pressed={activeCategory === "all"}
              onClick={() => setActiveCategory("all")}
              className={`min-h-9 rounded-full border px-4 text-xs font-semibold transition-colors ${
                activeCategory === "all"
                  ? "border-brand-primary bg-brand-primary text-white"
                  : "border-brand-primary/15 bg-white/80 text-slate-600 hover:border-brand-secondary hover:text-brand-primary"
              }`}
            >
              All courses
            </button>
            {[...new Map([
              ...courseCategories.map(({ slug, name }) => [slug, { slug, name }]),
              ...courses.map((course) => [course.categorySlug, { slug: course.categorySlug, name: course.category }]),
            ]).values()].map(({ slug, name }) => (
              <button
                key={slug}
                type="button"
                aria-pressed={activeCategory === slug}
                onClick={() => setActiveCategory(slug)}
                className={`min-h-9 rounded-full border px-4 text-xs font-semibold transition-colors ${
                  activeCategory === slug
                    ? "border-brand-primary bg-brand-primary text-white"
                    : "border-brand-primary/15 bg-white/80 text-slate-600 hover:border-brand-secondary hover:text-brand-primary"
                }`}
              >
                {name}
              </button>
            ))}
          </div>

          <div className="mt-8 flex items-center justify-between gap-4 border-b border-brand-primary/10 pb-3">
            <p className="text-sm text-slate-500" aria-live="polite">
              {hasActiveFilter
                ? `${matchingCourses.length} ${matchingCourses.length === 1 ? "course" : "courses"} found`
                : showAll
                  ? `All ${matchingCourses.length} courses`
                  : featuredCourses.length
                    ? `${visibleCourses.length} featured courses`
                    : `${visibleCourses.length} courses`}
            </p>
            {hasActiveFilter && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-sm font-semibold text-brand-primary transition-colors hover:text-brand-secondary"
              >
                Clear filters
              </button>
            )}
          </div>

          {error ? (
            <div role="alert" className="mt-5 flex flex-col items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-4 sm:flex-row sm:items-center">
              <p className="text-sm text-red-800">{error}</p>
              <button type="button" onClick={() => setReloadKey((key) => key + 1)} className="inline-flex items-center gap-2 text-sm font-semibold text-red-800">
                <FiRefreshCw aria-hidden="true" className="size-4" /> Try again
              </button>
            </div>
          ) : isLoading ? (
            <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-label="Loading courses">
              {[0, 1, 2].map((item) => <div key={item} className="h-96 animate-pulse rounded-2xl bg-brand-sky/15" />)}
            </div>
          ) : visibleCourses.length ? (
            <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {visibleCourses.map((course) => <CourseCard key={course.slug} course={course} />)}
            </div>
          ) : (
            <div className="mt-5 rounded-2xl border border-dashed border-brand-primary/20 bg-white/60 px-5 py-10 text-center">
              <h3 className="text-lg font-semibold text-brand-primary">No courses found</h3>
              <p className="mt-2 text-sm text-slate-500">Try another search or choose a different category.</p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 text-sm font-semibold text-brand-primary underline underline-offset-4 hover:text-brand-secondary"
              >
                Reset filters
              </button>
            </div>
          )}

          {!hasActiveFilter && matchingCourses.length > visibleCourses.length && (
            <div className="mt-8 flex justify-center">
              <button
                type="button"
                onClick={() => setShowAll((current) => !current)}
                className="inline-flex min-h-11 items-center justify-center rounded-xl border border-brand-primary px-5 text-sm font-semibold text-brand-primary transition-colors hover:bg-brand-sky/20"
              >
                {showAll ? "Show featured courses" : "View all courses"}
              </button>
            </div>
          )}
        </section>
      </div>
    </main>
  )
}

export default Courses
