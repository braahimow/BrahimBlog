import { Link } from "react-router-dom"
import {
  FiArrowRight,
  FiArrowUpRight,
  FiCode,
  FiMonitor,
  FiPenTool,
  FiShare2,
} from "react-icons/fi"

const services = [
  {
    number: "01",
    category: "Design",
    icon: FiMonitor,
    title: "Web Design",
    description:
      "We design beautiful, modern, responsive, and user-friendly website interfaces that deliver excellent user experiences across all devices.",
  },
  {
    number: "02",
    category: "Development",
    icon: FiCode,
    title: "Web Development",
    description:
      "We build fast, secure, scalable, and fully functional websites and web applications using modern technologies.",
  },
  {
    number: "03",
    category: "Identity",
    icon: FiPenTool,
    title: "Logo & Brand Design",
    description:
      "We create unique logos and complete brand identities that communicate your business values, build recognition, and make your brand memorable.",
  },
  {
    number: "04",
    category: "Growth",
    icon: FiShare2,
    title: "Social Media Marketing",
    description:
      "We help businesses grow their online presence through creative content, social media management, marketing strategies, and audience engagement.",
  },
]

const ServicesSection = () => (
  <section
    aria-labelledby="services-heading"
    className="mt-16 border-t border-brand-primary/10 pt-10 sm:mt-20 sm:pt-14"
  >
    <div className="grid gap-5 md:grid-cols-[0.9fr_1.1fr] md:items-end md:gap-12">
      <div>
        <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-brand-secondary">
          <span aria-hidden="true" className="size-2 rounded-full bg-brand-secondary" />
          Services
        </p>
        <h2
          id="services-heading"
          className="mt-3 text-3xl font-semibold tracking-tight text-brand-primary sm:text-4xl"
        >
          What We Do
        </h2>
      </div>
      <p className="max-w-2xl text-sm leading-7 text-slate-600 sm:text-base">
        We turn creative ideas into powerful digital experiences. From building
        modern websites to creating memorable brands and growing your online
        presence, we help businesses stand out.
      </p>
    </div>

    <div className="mt-7 grid gap-4 sm:grid-cols-2 sm:gap-5">
      {services.map(({ number, category, icon: Icon, title, description }) => (
        <article
          key={number}
          className="group relative overflow-hidden rounded-2xl border border-brand-primary/10 bg-white/85 p-5 shadow-[0_12px_35px_-28px_rgba(8,98,136,0.5)] transition duration-300 hover:-translate-y-1 hover:border-brand-secondary/50 hover:shadow-[0_20px_44px_-28px_rgba(8,98,136,0.35)] motion-reduce:transform-none motion-reduce:transition-none sm:p-6"
        >
          <div className="flex items-start justify-between gap-4">
            <span className="flex size-12 items-center justify-center rounded-xl bg-brand-sky/30 text-brand-primary transition-colors duration-300 group-hover:bg-brand-primary group-hover:text-white motion-reduce:transition-none">
              <Icon aria-hidden="true" className="size-5" />
            </span>
            <span className="pt-1 text-xs font-semibold tabular-nums tracking-[0.16em] text-brand-secondary/80">
              {number}
            </span>
          </div>
          <p className="mt-5 text-[10px] font-semibold uppercase tracking-[0.18em] text-brand-secondary">
            {category}
          </p>
          <h3 className="mt-1 text-lg font-semibold tracking-tight text-brand-primary sm:text-xl">
            {title}
          </h3>
          <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
          <Link
            to="/contact"
            aria-label={`Get in touch about ${title}`}
            className="mt-5 inline-flex size-9 items-center justify-center rounded-full border border-brand-primary/15 text-brand-primary transition duration-200 hover:border-brand-primary hover:bg-brand-primary hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary motion-reduce:transition-none"
          >
            <FiArrowUpRight aria-hidden="true" className="size-4" />
          </Link>
        </article>
      ))}
    </div>

    <div className="mt-6 flex flex-col gap-4 rounded-2xl bg-brand-primary px-5 py-5 text-white sm:flex-row sm:items-center sm:justify-between sm:px-7">
      <div>
        <p className="text-sm font-semibold">Have a project in mind?</p>
        <p className="mt-1 text-sm text-white/75">
          Let&apos;s make something meaningful together.
        </p>
      </div>
      <Link
        to="/contact"
        className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-xl bg-brand-cream px-4 text-sm font-semibold text-brand-primary transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:self-auto motion-reduce:transition-none"
      >
        Let&apos;s Work Together
        <FiArrowRight aria-hidden="true" className="size-4" />
      </Link>
    </div>
  </section>
)

export default ServicesSection
