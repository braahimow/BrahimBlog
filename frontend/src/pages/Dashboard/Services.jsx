import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { FiArrowUpRight, FiEdit3, FiMonitor, FiPlus, FiRefreshCw, FiTrash2 } from "react-icons/fi"
import ServiceEditor from "../../components/ServiceEditor"
import { services as websiteServices } from "../../data/services"
import AdminNav from "./AdminNav"

const requestJson = async (url, options = {}) => {
  const response = await fetch(url, {
    credentials: "include",
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  })
  const result = await response.json()

  if (!response.ok) throw new Error(result.error || "The request could not be completed.")
  return result
}

const serviceForImport = (service, order) => ({
  slug: service.slug,
  title: service.title,
  category: service.category,
  description: service.description,
  introduction: service.introduction,
  deliverables: service.deliverables,
  outcome: service.outcome,
  image: service.image,
  imageAlt: service.imageAlt,
  imageFit: service.imageFit || "cover",
  order,
})

const Services = () => {
  const [services, setServices] = useState([])
  const [isCatalogConfigured, setIsCatalogConfigured] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isImporting, setIsImporting] = useState(false)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const [editorService, setEditorService] = useState(null)
  const [isCreating, setIsCreating] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    const loadServices = async () => {
      setIsLoading(true)
      setError("")
      try {
        const result = await requestJson("/api/admin/services", { signal: controller.signal })
        setServices(Array.isArray(result) ? result : result.services || [])
        setIsCatalogConfigured(Boolean(result.catalogConfigured))
      } catch (requestError) {
        if (requestError.name !== "AbortError") {
          setError(requestError.message || "Service administration data could not be loaded.")
        }
      } finally {
        if (!controller.signal.aborted) setIsLoading(false)
      }
    }

    loadServices()
    return () => controller.abort()
  }, [reloadKey])

  const handleSave = async (serviceData) => {
    setIsSaving(true)
    setError("")
    setNotice("")
    try {
      const isEditing = Boolean(editorService?._id)
      const result = await requestJson(
        isEditing ? `/api/admin/services/${editorService._id}` : "/api/admin/services",
        {
          method: isEditing ? "PATCH" : "POST",
          body: JSON.stringify(serviceData),
        },
      )
      const saved = result.service || result
      setServices((current) => isEditing
        ? current.map((service) => service._id === saved._id ? saved : service)
        : [...current, saved].sort((a, b) => a.order - b.order))
      setEditorService(null)
      setIsCreating(false)
      setNotice(isEditing ? "Service saved." : "Service created.")
    } catch (requestError) {
      setError(requestError.message || "The service could not be saved.")
    } finally {
      setIsSaving(false)
    }
  }

  const handleImport = async () => {
    if (!window.confirm("Import the services that are currently shown on your website into the managed catalog? They will remain published, and any existing managed service will be left unchanged.")) return

    setIsImporting(true)
    setError("")
    setNotice("")
    try {
      const result = await requestJson("/api/admin/services/import", {
        method: "POST",
        body: JSON.stringify({
          services: websiteServices.map(serviceForImport),
        }),
      })
      setNotice(result.message || "Current website services were imported.")
      setReloadKey((key) => key + 1)
    } catch (requestError) {
      setError(requestError.message || "The website services could not be imported.")
    } finally {
      setIsImporting(false)
    }
  }

  const handlePublishToggle = async (service) => {
    setError("")
    setNotice("")
    try {
      const result = await requestJson(`/api/admin/services/${service._id}`, {
        method: "PATCH",
        body: JSON.stringify({ isPublished: !service.isPublished }),
      })
      const updated = result.service || result
      setServices((current) => current.map((item) => item._id === updated._id ? updated : item))
      setNotice(updated.isPublished ? "Service published." : "Service unpublished.")
    } catch (requestError) {
      setError(requestError.message || "The service visibility could not be changed.")
    }
  }

  const handleDelete = async (service) => {
    if (!window.confirm(`Permanently delete "${service.title}"? This removes it from the website.`)) return
    setError("")
    setNotice("")
    try {
      await requestJson(`/api/admin/services/${service._id}`, { method: "DELETE" })
      setServices((current) => current.filter((item) => item._id !== service._id))
      setNotice("Service deleted.")
    } catch (requestError) {
      setError(requestError.message || "The service could not be deleted.")
    }
  }

  const closeEditor = () => {
    setEditorService(null)
    setIsCreating(false)
  }

  return (
    <main className="px-4 pb-20 pt-9 sm:px-6 sm:pt-14">
      <div className="mx-auto max-w-6xl">
        <Link to="/dashboard" className="mb-7 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-brand-primary">
          <FiMonitor aria-hidden="true" className="size-4" /> Back to dashboard
        </Link>
        <header className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.17em] text-brand-secondary">Owner administration</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-brand-primary sm:text-4xl">Manage services</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
              Add and update the services on your website, control publication, and remove services you no longer offer.
            </p>
          </div>
          {!isLoading && <p className="text-sm text-slate-500">{services.length} managed services</p>}
        </header>

        <AdminNav />

        {error && (
          <div role="alert" className="mb-5 flex flex-col items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 sm:flex-row sm:items-center">
            <p className="text-sm text-red-800">{error}</p>
            <button type="button" onClick={() => setReloadKey((key) => key + 1)} className="inline-flex items-center gap-2 text-sm font-semibold text-red-800">
              <FiRefreshCw aria-hidden="true" className="size-4" /> Retry
            </button>
          </div>
        )}
        {notice && <p role="status" className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}

        {(isCreating || editorService) ? (
          <ServiceEditor service={editorService} onSave={handleSave} onCancel={closeEditor} isSaving={isSaving} />
        ) : (
          <section aria-labelledby="services-admin-heading">
            <div className="flex flex-col justify-between gap-3 border-b border-brand-primary/10 pb-4 sm:flex-row sm:items-center">
              <div>
                <h2 id="services-admin-heading" className="text-xl font-semibold text-brand-primary">Website services</h2>
                <p className="mt-1 text-sm text-slate-500">Only published services appear on the public website.</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={handleImport} disabled={isImporting} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-brand-primary/15 px-4 text-sm font-semibold text-brand-primary hover:bg-brand-sky/15 disabled:opacity-60">
                  <FiRefreshCw aria-hidden="true" className="size-4" />
                  {isImporting ? "Importing..." : "Import current website services"}
                </button>
                <button
                  type="button"
                  onClick={() => setIsCreating(true)}
                  disabled={!isCatalogConfigured}
                  title={!isCatalogConfigured ? "Import your current website services to initialize the managed catalog first." : undefined}
                  className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-brand-primary px-4 text-sm font-semibold text-white hover:bg-brand-secondary disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <FiPlus aria-hidden="true" className="size-4" /> New service
                </button>
              </div>
            </div>

            {isLoading ? (
              <p className="border-b border-brand-primary/10 py-6 text-sm text-slate-500">Loading services...</p>
            ) : services.length ? (
              <div className="divide-y divide-brand-primary/10">
                {services.map((service) => (
                  <article key={service._id || service.slug} className="flex flex-col justify-between gap-4 py-5 sm:flex-row sm:items-center">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-brand-sky/20 px-2.5 py-1 text-[11px] font-semibold text-brand-primary">{service.category}</span>
                        <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${service.isPublished ? "bg-emerald-50 text-emerald-800" : "bg-slate-100 text-slate-600"}`}>
                          {service.isPublished ? "Published" : "Draft"}
                        </span>
                        <span className="text-xs text-slate-500">Position {service.order + 1}</span>
                      </div>
                      <h3 className="mt-2 truncate text-lg font-semibold text-brand-primary">{service.title}</h3>
                      <p className="mt-1 line-clamp-2 text-sm text-slate-500">{service.description}</p>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <Link to={`/services/${service.slug}`} className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-brand-primary/15 px-3 text-sm font-semibold text-brand-primary hover:bg-brand-sky/15">
                        Preview <FiArrowUpRight aria-hidden="true" className="size-3.5" />
                      </Link>
                      <button type="button" onClick={() => setEditorService(service)} className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-brand-primary/15 px-3 text-sm font-semibold text-brand-primary hover:bg-brand-sky/15">
                        <FiEdit3 aria-hidden="true" className="size-4" /> Edit
                      </button>
                      <button type="button" onClick={() => handlePublishToggle(service)} className="inline-flex min-h-9 items-center rounded-lg border border-brand-primary/15 px-3 text-sm font-semibold text-brand-primary hover:bg-brand-sky/15">
                        {service.isPublished ? "Unpublish" : "Publish"}
                      </button>
                      <button type="button" aria-label={`Delete ${service.title}`} onClick={() => handleDelete(service)} className="inline-flex size-9 items-center justify-center rounded-lg border border-red-200 text-red-700 hover:bg-red-50">
                        <FiTrash2 aria-hidden="true" className="size-4" />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="border-b border-brand-primary/10 py-8">
                <h3 className="font-semibold text-brand-primary">No services are in the managed catalog yet.</h3>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                  Import the services already shown on your website first. This keeps them visible while you begin managing the catalog; you can then add, edit, publish, or remove services.
                </p>
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  )
}

export default Services
