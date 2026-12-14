import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { FiArrowRight, FiArrowUpRight, FiMonitor } from "react-icons/fi"
import { services as previewServices } from "../data/services"

const ServicesSection = () => {
  const [services, setServices] = useState(previewServices)
  const [catalogConfigured, setCatalogConfigured] = useState(false)
  const [catalogError, setCatalogError] = useState("")

  useEffect(() => {
    const controller = new AbortController()
    const loadServices = async () => {
      try {
        const response = await fetch("/api/services", { signal: controller.signal })
        const result = await response.json()
        if (!response.ok) throw new Error(result.error || "Services could not be loaded.")

        const configured = Boolean(result.catalogConfigured)
        setCatalogConfigured(configured)
        setServices(configured ? result.services || [] : previewServices)
      } catch (requestError) {
        if (requestError.name !== "AbortError") {
          setCatalogError(requestError.message || "Services could not be loaded.")
        }
      }
    }

    loadServices()
    return () => controller.abort()
  }, [])

  const visibleServices = services.map((service, index) => ({
    ...service,
    number: service.number || String((service.order ?? index) + 1).padStart(2, "0"),
    icon: previewServices.find((preview) => preview.slug === service.slug)?.icon || FiMonitor,
  }))

  return (
    <section
      id="services"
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

      {catalogError && (
        <p role="status" className="mt-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Showing the existing service catalog because managed services could not be loaded.
        </p>
      )}
      {catalogConfigured && !visibleServices.length ? (
        <p className="mt-7 rounded-xl border border-brand-primary/10 bg-white/70 px-5 py-8 text-sm text-slate-600">
          No services are currently published. Please check back soon.
        </p>
      ) : (
        <div className="mt-7 grid gap-4 sm:grid-cols-2 sm:gap-5">
          {visibleServices.map(({ slug, number, category, icon: Icon, title, description }) => (
            <Link
              key={slug}
              to={`/services/${slug}`}
              aria-labelledby={`service-card-${slug}`}
              className="group relative overflow-hidden rounded-2xl border border-brand-primary/10 bg-white/85 p-5 shadow-[0_12px_35px_-28px_rgba(8,98,136,0.5)] transition duration-300 hover:-translate-y-1 hover:border-brand-secondary/50 hover:shadow-[0_20px_44px_-28px_rgba(8,98,136,0.35)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary motion-reduce:transform-none motion-reduce:transition-none sm:p-6"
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
              <h3
                id={`service-card-${slug}`}
                className="mt-1 text-lg font-semibold tracking-tight text-brand-primary sm:text-xl"
              >
                {title}
              </h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
              <span className="mt-5 inline-flex size-9 items-center justify-center rounded-full border border-brand-primary/15 text-brand-primary transition duration-200 group-hover:border-brand-primary group-hover:bg-brand-primary group-hover:text-white motion-reduce:transition-none">
                <FiArrowUpRight aria-hidden="true" className="size-4" />
              </span>
            </Link>
          ))}
        </div>
      )}

      <div className="mt-6 flex flex-col gap-4 rounded-2xl border border-brand-primary/15 bg-brand-sky/20 px-5 py-5 text-brand-primary shadow-sm dark:border-slate-700 dark:bg-[#19252b] sm:flex-row sm:items-center sm:justify-between sm:px-7">
        <div>
          <p className="text-sm font-semibold text-brand-primary">Have a project in mind?</p>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Let&apos;s make something meaningful together.
          </p>
        </div>
        <Link
          to="/contact"
          className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-xl bg-brand-primary px-4 text-sm font-semibold text-white transition-colors hover:bg-brand-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary dark:bg-brand-sky dark:text-slate-950 dark:hover:bg-white dark:focus-visible:outline-brand-sky sm:self-auto motion-reduce:transition-none"
        >
          Let&apos;s Work Together
          <FiArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
    </section>
  )
}

export default ServicesSection
