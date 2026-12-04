import { Link } from "react-router-dom"
import { FiArrowUpRight, FiBookOpen, FiMonitor, FiUsers } from "react-icons/fi"
import { courses, courseCategories } from "../data/courses"
import { services } from "../data/services"

const projects = [
  {
    number: "01",
    icon: FiBookOpen,
    category: "Learning platform",
    title: "Maalmo Learning Hub",
    description:
      "An expandable course catalog with category filters, search, dedicated course pages, and direct enrollment inquiries.",
    detail: `${courseCategories.length} categories · ${courses.length} course listings`,
    to: "/courses",
    theme: {
      background: "bg-[#eaf4fb]",
      foreground: "text-[#086288]",
      accent: "bg-[#97d7ff]/55",
      label: "bg-white/80",
    },
  },
  {
    number: "02",
    icon: FiMonitor,
    category: "Digital services",
    title: "Maalmo Services Studio",
    description:
      "A home for our web design, development, brand identity, and social media services, with a page for each service.",
    detail: `${services.length} service areas`,
    to: `/services/${services[0].slug}`,
    theme: {
      background: "bg-[#eaf5f3]",
      foreground: "text-[#26796d]",
      accent: "bg-[#b9e5db]/70",
      label: "bg-white/80",
    },
  },
  {
    number: "03",
    icon: FiUsers,
    category: "Stories & community",
    title: "Maalmo Stories",
    description:
      "A publishing space for community stories, with featured writing, searchable posts, and dedicated article pages.",
    detail: "Read and share stories",
    to: "/blogs",
    theme: {
      background: "bg-[#fff4e8]",
      foreground: "text-[#ad6224]",
      accent: "bg-[#f8d7b1]/70",
      label: "bg-white/80",
    },
  },
]

const ProjectsSection = () => (
  <section aria-labelledby="latest-projects-heading" className="mt-14 border-t border-[#d9e2dc] pt-9 sm:mt-16 sm:pt-12">
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#648078]">
          What we&apos;ve been building
        </p>
        <h2 id="latest-projects-heading" className="mt-2 text-2xl font-semibold tracking-tight text-[#183f3b] sm:text-3xl">
          Latest projects
        </h2>
      </div>
      <p className="max-w-lg text-sm leading-6 text-slate-500">
        A look at the digital experiences and platforms we&apos;re building at Maalmo.
      </p>
    </div>

    <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
      {projects.map(({ number, icon: Icon, category, title, description, detail, to, theme }) => (
        <article
          key={number}
          className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[#d9e2dc] bg-white/85 transition duration-300 hover:-translate-y-1 hover:border-[#9ab9aa] hover:shadow-[0_20px_44px_-30px_rgba(8,98,136,0.3)] motion-reduce:transform-none motion-reduce:transition-none"
        >
          <div className={`relative flex aspect-[16/9] items-center justify-center overflow-hidden ${theme.background}`}>
            <span aria-hidden="true" className={`absolute -right-8 -top-12 size-40 rounded-full blur-2xl ${theme.accent}`} />
            <span aria-hidden="true" className={`absolute -bottom-16 left-1/4 size-36 rounded-full blur-2xl ${theme.accent}`} />
            <span className={`relative flex size-16 items-center justify-center rounded-2xl shadow-sm transition-transform duration-300 group-hover:scale-105 motion-reduce:transform-none ${theme.label} ${theme.foreground}`}>
              <Icon aria-hidden="true" className="size-8" />
            </span>
            <span className="absolute left-4 top-4 rounded-full bg-white/80 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-600">
              {category}
            </span>
            <span aria-hidden="true" className="absolute bottom-3 right-4 text-4xl font-semibold tracking-[-0.08em] text-slate-900/[0.08]">
              {number}
            </span>
          </div>

          <div className="flex flex-1 flex-col p-5">
            <h3 className="text-lg font-semibold tracking-tight text-[#183f3b]">
              <Link to={to} className="transition-colors hover:text-[#1d6b58]">
                {title}
              </Link>
            </h3>
            <p className="mt-2 flex-1 text-sm leading-6 text-slate-600">{description}</p>
            <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#d9e2dc] pt-4">
              <span className={`text-xs font-semibold ${theme.foreground}`}>{detail}</span>
              <Link
                to={to}
                aria-label={`Explore ${title}`}
                className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-[#d9e2dc] text-[#183f3b] transition-colors hover:border-[#1d6b58] hover:bg-[#e8f2eb] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d6b58]"
              >
                <FiArrowUpRight aria-hidden="true" className="size-4" />
              </Link>
            </div>
          </div>
        </article>
      ))}
    </div>
  </section>
)

export default ProjectsSection
