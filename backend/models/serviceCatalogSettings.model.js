import mongoose from "mongoose"

const serviceCatalogSettingsSchema = new mongoose.Schema({
  _id: { type: String, default: "main" },
  isManaged: { type: Boolean, default: false },
}, { versionKey: false })

const ServiceCatalogSettings = mongoose.model("ServiceCatalogSettings", serviceCatalogSettingsSchema)
export default ServiceCatalogSettings
