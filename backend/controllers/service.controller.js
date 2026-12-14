import mongoose from "mongoose"
import Service from "../models/service.model.js"
import ServiceCatalogSettings from "../models/serviceCatalogSettings.model.js"

const SERVICE_FIELDS = [
  "title",
  "slug",
  "category",
  "description",
  "introduction",
  "deliverables",
  "outcome",
  "image",
  "imageAlt",
  "imageFit",
  "order",
  "isPublished",
]

const isPlainObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value)
const messageFrom = (error) => error?.message || "Unexpected server error"
const slugify = (value) => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")

const serviceMetadata = (service) => ({
  _id: service._id,
  slug: service.slug,
  title: service.title,
  category: service.category,
  description: service.description,
  introduction: service.introduction,
  deliverables: service.deliverables,
  outcome: service.outcome,
  image: service.image || "",
  imageAlt: service.imageAlt || "",
  imageFit: service.imageFit || "cover",
  order: service.order || 0,
  number: String((service.order || 0) + 1).padStart(2, "0"),
  isPublished: Boolean(service.isPublished),
})

const markCatalogManaged = async () => {
  await ServiceCatalogSettings.updateOne(
    { _id: "main" },
    { $set: { isManaged: true } },
    { upsert: true },
  )
}

const validateServiceInput = (input, { partial = false } = {}) => {
  if (!isPlainObject(input)) return { error: "Service must be an object" }
  const unknownField = Object.keys(input).find((key) => !SERVICE_FIELDS.includes(key))
  if (unknownField) return { error: `Unsupported service field: ${unknownField}` }

  const value = { ...input }
  if (value.slug === undefined && !partial && typeof value.title === "string") {
    value.slug = slugify(value.title)
  }

  for (const field of ["title", "slug", "category", "description", "introduction", "outcome"]) {
    const item = value[field]
    if ((!partial || item !== undefined) && (typeof item !== "string" || !item.trim())) {
      return { error: `${field} is required` }
    }
  }

  const limits = {
    title: 200,
    slug: 200,
    category: 120,
    description: 3000,
    introduction: 5000,
    outcome: 3000,
    image: 2048,
    imageAlt: 300,
  }
  for (const [field, maxLength] of Object.entries(limits)) {
    if (value[field] !== undefined && (typeof value[field] !== "string" || value[field].length > maxLength)) {
      return { error: `${field} must be a string of at most ${maxLength} characters` }
    }
  }
  if (value.slug !== undefined) {
    value.slug = value.slug.trim().toLowerCase()
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value.slug)) {
      return { error: "slug must contain only lowercase letters, numbers, and single hyphens" }
    }
  }
  if (value.image !== undefined && value.image) {
    let safePath = value.image.startsWith("/") && !value.image.startsWith("//") && !value.image.includes("..")
    try {
      const url = new URL(value.image)
      safePath ||= ["http:", "https:"].includes(url.protocol)
    } catch {
      if (!safePath) return { error: "image must be an HTTP(S) URL or a site-relative path" }
    }
    if (!safePath) return { error: "image must be an HTTP(S) URL or a site-relative path" }
  }
  if (value.imageFit !== undefined && !["cover", "contain"].includes(value.imageFit)) {
    return { error: "imageFit must be cover or contain" }
  }
  if (value.order !== undefined && (!Number.isInteger(value.order) || value.order < 0 || value.order > 999)) {
    return { error: "order must be an integer between 0 and 999" }
  }
  if (value.isPublished !== undefined && typeof value.isPublished !== "boolean") {
    return { error: "isPublished must be true or false" }
  }
  if (value.deliverables !== undefined) {
    if (!Array.isArray(value.deliverables) || value.deliverables.length > 30) {
      return { error: "deliverables must be an array with at most 30 items" }
    }
    if (value.deliverables.some((item) => typeof item !== "string" || !item.trim() || item.length > 500)) {
      return { error: "Every deliverable must be a non-empty string of at most 500 characters" }
    }
    value.deliverables = value.deliverables.map((item) => item.trim())
  }
  if (value.isPublished === true && value.deliverables !== undefined && !value.deliverables.length) {
    return { error: "Add at least one deliverable before publishing a service" }
  }

  return { value }
}

const respondToError = (res, error, fallback) => {
  if (error?.code === 11000) return res.status(409).json({ error: "A service with that slug already exists" })
  if (error?.name === "ValidationError") return res.status(400).json({ error: error.message })
  console.error(`${fallback}: ${messageFrom(error)}`)
  return res.status(500).json({ error: fallback })
}

export const getPublishedServices = async (_req, res) => {
  try {
    const [allServices, catalogSettings] = await Promise.all([
      Service.find().sort({ order: 1, createdAt: 1 }).lean(),
      ServiceCatalogSettings.findById("main").lean(),
    ])
    const catalogConfigured = Boolean(catalogSettings?.isManaged || allServices.length)
    return res.status(200).json({
      services: allServices.filter((service) => service.isPublished).map(serviceMetadata),
      managedSlugs: allServices.map((service) => service.slug),
      catalogConfigured,
    })
  } catch (error) {
    return respondToError(res, error, "Unable to load services")
  }
}

export const getPublishedServiceBySlug = async (req, res) => {
  try {
    const [service, catalogSettings] = await Promise.all([
      Service.findOne({ slug: req.params.slug }).lean(),
      ServiceCatalogSettings.findById("main").lean(),
    ])
    if (!service || !service.isPublished) {
      const catalogConfigured = Boolean(catalogSettings?.isManaged || service)
      if (!catalogConfigured) {
        return res.status(200).json({ service: null, catalogConfigured: false })
      }
      return res.status(404).json({
        error: "Service not found",
        catalogConfigured: true,
      })
    }
    return res.status(200).json({ service: serviceMetadata(service) })
  } catch (error) {
    return respondToError(res, error, "Unable to load service")
  }
}

export const getAdminServices = async (_req, res) => {
  try {
    const [services, catalogSettings] = await Promise.all([
      Service.find().sort({ order: 1, createdAt: 1 }),
      ServiceCatalogSettings.findById("main").lean(),
    ])
    return res.status(200).json({
      services: services.map(serviceMetadata),
      catalogConfigured: Boolean(catalogSettings?.isManaged || services.length),
    })
  } catch (error) {
    return respondToError(res, error, "Unable to load service administration")
  }
}

export const createAdminService = async (req, res) => {
  const validated = validateServiceInput(req.body)
  if (validated.error) return res.status(400).json({ error: validated.error })
  try {
    const service = await Service.create(validated.value)
    await markCatalogManaged()
    return res.status(201).json({ service: serviceMetadata(service) })
  } catch (error) {
    return respondToError(res, error, "Unable to create service")
  }
}

export const updateAdminService = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.serviceId)) {
    return res.status(400).json({ error: "Invalid service ID" })
  }
  const validated = validateServiceInput(req.body, { partial: true })
  if (validated.error) return res.status(400).json({ error: validated.error })
  if (!Object.keys(validated.value).length) {
    return res.status(400).json({ error: "Provide at least one service field to update" })
  }

  try {
    const service = await Service.findById(req.params.serviceId)
    if (!service) return res.status(404).json({ error: "Service not found" })
    service.set(validated.value)
    await service.save()
    await markCatalogManaged()
    return res.status(200).json({ service: serviceMetadata(service) })
  } catch (error) {
    return respondToError(res, error, "Unable to update service")
  }
}

export const deleteAdminService = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.serviceId)) {
    return res.status(400).json({ error: "Invalid service ID" })
  }
  try {
    const service = await Service.findByIdAndDelete(req.params.serviceId)
    if (!service) return res.status(404).json({ error: "Service not found" })
    await markCatalogManaged()
    return res.status(200).json({ message: "Service deleted" })
  } catch (error) {
    return respondToError(res, error, "Unable to delete service")
  }
}

export const importAdminServices = async (req, res) => {
  const rawServices = isPlainObject(req.body) ? req.body.services : undefined
  if (!Array.isArray(rawServices)) return res.status(400).json({ error: "services must be an array" })
  if (rawServices.length > 100) return res.status(400).json({ error: "Import may contain at most 100 services" })

  const candidates = []
  for (const raw of rawServices) {
    const validated = validateServiceInput({
      ...raw,
      isPublished: true,
    })
    if (validated.error) return res.status(400).json({ error: `Invalid service in import: ${validated.error}` })
    candidates.push(validated.value)
  }

  try {
    const imported = []
    const skipped = []
    for (const candidate of candidates) {
      try {
        imported.push(await Service.create(candidate))
      } catch (error) {
        if (error?.code !== 11000) throw error
        skipped.push(candidate.slug)
      }
    }
    await markCatalogManaged()
    return res.status(200).json({
      createdCount: imported.length,
      skippedCount: skipped.length,
      message: `Added ${imported.length} current website service${imported.length === 1 ? "" : "s"} to the managed catalog; skipped ${skipped.length} existing service${skipped.length === 1 ? "" : "s"}.`,
    })
  } catch (error) {
    return respondToError(res, error, "Unable to import services")
  }
}
