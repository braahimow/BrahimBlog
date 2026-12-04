import { Link } from "react-router-dom"
import {
  FiArrowRight,
  FiArrowUpRight,
  FiBookOpen,
  FiCode,
  FiMail,
  FiMessageCircle,
  FiMonitor,
  FiUsers,
} from "react-icons/fi"
import { courseCategories, courses } from "../data/courses"
import { services } from "../data/services"

const technologyStack = [
  "React",
  "Vite",
  "Tailwind CSS",
  "Node.js",
  "Express",
  "MongoDB",
  "Firebase",
  "Cloudinary",
]

const offerings = [
  {
    icon: FiMonitor,
    eyebrow: "Digital services",
    title: "Design, build, and grow online.",
    description:
      "We bring together web design, web development, brand identity, and social media marketing to help ideas take shape online.",
    detail: `${services.length} service areas`,
    to: "/services/web-design",
    link: "Explore our services",
    theme: "bg-[#eaf5f3] text-[#26796d]",
  },
  {
    icon: FiBookOpen,
    eyebrow: "Education",
    title: "Learn skills for what comes next.",
    description:
      "Explore practical learning paths across AI, programming, web development, data science, design, and digital marketing.",
    detail: `${courseCategories.length} categories · ${courses.length} course listings`,
    to: "/courses",
    link: "Explore courses",
    theme: "bg-[#eaf4fb] text-[#086288]",
  },
  {
    icon: FiUsers,
    eyebrow: "Stories & community",
    title: "Ideas are better when shared.",
    description:
      "Our blog gives readers and writers a place to share experiences, useful ideas, and new perspectives.",
    detail: "Read and share stories",
    to: "/blogs",
    link: "Explore the blog",
    theme: "bg-[#fff4e8] text-[#ad6224]",
  },
]

const About = () => (
  <main className="px-4 pb-20 pt-9 sm:px-6 sm:pt-14">
    <div className="mx-auto max-w-6xl">
      <section className="relative overflow-hidden rounded-3xl border border-brand-primary/10 bg-white/75 px-6 py-8 shadow-[0_20px_60px_-45px_rgba(8,98,136,0.35)] sm:px-10 sm:py-12 lg:px-14 lg:py-14">
        <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-28 size-80 rounded-full bg-brand-sky/20 blur-3xl" />
        <div className="relative max-w-3xl">
          <Link to="/" className="group inline-flex items-center" aria-label="Maalmo home">
            <span className="text-xl font-extrabold tracking-[-0.04em] text-brand-primary transition-transform group-hover:-translate-y-0.5 sm:text-2xl">
              Maal<span className="text-brand-secondary">mo</span>
            </span>
          </Link>
          <p className="mt-8 text-xs font-semibold uppercase tracking-[0.18em] text-brand-secondary">
            MAALMO · ABOUT US
          </p>
          <h1 className="mt-3 text-4xl font-semibold leading-tight tracking-tight text-brand-primary sm:text-5xl lg:text-6xl">
            Ideas into experiences. Skills into possibility.
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">
            Maalmo brings digital services, practical learning, and a space for
            stories together. We help people and businesses move from an idea
            to a thoughtful next step.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              to="/courses"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand-primary px-4 text-sm font-semibold text-white transition-colors hover:bg-brand-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
            >
              Explore courses <FiArrowRight aria-hidden="true" className="size-4" />
            </Link>
            <Link
              to="/contact"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-brand-primary/15 bg-white/80 px-4 text-sm font-semibold text-brand-primary transition-colors hover:bg-brand-sky/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
            >
              Talk to us <FiArrowUpRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="about-offerings-heading" className="mt-12 sm:mt-16">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-secondary">
            What we do
          </p>
          <h2 id="about-offerings-heading" className="mt-2 text-2xl font-semibold tracking-tight text-brand-primary sm:text-3xl">
            One place to create, learn, and share.
          </h2>
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {offerings.map(({ icon: Icon, eyebrow, title, description, detail, to, link, theme }) => (
            <article key={eyebrow} className="flex h-full flex-col rounded-2xl border border-brand-primary/10 bg-white/80 p-5 transition duration-300 hover:-translate-y-1 hover:border-brand-secondary/40 hover:shadow-[0_18px_40px_-28px_rgba(8,98,136,0.4)] motion-reduce:transform-none motion-reduce:transition-none sm:p-6">
              <span className={`flex size-11 items-center justify-center rounded-xl ${theme}`}>
                <Icon aria-hidden="true" className="size-5" />
              </span>
              <p className="mt-5 text-xs font-semibold uppercase tracking-[0.14em] text-brand-secondary">
                {eyebrow}
              </p>
              <h3 className="mt-2 text-lg font-semibold leading-snug text-brand-primary">{title}</h3>
              <p className="mt-2 flex-1 text-sm leading-6 text-slate-600">{description}</p>
              <p className="mt-5 border-t border-brand-primary/10 pt-4 text-xs font-medium text-slate-500">
                {detail}
              </p>
              <Link to={to} className="mt-4 inline-flex min-h-9 items-center gap-2 text-sm font-semibold text-brand-primary transition-colors hover:text-brand-secondary">
                {link} <FiArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="milestones-heading" className="mt-12 rounded-2xl bg-brand-primary px-5 py-7 text-white sm:mt-16 sm:px-8 sm:py-9">
        <div className="grid gap-6 md:grid-cols-[0.9fr_1.1fr] md:items-center md:gap-10">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-sky">What we&apos;ve built</p>
            <h2 id="milestones-heading" className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
              A growing home for digital work and learning.
            </h2>
          </div>
          <dl className="grid grid-cols-3 gap-3">
            <div className="rounded-xl border border-white/15 bg-white/[0.06] p-4">
              <dd className="text-3xl font-semibold tracking-tight">{services.length}</dd>
              <dt className="mt-1 text-xs leading-5 text-white/70">service areas</dt>
            </div>
            <div className="rounded-xl border border-white/15 bg-white/[0.06] p-4">
              <dd className="text-3xl font-semibold tracking-tight">{courseCategories.length}</dd>
              <dt className="mt-1 text-xs leading-5 text-white/70">learning categories</dt>
            </div>
            <div className="rounded-xl border border-white/15 bg-white/[0.06] p-4">
              <dd className="text-3xl font-semibold tracking-tight">{courses.length}</dd>
              <dt className="mt-1 text-xs leading-5 text-white/70">course listings</dt>
            </div>
          </dl>
        </div>
      </section>

      <section aria-labelledby="approach-heading" className="mt-12 grid gap-8 border-b border-brand-primary/10 pb-12 md:grid-cols-[0.8fr_1.2fr] md:gap-14 sm:mt-16 sm:pb-16">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-secondary">Our vision</p>
          <h2 id="approach-heading" className="mt-2 text-2xl font-semibold leading-snug tracking-tight text-brand-primary sm:text-3xl">
            Make useful ideas easier to bring to life.
          </h2>
        </div>
        <div className="space-y-5">
          <p className="text-sm leading-7 text-slate-600 sm:text-base">
            We believe good digital work should feel clear, considered, and
            useful. That means starting with people&apos;s real needs, making
            learning approachable, and creating room for ideas to grow.
          </p>
          <div className="rounded-2xl border border-brand-primary/10 bg-white/75 p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <FiCode aria-hidden="true" className="size-4 text-brand-secondary" />
              <h3 className="text-sm font-semibold text-brand-primary">Technologies used across our platform</h3>
            </div>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Our current site combines a React frontend with a Node.js and
              Express backend, supported by MongoDB, Firebase, and Cloudinary.
            </p>
            <ul className="mt-4 flex flex-wrap gap-2" aria-label="Platform technologies">
              {technologyStack.map((technology) => (
                <li key={technology} className="rounded-full bg-brand-sky/20 px-3 py-1.5 text-xs font-medium text-brand-primary">
                  {technology}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section aria-labelledby="contact-about-heading" className="mt-10 flex flex-col gap-7 rounded-2xl border border-brand-primary/10 bg-white/80 p-5 sm:mt-12 sm:flex-row sm:items-center sm:justify-between sm:p-7">
        <div className="max-w-xl">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-secondary">Let&apos;s connect</p>
          <h2 id="contact-about-heading" className="mt-2 text-2xl font-semibold tracking-tight text-brand-primary">
            Have an idea or a question?
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Reach out about a project, a course, or anything you&apos;d like to share.
          </p>
          <a href="mailto:braahim@gmail.com" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-brand-primary transition-colors hover:text-brand-secondary">
            <FiMail aria-hidden="true" className="size-4" />
            braahim@gmail.com
          </a>
        </div>
        <div className="flex flex-wrap gap-3">
          <a
            href="mailto:braahim@gmail.com"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand-primary px-4 text-sm font-semibold text-white transition-colors hover:bg-brand-secondary"
          >
            <FiMail aria-hidden="true" className="size-4" />
            Email us
          </a>
          <a
            href="https://wa.me/252611434258"
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-brand-primary/15 px-4 text-sm font-semibold text-brand-primary transition-colors hover:bg-brand-sky/20"
          >
            <FiMessageCircle aria-hidden="true" className="size-4" />
            WhatsApp
          </a>
        </div>
      </section>
    </div>
  </main>
)

export default About
