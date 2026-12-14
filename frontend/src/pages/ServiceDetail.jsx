import { useEffect, useState } from "react"
import { Link, Navigate, useParams } from "react-router-dom"
import {
  FiArrowLeft,
  FiArrowRight,
  FiArrowUpRight,
  FiCheck,
  FiMonitor,
} from "react-icons/fi"
import { services as previewServices } from "../data/services"

const ServiceDetail = () => {
  const { slug } = useParams()
  const [service, setService] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    const controller = new AbortController()
    const loadService = async () => {
      setIsLoading(true)
      setError("")
      try {
        const response = await fetch(`/api/services/${encodeURIComponent(slug)}`, {
          signal: controller.signal,
        })
        const result = await response.json()

        if (!response.ok) {
          if (response.status === 404 && !result.catalogConfigured) {
            setService(previewServices.find((item) => item.slug === slug) || null)
            return
          }
          if (response.status === 404) {
            setService(null)
            return
          }
          throw new Error(result.error || "This service could not be loaded.")
        }

        if (!result.service && !result.catalogConfigured) {
          setService(previewServices.find((item) => item.slug === slug) || null)
          return
        }
        setService(result.service || null)
      } catch (requestError) {
        if (requestError.name !== "AbortError") {
          setError(requestError.message || "This service could not be loaded.")
          setService(previewServices.find((item) => item.slug === slug) || null)
        }
      } finally {
        if (!controller.signal.aborted) setIsLoading(false)
      }
    }

    window.scrollTo(0, 0)
    loadService()
    return () => controller.abort()
  }, [slug])

  if (isLoading) {
    return (
      <main className="px-4 py-10 sm:px-6">
        <div className="mx-auto h-96 max-w-6xl animate-pulse rounded-3xl bg-brand-sky/15" aria-label="Loading service" />
      </main>
    )
  }
  if (!service) {
    return <Navigate to="/#services" replace />
  }

  const {
    number: serviceNumber,
    category,
    title,
    description,
    image,
    imageAlt,
    imageFit,
    introduction,
    deliverables,
    outcome,
  } = service
  const number = serviceNumber || String((service.order || 0) + 1).padStart(2, "0")

  return (
    <main className="px-4 pb-20 pt-9 sm:px-6 sm:pt-12">
      <div className="mx-auto max-w-6xl">
        {error && (
          <p role="status" className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            Showing the existing service information because managed services could not be loaded.
          </p>
        )}
        <Link
          to="/#services"
          className="inline-flex min-h-10 items-center gap-2 rounded-lg text-sm font-medium text-brand-primary transition-colors hover:text-brand-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary motion-reduce:transition-none"
        >
          <FiArrowLeft aria-hidden="true" className="size-4" />
          All services
        </Link>

        <section className="mt-6 grid items-center gap-8 md:grid-cols-[0.9fr_1.1fr] md:gap-12">
          <div className="max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-secondary">
              Service {number} <span aria-hidden="true">/</span> {category}
            </p>
            <h1 className="mt-3 text-4xl font-semibold leading-tight tracking-tight text-brand-primary sm:text-5xl">
              {title}
            </h1>
            <p className="mt-5 text-base leading-7 text-slate-600">
              {description}
            </p>
            <p className="mt-4 text-sm leading-7 text-slate-600">
              {introduction}
            </p>
            <Link
              to="/contact"
              className="mt-7 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white shadow-[0_12px_24px_-14px_rgba(8,98,136,0.65)] transition duration-200 hover:-translate-y-0.5 hover:bg-brand-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary motion-reduce:transform-none motion-reduce:transition-none"
            >
              Discuss this service
              <FiArrowUpRight aria-hidden="true" className="size-4" />
            </Link>
          </div>

          <figure className="relative overflow-hidden rounded-2xl border border-brand-primary/10 bg-white/80 shadow-[0_24px_60px_-38px_rgba(8,98,136,0.4)]">
            {image ? (
              <img
                src={image}
                alt={imageAlt}
                className={`aspect-[4/3] w-full ${
                  imageFit === "contain"
                    ? "bg-brand-sky/10 object-contain p-3 sm:p-5"
                    : "object-cover"
                }`}
              />
            ) : (
              <div className="flex aspect-[4/3] w-full items-center justify-center bg-brand-sky/20 text-brand-primary">
                <FiMonitor aria-hidden="true" className="size-12" />
              </div>
            )}
            <figcaption className="flex items-center justify-between border-t border-brand-primary/10 px-4 py-3 text-xs font-medium text-slate-500 sm:px-5">
              <span>{category} at Maalmo</span>
              <span className="tabular-nums tracking-[0.16em] text-brand-secondary">
                {number} / 04
              </span>
            </figcaption>
          </figure>
        </section>

        <section className="mt-12 grid gap-6 border-t border-brand-primary/10 pt-8 md:mt-16 md:grid-cols-[1.1fr_0.9fr] md:gap-12 md:pt-10">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-secondary">
              What&apos;s included
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-brand-primary sm:text-3xl">
              A clear plan, thoughtfully delivered.
            </h2>
            <ul className="mt-6 divide-y divide-brand-primary/10 border-y border-brand-primary/10">
              {deliverables.map((deliverable) => (
                <li
                  key={deliverable}
                  className="flex items-start gap-3 py-4 text-sm leading-6 text-slate-600"
                >
                  <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-brand-sky/35 text-brand-primary">
                    <FiCheck aria-hidden="true" className="size-3.5" />
                  </span>
                  {deliverable}
                </li>
              ))}
            </ul>
          </div>

          <aside className="flex flex-col justify-between rounded-2xl bg-brand-sky/20 p-6 sm:p-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-secondary">
                The result
              </p>
              <p className="mt-4 text-lg font-medium leading-8 text-brand-primary">
                {outcome}
              </p>
            </div>
            <Link
              to="/contact"
              className="mt-7 inline-flex min-h-11 items-center gap-2 self-start rounded-xl bg-white px-4 text-sm font-semibold text-brand-primary transition-colors hover:bg-brand-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary motion-reduce:transition-none"
            >
              Let&apos;s talk
              <FiArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </aside>
        </section>

        <div className="mt-12 flex flex-col gap-3 border-t border-brand-primary/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-500">
            Have a different idea in mind? We&apos;d love to hear it.
          </p>
          <Link
            to="/#services"
            className="inline-flex min-h-10 items-center gap-2 self-start text-sm font-semibold text-brand-primary transition-colors hover:text-brand-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary motion-reduce:transition-none"
          >
            Explore all services
            <FiArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </div>
      </div>
    </main>
  )
}

export default ServiceDetail
