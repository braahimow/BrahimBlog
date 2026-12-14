import { useState } from "react"

const initialService = (service) => ({
  title: service?.title || "",
  slug: service?.slug || "",
  category: service?.category || "",
  description: service?.description || "",
  introduction: service?.introduction || "",
  deliverables: service?.deliverables?.join("\n") || "",
  outcome: service?.outcome || "",
  image: service?.image || "",
  imageAlt: service?.imageAlt || "",
  imageFit: service?.imageFit || "cover",
  order: service?.order ?? 0,
  isPublished: service?.isPublished ?? false,
})

const ServiceEditor = ({ service, onSave, onCancel, isSaving }) => {
  const [form, setForm] = useState(() => initialService(service))
  const [formError, setFormError] = useState("")
  const fieldClass = "mt-1 w-full rounded-xl border border-brand-primary/15 bg-white px-3 py-2.5 text-sm text-brand-primary outline-none focus:border-brand-secondary focus:ring-2 focus:ring-brand-sky/30"
  const labelClass = "block text-sm font-medium text-brand-primary"

  const updateField = (field, value) =>
    setForm((current) => ({ ...current, [field]: value }))

  const handleSubmit = (event) => {
    event.preventDefault()
    setFormError("")
    const deliverables = form.deliverables
      .split(/\r?\n/)
      .map((item) => item.trim())
      .filter(Boolean)

    if (!deliverables.length) {
      setFormError("Add at least one deliverable before saving a service.")
      return
    }

    onSave({
      ...form,
      slug: form.slug.trim(),
      deliverables,
      order: Number(form.order),
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 rounded-2xl border border-brand-primary/15 bg-white/80 p-5 sm:p-7">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-secondary">
            {service ? "Edit service" : "New service"}
          </p>
          <h2 className="mt-1 text-xl font-semibold text-brand-primary">Service information</h2>
        </div>
        <label className="inline-flex items-center gap-2 text-sm font-semibold text-brand-primary">
          <input
            type="checkbox"
            checked={form.isPublished}
            onChange={(event) => updateField("isPublished", event.target.checked)}
            className="size-4 accent-brand-primary"
          />
          Published on website
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className={labelClass}>
          Service name
          <input className={fieldClass} value={form.title} required maxLength={200} onChange={(event) => updateField("title", event.target.value)} />
        </label>
        <label className={labelClass}>
          URL slug
          <input className={fieldClass} value={form.slug} required maxLength={200} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" onChange={(event) => updateField("slug", event.target.value)} placeholder="web-design" />
        </label>
        <label className={labelClass}>
          Category
          <input className={fieldClass} value={form.category} required maxLength={120} onChange={(event) => updateField("category", event.target.value)} placeholder="Design" />
        </label>
        <label className={labelClass}>
          Display order
          <input className={fieldClass} type="number" min="0" max="999" step="1" value={form.order} onChange={(event) => updateField("order", event.target.value)} />
        </label>
        <label className={`${labelClass} sm:col-span-2`}>
          Short description
          <textarea className={fieldClass} rows={2} value={form.description} required maxLength={3000} onChange={(event) => updateField("description", event.target.value)} />
        </label>
        <label className={`${labelClass} sm:col-span-2`}>
          Introduction
          <textarea className={fieldClass} rows={4} value={form.introduction} required maxLength={5000} onChange={(event) => updateField("introduction", event.target.value)} />
        </label>
        <label className={`${labelClass} sm:col-span-2`}>
          Deliverables (one per line)
          <textarea className={fieldClass} rows={5} value={form.deliverables} required onChange={(event) => updateField("deliverables", event.target.value)} placeholder={"Responsive layouts\nBrand direction\nLaunch support"} />
        </label>
        <label className={`${labelClass} sm:col-span-2`}>
          Outcome
          <textarea className={fieldClass} rows={3} value={form.outcome} required maxLength={3000} onChange={(event) => updateField("outcome", event.target.value)} />
        </label>
        <label className={labelClass}>
          Image URL or site path (optional)
          <input className={fieldClass} value={form.image} maxLength={2048} onChange={(event) => updateField("image", event.target.value)} placeholder="/services/web-design.png" />
        </label>
        <label className={labelClass}>
          Image fit
          <select className={fieldClass} value={form.imageFit} onChange={(event) => updateField("imageFit", event.target.value)}>
            <option value="cover">Fill the image area</option>
            <option value="contain">Show the full image</option>
          </select>
        </label>
        <label className={`${labelClass} sm:col-span-2`}>
          Image description for accessibility
          <input className={fieldClass} value={form.imageAlt} maxLength={300} onChange={(event) => updateField("imageAlt", event.target.value)} placeholder="Describe the service image" />
        </label>
      </div>

      {formError && <p role="alert" className="text-sm text-red-700">{formError}</p>}
      <div className="flex flex-wrap justify-end gap-3 border-t border-brand-primary/10 pt-5">
        <button type="button" onClick={onCancel} className="min-h-10 rounded-xl border border-brand-primary/15 px-4 text-sm font-semibold text-brand-primary hover:bg-slate-50">
          Cancel
        </button>
        <button type="submit" disabled={isSaving} className="min-h-10 rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-secondary disabled:cursor-wait disabled:opacity-60">
          {isSaving ? "Saving..." : service ? "Save service" : "Create service"}
        </button>
      </div>
    </form>
  )
}

export default ServiceEditor
